use axum::{extract::{Path, State}, http::{HeaderMap, StatusCode}, response::IntoResponse, Json};
use axum_extra::extract::cookie::CookieJar;
use serde::{Deserialize, Serialize};
use std::{collections::HashMap, sync::{Mutex, OnceLock}, time::Instant};

use crate::auth::has_session;
use crate::AppState;

static REVIEW_RATE_LIMITER: OnceLock<Mutex<HashMap<String, Vec<Instant>>>> = OnceLock::new();

fn review_rate_limiter() -> &'static Mutex<HashMap<String, Vec<Instant>>> {
    REVIEW_RATE_LIMITER.get_or_init(|| Mutex::new(HashMap::new()))
}

fn review_rate_limited(ip: &str) -> bool {
    const MAX: usize = 5;
    const WINDOW: std::time::Duration = std::time::Duration::from_secs(60);
    let now = Instant::now();
    let mut map = review_rate_limiter().lock().unwrap_or_else(|e| e.into_inner());
    let ts = map.entry(ip.to_string()).or_default();
    ts.retain(|t| now.duration_since(*t) < WINDOW);
    if ts.len() >= MAX { return true; }
    ts.push(now);
    false
}

// The per-minute burst limiter above stops scripted spam but not a human
// spacing out submissions over a day - the domain-dedup check only blocks
// re-submitting the SAME still-pending domain, so a new domain + throwaway
// email sails through it every time. This caps how many free checks one IP
// can queue up in 24h, independent of domain/email (live direction
// 2026-10-14: "what hinders somebody now to everyday check his website for
// free, taking another work email"). In-memory like the limiter above, so it
// resets on redeploy - that's fine, this is abuse-dampening, not a hard quota.
static REVIEW_DAILY_LIMITER: OnceLock<Mutex<HashMap<String, Vec<Instant>>>> = OnceLock::new();

fn review_daily_limiter() -> &'static Mutex<HashMap<String, Vec<Instant>>> {
    REVIEW_DAILY_LIMITER.get_or_init(|| Mutex::new(HashMap::new()))
}

fn review_daily_limited(ip: &str) -> bool {
    const MAX: usize = 10; // 3 locked out a company whose staff share one IP (14.11.2026); scans wait for approval anyway
    const WINDOW: std::time::Duration = std::time::Duration::from_secs(60 * 60 * 24);
    let now = Instant::now();
    let mut map = review_daily_limiter().lock().unwrap_or_else(|e| e.into_inner());
    let ts = map.entry(ip.to_string()).or_default();
    ts.retain(|t| now.duration_since(*t) < WINDOW);
    if ts.len() >= MAX { return true; }
    ts.push(now);
    false
}

/// Strips scheme, path, query and port from a user-entered site string,
/// returning a bare lowercase hostname. A visitor pasting a full URL
/// (https://foo.com/bar) is the common case, not something to reject.
pub fn normalize_domain(input: &str) -> Option<String> {
    let trimmed = input.trim();
    if trimmed.is_empty() { return None; }
    let without_scheme = trimmed
        .strip_prefix("https://")
        .or_else(|| trimmed.strip_prefix("http://"))
        .unwrap_or(trimmed);
    let host_and_port = without_scheme.split('/').next().unwrap_or("");
    let host = host_and_port.split(':').next().unwrap_or("");
    let host = host.trim().to_lowercase();
    if host.is_empty() || !host.contains('.') { return None; }
    Some(host)
}

/// The report goes only to an address at the checked domain (Simeon 20.11.2026): a free-mail
/// requester could otherwise order a security report about someone else's site. Same domain,
/// a subdomain of it, or its parent (it@firma.at for shop.firma.at) all count; "www." is ignored.
/// Mirrors `emailMatchesDomain` in InitialReviewFlow.tsx.
pub fn email_matches_domain(email: &str, domain: &str) -> bool {
    let d = domain.trim().to_lowercase();
    let d = d.strip_prefix("www.").unwrap_or(&d);
    let Some((local, m)) = email.trim().to_lowercase().rsplit_once('@').map(|(l, m)| (l.to_string(), m.to_string())) else { return false };
    if local.is_empty() || !m.contains('.') || d.is_empty() { return false; }
    m == d || m.ends_with(&format!(".{d}")) || d.ends_with(&format!(".{m}"))
}

