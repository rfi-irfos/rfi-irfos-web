use axum::{
    body::Bytes,
    extract::State,
    http::{HeaderMap, StatusCode},
    response::IntoResponse,
    Json,
};
use hmac::{Hmac, Mac};
use sha2::Sha256;
use serde::{Deserialize, Serialize};
use crate::AppState;

#[derive(Deserialize)]
pub struct CheckoutRequest {
    pub tier: String,
    /// "de" sends the buyer back to /de/access/ (2026-10-31, Lighthouse round 21).
    #[serde(default)]
    pub locale: Option<String>,
    /// Google Ads click id, kept in browser memory only (see adclick.rs).
    #[serde(default)]
    pub gclid: Option<String>,
    /// Anonymous code of the "Put it to the test" demo the visitor came from (D-7K3Q), if any.
    #[serde(default)]
    pub demo: Option<String>,
}

/// The demo code is passed to Stripe as client_reference_id so the portal can tell which demo led to a purchase.
/// Anything that is not exactly D- plus four characters of A-Z/0-9 is dropped.
fn demo_code(code: Option<&str>) -> Option<String> {
    let code = code?.strip_prefix("D-")?;
    let ok = code.len() == 4 && code.bytes().all(|b| b.is_ascii_uppercase() || b.is_ascii_digit());
    ok.then(|| format!("D-{code}"))
}

#[derive(Serialize)]
struct CheckoutResponse {
    url: String,
}

struct TierInfo {
    label:     &'static str,
    amount:    u64,   // cents
    recurring: bool,
    yearly:    bool,  // recurring interval "year" instead of "month"
}

fn tier_info(tier: &str) -> Option<TierInfo> {
    match tier {
        // Security audits
        "remediation"   => Some(TierInfo { label: "RFI-IRFOS Remediation Advisory",        amount:   450_000, recurring: false, yearly: false }),
        "confidential"  => Some(TierInfo { label: "RFI-IRFOS Confidential Audit",           amount:   900_000, recurring: false, yearly: false }),
        "enterprise_nda"=> Some(TierInfo { label: "RFI-IRFOS Enterprise NDA Audit",         amount: 1_800_000, recurring: false, yearly: false }),
        // Retainer (subscription)
        "retainer"      => Some(TierInfo { label: "RFI-IRFOS Security Retainer",            amount:   150_000, recurring: true, yearly: false  }),
        // Market research
        "market_overview"  => Some(TierInfo { label: "RFI-IRFOS Market Overview Report",     amount:   250_000, recurring: false, yearly: false }),
        "competitor_intel" => Some(TierInfo { label: "RFI-IRFOS Competitor Intelligence",    amount:   750_000, recurring: false, yearly: false }),
        "sector_intel"     => Some(TierInfo { label: "RFI-IRFOS Sector Intelligence Report", amount: 1_800_000, recurring: false, yearly: false }),
        "ongoing_intel"    => Some(TierInfo { label: "RFI-IRFOS Ongoing Intelligence",       amount:   450_000, recurring: true, yearly: false  }),
        // Web development: proposal-only since 2026-08-12 (custom-scoped "from
        // €10k" base tier, price varies by scope - same pattern Mobile always
        // used). No direct Stripe checkout for this line anymore.
        // Monthly plans (2026-10-14 pricing redesign). Lighthouse round 74: labelled "Initial
        // Review" until 2026-10-31, the name of the free check, so a paying buyer saw the free
        // product's name on Stripe's page. Tier keys stay, the webhook attributes by key.
        "review_starter"  => Some(TierInfo { label: "RFI-IRFOS Security Plan — Starter",   amount:   9_900, recurring: true, yearly: false }),
        "review_growth"   => Some(TierInfo { label: "RFI-IRFOS Security Plan — Growth",    amount:  39_900, recurring: true, yearly: false }),
        "review_pro"      => Some(TierInfo { label: "RFI-IRFOS Security Plan — Pro",       amount:  79_900, recurring: true, yearly: false }),
        "review_business" => Some(TierInfo { label: "RFI-IRFOS Security Plan — Business", amount: 199_900, recurring: true, yearly: false }),
        // Annual plans (Simeon 2026-11-01: "direkt kaufbar mit Stripe", no contact form): 10x the
        // monthly price, about two months free, billed once a year.
        "review_starter_annual"  => Some(TierInfo { label: "RFI-IRFOS Security Plan — Starter (annual)",   amount:    99_000, recurring: true, yearly: true }),
        "review_growth_annual"   => Some(TierInfo { label: "RFI-IRFOS Security Plan — Growth (annual)",    amount:   399_000, recurring: true, yearly: true }),
        "review_pro_annual"      => Some(TierInfo { label: "RFI-IRFOS Security Plan — Pro (annual)",       amount:   799_000, recurring: true, yearly: true }),
        "review_business_annual" => Some(TierInfo { label: "RFI-IRFOS Security Plan — Business (annual)", amount: 1_999_000, recurring: true, yearly: true }),
        _ => None,
    }
}

