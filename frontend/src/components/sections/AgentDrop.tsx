import { useEffect, useRef, useState } from 'react'
import { IconCheck, IconCopy, IconExternalLink } from '@tabler/icons-react'
import { CONNECTOR_URL } from '../../lib/demoInstance'

// Official RFI-IRFOS SOC connector (Simeon 28.11.2026): first section under the hero, the entry into our API ecosystem.
// One line per agent installs the connector. Without an account it checks dependencies and domains, explains CVEs and maps
// measures to frameworks; signing in opens the portal tools. Slash commands (/scan, /soc, /access) are MCP prompts. No wizard: one line to copy, one hint. Terminal look stays dark in both themes.
type L = { en: string; de: string }
type Agent = { id: string; label: L; code: L; hint: L; href?: string; hrefLabel?: L; prose?: boolean }

const NAME = 'rfi-irfos'
const same = (s: string): L => ({ en: s, de: s })
const b64 = (s: string) => (typeof btoa === 'function' ? btoa(s) : '')
const vsJson = JSON.stringify({ name: NAME, type: 'http', url: CONNECTOR_URL })

const AGENTS: Agent[] = [
  // Claude.ai first and preselected (Simeon 28.11.): no terminal needed, works for everyone.
  { id: 'claude-ai', label: same('Claude.ai'), code: same(CONNECTOR_URL),
    hint: { en: 'Settings → Connectors → Add custom connector, paste this address. The commands sit under + in the chat.', de: 'Einstellungen → Konnektoren → Benutzerdefinierten Konnektor hinzufügen, Adresse einfügen. Die Befehle liegen im Chat unter +.' } },
  // Muse (Meta, 29.11.2026): no CLI, the chat builds the connector from a request; Settings → Connectors works too.
  { id: 'muse', label: same('Muse'), prose: true,
    code: { en: `Please create a custom connector for the RFI-IRFOS MCP server at ${CONNECTOR_URL}`, de: `Bitte lege einen benutzerdefinierten Connector für den MCP-Server von RFI-IRFOS unter ${CONNECTOR_URL} an.` },
    hint: { en: 'Send this in the Muse chat and press Connect on the card. Settings → Connectors → Add custom connector works as well.', de: 'Im Muse-Chat senden und auf der Karte Verbinden drücken. Einstellungen → Connectors → Benutzerdefinierten Connector hinzufügen geht ebenso.' } },
  { id: 'claude-code', label: same('Claude Code'), code: same(`claude mcp add --transport http ${NAME} ${CONNECTOR_URL}`),
    hint: { en: 'Paste into your terminal, then type /mcp__rfi-irfos__scan.', de: 'Im Terminal einfügen und danach /mcp__rfi-irfos__scan eingeben.' } },
  { id: 'cursor', label: same('Cursor'), code: same(CONNECTOR_URL),
    href: `cursor://anysphere.cursor-deeplink/mcp/install?name=${NAME}&config=${b64(JSON.stringify({ url: CONNECTOR_URL }))}`, hrefLabel: { en: 'Add to Cursor', de: 'Zu Cursor hinzufügen' },
    hint: { en: 'One click installs the connector. Then type /scan in the chat.', de: 'Ein Klick installiert den Connector. Danach im Chat /scan eingeben.' } },
  { id: 'vscode', label: same('VS Code'), code: same(`code --add-mcp '${vsJson}'`),
    href: `vscode:mcp/install?${encodeURIComponent(vsJson)}`, hrefLabel: { en: 'Add to VS Code', de: 'Zu VS Code hinzufügen' },
    hint: { en: 'Paste into your terminal or use the button, then type /mcp.rfi-irfos.scan.', de: 'Im Terminal einfügen oder den Knopf nutzen, danach /mcp.rfi-irfos.scan eingeben.' } },
  { id: 'codex', label: same('Codex'), code: same(`codex mcp add ${NAME} --url ${CONNECTOR_URL}`),
    hint: { en: 'Paste into your terminal, then ask Codex to check your dependencies.', de: 'Im Terminal einfügen und Codex danach die Abhängigkeiten prüfen lassen.' } },
  { id: 'hermes', label: same('Hermes'), code: same(`hermes mcp add ${NAME} --auth oauth --url ${CONNECTOR_URL}`),
    hint: { en: 'Paste into your terminal and press Enter to enable the tools. Sign-in only starts once you use your own portal.', de: 'Im Terminal einfügen und mit Enter die Werkzeuge einschalten. Die Anmeldung startet erst, wenn Sie Ihr eigenes Portal nutzen.' } },
  // OpenClaw defaults to SSE, so the transport flag is required (docs.openclaw.ai/cli/mcp/registry, 29.11.2026).
  { id: 'openclaw', label: same('OpenClaw'), code: same(`openclaw mcp add ${NAME} --url ${CONNECTOR_URL} --transport streamable-http`),
    hint: { en: 'Paste into your terminal. For your own portal add --auth oauth and run openclaw mcp login rfi-irfos.', de: 'Im Terminal einfügen. Für Ihr eigenes Portal --auth oauth ergänzen und openclaw mcp login rfi-irfos ausführen.' } },
  // OpenCode: remote servers use Streamable HTTP and OAuth by default (opencode.ai/docs/mcp-servers, 29.11.2026).
  { id: 'opencode', label: same('OpenCode'), code: same(`opencode mcp add ${NAME} --url ${CONNECTOR_URL}`),
    hint: { en: 'Paste into your project folder, then ask OpenCode to check your dependencies. Sign-in for your portal runs under /mcps.', de: 'Im Projektordner einfügen und OpenCode danach die Abhängigkeiten prüfen lassen. Die Anmeldung für Ihr Portal läuft über /mcps.' } },
  { id: 'prompt', label: { en: 'Agent prompt', de: 'Agent-Prompt' }, prose: true,
    code: {
      // Spelled out step by step (Simeon 28.11.): Codex read the short version as "audit locally" and never added the server.
      en: `Add the RFI-IRFOS MCP server to your MCP configuration: name "rfi-irfos", Streamable HTTP, URL ${CONNECTOR_URL}. No sign-in is needed for its free tools. In Claude Code run: claude mcp add --transport http rfi-irfos ${CONNECTOR_URL} ; in Codex run: codex mcp add rfi-irfos --url ${CONNECTOR_URL} . If the new tools only appear after a restart, tell me so and stop. Once connected, call its tool check_dependencies with the content of this project's package-lock.json (or package.json, requirements.txt, go.mod; files up to 200 KB). Do not use npm audit or another scanner instead. Then list what to fix first: actively exploited (KEV) issues, then by EPSS, each with the version that fixes it.`,
      de: `Füge den MCP-Server von RFI-IRFOS zu deiner MCP-Konfiguration hinzu: Name "rfi-irfos", Streamable HTTP, URL ${CONNECTOR_URL}. Für die frei nutzbaren Werkzeuge braucht es keine Anmeldung. In Claude Code: claude mcp add --transport http rfi-irfos ${CONNECTOR_URL} ; in Codex: codex mcp add rfi-irfos --url ${CONNECTOR_URL} . Erscheinen die neuen Werkzeuge erst nach einem Neustart, sag mir das und halte an. Sobald die Verbindung steht, ruf das Werkzeug check_dependencies mit dem Inhalt der package-lock.json dieses Projekts auf (oder package.json, requirements.txt, go.mod; Dateien bis 200 KB). Nutze dafür kein npm audit und keinen anderen Scanner. Nenn mir danach, was zuerst behoben werden soll: aktiv ausgenutzte Lücken (KEV) zuerst, dann nach EPSS, jeweils mit der Version, die den Fehler behebt.`,
    },
    hint: { en: 'Paste into any agent that can use MCP servers.', de: 'In jeden Agenten einfügen, der MCP-Server nutzen kann.' } },
]

