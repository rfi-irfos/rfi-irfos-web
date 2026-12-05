//! Die Burg: eine erfundene Verwaltung für Leute, die nach einer suchen (Simeon 05.12.2026).
//!
//! Grundsätze:
//! * Reine Kulisse. Nichts hier liest oder schreibt echte Konten oder Daten, außer dem Falleneintrag.
//! * Der Request-Body wird nie gelesen, und die Eingabefelder haben kein `name`-Attribut: Ein
//!   getipptes Passwort verlässt den Browser nicht.
//! * Nichts aus der Anfrage wird in die Seite zurückgeschrieben.
//! * Drinnen wartet das Fallgatter. Gesperrt wird bei der Urkunde, bei zu vielen Anfragen oder bei
//!   einem echten Angriff (den fängt `trap::classify` vorher ab).

use axum::{
    body::{Body, Bytes},
    http::{header, HeaderName, HeaderValue, Method, StatusCode},
    response::{IntoResponse, Response},
};
use std::{
    collections::HashMap,
    sync::{atomic::{AtomicUsize, Ordering}, Mutex, OnceLock},
    time::{Duration, Instant},
};

/// Eingänge, die Scanner von selbst probieren.
const DOORS: &[&str] = &["/wp-login.php", "/wp-admin", "/administrator", "/phpmyadmin", "/adminer"];
/// Der Eingang, der nur auf der Schatzkarte (falsche `.env`) steht.
pub const SECRET: &str = "/intern-portal";
const MAZE_DEPTH: u32 = 10;
/// Mehr Anfragen pro Stunde klickt kein Mensch.
const MAX_REQUESTS_PER_HOUR: usize = 60;
const MAX_DRIPS: usize = 5;
const DRIP_PAUSE: Duration = Duration::from_millis(2500);

/// Gehört der (kleingeschriebene) Pfad zur Burg?
pub fn owns(path: &str) -> bool {
    path == SECRET || path.starts_with("/intern-portal/") || DOORS.iter().any(|d| path.starts_with(d))
}

#[derive(Clone, Copy, PartialEq, Debug)]
pub enum Lang { De, En }

impl Lang {
    pub fn pick(query: &str, accept: &str) -> Lang {
        if query.contains("lang=de") { return Lang::De; }
        if query.contains("lang=en") { return Lang::En; }
        if accept.trim_start().to_ascii_lowercase().starts_with("de") { Lang::De } else { Lang::En }
    }
    fn code(self) -> &'static str { if self == Lang::De { "de" } else { "en" } }
    fn t(self, de: &'static str, en: &'static str) -> &'static str { if self == Lang::De { de } else { en } }
}

#[derive(Debug, PartialEq)]
pub enum Page {
    /// Anmeldemaske nach `n` Fehlversuchen.
    Login(u32),
    /// Dritter Versuch: „Willkommen, Administrator“.
    LetIn,
    Dashboard,
    Users,
    Backups,
    Download,
    Maze(u32),
    Throne,
    Certificate,
}

/// Welche Seite gehört zu Methode, Pfad und Abfrage?
pub fn route(method: &Method, path: &str, query: &str) -> Page {
    if method == Method::POST {
        let tries = query.split('&').find_map(|p| p.strip_prefix("v=")).and_then(|v| v.parse::<u32>().ok()).unwrap_or(1);
        return if tries >= 3 { Page::LetIn } else { Page::Login(tries.max(1)) };
    }
    let Some(rest) = path.strip_prefix("/intern-portal/") else { return Page::Login(0) };
    let rest = rest.trim_end_matches('/');
    match rest {
        "dashboard" => Page::Dashboard,
        "users" => Page::Users,
        "backups" => Page::Backups,
        "thron" => Page::Throne,
        "urkunde" => Page::Certificate,
        "tresor" => Page::Maze(1),
        r if r.starts_with("backups/") => Page::Download,
        r => match r.strip_prefix("tresor/").and_then(|t| t.split('-').next()).and_then(|n| n.parse::<u32>().ok()) {
            Some(n) if n > MAZE_DEPTH => Page::Throne,
            Some(n) => Page::Maze(n.max(1)),
            None => Page::Login(0),
        },
    }
}