// Checkout description (Simeon 18.11.2026): the checkmarks of the plan, word for word as on the website (content/en.ts and de.ts, tiers[].features),
// so the buyer sees on Stripe's page what the card promised. Keep in sync when the site texts change.
fn tier_features(tier: &str, de: bool) -> Option<String> {
    let key = tier.strip_prefix("review_")?.trim_end_matches("_annual");
    let list: &[&str] = match (key, de) {
        ("starter", false) => &[
        "Everything in Quick Check.",
        "One focused vulnerability hunt per month on your web app, mobile app or API.",
        "Every weak spot verified with a working proof of concept.",
        "Every finding assessed by a specialist, rated, with clear fix guidance.",
        "Retest of fixed findings included.",
        "SOC portal with compliance workspace, read-only auditor access and your public Trust Center.",
    ],
        ("starter", true) => &[
        "Alles aus Quick Check.",
        "Eine fokussierte Schwachstellenjagd pro Monat für Ihre Web-App, mobile App oder API.",
        "Jede Schwachstelle verifiziert, mit funktionierendem Proof of Concept.",
        "Jeder Befund von unseren Sicherheitsspezialisten bewertet, eingestuft und mit klarer Handlungsempfehlung.",
        "Retest behobener Findings inklusive.",
        "SOC-Portal mit Compliance-Arbeitsbereich, Lesezugang für Ihre Prüfung und Ihr öffentliches Trust Center.",
    ],
        ("growth", false) => &[
        "Everything in Starter.",
        "Scheduled security testing on your cadence, up to every 15 minutes, with penetration-test re-examinations, so your product stays tested as your code changes.",
        "Up to three web apps, mobile apps or APIs in scope.",
        "Concrete fixes engineered down to the affected code.",
        "Unlimited retesting within scope.",
        "Ongoing findings and remediation history.",
    ],
        ("growth", true) => &[
        "Alles aus Starter.",
        "Geplante Sicherheitsprüfungen in Ihrem Takt, bis alle 15 Minuten, mit Pentest-Neuprüfungen, damit Ihr Produkt getestet bleibt, während sich Ihr Code ändert.",
        "Bis zu drei Web-Apps, mobile Apps oder APIs im Scope.",
        "Konkrete Fixes, entwickelt bis in den betroffenen Code.",
        "Unbegrenzte Retests innerhalb des Scopes.",
        "Laufende Findings- und Fix-Historie.",
    ],
        ("pro", false) => &[
        "Everything in Growth.",
        "Up to five web apps, mobile apps or APIs.",
        "Automated compliance checks matched to your regulations, kept current on your Trust Center.",
        "One consolidated view of findings and fixes across your products.",
        "Findings assessed within one business day.",
    ],
        ("pro", true) => &[
        "Alles aus Growth.",
        "Bis zu fünf Web-Apps, mobile Apps oder APIs.",
        "Automatisierte Compliance-Prüfungen passend zu Ihren Vorschriften, aktuell gehalten auf Ihrem Trust Center.",
        "Eine zusammengeführte Sicht auf Funde und Fixes über alle Ihre Produkte.",
        "Funde innerhalb eines Werktags bewertet.",
    ],
        ("business", false) => &[
        "Everything in Pro.",
        "Up to ten web apps, mobile apps or APIs.",
        "Management reports across your portfolio.",
        "Direct channel to our team.",
        "Coordinated follow-up until every fix is closed.",
    ],
        ("business", true) => &[
        "Alles aus Pro.",
        "Bis zu zehn Web-Apps, mobile Apps oder APIs.",
        "Management-Berichte über Ihr gesamtes Portfolio.",
        "Direkter Draht zu unserem Team.",
        "Abgestimmte Nachverfolgung, bis jeder Fix geschlossen ist.",
    ],
        _ => return None,
    };
    Some(list.iter().map(|f| format!("✓ {f}")).collect::<Vec<_>>().join("\n\n"))
}

