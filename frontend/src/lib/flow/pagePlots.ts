import type { PlotName } from './plots'

// The drawing of each service in the tiles of the area pages. Every service has its own, none may appear twice (Simeon 29.12.2026).
export const PAGE_PLOTS: Record<string, PlotName> = {
  'managed-soc': 'watch', 'threat-intelligence': 'radar', 'it-security-graz': 'fix', 'penetration-testing': 'breach', 'api-security-testing': 'net', 'cloud-security-assessment': 'matrix', 'domain-security-test': 'dns',
  'secure-code-review': 'code', 'app-security-audit': 'phone', 'app-tracker-sdk-check': 'beacon', 'gdpr-app-audit': 'flows', 'ai-llm-security-testing': 'neuro', 'ai-app-privacy-audit': 'mask', 'nis2-consulting': 'check',
  'nis2-software-vendors': 'cube', 'compliance-automation': 'evidence', 'vendor-risk-management': 'supply', 'vulnerability-remediation': 'burn', 'security-architecture-review': 'zones',
}