#[derive(Deserialize)]
pub struct SubmitReviewRequest {
    pub domain: String,
    pub email: String,
    pub consent: bool,
    pub botcheck: Option<String>,
    /// "de" picks the German confirmation mail.
    #[serde(default)]
    pub locale: Option<String>,
    /// Google Ads click id, kept in browser memory only (see adclick.rs).
    #[serde(default)]
    pub gclid: Option<String>,
}

pub async fn create_tables(db: &sqlx::SqlitePool) {
    sqlx::query(
        "CREATE TABLE IF NOT EXISTS initial_reviews (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            domain TEXT NOT NULL,
            email TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'pending_approval',
            signals TEXT,
            created_at DATETIME NOT NULL DEFAULT (datetime('now')),
            approved_at DATETIME,
            scanned_at DATETIME
        )"
    ).execute(db).await.expect("create initial_reviews");
}

pub async fn submit_review(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(body): Json<SubmitReviewRequest>,
) -> impl IntoResponse {
    let ip = crate::clientip::client_ip(&headers);

    if review_rate_limited(&ip) {
        return (StatusCode::TOO_MANY_REQUESTS, "rate limit exceeded — 5 submissions per minute per IP\n").into_response();
    }
    if review_daily_limited(&ip) {
        return (StatusCode::TOO_MANY_REQUESTS, "daily limit exceeded — try again tomorrow\n").into_response();
    }

    if body.botcheck.as_deref().is_some_and(|v| !v.trim().is_empty()) {
        tracing::info!("Initial review submission from {ip} dropped: honeypot field filled");
        return StatusCode::OK.into_response();
    }

    if !body.consent {
        return (StatusCode::BAD_REQUEST, "Consent is required.").into_response();
    }
    let Some(domain) = normalize_domain(&body.domain) else {
        return (StatusCode::BAD_REQUEST, "A valid domain is required.").into_response();
    };
    if body.email.trim().is_empty() || body.email.len() > 200 {
        return (StatusCode::BAD_REQUEST, "A valid email is required.").into_response();
    }

    let email = body.email.trim().to_string();
    if !email_matches_domain(&email, &domain) {
        tracing::info!("Initial review for {domain} refused: email outside the domain");
        return (StatusCode::BAD_REQUEST, "The email must be an address at the checked domain.").into_response();
    }

    // A visitor re-submitting the same still-pending domain (double click,
    // retried request) must not pile up duplicate rows that leave an admin
    // unsure which one to approve — treat it as a no-op success instead of
    // inserting again. Keyed on domain AND email since 2026-10-31 (Lighthouse
    // round 20): a second person from the same company got an OK while their
    // address never reached the table or ntfy, a silently lost lead.
    let existing: Option<(i64,)> = sqlx::query_as(
        "SELECT id FROM initial_reviews WHERE domain = ? AND lower(email) = lower(?) AND status = 'pending_approval'"
    ).bind(&domain).bind(&email).fetch_optional(&state.db).await.unwrap_or(None);
    if existing.is_some() {
        // A retry often means the visitor heard nothing back, so the first alert may have been
        // lost (14.11.2026): notify again, at most once per 10 minutes, so a double click stays quiet.
        if notify_due(&domain, &email) {
            notify_new_request(&state.brevo_api_key, &domain, &email).await;
        }
        return StatusCode::OK.into_response();
    }

    if let Err(e) = sqlx::query(
        "INSERT INTO initial_reviews (domain, email, status) VALUES (?, ?, 'pending_approval')"
    ).bind(&domain).bind(&email).execute(&state.db).await {
        tracing::error!("initial_reviews insert failed: {e}");
        return StatusCode::INTERNAL_SERVER_ERROR.into_response();
    }

    crate::checkcount::bump(&state.db).await;
    crate::adclick::record(body.gclid.as_deref(), crate::adclick::LEAD_QUICK_CHECK, None, None).await;
    notify_due(&domain, &email);
    notify_new_request(&state.brevo_api_key, &domain, &email).await;

    // Every Quick Check is a lead in the Lighthouse CRM (Simeon 14.11.2026). Until then
    // requests only reached ntfy, so Lighthouse counted 0 leads. Spawned like the
    // contact form relay: a slow CRM never touches the response, a failure pings ntfy.
    if !cfg!(test) {
        let (d, e) = (domain.clone(), email.clone());
        tokio::spawn(async move {
            let name = e.split('@').next().unwrap_or(&e).to_string();
            if let Err(err) = crate::contact::crm_lead(&e, &name, Some(&d), "rfi-irfos.com Quick Check", &format!("Quick Check requested for {d}")).await {
                tracing::error!("Quick Check relay to CRM failed for {e}: {err}");
                crate::notify::alert_urgent("Quick Check CRM relay failed",
                    &format!("{d} <{e}>: {err}. The request is saved in initial_reviews; enter it in Lighthouse by hand.")).await;
            }
        });
    }

    // 2026-10-31 (Simeon): the visitor gets a confirmation mail right away, so the
    // warmest moment of the DLT funnel ends in their inbox, not only on our screen.
    // Spawned: Brevo being slow or down never touches the response. One per
    // address per day, so the form cannot be used to flood a stranger's inbox.
    if !state.brevo_api_key.is_empty() && confirmation_allowed(&email) {
        let key = state.brevo_api_key.clone();
        // locale from the body; the same-origin Referer (/de/...) covers older bundles.
        let de = body.locale.as_deref() == Some("de") || headers.get("referer")
            .and_then(|v| v.to_str().ok()).is_some_and(|r| r.contains("rfi-irfos.com/de/"));
        tokio::spawn(async move {
            crate::notify::brevo_confirmation(&key, &domain, &email, de).await;
        });
    }
    StatusCode::OK.into_response()
}