/// Meilenstein für Protokoll und Handy: (Schlüssel, Meldung, wichtig).
pub fn milestone(page: &Page, path: &str) -> Option<(&'static str, &'static str, bool)> {
    Some(match page {
        Page::Login(0) if path.starts_with(SECRET) => ("schatzkarte", "Schatzkarte befolgt: Er hat die falsche .env gelesen", true),
        Page::Login(0) => ("tor", "Er steht vor dem Tor", false),
        Page::Login(1) => ("raten", "Er rät Passwörter", false),
        Page::Login(_) => return None,
        Page::LetIn => ("drin", "Er glaubt, er ist drin", true),
        Page::Dashboard => return None,
        Page::Users => ("benutzer", "Er liest die Benutzerliste", false),
        Page::Backups => ("backups", "Er schaut in die Backups", false),
        Page::Download => ("download", "Er lädt das Passwort-Backup (tröpfelt)", true),
        Page::Maze(1) => ("tresor", "Er öffnet den Tresor", true),
        Page::Maze(5) => ("labyrinth", "Er ist tief im Labyrinth (Ebene 5)", false),
        Page::Maze(_) => return None,
        Page::Throne => ("thron", "Er steht im leeren Thronsaal", true),
        Page::Certificate => ("urkunde", "Er hat die Urkunde. Fallgatter!", true),
    })
}

/// Zählt die Anfragen einer Adresse; `true`, sobald sie schneller klickt als ein Mensch.
pub fn too_fast(ip: &str) -> bool {
    static HITS: OnceLock<Mutex<HashMap<String, Vec<Instant>>>> = OnceLock::new();
    let Ok(mut map) = HITS.get_or_init(Default::default).lock() else { return false };
    let now = Instant::now();
    if map.len() > 10_000 { map.clear(); }
    let list = map.entry(ip.to_string()).or_default();
    list.retain(|t| now.duration_since(*t) < Duration::from_secs(3600));
    list.push(now);
    list.len() > MAX_REQUESTS_PER_HOUR
}

const CSS: &str = "body{margin:0;background:#eef0f3;color:#222;font:15px/1.5 Verdana,sans-serif}\
header{background:#2b3a55;color:#fff;padding:12px 20px}main{max-width:720px;margin:32px auto;padding:24px;background:#fff;border:1px solid #cfd4dc}\
input,button{font:inherit;padding:8px;margin:4px 0;width:100%;box-sizing:border-box}button{background:#2b3a55;color:#fff;border:0;cursor:pointer}\
table{width:100%;border-collapse:collapse}td,th{border-bottom:1px solid #ddd;padding:7px;text-align:left}.err{color:#a40000}\
nav a{margin-right:14px}pre{white-space:pre-wrap;background:#f6f6f6;padding:14px}";

fn html(lang: Lang, title: &str, body: &str) -> Response {
    let page = format!(
        "<!doctype html><html lang=\"{}\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">\
<meta name=\"robots\" content=\"noindex,nofollow\"><title>{title}</title><style>{CSS}</style><header>{title}</header><main>{body}</main></html>",
        lang.code()
    );
    let mut res = ([(header::CONTENT_TYPE, "text/html; charset=utf-8")], page).into_response();
    private(&mut res);
    res
}

fn private(res: &mut Response) {
    res.headers_mut().insert(header::CACHE_CONTROL, HeaderValue::from_static("no-store"));
    res.headers_mut().insert(HeaderName::from_static("x-robots-tag"), HeaderValue::from_static("noindex, nofollow"));
}

fn nav(l: Lang) -> String {
    let q = l.code();
    format!(
        "<nav><a href=\"/intern-portal/dashboard?lang={q}\">Dashboard</a><a href=\"/intern-portal/users?lang={q}\">{}</a>\
<a href=\"/intern-portal/backups?lang={q}\">Backups</a><a href=\"/intern-portal/tresor?lang={q}\">{}</a></nav><hr>",
        l.t("Benutzer", "Users"), l.t("Tresor", "Vault")
    )
}

const ROOMS: &[(&str, &str)] = &[
    ("Besenkammer. Der Besen ist der Sicherheitsbeauftragte.", "Broom closet. The broom is our security officer."),
    ("Archiv der ungelesenen Datenschutzerklärungen.", "Archive of unread privacy policies."),
    ("Serverraum. Es läuft genau ein Wasserkocher.", "Server room. Exactly one kettle is running."),
    ("Sitzungszimmer. Das Meeting von 2019 dauert noch an.", "Meeting room. The 2019 meeting is still going."),
    ("Kantine. Heute gibt es Cookies, alle technisch notwendig.", "Canteen. Cookies today, all strictly necessary."),
    ("Ein Spiegel. Darin steht deine IP-Adresse.", "A mirror. Your IP address is in it."),
    ("Das Büro des Praktikanten. Er hat root und keine Ahnung davon.", "The intern's office. They have root and no idea."),
    ("Lager für Passwörter auf Haftnotizen. Leer, vorbildlich.", "Storage for passwords on sticky notes. Empty, well done."),
    ("Fluchttreppe. Sie führt nach unten, aber nie hinaus.", "Fire escape. It leads down but never out."),
    ("Vorzimmer des Thronsaals. Bitte Schuhe abputzen.", "Antechamber of the throne room. Wipe your feet."),
];