pub async fn create_checkout(
    State(state): State<AppState>,
    Json(body): Json<CheckoutRequest>,
) -> impl IntoResponse {
    let info = match tier_info(&body.tier) {
        Some(i) => i,
        None => return (StatusCode::BAD_REQUEST, format!("unknown tier: {}", body.tier)).into_response(),
    };

    let client = reqwest::Client::new();
    let origin      = "https://rfi-irfos.com";
    // Back to /access/ (was the legacy /pricing path, 2026-10-31 Lighthouse round 21);
    // the frontend reads ?checkout=success|cancelled and shows the next step.
    let de = body.locale.as_deref() == Some("de");
    let access = if de { "/de/access/" } else { "/access/" };
    let tos_text = if de {
        "Ich bestelle als Unternehmen (B2B) und akzeptiere die [AGB](https://rfi-irfos.com/de/agb/)."
    } else {
        "I am ordering as a business (B2B) and accept the [terms](https://rfi-irfos.com/agb/)."
    };
    // The security plans create a portal workspace and send an invitation mail; the return page says so (plan=portal).
    let portal = if body.tier.starts_with("review_") { "&plan=portal" } else { "" };
    let success_url = format!("{}{}?checkout=success{}", origin, access, portal);
    let cancel_url  = format!("{}{}?checkout=cancelled", origin, access);

    let mode = if info.recurring { "subscription" } else { "payment" };

    let mut params = vec![
        ("mode".to_string(),                                          mode.to_string()),
        ("success_url".to_string(),                                   success_url),
        ("cancel_url".to_string(),                                    cancel_url),
        ("line_items[0][price_data][currency]".to_string(),           "eur".to_string()),
        ("line_items[0][price_data][product_data][name]".to_string(), info.label.to_string()),
        ("line_items[0][price_data][unit_amount]".to_string(),        info.amount.to_string()),
        ("line_items[0][quantity]".to_string(),                       "1".to_string()),
        // Embed the tier so the Stripe webhook can attribute the paid event to the
        // correct Lighthouse funnel leg (offer_paid:<tier>) without guessing.
        ("metadata[tier]".to_string(),                                body.tier.clone()),
        // 2026-10-31 (Simeon): B2B only, so every invoice needs the buyer's billing
        // address. 2026-12-01 (Simeon): checkout asks for no VAT ID, because the field
        // puts off small businesses and young companies. Consent to the AGB and the
        // B2B status is collected on-site in the checkout modal before this call, and
        // Stripe records the ToS consent on the session itself (ToS + privacy URLs set
        // in the Dashboard's public details by Simeon, 2026-10-31).
        ("billing_address_collection".to_string(),                    "required".to_string()),
        ("consent_collection[terms_of_service]".to_string(),          "required".to_string()),
        // One checkbox for both: ToS and the B2B declaration (Simeon, 2026-10-31).
        ("custom_text[terms_of_service_acceptance][message]".to_string(), tos_text.to_string()),
    ];

    // The click id rides on the session so the webhook can report the paid conversion.
    if let Some(id) = crate::adclick::clean(body.gclid.as_deref()) {
        params.push(("metadata[gclid]".to_string(), id));
    }
    // Without a locale Stripe follows the browser, which showed English labels on the German checkout.
    params.push(("locale".to_string(), if de { "de" } else { "en" }.to_string()));
    if let Some(code) = demo_code(body.demo.as_deref()) {
        params.push(("client_reference_id".to_string(), code));
    }
    if let Some(text) = tier_features(&body.tier, de) {
        params.push(("line_items[0][price_data][product_data][description]".to_string(), text));
    }
    if info.recurring {
        let interval = if info.yearly { "year" } else { "month" };
        params.push(("line_items[0][price_data][recurring][interval]".to_string(), interval.to_string()));
    }

    let res = client
        .post("https://api.stripe.com/v1/checkout/sessions")
        .basic_auth(&state.stripe_secret_key, Option::<&str>::None)
        .form(&params)
        .send()
        .await;

    match res {
        Ok(r) if r.status().is_success() => {
            let json: serde_json::Value = r.json().await.unwrap_or_default();
            let url = json["url"].as_str().unwrap_or("").to_string();
            (StatusCode::OK, Json(CheckoutResponse { url })).into_response()
        }
        Ok(r) => {
            let status = r.status();
            let text = r.text().await.unwrap_or_default();
            tracing::error!("Stripe checkout error {}: {}", status, text);
            (StatusCode::BAD_GATEWAY, "checkout unavailable").into_response()
        }
        Err(e) => {
            tracing::error!("Stripe request failed: {}", e);
            (StatusCode::INTERNAL_SERVER_ERROR, "checkout unavailable").into_response()
        }
    }
}