static NOTIFY_SEEN: OnceLock<Mutex<HashMap<String, Instant>>> = OnceLock::new();

/// True when this domain and address got no alert in the last 10 minutes; records the alert.
fn notify_due(domain: &str, email: &str) -> bool {
    const WINDOW: std::time::Duration = std::time::Duration::from_secs(600);
    let now = Instant::now();
    let mut map = NOTIFY_SEEN.get_or_init(|| Mutex::new(HashMap::new()))
        .lock().unwrap_or_else(|e| e.into_inner());
    map.retain(|_, t| now.duration_since(*t) < WINDOW);
    let key = format!("{domain}|{}", email.trim().to_lowercase());
    if map.contains_key(&key) { return false; }
    map.insert(key, now);
    true
}

static CONFIRMATION_LIMITER: OnceLock<Mutex<HashMap<String, Instant>>> = OnceLock::new();

fn confirmation_allowed(email: &str) -> bool {
    const WINDOW: std::time::Duration = std::time::Duration::from_secs(60 * 60 * 24);
    let now = Instant::now();
    let mut map = CONFIRMATION_LIMITER.get_or_init(|| Mutex::new(HashMap::new()))
        .lock().unwrap_or_else(|e| e.into_inner());
    map.retain(|_, t| now.duration_since(*t) < WINDOW);
    let key = email.trim().to_lowercase();
    if map.contains_key(&key) { return false; }
    map.insert(key, now);
    true
}

async fn notify_new_request(key: &str, domain: &str, email: &str) {
    // Tests dürfen nie echte Pushes oder Mails auslösen (2026-10-22: Testläufe füllten ntfy und die Anfrageliste mit foo.com / a@b.com)
    if cfg!(test) { return; }
    let Ok(client) = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(5)).build() else { return };
    let _ = client
        .post(crate::notify::contact_ntfy_url())
        .header("Title", "New initial review request")
        .body(format!("domain={domain} email={email} — run: free-check run {domain} {email}"))
        .send().await;

    // ntfy alone is a push, not an inbox record (2026-10-14: "ich hab ne ntfy bekommen, aber
    // keine email"). Since 14.11.2026 the inbox mail goes out server side through Brevo.
    crate::notify::lead_mail(
        key,
        format!("Quick Check request: {domain}"),
        format!("New Quick Check request on rfi-irfos.com\n\nDomain: {domain}\nEmail: {email}\n\nThe lead is in Lighthouse as an open ticket. Reply to this mail to reach the requester."),
        email,
    );
}

