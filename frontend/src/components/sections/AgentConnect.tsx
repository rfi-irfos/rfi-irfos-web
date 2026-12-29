import { useLocale } from '../../hooks/useLocale'
import { AgentDrop } from './AgentDrop'
import { ClearanceStage } from './ScrollFx'
import { useMobile } from './shared'
import { useRails } from '../../hooks/useRails'

// First section under the hero (Simeon 28.11.2026): "Agent-Native by Design" means the visitor's agent speaks our
// dialect. One copyable line is the lowest entry point we have, ahead of the Free Check. Every point below is a
// capability of the live MCP server (15 tools, write scope only after explicit consent, audit log like the portal).
const COPY = {
  en: {
    h: 'Give your agents security clearance',
    sub: 'Agent-native means your agents speak our language. One line connects our MCP connector to Claude, Muse, Cursor, Codex or any other agent that speaks MCP. No lengthy setup, instantly ready to use, and access stays free forever.',
  },
  de: {
    h: 'Geben Sie Ihren Agenten die Sicherheitsfreigabe',
    sub: 'Agent-nativ bedeutet, dass Ihre Agenten unsere Sprache sprechen. Eine Zeile verbindet unseren MCP-Connector mit Claude, Muse, Cursor, Codex oder jedem anderen Agenten, der MCP spricht. Ohne lange Einrichtung, sofort einsatzbereit, und der Zugang bleibt für immer kostenlos.',
  },
}

// Title and description centred above the copy widget (Simeon 28.11.2026: no
// checkmark list, the widget's own hints already say what the connector does).
function AgentConnectInner({ de, id }: { de: boolean; id: string }) {
  const c = COPY[de ? 'de' : 'en']
  return <div className="agc-inner">
    <div className="agc-copy">
      <h2 id={id}>{c.h}</h2>
      <p className="agc-sub">{c.sub}</p>
    </div>
    <AgentDrop de={de} />
  </div>
}

export function AgentConnectSection() {
  const { locale } = useLocale()
  const rails = useRails(useMobile(900))
  const c = COPY[locale === 'de' ? 'de' : 'en']
  if (rails) return <section id="agent-connect" className="agc agc--stage" aria-labelledby="agc-title"><ClearanceStage id="agc-title" title={c.h} text={c.sub}><AgentDrop de={locale === 'de'} /></ClearanceStage></section>
  return <section id="agent-connect" className="agc" aria-labelledby="agc-title"><AgentConnectInner de={locale === 'de'} id="agc-title" /></section>
}

