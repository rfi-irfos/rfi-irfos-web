// Every public page path of the site, once. App.tsx, LegalPage, localeHref, prerender.mjs and the
// build gates all read this file, so a page is added or removed here and nowhere else (its content,
// public/sitemap.xml and public/llms.txt aside). Plain JS: Node scripts and the app both import it.
// Keep it small, it is part of the entry bundle.

/** Standalone pages rendered by LegalPage. */
export const LEGAL_SLUGS = ['impressum', 'datenschutz', 'agb', 'security', 'standards', 'team', 'methodology', 'faq']

/** Views of PublicSite with a real URL. datasets, track-record and pricing are legacy aliases that stay reachable. */
export const SECTION_SLUGS = ['services', 'world-model', 'squad', 'evidence', 'data-solutions', 'datasets', 'access', 'submit', 'research', 'track-record', 'pricing']

/** Services hub areas below /services/. */
const SERVICE_AREAS = ['monitoring', 'testing', 'code-and-apps', 'ai-security', 'compliance', 'fix-and-harden']

/** Search landing pages, copy in components/landingPages.ts. */
export const LANDING_SLUGS = /** @type {const} */ (['app-security-audit', 'gdpr-app-audit', 'nis2-software-vendors', 'app-tracker-sdk-check', 'ai-app-privacy-audit', 'managed-soc', 'compliance-automation', 'domain-security-test', 'penetration-testing', 'api-security-testing', 'cloud-security-assessment', 'secure-code-review', 'vulnerability-remediation', 'it-security-graz', 'nis2-consulting', 'ai-llm-security-testing', 'security-architecture-review', 'threat-intelligence', 'vendor-risk-management', 'vanta-remediation', 'compare', 'onboarding'])
export const LANDING_ROUTES = LANDING_SLUGS.map(s => `/${s}`)

/** Routes that render the same page as another one and canonicalize to it. */
export const CANONICAL_ALIAS = {
  '/track-record': '/evidence',
  '/pricing': '/access',
  '/datasets': '/data-solutions',
  '/submit': '/',
}

/** Everything that gets a prerendered page (reports and research documents are discovered at build time). */
export const ROUTES = [
  '/',
  ...SECTION_SLUGS.map(s => `/${s}`),
  ...SERVICE_AREAS.map(a => `/services/${a}`),
  ...LEGAL_SLUGS.map(s => `/${s}`),
  ...LANDING_ROUTES,
]

/** No German version: aliases, /submit, /research and /team (LegalPage has no German copy for it). */
export const EN_ONLY_ROUTES = ['/research', '/datasets', '/submit', '/track-record', '/pricing', '/team']

/** Routes with a prerendered /de/ twin. A new page is bilingual unless listed above. */
export const LOCALIZED_ROUTES = ROUTES.filter(r => !EN_ONLY_ROUTES.includes(r))

/** Paths whose links carry the /de prefix: the twins plus the two film views. */
export const DE_ROUTES = new Set([...LOCALIZED_ROUTES, '/world-model/film', '/squad/film'])