#[derive(Serialize)]
pub struct Signal {
    pub category: &'static str,
    pub flag: bool,
    pub detail: String,
    pub confidence: &'static str,
}

#[derive(Serialize)]
struct ReviewRow {
    id: i64,
    domain: String,
    email: String,
    status: String,
    signals: Option<String>,
    created_at: String,
}

pub async fn list_reviews(State(state): State<AppState>, jar: CookieJar) -> impl IntoResponse {
    if !has_session(&jar, &state) {
        return StatusCode::UNAUTHORIZED.into_response();
    }
    let rows: Vec<(i64, String, String, String, Option<String>, String)> = match sqlx::query_as(
        "SELECT id, domain, email, status, signals, created_at FROM initial_reviews ORDER BY created_at DESC"
    ).fetch_all(&state.db).await {
        Ok(r) => r,
        Err(e) => { tracing::error!("list_reviews query failed: {e}"); return StatusCode::INTERNAL_SERVER_ERROR.into_response(); }
    };
    let out: Vec<ReviewRow> = rows.into_iter()
        .map(|(id, domain, email, status, signals, created_at)| ReviewRow { id, domain, email, status, signals, created_at })
        .collect();
    Json(out).into_response()
}

pub async fn approve_review(
    State(state): State<AppState>, jar: CookieJar, Path(id): Path<i64>,
) -> impl IntoResponse {
    if !has_session(&jar, &state) {
        return StatusCode::UNAUTHORIZED.into_response();
    }
    let domain: Option<(String,)> = sqlx::query_as(
        "SELECT domain FROM initial_reviews WHERE id = ? AND status = 'pending_approval'"
    ).bind(id).fetch_optional(&state.db).await.unwrap_or(None);
    let Some((domain,)) = domain else {
        return (StatusCode::NOT_FOUND, "no pending request with that id").into_response();
    };
    if let Err(e) = sqlx::query(
        "UPDATE initial_reviews SET status = 'approved', approved_at = datetime('now') WHERE id = ?"
    ).bind(id).execute(&state.db).await {
        tracing::error!("approve update failed: {e}");
        return StatusCode::INTERNAL_SERVER_ERROR.into_response();
    }
    let db = state.db.clone();
    tokio::spawn(run_scan(db, id, domain));
    StatusCode::OK.into_response()
}

pub async fn reject_review(
    State(state): State<AppState>, jar: CookieJar, Path(id): Path<i64>,
) -> impl IntoResponse {
    if !has_session(&jar, &state) {
        return StatusCode::UNAUTHORIZED.into_response();
    }
    match sqlx::query("UPDATE initial_reviews SET status = 'rejected' WHERE id = ?")
        .bind(id).execute(&state.db).await {
        Ok(_) => StatusCode::OK.into_response(),
        Err(e) => { tracing::error!("reject update failed: {e}"); StatusCode::INTERNAL_SERVER_ERROR.into_response() }
    }
}

fn http_client() -> reqwest::Client {
    reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(8))
        .redirect(reqwest::redirect::Policy::limited(3))
        .build()
        .expect("build scan http client")
}

/// GETs a fixed list of common-exposure paths and expects 404. A 200 is a
/// flag, not proof of a vulnerability — the report-writing human verifies.
async fn check_exposed_paths(base: &str) -> Signal {
    const PATHS: &[&str] = &["/.env", "/.git/config", "/wp-config.php.bak", "/.aws/credentials"];
    let client = http_client();
    let mut hits = Vec::new();
    for path in PATHS {
        if let Ok(res) = client.get(format!("{base}{path}")).send().await {
            if res.status().is_success() { hits.push(path.to_string()); }
        }
    }
    Signal {
        category: "architecture_attack_surface",
        flag: !hits.is_empty(),
        detail: if hits.is_empty() { "No common exposure paths returned 200.".into() }
                else { format!("Paths returning 200: {}", hits.join(", ")) },
        confidence: "high",
    }
}