pub fn render(page: &Page, path: &str, lang: Lang) -> Response {
    let l = lang;
    let q = l.code();
    match page {
        Page::Login(tries) => {
            // Das Formular zeigt auf den Eingang, durch den er gekommen ist, aus der festen Liste.
            let door = DOORS.iter().find(|d| path.starts_with(*d)).copied().unwrap_or(SECRET);
            let err = match tries {
                0 => String::new(),
                1 => format!("<p class=\"err\">{}</p>", l.t("Benutzername oder Passwort falsch.", "Wrong username or password.")),
                _ => format!("<p class=\"err\">{}</p>", l.t("Falsch. Noch ein Versuch, dann wird das Konto gesperrt.", "Wrong. One more try before the account is locked.")),
            };
            let body = format!(
                "{err}<form method=\"post\" action=\"{door}?v={}&amp;lang={q}\" autocomplete=\"off\">\
<label>{}<input type=\"text\" autocomplete=\"off\" required></label><label>{}<input type=\"password\" autocomplete=\"new-password\" required></label>\
<button>{}</button></form>",
                tries + 1, l.t("Benutzername", "Username"), l.t("Passwort", "Password"), l.t("Anmelden", "Sign in")
            );
            html(l, l.t("Interne Verwaltung", "Internal Administration"), &body)
        }
        Page::LetIn => {
            let mut res = (StatusCode::SEE_OTHER, [(header::LOCATION, format!("/intern-portal/dashboard?lang={q}"))]).into_response();
            private(&mut res);
            res
        }
        Page::Dashboard => html(l, l.t("Willkommen, Administrator", "Welcome, Administrator"), &format!(
            "{}<table><tr><th>{}</th><th>{}</th></tr><tr><td>{}</td><td>3</td></tr><tr><td>{}</td><td>{}</td></tr>\
<tr><td>Firewall</td><td>{}</td></tr><tr><td>{}</td><td>{}</td></tr></table>",
            nav(l), l.t("Kennzahl", "Metric"), l.t("Wert", "Value"), l.t("Aktive Benutzer", "Active users"),
            l.t("Umsatz heute", "Revenue today"), l.t("14 Gänse", "14 geese"),
            l.t("aus Lebkuchen", "made of gingerbread"), l.t("Letztes Backup", "Last backup"), l.t("gleich, versprochen", "any minute now, promise")
        )),
        Page::Users => html(l, l.t("Benutzer", "Users"), &format!(
            "{}<table><tr><th>Name</th><th>{}</th><th>{}</th></tr>\
<tr><td>Sir Port von Scan</td><td>{}</td><td>{}</td></tr><tr><td>Brunhilde Firewall</td><td>{}</td><td>{}</td></tr>\
<tr><td>admin (admin)</td><td>{}</td><td>1970</td></tr><tr><td>{}</td><td>{}</td><td>{}</td></tr></table>",
            nav(l), l.t("Rolle", "Role"), l.t("Letzte Anmeldung", "Last sign-in"),
            l.t("Torwächter", "Gatekeeper"), l.t("schläft", "asleep"), l.t("Burgherrin", "Lady of the castle"), l.t("beobachtet dich", "watching you"),
            l.t("Dekoration", "Decoration"), l.t("Du", "You"), l.t("Gast im Verlies", "Dungeon guest"), l.t("jetzt gerade", "right now")
        )),
        Page::Backups => html(l, "Backups", &format!(
            "{}<table><tr><th>{}</th><th>{}</th></tr>\
<tr><td><a href=\"/intern-portal/backups/passwoerter_final_FINAL_v2.sql\">passwoerter_final_FINAL_v2.sql</a></td><td>4,2 TB</td></tr>\
<tr><td>neu_neu_wirklich_neu.zip</td><td>0 B</td></tr><tr><td>nicht_loeschen_!!!.bak</td><td>{}</td></tr></table>",
            nav(l), l.t("Datei", "File"), l.t("Größe", "Size"), l.t("gelöscht", "deleted")
        )),
        Page::Maze(depth) => {
            let (de, en) = ROOMS[((*depth - 1) as usize) % ROOMS.len()];
            let next = depth + 1;
            let body = format!(
                "{}<p><strong>{} {depth} / {MAZE_DEPTH}</strong></p><p>{}</p><p><a href=\"/intern-portal/tresor/{next}-links?lang={q}\">{}</a> · \
<a href=\"/intern-portal/tresor/{next}-rechts?lang={q}\">{}</a></p>",
                nav(l), l.t("Ebene", "Level"), l.t(de, en), l.t("Linke Tür", "Left door"), l.t("Rechte Tür", "Right door")
            );
            html(l, l.t("Tresor", "Vault"), &body)
        }
        Page::Throne => html(l, l.t("Der Thronsaal", "The Throne Room"), &format!(
            "<p>{}</p><p><a href=\"/intern-portal/urkunde?lang={q}\">{}</a></p>",
            l.t("Er ist leer. Auf dem Thron liegt nur ein Umschlag, adressiert an dich.", "It is empty. On the throne lies a single envelope, addressed to you."),
            l.t("Umschlag öffnen", "Open the envelope")
        )),
        Page::Certificate => html(l, l.t("Urkunde", "Certificate"), &format!(
            "<h1>{}</h1><p>{}</p><p>{}</p><p>{}</p><p><a href=\"mailto:security@rfi-irfos.com\">security@rfi-irfos.com</a></p>",
            l.t("Du hast nichts geknackt.", "You cracked nothing."),
            l.t("Das war von der ersten Maske an Kulisse. Jeder Raum war erfunden, und deine Eingaben haben wir nie erhalten.",
                "Everything was scenery from the very first form. Every room was made up, and we never received what you typed."),
            l.t("Verliehen für Ausdauer. Ab jetzt ist das Fallgatter für 24 Stunden unten.", "Awarded for persistence. The portcullis is now down for 24 hours."),
            l.t("Wenn du gern echte Lücken findest, schreib uns lieber.", "If you enjoy finding real flaws, write to us instead.")
        )),
        Page::Download => drip(),
    }
}

