// Demo instance "Put it to the test" (rfi-soc, DEMO_INSTANCE=1): /start opens a fresh visitor tenant with sample data.
export const DEMO_START_URL = 'https://demo.rfi-irfos.com/start'
// Public connector "RFI-IRFOS Managed SOC" (Simeon 28.11.2026): works without an account, sign-in opens the portal tools.
export const CONNECTOR_URL = 'https://mcp.rfi-irfos.com/api/mcp'

// The demo's X leads back to the page the visitor started from (Simeon 28.11.2026). The page is added on click, so the
// prerendered HTML stays the same for every visitor and the link still works without script.
export function addDemoFrom(event: { currentTarget: HTMLAnchorElement }) {
  const url = new URL(event.currentTarget.href)
  url.searchParams.set('from', window.location.pathname)
  event.currentTarget.href = url.toString()
}