async fn check_security_headers(base: &str) -> Signal {
    let client = http_client();
    let Ok(res) = client.get(base).send().await else {
        return Signal { category: "tls_security_headers", flag: false, detail: "Homepage did not respond within timeout.".into(), confidence: "low" };
    };
    let headers = res.headers();
    let mut missing = Vec::new();
    for h in ["content-security-policy", "strict-transport-security", "x-frame-options"] {
        if !headers.contains_key(h) { missing.push(h); }
    }
    Signal {
        category: "tls_security_headers",
        flag: !missing.is_empty(),
        detail: if missing.is_empty() { "CSP, HSTS and X-Frame-Options all present.".into() }
                else { format!("Missing headers: {}", missing.join(", ")) },
        confidence: "high",
    }
}

async fn check_dns_mail_security(domain: &str) -> Signal {
    let resolver_result = tokio::net::lookup_host(format!("{domain}:443")).await;
    Signal {
        category: "dns_mail_security",
        flag: resolver_result.is_err(),
        detail: match resolver_result {
            Ok(_) => "Domain resolves. SPF/DKIM/DMARC TXT lookups are a later enhancement (needs a DNS TXT resolver dependency, not yet added).".into(),
            Err(e) => format!("Domain did not resolve: {e}"),
        },
        confidence: "low",
    }
}

async fn check_data_protection(base: &str) -> Signal {
    let client = http_client();
    let Ok(res) = client.get(base).send().await else {
        return Signal { category: "data_protection", flag: false, detail: "Homepage did not respond within timeout.".into(), confidence: "low" };
    };
    let body = res.text().await.unwrap_or_default().to_lowercase();
    let has_privacy_link = body.contains("privacy") || body.contains("datenschutz");
    Signal {
        category: "data_protection",
        flag: !has_privacy_link,
        detail: if has_privacy_link { "A privacy/Datenschutz link was found on the homepage.".into() }
                else { "No privacy/Datenschutz link found on the homepage.".into() },
        confidence: "low",
    }
}

async fn check_consumer_protection(base: &str) -> Signal {
    let client = http_client();
    let Ok(res) = client.get(base).send().await else {
        return Signal { category: "consumer_protection", flag: false, detail: "Homepage did not respond within timeout.".into(), confidence: "low" };
    };
    let body = res.text().await.unwrap_or_default().to_lowercase();
    let pre_checked = body.contains("checked") && (body.contains("subscribe") || body.contains("newsletter"));
    Signal {
        category: "consumer_protection",
        flag: pre_checked,
        detail: if pre_checked { "Possible pre-checked subscribe/newsletter checkbox pattern detected (static heuristic, low confidence — verify manually).".into() }
                else { "No pre-checked subscribe/newsletter pattern detected.".into() },
        confidence: "low",
    }
}

async fn check_payment_surface(base: &str) -> Signal {
    let client = http_client();
    let Ok(res) = client.get(base).send().await else {
        return Signal { category: "payment_surface", flag: false, detail: "Homepage did not respond within timeout.".into(), confidence: "low" };
    };
    let https = base.starts_with("https://");
    let body = res.text().await.unwrap_or_default().to_lowercase();
    let has_payment_sdk = body.contains("stripe.com") || body.contains("paypal.com") || body.contains("adyen");
    Signal {
        category: "payment_surface",
        flag: has_payment_sdk && !https,
        detail: format!("Payment SDK reference detected: {has_payment_sdk}. Served over HTTPS: {https}."),
        confidence: "medium",
    }
}

