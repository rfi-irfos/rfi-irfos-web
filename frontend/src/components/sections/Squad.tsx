// "The Squad" / "Kader" page (`#squad`, nav slot between World Model and Data
// Solutions). Showcases the 8 DINGIR agents as a product, not a "meet the team"
// page: each agent gets its own mission, monitors/detects/output, and its own
// "Put this agent to work" entry point. All 8 are badged "In production" uniformly
// (Simeon 02.11.: the agents are production-ready and deployable, no early-access framing).
//
// Deliberately does NOT duplicate World Model's real corpus numbers (would drift
// out of sync across two pages) and does NOT show a "recent signals" feed with
// fictional company names (the original mockup's placeholder data).
import { useState, type CSSProperties, type FormEvent } from 'react'
import { motion } from 'framer-motion'
import {
  IconTrendingUp, IconCoin, IconGitCompare, IconCircleCheck, IconSearch, IconShieldLock, IconMessageCircle,
  IconDatabase, IconPlug, IconTerminal2, IconRobot, IconWorld,
  IconSend, IconCpu,
} from '@tabler/icons-react'
import { useLocale } from '../../hooks/useLocale'
import { useRails } from '../../hooks/useRails'
import { AskStage } from './ScrollFx'
import { AgentConnectSection } from './AgentConnect'
import { AgentMap, RouteMap } from './SquadMaps'
import { localeHref } from '../../lib/localeHref'
import { Reveal, useMobile, beacon, FilmPanel, linkPhrase } from './shared'
import { SQUAD_AGENTS, agentByKey, type AgentKey } from '../../content/squadAgents'
import { adClickId } from '../../lib/adClick'
// Stable URL (Lighthouse R88): the watch page /squad/film/ and the VideoObject need a
// contentUrl that survives rebuilds, so the film lives in public/media/, not hashed /assets/.
// ?v= busts browser caches that hold a mixed old/new range of this file (Format error, 17.11.2026): bump it whenever the film is re-encoded.
const squadHeroWorkflow = '/media/the-squad-film.mp4?v=20261117'

const NEED_TO_KNOW_ICONS = [IconTrendingUp, IconCoin, IconGitCompare, IconCircleCheck, IconSearch, IconShieldLock]

// Icons are locale-independent (module-level, matches the SQUAD_AGENTS convention
// in content/squadAgents.ts) - one icon per step, keyed by a stable id so content/
// en.ts+de.ts only carry title/body text, never JSX.
const HIC_STEP_ICONS: Record<string, typeof IconDatabase> = {
  data: IconDatabase, mcp: IconPlug, cli: IconTerminal2, hub: IconCpu,
  process: IconRobot, crosscheck: IconWorld, deliver: IconSend, act: IconCircleCheck,
}

type SquadForm = { email: string; botcheck: string; interest: AgentKey[] }
type FormState = 'idle' | 'sending' | 'ok' | 'err'