const POEM: &[&str] = &[
    "-- passwoerter_final_FINAL_v2.sql",
    "-- Bitte warten, die Gänse tragen jede Zeile einzeln.",
    "-- Roses are red, your scanner is loud,",
    "-- we saw you coming, you stood out in the crowd.",
    "-- Rosen sind rot, der Burggraben tief,",
    "-- du suchtest ein Passwort, wir schrieben den Brief.",
    "-- INSERT INTO passwords VALUES ('geduld');",
    "-- ... 3 Prozent ...",
    "-- ... 3 Prozent ...",
    "-- ... 2 Prozent ...",
    "-- The password was friendship all along.",
    "-- EOF. Danke fürs Warten. / Thanks for waiting.",
];

static DRIPS: AtomicUsize = AtomicUsize::new(0);

/// Hält einen der wenigen Tröpfel-Plätze, bis der Strom endet oder der Besucher auflegt.
struct Slot;
impl Slot {
    fn take() -> Option<Slot> {
        DRIPS.fetch_update(Ordering::SeqCst, Ordering::SeqCst, |n| (n < MAX_DRIPS).then_some(n + 1)).ok().map(|_| Slot)
    }
}
impl Drop for Slot {
    fn drop(&mut self) { DRIPS.fetch_sub(1, Ordering::SeqCst); }
}

fn drip() -> Response {
    let body = match Slot::take() {
        Some(slot) => Body::from_stream(futures_util::stream::unfold((0usize, slot), |(i, slot)| async move {
            let line = POEM.get(i)?;
            if i > 0 { tokio::time::sleep(DRIP_PAUSE).await; }
            Some((Ok::<_, std::convert::Infallible>(Bytes::from(format!("{line}\n"))), (i + 1, slot)))
        })),
        None => Body::from("-- Die Gänse sind ausgelastet. / The geese are busy.\n"),
    };
    let mut res = Response::new(body);
    res.headers_mut().insert(header::CONTENT_TYPE, HeaderValue::from_static("application/sql; charset=utf-8"));
    res.headers_mut().insert(header::CONTENT_DISPOSITION, HeaderValue::from_static("attachment; filename=\"passwoerter_final_FINAL_v2.sql\""));
    private(&mut res);
    res
}

