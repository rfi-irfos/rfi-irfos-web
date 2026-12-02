// Demo instance "Put it to the test" (rfi-soc, DEMO_INSTANCE=1): /start opens a fresh visitor tenant with sample data.
export const DEMO_START_URL = 'https://demo.rfi-irfos.com/start'
// Public connector "RFI-IRFOS Managed SOC" (Simeon 28.11.2026): works without an account, sign-in opens the portal tools.
export const CONNECTOR_URL = 'https://mcp.rfi-irfos.com/api/mcp'

// The demo's X leads back to the place the visitor started from (Simeon 28.11. and 02.12.2026). The place is added on click,
// so the prerendered HTML stays the same for every visitor and the link still works without script. A link inside the
// login window carries data-demo-reopen: the X then lands on the same page with the window open again, because the
// window has no address of its own.
export function addDemoFrom(event: { currentTarget: HTMLAnchorElement }) {
  const link = event.currentTarget
  const reopen = link.dataset.demoReopen
  const url = new URL(link.href)
  url.searchParams.set('from', window.location.pathname + (reopen ? `?login=${reopen}` : ''))
  link.href = url.toString()
}