export function SquadSection() {
  const [selectedKey, setSelectedKey] = useState<AgentKey>(OVERVIEW_ORDER[0].key)
  const [form, setForm] = useState<SquadForm>({ email: '', botcheck: '', interest: [] })
  const [formState, setFormState] = useState<FormState>('idle')

  function requestAccess(agentKeys: AgentKey[]) {
    setForm(f => ({ ...f, interest: agentKeys }))
    beacon('squad_request_access_click', { agents: agentKeys.join(',') || 'general' })
    requestAnimationFrame(() => {
      document.getElementById('squad-request-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      document.getElementById('squad-request-email')?.focus()
    })
  }

  return (
    <>
      <SquadHero onRequestAccess={() => requestAccess([])} />
      <SquadOverview selectedKey={selectedKey} setSelectedKey={setSelectedKey} onRequestAccess={requestAccess} />
      <HowItConnects />
      <AgentConnectSection />
      <SquadNeedToKnow onRequestAccess={requestAccess} />
      <SquadRequestForm form={form} setForm={setForm} formState={formState} setFormState={setFormState} />
    </>
  )
}

// Anzeigereihenfolge im Agenten-Überblick (31.10., Simeon: "NYX ganz oben, dann LYNX, dann die andern"):
// NYX trägt das Flagship (Sicherheit), LYNX die Sichtbarkeit. SQUAD_AGENTS selbst bleibt unverändert,
// der Netzgraph positioniert über hubRing/hubSide nach dieser Liste.
const OVERVIEW_ORDER = [
  ...(['nyx', 'lynx'] as AgentKey[]).map(agentByKey),
  ...SQUAD_AGENTS.filter(a => a.key !== 'nyx' && a.key !== 'lynx'),
]

function SquadHero({ onRequestAccess }: { onRequestAccess: () => void }) {
  const { t, locale } = useLocale()
  const s = t.squad
  return (
    <section className="sq-hero wm-section">
      <div className="wm-wrap sq-hero-grid">
        <Reveal>
          <h1 className="sq-heading">{s.heroHeading}</h1>
          {/* The subheading opens the intro as its first sentence (2026-10-26, Simeon)
              instead of standing alone as a bold line above it. */}
          <p className="sq-intro">{linkPhrase(s.intro, locale === 'de' ? 'Evidenzprüfung, Delivery-Checks' : 'evidence verification, delivery checks', localeHref('/evidence/', locale))}</p>
          <div className="sq-hero-ctas">
            <a href={localeHref('/world-model/', locale)} className="wm-btn-secondary"><IconWorld size={18} stroke={2} aria-hidden />{s.worldModelLinkLabel}</a>
            {/* Was a plain text link above the buttons + a separate "Watch an
                agent run" ghost button below them (live feedback 2026-09-13:
                inconsistent with World Model's own hero, which pairs one
                primary and one secondary button side by side - "Explore" +
                "Request API access"). Reuses that same two-button shape here:
                this real link-as-button replaces both. */}
            <button type="button" className="wm-btn-primary" onClick={onRequestAccess}><IconMessageCircle size={18} stroke={2} aria-hidden />{s.primaryCta}</button>
          </div>
        </Reveal>
        <Reveal>
          {/* Swapped from a static screenshot to a real screencast of the agent
              workflow builder in motion (Simeon, 2026-09-13) - autoplay/muted/
              loop/playsInline is required for iOS Safari to autoplay at all;
              no controls, this is a hero backdrop, not a media player.
              2026-10-24: replaced by the 45s Agent OS 3D film (16:9, 1280x720, no audio
              track - it plays muted anyway). 2026-10-26: the frame is 16:9 now too,
              the film fits uncropped, and a click opens it fullscreen (FilmPanel). */}
          <FilmPanel src={squadHeroWorkflow} className="sq-hub-panel" watchHref="/squad/film/" video={locale === 'de'
            ? { name: 'The Squad von RFI-IRFOS: vom Auftrag zum Ergebnis', description: 'Produktfilm: Die Agenten von The Squad in einer Oberfläche, Schritt für Schritt vom Auftrag zu einem nutzbaren Ergebnis.', thumbnail: '/media/the-squad-film.jpg', uploadDate: '2026-10-24', duration: 'PT45S' }
            : { name: 'The Squad by RFI-IRFOS: from task to result', description: 'Product film: the agents of The Squad in one interface, every step from a task to something you can use.', thumbnail: '/media/the-squad-film.jpg', uploadDate: '2026-10-24', duration: 'PT45S' }} />
        </Reveal>
      </div>
    </section>
  )
}

// So viele Punkte je Spalte stehen gleich da (Simeon 30.12.2026: "nicht mit so viel Text"), der Rest klappt auf.
const SHORT = 3

function SquadOverview({ selectedKey, setSelectedKey, onRequestAccess }: {
  selectedKey: AgentKey
  setSelectedKey: (k: AgentKey) => void
  onRequestAccess: (keys: AgentKey[]) => void
}) {
  const { t } = useLocale()
  const s = t.squad
  const [all, setAll] = useState(false)
  const content = s.agents[selectedKey]

  return (
    <section id="squad-overview" className="sq-overview wm-section">
      <div className="wm-wrap sqm-agents">
        <Reveal>
          <h2>{s.overview.heading}</h2>
          <AgentMap agents={OVERVIEW_ORDER} selected={selectedKey} onSelect={setSelectedKey} label={s.overview.heading} />
        </Reveal>
        <div className="sqm-detail" aria-live="polite">
          {/* Keyed fade WITHOUT AnimatePresence: mode="wait" never got its exit callback here
              and froze the sheet on the first agent. Keying lets React swap the subtree at once. */}
          <motion.div key={selectedKey} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: 'easeOut' }}>
            <h3>{agentByKey(selectedKey).name}</h3>
            <p className="sqm-job">{content.jobTitle}</p>
            <p className="sqm-desc">{content.description}</p>
            <div className="sqm-cols">
              {(['monitors', 'detects', 'output'] as const).map(col => (
                <div key={col}>
                  <h4>{s.overview.columns[col]}</h4>
                  <ul>{content[col].map((item, i) => <li key={item} hidden={!all && i >= SHORT}>{item}</li>)}</ul>
                </div>
              ))}
            </div>
          </motion.div>
          <div className="sqm-actions">
            <button type="button" className="wm-btn-primary" onClick={() => onRequestAccess([selectedKey])}>
              <IconMessageCircle size={18} stroke={2} aria-hidden />{s.primaryCta}
            </button>
            <button type="button" className="sqm-more" aria-expanded={all} onClick={() => setAll(v => !v)}>{all ? s.overview.less : s.overview.more}</button>
          </div>
          <ul className="sqm-badges">{s.trustBadges.map(badge => <li key={badge}>{badge}</li>)}</ul>
        </div>
      </div>
    </section>
  )
}