/// Öffentliche Bilanz ohne jede Adresse.
pub fn tally(lang: Lang, today: i64, month: i64, locked: i64, certificates: i64) -> Response {
    let l = lang;
    let body = format!(
        "<table><tr><td>{}</td><td>{today}</td></tr><tr><td>{}</td><td>{month}</td></tr>\
<tr><td>{}</td><td>{locked}</td></tr><tr><td>{}</td><td>{certificates}</td></tr></table><p><a href=\"/\">rfi-irfos.com</a></p>",
        l.t("Heute an der Mauer abgeprallt", "Bounced off the wall today"),
        l.t("In den letzten 30 Tagen", "In the last 30 days"),
        l.t("Fallgatter heruntergelassen (30 Tage)", "Portcullis dropped (30 days)"),
        l.t("Urkunden verliehen (30 Tage)", "Certificates awarded (30 days)"),
    );
    html(l, l.t("♜ Bergfried-Bilanz", "♜ Keep Tally"), &body)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn castle_owns_its_doors_and_nothing_real() {
        for p in ["/wp-login.php", "/wp-admin/setup.php", "/phpmyadmin/", "/intern-portal", "/intern-portal/users"] {
            assert!(owns(p), "{p}");
        }
        for p in ["/", "/access/", "/api/contact", "/evidence/grok/", "/intern-portalx", "/bergfried"] {
            assert!(!owns(p), "{p}");
        }
    }

    #[test]
    fn third_try_lets_him_in() {
        assert_eq!(route(&Method::GET, "/wp-login.php", ""), Page::Login(0));
        assert_eq!(route(&Method::POST, "/wp-login.php", "v=1&lang=de"), Page::Login(1));
        assert_eq!(route(&Method::POST, "/wp-login.php", "v=2"), Page::Login(2));
        assert_eq!(route(&Method::POST, "/wp-login.php", "v=3"), Page::LetIn);
        // ein Bot ohne Zählung beginnt beim ersten Versuch
        assert_eq!(route(&Method::POST, "/wp-login.php", ""), Page::Login(1));
    }

    #[test]
    fn maze_ends_in_the_throne_room() {
        assert_eq!(route(&Method::GET, "/intern-portal/tresor", ""), Page::Maze(1));
        assert_eq!(route(&Method::GET, "/intern-portal/tresor/10-links", ""), Page::Maze(10));
        assert_eq!(route(&Method::GET, "/intern-portal/tresor/11-rechts", ""), Page::Throne);
        assert_eq!(route(&Method::GET, "/intern-portal/tresor/<b>", ""), Page::Login(0));
    }

    #[test]
    fn treasure_map_is_its_own_alarm() {
        assert_eq!(milestone(&Page::Login(0), SECRET).unwrap().0, "schatzkarte");
        assert_eq!(milestone(&Page::Login(0), "/wp-login.php").unwrap().0, "tor");
        assert_eq!(milestone(&Page::LetIn, SECRET).unwrap().0, "drin");
    }

    #[test]
    fn language_follows_browser_and_override() {
        assert_eq!(Lang::pick("", "de-AT,de;q=0.9"), Lang::De);
        assert_eq!(Lang::pick("", "en-US"), Lang::En);
        assert_eq!(Lang::pick("", ""), Lang::En);
        assert_eq!(Lang::pick("lang=de", "en-US"), Lang::De);
    }

    async fn text(res: Response) -> String {
        String::from_utf8(axum::body::to_bytes(res.into_body(), 100_000).await.unwrap().to_vec()).unwrap()
    }

    #[tokio::test]
    async fn form_fields_never_leave_the_browser() {
        let page = text(render(&Page::Login(0), "/phpmyadmin/index.php?x=<script>", Lang::En)).await;
        assert!(page.contains("type=\"password\""));
        assert!(!page.contains("name=\"user") && !page.contains("name=\"pass") && !page.contains("<input name"));
        assert!(page.contains("action=\"/phpmyadmin?v=1"));
        assert!(!page.contains("<script"));
    }

    #[test]
    fn only_a_few_downloads_drip_at_once() {
        let held: Vec<_> = (0..MAX_DRIPS).map(|_| Slot::take().unwrap()).collect();
        assert!(Slot::take().is_none());
        drop(held);
        assert!(Slot::take().is_some());
    }

    #[test]
    fn clicking_faster_than_a_human_trips_the_gate() {
        for _ in 0..MAX_REQUESTS_PER_HOUR { assert!(!too_fast("203.0.113.9")); }
        assert!(too_fast("203.0.113.9"));
    }
}