async fn run_scan(db: sqlx::SqlitePool, id: i64, domain: String) {
    let base = format!("https://{domain}");
    let signals = vec![
        check_exposed_paths(&base).await,
        check_security_headers(&base).await,
        check_dns_mail_security(&domain).await,
        check_data_protection(&base).await,
        check_consumer_protection(&base).await,
        check_payment_surface(&base).await,
    ];
    let signals_json = serde_json::to_string(&signals).unwrap_or_else(|_| "[]".into());
    if let Err(e) = sqlx::query(
        "UPDATE initial_reviews SET status = 'scanned', scanned_at = datetime('now'), signals = ? WHERE id = ?"
    ).bind(&signals_json).bind(id).execute(&db).await {
        tracing::error!("run_scan update failed for id {id}: {e}");
        return;
    }
    notify_scan_complete(&domain).await;
}

async fn notify_scan_complete(domain: &str) {
    // Tests dürfen nie echte Pushes oder Mails auslösen (2026-10-22: Testläufe füllten ntfy und die Anfrageliste mit foo.com / a@b.com)
    if cfg!(test) { return; }
    let Ok(client) = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(5)).build() else { return };
    let _ = client
        .post(crate::notify::contact_ntfy_url())
        .header("Title", "Initial review scan complete")
        .body(format!("domain={domain} — signals ready, review before sending a report"))
        .send().await;
}

#[cfg(test)]
mod tests {
    use super::*;
    use axum::{body::Body, http::{Request, StatusCode}, Router, routing::post};
    use tower::ServiceExt;
    
    async fn test_state() -> AppState {
        let db = sqlx::SqlitePool::connect("sqlite::memory:").await.unwrap();
        create_tables(&db).await;
        AppState {
            sessions: Default::default(),
            static_dir: std::path::PathBuf::from("."),
            dev_mode: true,
            db,
            stripe_secret_key: String::new(),
            stripe_webhook_secret: String::new(),
            brevo_api_key: String::new(),
            honeypot_tx: tokio::sync::broadcast::channel::<i64>(32).0,
        }
    }

    #[test]
    fn confirmation_is_sent_once_per_address_per_day() {
        assert!(confirmation_allowed("once@example.org"));
        assert!(!confirmation_allowed("ONCE@example.org "));
        assert!(confirmation_allowed("other@example.org"));
    }

    fn app(state: AppState) -> Router {
        Router::new()
            .route("/api/initial-review", post(submit_review))
            .with_state(state)
    }

    #[tokio::test]
    async fn operator_login_exists_only_in_dev_mode() {
        for (dev_mode, expected) in [(true, StatusCode::NO_CONTENT), (false, StatusCode::NOT_FOUND)] {
            let mut state = test_state().await;
            state.dev_mode = dev_mode;
            let sessions = state.sessions.clone();
            let res = Router::new()
                .route("/auth/google", axum::routing::get(crate::auth::dev_login))
                .with_state(state)
                .oneshot(Request::builder().uri("/auth/google").body(Body::empty()).unwrap())
                .await.unwrap();
            assert_eq!(res.status(), expected);
            assert_eq!(res.headers().contains_key("set-cookie"), dev_mode);
            assert_eq!(sessions.read().unwrap().len(), usize::from(dev_mode));
        }
    }

    #[test]
    fn normalize_strips_scheme_and_path() {
        assert_eq!(normalize_domain("https://foo.com/bar?x=1"), Some("foo.com".into()));
        assert_eq!(normalize_domain("foo.com"), Some("foo.com".into()));
        assert_eq!(normalize_domain("  "), None);
        assert_eq!(normalize_domain(""), None);
    }

    #[tokio::test]
    async fn submit_without_consent_is_rejected() {
        let state = test_state().await;
        let body = serde_json::json!({
            "domain": "foo.com", "email": "a@b.com", "consent": false, "botcheck": null
        });
        let res = app(state)
            .oneshot(Request::builder()
                .method("POST").uri("/api/initial-review")
                .header("content-type", "application/json")
                .header("x-forwarded-for", "10.0.0.1")
                .body(Body::from(body.to_string())).unwrap())
            .await.unwrap();
        assert_eq!(res.status(), StatusCode::BAD_REQUEST);
    }