// Agent OS sits right next to "Your systems", every station carries its full text, nothing opens on click
// (Simeon 14.10.2026). Slanted lines instead of right angles since the map of 30.12.2026.
function HowItConnects() {
  const { t } = useLocale()
  const s = t.squad.howItConnects
  return (
    <section id="sq-connects" className="sq-connects wm-section">
      <div className="wm-wrap sqm-stage">
        <div className="sqm-head"><Reveal><h2>{s.heading}</h2><p>{s.sub}</p></Reveal></div>
        <RouteMap steps={s.zones.flatMap(z => z.steps)} icons={HIC_STEP_ICONS} feedback={s.feedbackLabel} label={s.heading} />
      </div>
    </section>
  )
}

function SquadNeedToKnow({ onRequestAccess }: { onRequestAccess: (keys: AgentKey[]) => void }) {
  const { t } = useLocale()
  const s = t.squad
  const rails = useRails(useMobile(900))
  if (rails) return (
    <section id="sq-need-to-know" className="sq-need-to-know wm-section">
      <AskStage title={s.needToKnow.heading} items={s.needToKnow.cards.map((card, i) => {
        const Icon = NEED_TO_KNOW_ICONS[i % NEED_TO_KNOW_ICONS.length], tags = card.tags as AgentKey[]
        return { title: card.question, text: card.body, icon: <Icon stroke={1.6} aria-hidden />, foot: (
          <div className="irf-ask__foot">
            {tags.map(agentByKey).map(a => <span key={a.key} className="irf-ask__agent"><a.icon size={18} stroke={1.6} color={a.color} aria-hidden />{a.name}</span>)}
            <button type="button" className="sq-link-btn" onClick={() => onRequestAccess(tags)}>{s.needToKnow.requestAccess}</button>
          </div>
        ) }
      })} />
    </section>
  )
  return (
    <section id="sq-need-to-know" className="sq-need-to-know wm-section">
      <div className="wm-wrap">
        <Reveal><div className="wm-section-head"><h2>{s.needToKnow.heading}</h2><p>{s.needToKnow.sub}</p></div></Reveal>
        <div className="sq-cards-grid">
          {s.needToKnow.cards.map((card, i) => {
            const Icon = NEED_TO_KNOW_ICONS[i % NEED_TO_KNOW_ICONS.length]
            const tags = card.tags as AgentKey[]
            return (
              <Reveal key={card.question} delay={i * 0.05}>
                <div className="sq-card wm-card">
                  <Icon size={26} color="var(--icon-neutral)" style={{ alignSelf: 'center' }} />
                  <h3>{card.question}</h3>
                  <p>{card.body}</p>
                  <div className="sq-tag-row">
                    {tags.map(tag => {
                      const agent = agentByKey(tag)
                      const AgentIcon = agent.icon
                      return (
                        <span key={tag} className="sq-agent-icon" role="img" aria-label={agent.name} title={agent.name} style={{ '--agent': agent.color } as CSSProperties}>
                          <AgentIcon size={16} stroke={1.5} aria-hidden="true" />
                        </span>
                      )
                    })}
                  </div>
                  <button type="button" className="sq-link-btn" onClick={() => onRequestAccess(tags)}>
                    {s.needToKnow.requestAccess}
                  </button>
                </div>
              </Reveal>
            )
          })}
        </div>
      </div>
    </section>
  )
}

