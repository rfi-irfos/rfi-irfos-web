//! Local operator login. The public site has no accounts: a session exists only under
//! `DEV_MODE=true`, which the Quick Check pipeline (`free-check`) uses to list and approve review
//! requests on a throwaway backend. Without it these routes answer 404 / 401.

use axum::{
    extract::State,
    http::StatusCode,
    response::{IntoResponse, Response},
};
use axum_extra::extract::cookie::{Cookie, CookieJar, SameSite};
use uuid::Uuid;

use crate::AppState;

const SESSION_COOKIE: &str = "rfi_session";

pub fn has_session(jar: &CookieJar, state: &AppState) -> bool {
    jar.get(SESSION_COOKIE)
        .is_some_and(|c| state.sessions.read().unwrap_or_else(|e| e.into_inner()).contains(c.value()))
}

/// GET /auth/google. The path keeps its old name because `free-check` calls it.
pub async fn dev_login(State(state): State<AppState>, jar: CookieJar) -> Response {
    if !state.dev_mode {
        return StatusCode::NOT_FOUND.into_response();
    }
    let token = Uuid::new_v4().to_string();
    state.sessions.write().unwrap_or_else(|e| e.into_inner()).insert(token.clone());
    let cookie = Cookie::build((SESSION_COOKIE, token))
        .path("/")
        .http_only(true)
        .same_site(SameSite::Lax)
        .build();
    (jar.add(cookie), StatusCode::NO_CONTENT).into_response()
}