    #[tokio::test]
    async fn submit_with_consent_inserts_row_and_returns_200() {
        let state = test_state().await;
        let db = state.db.clone();
        let body = serde_json::json!({
            "domain": "https://foo.com/bar", "email": "a@foo.com", "consent": true, "botcheck": null
        });
        let res = app(state)
            .oneshot(Request::builder()
                .method("POST").uri("/api/initial-review")
                .header("content-type", "application/json")
                .header("x-forwarded-for", "10.0.0.2")
                .body(Body::from(body.to_string())).unwrap())
            .await.unwrap();
        assert_eq!(res.status(), StatusCode::OK);
        let row: (String, String) = sqlx::query_as(
            "SELECT domain, status FROM initial_reviews WHERE email = 'a@foo.com'"
        ).fetch_one(&db).await.unwrap();
        assert_eq!(row.0, "foo.com");
        assert_eq!(row.1, "pending_approval");
    }

    #[tokio::test]
    async fn honeypot_filled_drops_silently_with_200() {
        let state = test_state().await;
        let db = state.db.clone();
        let body = serde_json::json!({
            "domain": "foo.com", "email": "a@b.com", "consent": true, "botcheck": "x"
        });
        let res = app(state)
            .oneshot(Request::builder()
                .method("POST").uri("/api/initial-review")
                .header("content-type", "application/json")
                .header("x-forwarded-for", "10.0.0.3")
                .body(Body::from(body.to_string())).unwrap())
            .await.unwrap();
        assert_eq!(res.status(), StatusCode::OK);
        let count: (i64,) = sqlx::query_as("SELECT COUNT(*) FROM initial_reviews")
            .fetch_one(&db).await.unwrap();
        assert_eq!(count.0, 0);
    }

    #[tokio::test]
    async fn duplicate_pending_submission_does_not_create_a_second_row() {
        let state = test_state().await;
        let db = state.db.clone();
        let body = serde_json::json!({
            "domain": "foo.com", "email": "a@foo.com", "consent": true, "botcheck": null
        });
        let make_req = || Request::builder()
            .method("POST").uri("/api/initial-review")
            .header("content-type", "application/json")
            .header("x-forwarded-for", "10.0.0.4")
            .body(Body::from(body.to_string())).unwrap();

        let app1 = app(state.clone());
        let res1 = app1.oneshot(make_req()).await.unwrap();
        assert_eq!(res1.status(), StatusCode::OK);

        let app2 = app(state.clone());
        let res2 = app2.oneshot(make_req()).await.unwrap();
        assert_eq!(res2.status(), StatusCode::OK);

        let count: (i64,) = sqlx::query_as(
            "SELECT COUNT(*) FROM initial_reviews WHERE domain = 'foo.com' AND status = 'pending_approval'"
        ).fetch_one(&db).await.unwrap();
        assert_eq!(count.0, 1);
    }

    #[test]
    fn email_must_sit_at_the_checked_domain() {
        assert!(email_matches_domain("info@nolapro.shop", "nolapro.shop"));
        assert!(email_matches_domain("Info@NolaPro.shop ", "www.nolapro.shop"));
        assert!(email_matches_domain("it@firma.at", "shop.firma.at"));
        assert!(email_matches_domain("a@mail.firma.at", "firma.at"));
        assert!(!email_matches_domain("jve110409@gmail.com", "nolapro.shop"));
        assert!(!email_matches_domain("a@notfirma.at", "firma.at"));
        assert!(!email_matches_domain("a@firma.at.evil.com", "firma.at"));
        assert!(!email_matches_domain("@firma.at", "firma.at"));
        assert!(!email_matches_domain("firma.at", "firma.at"));
    }

    #[tokio::test]
    async fn freemail_for_a_foreign_domain_is_refused_with_400() {
        let state = test_state().await;
        let db = state.db.clone();
        let body = serde_json::json!({ "domain": "nolapro.shop", "email": "jve110409@gmail.com", "consent": true, "botcheck": null });
        let res = app(state)
            .oneshot(Request::builder()
                .method("POST").uri("/api/initial-review")
                .header("content-type", "application/json")
                .header("x-forwarded-for", "10.0.0.9")
                .body(Body::from(body.to_string())).unwrap())
            .await.unwrap();
        assert_eq!(res.status(), StatusCode::BAD_REQUEST);
        let count: (i64,) = sqlx::query_as("SELECT COUNT(*) FROM initial_reviews").fetch_one(&db).await.unwrap();
        assert_eq!(count.0, 0);
    }