function SquadRequestForm({
  form, setForm, formState, setFormState,
}: {
  form: SquadForm
  setForm: (updater: (f: SquadForm) => SquadForm) => void
  formState: FormState
  setFormState: (s: FormState) => void
}) {
  const { t } = useLocale()
  const s = t.squad.requestForm
  const customSolutionsLinkLabel = t.squad.customSolutionsLinkLabel

  async function submitSquadRequest(e: FormEvent) {
    e.preventDefault()
    if (form.botcheck) { setFormState('ok'); return }
    setFormState('sending')
    const message = form.interest.length
      ? `${s.interestedPrefix}: ${form.interest.map(k => agentByKey(k).name).join(', ')}`
      : 'General inquiry'
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'The Squad inquiry',
          email: form.email,
          phone: null,
          botcheck: form.botcheck,
          gclid: adClickId(),
          message,
        }),
      })
      if (!res.ok) throw new Error(String(res.status))
      beacon('squad_lead_submitted', { agents: form.interest.join(',') || 'general' })
      setFormState('ok')
    } catch {
      setFormState('err')
    }
  }

  return (
    <section className="sq-request wm-section wm-section--last">
      <div className="wm-wrap">
        <div className="sq-request-card wm-card">
          <div className="sq-request-text">
            <h2>{s.heading}</h2>
            <p className="sq-request-desc">{s.description}</p>
            {form.interest.length > 0 && (
              <p className="sq-interest-line">
                {s.interestedPrefix}: {form.interest.map(k => agentByKey(k).name).join(', ')}
              </p>
            )}
            <button
              type="button"
              className="sq-custom-link-inline"
              onClick={() => {
                setForm(f => ({ ...f, interest: [] }))
                document.getElementById('squad-request-email')?.focus()
              }}
            >
              {customSolutionsLinkLabel}
            </button>
          </div>
          {formState === 'ok' ? (
            <p className="sq-form-ok">{s.submitOk}</p>
          ) : (
            <form onSubmit={submitSquadRequest} className="sq-request-form">
              <input
                type="text" name="botcheck" tabIndex={-1} autoComplete="off" aria-hidden="true"
                value={form.botcheck} onChange={e => setForm(f => ({ ...f, botcheck: e.target.value }))}
                style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, opacity: 0 }}
              />
              <input
                id="squad-request-email" type="email" autoComplete="email" required placeholder={s.emailPlaceholder}
                value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                className="rfi-input"
              />
              <button type="submit" className="wm-btn-primary" disabled={formState === 'sending'}>
                {formState === 'sending' ? s.submitSending : s.submitIdle}
              </button>
            </form>
          )}
        </div>
        {formState === 'err' && (
          <p className="sq-form-err">
            {s.errorText} <a href="mailto:contact@rfi-irfos.com">contact@rfi-irfos.com</a>
          </p>
        )}
      </div>
    </section>
  )
}