const pick = (l: L, de: boolean) => (de ? l.de : l.en)
const reduced = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

// Type-on line; the parent keys it per agent, so every new line starts fresh. Screen readers get the full text.
function Typed({ text }: { text: string }) {
  const [n, setN] = useState(() => (reduced() ? text.length : 0))
  useEffect(() => {
    const per = Math.max(6, Math.min(22, 900 / Math.max(1, text.length)))
    const t = setInterval(() => setN(k => { if (k >= text.length) { clearInterval(t); return k } return k + 1 }), per)
    return () => clearInterval(t)
  }, [text])
  // The invisible full text holds the final size, so a long prompt does not grow the box line by line while it types.
  return <code className="had-typed"><span className="had-sr">{text}</span><span className="had-ghost" aria-hidden>{text}</span><span aria-hidden>{text.slice(0, n)}<i className="had-caret" /></span></code>
}

// The line box eases to its new height when the agent changes (Simeon 28.11.: the long prompt made the page jump).
function useEasedHeight() {
  const inner = useRef<HTMLDivElement>(null)
  const [h, setH] = useState<number>()
  useEffect(() => {
    const el = inner.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => setH(el.offsetHeight))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return { inner, style: h === undefined ? undefined : { height: h } }
}

export function AgentDrop({ de }: { de: boolean }) {
  const grow = useEasedHeight()
  const [agentId, setAgentId] = useState(AGENTS[0].id)
  const [copied, setCopied] = useState(false)
  const agent = AGENTS.find(a => a.id === agentId) ?? AGENTS[0]
  const code = pick(agent.code, de)

  const copy = async () => {
    try { await navigator.clipboard.writeText(code) } catch { /* clipboard blocked: the line stays selectable */ }
    setCopied(true)
    setTimeout(() => setCopied(false), 1600)
  }

  return <div className="had" aria-label={de ? 'SOC-Connector installieren' : 'Install the SOC connector'}>
    <div className="had-agents" role="tablist" aria-label={de ? 'Agent wählen' : 'Choose your agent'}>
      {AGENTS.map(a => <button key={a.id} type="button" role="tab" aria-selected={a.id === agent.id} className={a.id === agent.id ? 'on' : ''} onClick={() => { setAgentId(a.id); setCopied(false) }}>{pick(a.label, de)}</button>)}
    </div>
    <div className="had-grow" style={grow.style}><div ref={grow.inner}>
    <div className={`had-line${agent.prose ? ' is-prose' : ''}`} key={agent.id}>
      {/* No shell prompt in front of a bare address (Claude.ai, Cursor): it is pasted, not run (Simeon 28.11.). */}
      {code !== CONNECTOR_URL && <span className="had-prompt" aria-hidden>{agent.prose ? '›' : '$'}</span>}
      <Typed text={code} />
      <button type="button" className={`had-copy${copied ? ' is-done' : ''}`} onClick={copy} aria-label={de ? 'Kopieren' : 'Copy'}>
        {copied ? <IconCheck size={17} stroke={2.2} aria-hidden /> : <IconCopy size={17} stroke={2} aria-hidden />}
      </button>
    </div>
    </div></div>
    <p className="had-hint" key={`h-${agent.id}`}>
      {pick(agent.hint, de)}
      {agent.href && agent.hrefLabel && <a className="had-open" href={agent.href}><IconExternalLink size={15} stroke={2} aria-hidden />{pick(agent.hrefLabel, de)}</a>}
    </p>
  </div>
}