    #[tokio::test]
    async fn second_person_same_domain_gets_own_row() {
        let state = test_state().await;
        let db = state.db.clone();
        for (email, ip) in [("a@foo.com", "10.0.0.7"), ("b@foo.com", "10.0.0.8")] {
            let body = serde_json::json!({ "domain": "foo.com", "email": email, "consent": true, "botcheck": null });
            let req = Request::builder()
                .method("POST").uri("/api/initial-review")
                .header("content-type", "application/json")
                .header("x-forwarded-for", ip)
                .body(Body::from(body.to_string())).unwrap();
            assert_eq!(app(state.clone()).oneshot(req).await.unwrap().status(), StatusCode::OK);
        }
        let count: (i64,) = sqlx::query_as(
            "SELECT COUNT(*) FROM initial_reviews WHERE domain = 'foo.com' AND status = 'pending_approval'"
        ).fetch_one(&db).await.unwrap();
        assert_eq!(count.0, 2);
    }

    #[tokio::test]
    async fn colleagues_on_one_ip_pass_but_a_burst_is_rate_limited() {
        // Distinct domains per request so the domain-dedup check above isn't what blocks.
        // Since 14.11.2026 the daily cap is 10 (3 locked out colleagues behind one company
        // IP); the per-minute cap of 5 still stops a burst.
        let state = test_state().await;
        let make_req = |domain: &str| Request::builder()
            .method("POST").uri("/api/initial-review")
            .header("content-type", "application/json")
            .header("x-forwarded-for", "10.0.0.5")
            .body(Body::from(serde_json::json!({
                "domain": domain, "email": format!("a@{domain}"), "consent": true, "botcheck": null
            }).to_string())).unwrap();

        for domain in ["one.com", "two.com", "three.com", "four.com", "five.com"] {
            let res = app(state.clone()).oneshot(make_req(domain)).await.unwrap();
            assert_eq!(res.status(), StatusCode::OK, "domain {domain} should be accepted");
        }
        let res = app(state.clone()).oneshot(make_req("six.com")).await.unwrap();
        assert_eq!(res.status(), StatusCode::TOO_MANY_REQUESTS);
    }

    #[tokio::test]
    async fn approve_without_session_is_unauthorized() {
        let state = test_state().await;
        sqlx::query("INSERT INTO initial_reviews (domain, email) VALUES ('foo.com', 'a@b.com')")
            .execute(&state.db).await.unwrap();
        let app = Router::new()
            .route("/api/initial-review/:id/approve", post(approve_review))
            .with_state(state);
        let res = app.oneshot(Request::builder()
            .method("POST").uri("/api/initial-review/1/approve")
            .body(Body::empty()).unwrap())
            .await.unwrap();
        assert_eq!(res.status(), StatusCode::UNAUTHORIZED);
    }

    #[tokio::test]
    async fn architecture_signal_flags_exposed_env_file() {
        let server = wiremock::MockServer::start().await;
        wiremock::Mock::given(wiremock::matchers::path("/.env"))
            .respond_with(wiremock::ResponseTemplate::new(200).set_body_string("SECRET=1"))
            .mount(&server).await;
        wiremock::Mock::given(wiremock::matchers::any())
            .respond_with(wiremock::ResponseTemplate::new(404))
            .mount(&server).await;

        let host = server.uri().trim_start_matches("http://").to_string();
        let signal = check_exposed_paths(&format!("http://{host}")).await;
        assert!(signal.flag, "expected a flag when /.env returns 200");
    }

    #[tokio::test]
    async fn architecture_signal_clean_when_paths_404() {
        let server = wiremock::MockServer::start().await;
        wiremock::Mock::given(wiremock::matchers::any())
            .respond_with(wiremock::ResponseTemplate::new(404))
            .mount(&server).await;
        let host = server.uri().trim_start_matches("http://").to_string();
        let signal = check_exposed_paths(&format!("http://{host}")).await;
        assert!(!signal.flag);
    }
}
