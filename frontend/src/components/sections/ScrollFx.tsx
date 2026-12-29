// Ablauf, Prüfumfang und Ergebnis als Bühnen. Die Diagramme zeichnet FlowCanvas an die Plätze mit data-flow.
// Texte kommen unverändert aus content. Das Handy bekommt dieselben Szenen im Hochformat (Bild oben, Text darunter).
// Bei reduced-motion und in älteren Desktop-Browsern bleibt die Seite wie bisher.
import { Fragment, useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import type { Content } from '../../content/en'
import { useScrub, useSwipe } from '../../hooks/useScrub'
import { useMobile } from './shared'
import './ScrollFx.css'

// Überschrift, deren Wörter nacheinander aus einer Kante hochkommen.
function Words({ text }: { text: string }) {
  return <>{text.split(' ').map((w, i) => <Fragment key={i}>{i > 0 && ' '}<span className="irf-w"><span style={{ '--w': i } as CSSProperties}>{w}</span></span></Fragment>)}</>
}

const STEPS = ['access', 'examine', 'verify', 'fix']
const SCOPE = ['deps', 'roles', 'gates', 'leak', 'switches']

export function ProcessRails({ c }: { c: Content['appPrivacy'] }) {
  const story = useRef<HTMLDivElement>(null)
  const deck = useRef<HTMLDivElement>(null)
  const result = useRef<HTMLDivElement>(null)
  useScrub(story, 'pin')
  useScrub(deck, 'deck')
  useSwipe(deck, useMobile(900))
  useScrub(result, 'pin')
  const tick = <svg className="irf-point__ok" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.5" /><path pathLength={1} d="M7.4 12.4l3.1 3.1 6.2-6.6" /></svg>
  return (
    <>
      <div ref={story} className="irf-rail" style={{ '--len': 4.8 } as CSSProperties}>
        <div className="irf-stage">
          <h2 className="irf-label">{c.howLabel}</h2>
          {c.steps.map((s, i) => (
            <article key={s.title} data-scene className="irf-act">
              <div className="irf-act__text">
                <span className="irf-act__no">0{i + 1}</span>
                <h3><Words text={s.title} /></h3>
                <p>{s.text}</p>
              </div>
              <div className="irf-act__art" data-flow={STEPS[i]} />
            </article>
          ))}
        </div>
      </div>

      <div ref={deck} className="irf-rail irf-rail--deck" style={{ '--len': 4.8 } as CSSProperties}>
        <div className="irf-stage">
          <h2 className="irf-label">{c.scopeLabel}</h2>
          <div className="irf-deck">
            <div className="irf-deck__art" data-flow={SCOPE.join(' ')} />
            {c.scope.map(row => <article key={row.title} data-scene className="irf-card"><h3>{row.title}</h3><p>{row.text}</p></article>)}
          </div>
        </div>
      </div>

      <div ref={result} className="irf-rail" style={{ '--len': 5.8 } as CSSProperties}>
        <div className="irf-stage">
          <h2 className="irf-label">{c.evidenceLabel}</h2>
          <div className="irf-result irf-result--build">
            <div className="irf-result__list">
              {c.report.items.map(item => (
                <article key={item.title} data-scene className="irf-point">
                  {tick}
                  <h3>{item.title}</h3>
                  <div className="irf-point__more"><p>{item.text}</p></div>
                </article>
              ))}
              <article data-scene className="irf-point irf-point--end">{tick}<h3>{c.report.end}</h3></article>
            </div>
            <div className="irf-result__paper" data-flow="coverage exploit patch severity graz report" />
          </div>
        </div>
      </div>
    </>
  )
}

export function NumbersRow({ items, className = '' }: { items: { n: string; label: string; icon: ReactNode }[]; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useScrub(ref, 'view')
  return (
    <div ref={ref} className={`irf-nums ${className}`} data-flow={className ? undefined : 'stream'}>
      {items.map((k, i) => (
        <div key={i} data-scene className="irf-num" style={{ '--i': i } as CSSProperties}>
          <div className="irf-num__art">{k.icon}</div>
          <strong><span className="irf-sr">{k.n}</span><span aria-hidden>{[...k.n].map((ch, j) => /\d/.test(ch)
            ? <span key={j} className="irf-digit"><span style={{ '--n': Number(ch), '--j': j } as CSSProperties}>{[...'0123456789'].map(d => <i key={d}>{d}</i>)}</span></span>
            : <Fragment key={j}>{ch}</Fragment>)}</span></strong>
          <span>{k.label}</span>
        </div>
      ))}
    </div>
  )
}

// Domain-Test: das Formular selbst schickt Fühler zu den Prüfpunkten aus.
export function CheckStage({ children }: { children: ReactNode }) {
  const narrow = useMobile(900)
  const ref = useRef<HTMLDivElement>(null)
  useScrub(ref, 'enter')
  return (
    <div ref={ref} className="irf-check">
      <div data-scene className="irf-check__body">{children}<div className="irf-check__art" data-flow={narrow ? 'probeDown' : 'probe'} /></div>
    </div>
  )
}

// Lab: ein stehender Text, daneben wird aus einer Form der Stapel der vier Systeme. Am Handy ohne die längeren Absätze.
export function LabStage({ title, text, more, role, links }: { title: string; text: string; more: readonly string[]; role: string; links: { label: string; href: string }[] }) {
  const ref = useRef<HTMLDivElement>(null)
  useScrub(ref, 'pin')
  return (
    <div ref={ref} className="irf-rail" style={{ '--len': 2.8 } as CSSProperties}>
      <div className="irf-stage">
        <div data-scene className="irf-act irf-act--lab">
          <div className="irf-act__text">
            <h2><Words text={title} /></h2>
            <p>{text}</p>
            {more.map(p => <p key={p} className="irf-lab__more">{p}</p>)}
            <div className="irf-who"><strong>Laura Serna Gaviria</strong><span>{role}</span></div>
            <div className="irf-who__links">{links.map(l => <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer">{l.label}</a>)}</div>
          </div>
          <div className="irf-act__art" data-flow="emergence stack" />
        </div>
      </div>
    </div>
  )
}

// Kontakt: das Formular ist der Brief und kommt beim Scrollen aus dem Umschlag.
export function ContactStage({ title, text, mailHeading, mails, policy, sent, back, okText, againText, onAgain, children, after }: {
  title: string; text: string; mailHeading: string; mails: { label: string; value: string; href: string }[]; policy: ReactNode; sent: boolean; back: boolean; okText: string; againText: string; onAgain: () => void; children: ReactNode; after: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  const narrow = useMobile(900)
  useScrub(ref, 'enter')
  // Am Handy liegt der Umschlag beim Tippen oft unter dem Bildrand: zum Einpacken ins Bild holen.
  useEffect(() => {
    if (sent && narrow) ref.current?.querySelector('.irf-letter')?.scrollIntoView({ block: 'end', behavior: 'smooth' })
  }, [sent, narrow])
  return (
    <div ref={ref} className="irf-contact">
      <div data-scene className="irf-contact__left">
        <h2><Words text={title} /></h2>
        <p>{text}</p>
        <div className="irf-contact__art" data-flow="contact" />
        <p className="irf-mails__head">{mailHeading}</p>
        <div className="irf-mails">
          {mails.map((m, i) => <a key={m.value} href={m.href} style={{ '--i': i } as CSSProperties}><span>{m.label}</span><strong>{m.value}</strong></a>)}
        </div>
        <div className="irf-contact__policy">{policy}</div>
      </div>
      <div data-scene className="irf-letter" data-sent={sent || undefined} data-back={back || undefined}>
        <div className="irf-letter__env" inert={sent}>
          <svg className="irf-letter__flap" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden><path d="M0 100L50 0L100 100Z" /></svg>
          <div className="irf-letter__clip"><div className="irf-letter__sheet">{children}</div></div>
          <svg className="irf-letter__pocket" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden><path d="M0 0L50 62L100 0V100H0Z" /></svg>
          <svg className="irf-letter__seal" viewBox="-30 -30 60 60" aria-hidden><circle r="27" /><path d="M-11 1l8 9l15 -18" /></svg>
        </div>
        <div className="irf-letter__done" role="status">{sent && <><svg viewBox="-30 -30 60 60" aria-hidden><circle r="26" pathLength={1} /><path d="M-11 1l8 9l15 -18" pathLength={1} /></svg><strong>{okText}</strong><button type="button" onClick={onAgain}>{againText}</button></>}</div>
      </div>
      <div className="irf-contact__after">{after}</div>
    </div>
  )
}

export function ClearanceStage({ id, title, text, children }: { id: string; title: string; text: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  // Titel, Text und Kopierfeld passen am Handy nicht in eine Bildhöhe, daher dort im normalen Fluss.
  useScrub(ref, useMobile(900) ? 'view' : 'pin')
  return (
    <div ref={ref} className="irf-rail irf-rail--flow" style={{ '--len': 2 } as CSSProperties}>
      <div className="irf-stage">
        <div data-scene className="irf-act irf-act--drop">
          <div className="irf-act__text"><h2 id={id}><Words text={title} /></h2><p>{text}</p>{children}</div>
          <div className="irf-act__art" data-flow="clearance" />
        </div>
      </div>
    </div>
  )
}

const ASKS = 'moves capital drift finished ranking exposed'

// Fragen links, das Diagramm zur offenen Frage rechts. Ein Klick auf eine Frage scrollt zu ihr.
export function AskStage({ title, items }: { title: string; items: { title: string; text: string; icon: ReactNode; foot: ReactNode }[] }) {
  const ref = useRef<HTMLDivElement>(null)
  useScrub(ref, 'pin')
  const open = (i: number) => {
    const r = ref.current!.getBoundingClientRect()
    window.scrollTo({ top: window.scrollY + r.top + (r.height - window.innerHeight) * (i + .5) / items.length, behavior: 'smooth' })
  }
  return (
    <div ref={ref} className="irf-rail" style={{ '--len': 5.8 } as CSSProperties}>
      <div className="irf-stage">
        <h2 className="irf-label">{title}</h2>
        <div className="irf-result irf-result--ask">
          <div className="irf-result__list">
            {items.map((item, i) => (
              <article key={item.title} data-scene className="irf-point">
                {item.icon}
                <h3><button type="button" onClick={() => open(i)}>{item.title}</button></h3>
                <div className="irf-point__more"><div><p>{item.text}</p>{item.foot}</div></div>
              </article>
            ))}
          </div>
          <div className="irf-result__paper" data-flow={ASKS} />
        </div>
      </div>
    </div>
  )
}