/// Stripe signs `"{t}.{body}"`. A signature older or newer than this is refused, so a captured
/// request cannot be replayed later (Stripe's own libraries use the same window).
const SIGNATURE_TOLERANCE_SECS: u64 = 300;

/// Checks a `stripe-signature` header. Several `v1` entries occur while a secret is being rotated;
/// any one of them may match. The comparison runs in constant time.
fn signature_valid(header: &str, body: &[u8], secret: &str, now: i64) -> bool {
    if secret.is_empty() { return false; }
    let mut timestamp = "";
    let mut signatures = Vec::new();
    for part in header.split(',') {
        if let Some(t) = part.strip_prefix("t=") { timestamp = t; }
        if let Some(s) = part.strip_prefix("v1=") { signatures.push(s); }
    }
    let Ok(sent_at) = timestamp.parse::<i64>() else { return false };
    if now.abs_diff(sent_at) > SIGNATURE_TOLERANCE_SECS { return false; }
    let Ok(mut mac) = Hmac::<Sha256>::new_from_slice(secret.as_bytes()) else { return false };
    mac.update(timestamp.as_bytes());
    mac.update(b".");
    mac.update(body);
    signatures.iter().filter_map(|s| hex::decode(s).ok()).any(|s| mac.clone().verify_slice(&s).is_ok())
}

