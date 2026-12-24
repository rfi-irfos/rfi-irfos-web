// First page of the visit, kept in memory only (24.12.2026).
//
// Search Console tells us which query opened which page, but not what that visit did next. The funnel
// beacons (lead_submitted, free_check_submitted, offer_attempt ...) only carried the path of the page
// where the button sits, so a Quick Check could not be tied to the page Google had opened. This module
// remembers the pathname at the moment the document loaded and beacon() sends it along as `landing`.
//
// Same rules as lib/adClick.ts: a plain module variable, no cookie, no localStorage, no sessionStorage,
// no identifier. The value is a site path, the same kind of data the `path` column already holds.
//
// Limits, deliberately not worked around: a visit that continues through a full page load, a new
// window or a reload starts a new document, so its landing is the page it loaded on and the browser's
// referrer is then our own site. Those events count as "internal entry" in the reports, not as search.
// The search query itself never reaches this site (the referrer from Google carries no query), it stays
// an aggregate measure in Search Console.

let landing = ''

export function installEntryTouch() {
  if (typeof location === 'undefined') return
  landing = location.pathname
}

/** `{ landing }` for the beacon body, or nothing when the module was never installed. */
export function entryTouch(): Record<string, string> {
  return landing ? { landing } : {}
}
