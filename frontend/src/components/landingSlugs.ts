// Slug list only, kept apart from landingPages.ts (the ~25 KB of page copy) so App.tsx can
// route on it from the entry bundle without dragging the copy in; the copy loads with the
// lazy LegalPage chunk (2026-10-31).
export const LANDING_SLUGS = ['app-security-audit', 'gdpr-app-audit', 'nis2-software-vendors', 'app-tracker-sdk-check', 'ai-app-privacy-audit', 'managed-soc', 'compliance-automation', 'domain-security-test', 'penetration-testing', 'api-security-testing', 'cloud-security-assessment', 'secure-code-review', 'vulnerability-remediation', 'it-security-graz', 'nis2-consulting', 'ai-llm-security-testing', 'security-architecture-review', 'threat-intelligence', 'vendor-risk-management', 'vanta-remediation'] as const
export type LandingSlug = typeof LANDING_SLUGS[number]