pub async fn webhook(
    State(state): State<AppState>,
    headers: HeaderMap,
    body: Bytes,
) -> impl IntoResponse {
    let sig_header = match headers.get("stripe-signature").and_then(|v| v.to_str().ok()) {
        Some(s) => s.to_string(),
        None => return (StatusCode::BAD_REQUEST, "missing stripe-signature").into_response(),
    };

    if !signature_valid(&sig_header, &body, &state.stripe_webhook_secret, chrono::Utc::now().timestamp()) {
        tracing::warn!("Stripe webhook signature rejected");
        return (StatusCode::UNAUTHORIZED, "invalid signature").into_response();
    }

    let event: serde_json::Value = match serde_json::from_slice(&body) {
        Ok(v) => v,
        Err(e) => return (StatusCode::BAD_REQUEST, e.to_string()).into_response(),
    };

    let event_type = event["type"].as_str().unwrap_or("");
    tracing::info!("Stripe webhook received: {}", event_type);

    match event_type {
        "checkout.session.completed" => {
            let session = &event["data"]["object"];
            let amount  = session["amount_total"].as_u64().unwrap_or(0);
            let currency= session["currency"].as_str().unwrap_or("eur");
            let tier    = session["metadata"]["tier"].as_str().unwrap_or("");
            tracing::info!("Payment completed: {} {} (tier: {})", amount, currency, tier);
            crate::adclick::record(session["metadata"]["gclid"].as_str(), crate::adclick::PURCHASE, Some(amount), Some(currency)).await;
            // Close the Lighthouse funnel loop: beam offer_paid:<tier> to the same
            // first-party tracker the public site uses, so click→attempt→paid all
            // live in one table (web_visits) without touching PII or cookies.
            if !tier.is_empty() {
                let section = format!("offer_paid:{}", tier);
                // Lighthouse pulls web_visits (/api/track/export), so click, attempt and paid land in one table.
                crate::track::record(&state, "/access/", "", "", "", "", "", &crate::track::event_name(&section)).await;
            }
        }
        "payment_intent.payment_failed" => {
            tracing::warn!("Payment failed: {:?}", event["data"]["object"]["last_payment_error"]);
        }
        _ => {
            tracing::debug!("Unhandled Stripe event: {}", event_type);
        }
    }

    StatusCode::OK.into_response()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn webhook_signature_needs_secret_match_and_fresh_timestamp() {
        let (body, secret, now) = (br#"{"type":"x"}"#.as_slice(), "whsec_test", 1_800_000_000_i64);
        let sign = |key: &str, t: i64| {
            let mut mac = Hmac::<Sha256>::new_from_slice(key.as_bytes()).unwrap();
            mac.update(format!("{t}.").as_bytes());
            mac.update(body);
            hex::encode(mac.finalize().into_bytes())
        };
        let good = sign(secret, now);
        assert!(signature_valid(&format!("t={now},v1={good}"), body, secret, now));
        assert!(signature_valid(&format!("t={now},v1={good},v1={}", sign("old", now)), body, secret, now));
        assert!(!signature_valid(&format!("t={now},v1={}", sign("other", now)), body, secret, now));
        assert!(!signature_valid(&format!("t={now},v1={good}"), b"{}", secret, now));
        assert!(!signature_valid(&format!("t={now},v1={good}"), body, secret, now + 301));
        assert!(!signature_valid(&format!("t={now},v1={}", sign("", now)), body, "", now));
        assert!(!signature_valid("v1=abc", body, secret, now));
    }

    #[test]
    fn demo_code_accepts_only_the_exact_shape() {
        assert_eq!(demo_code(Some("D-7K3Q")).as_deref(), Some("D-7K3Q"));
        for bad in ["d-7k3q", "D-7K3", "D-7K3QX", "X-7K3Q", "D-7K 3", "D-7K3\u{e4}", "", "cus_123"] {
            assert_eq!(demo_code(Some(bad)), None, "{bad}");
        }
        assert_eq!(demo_code(None), None);
    }

    #[test]
    fn review_tiers_have_correct_amounts() {
        assert_eq!(tier_info("review_starter").unwrap().amount, 9_900);
        assert_eq!(tier_info("review_growth").unwrap().amount, 39_900);
        assert_eq!(tier_info("review_pro").unwrap().amount, 79_900);
        assert_eq!(tier_info("review_business").unwrap().amount, 199_900);
        assert!(tier_info("review_starter").unwrap().recurring);
        for base in ["review_starter", "review_growth", "review_pro", "review_business"] {
            let m = tier_info(base).unwrap();
            let y = tier_info(&format!("{base}_annual")).unwrap();
            assert_eq!(y.amount, m.amount * 10);
            assert!(y.recurring && y.yearly && !m.yearly);
        }
    }
}
