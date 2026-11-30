import type { Locale } from '../hooks/useLocale'

// Routes with a real /de/ twin. Keep in sync with prerender.mjs's and
// check-dist-seo.mjs's LOCALIZED_ROUTES. Reports (/evidence/<slug>/), /team and
// /research stay EN-only, so they are left out on purpose.
export const DE_ROUTES = new Set([
  '/',
  '/world-model', '/world-model/film', '/squad', '/squad/film', '/evidence', '/data-solutions', '/access',
  '/services', '/services/monitoring', '/services/testing', '/services/code-and-apps', '/services/ai-security', '/services/compliance', '/services/fix-and-harden',
  '/impressum', '/datenschutz', '/agb', '/security', '/standards', '/methodology', '/transparency', '/faq',
  '/app-security-audit', '/gdpr-app-audit', '/nis2-software-vendors', '/app-tracker-sdk-check', '/ai-app-privacy-audit', '/managed-soc', '/compliance-automation', '/domain-security-test', '/penetration-testing', '/api-security-testing', '/cloud-security-assessment', '/secure-code-review', '/vulnerability-remediation', '/it-security-graz', '/nis2-consulting', '/ai-llm-security-testing', '/security-architecture-review', '/threat-intelligence', '/vendor-risk-management', '/vanta-remediation',
])

// 2026-10-31 (Lighthouse round 15): the German pages linked 13-14 times per page
// to the English twins (nav, mega menu, footer, in-section CTAs), so the German
// link graph fed the EN pages and /de/ stayed "crawled, not indexed". Only the
// rendered href gets the prefix; click handlers keep passing the EN path, since
// navigateTo() and App.tsx's routing both work on the prefix-free slug.
/** True when this EN path has a real /de/ twin page. */
export function hasDeTwin(pathname: string): boolean {
  return DE_ROUTES.has(pathname.replace(/\/$/, '') || '/')
}

export function localeHref(href: string, locale: Locale): string {
  if (locale !== 'de' || !href.startsWith('/') || href.startsWith('//') || href.startsWith('/de/')) return href
  const [path, hash] = href.split('#')
  const base = path.replace(/\/$/, '') || '/'
  if (!DE_ROUTES.has(base)) return href
  const out = base === '/' ? '/de/' : `/de${base}/`
  return hash !== undefined ? `${out}#${hash}` : out
}

/**
 * Real URL of the current page in the other language, for the language switcher's <a href>
 * (crawlers follow it, so the whole /de/ tree is reachable from /). Without a /de twin the
 * link falls back to the EN path. Same-page switching in the browser stays animated: the
 * click handler calls setLocale() and cancels the navigation.
 */
export function altLocaleHref(pathname: string, target: Locale): string {
  const enPath = pathname.replace(/^\/de(?=\/|$)/, '') || '/'
  const clean = enPath === '/' ? '/' : enPath.replace(/\/?$/, '/')
  if (target === 'en') return clean
  return hasDeTwin(clean) ? (clean === '/' ? '/de/' : `/de${clean}`) : clean
}

/** Click handler for a language-switch link: plain left click switches in place (animated), modified clicks open the link. */
export function localeLinkClick(e: React.MouseEvent<HTMLAnchorElement>, go: () => void) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  e.preventDefault()
  go()
}
