// Ablauf, Prüfumfang und Ergebnis als gezeichnete Szenen, die das Scrollen steuert.
// Texte kommen unverändert aus content. Das Handy bekommt dieselben Szenen im Hochformat (Bild oben, Text darunter).
// Bei reduced-motion und in älteren Desktop-Browsern bleibt die Seite wie bisher.
import { Fragment, useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import type { Content } from '../../content/en'
import { useScrub, useSwipe } from '../../hooks/useScrub'
import { useMobile } from './shared'
import { STEP_SCENES, SCOPE_SCENES, STRIPS, LAB_SCENES, ClearanceScene, ReportScene, ProbeScene, ProbeSceneDown } from './ScrollScenes'
import './ScrollFx.css'

// Überschrift, deren Wörter nacheinander aus einer Kante hochkommen.
function Words({ text }: { text: string }) {
  return <>{text.split(' ').map((w, i) => <Fragment key={i}>{i > 0 && ' '}<span className="irf-w"><span style={{ '--w': i } as CSSProperties}>{w}</span></span></Fragment>)}</>
}

export function ProcessRails({ c }: { c: Content['appPrivacy'] }) {
  const story = useRef<HTMLDivElement>(null)
  const deck = useRef<HTMLDivElement>(null)
  const result = useRef<HTMLDivElement>(null)
  useScrub(story, 'pin')
  useScrub(deck, 'deck')
  useSwipe(deck, useMobile(900))
  useScrub(result, 'pin')
  return (
    <>
      <div ref={story} className="irf-rail" style={{ '--len': 6 } as CSSProperties}>
        <div className="irf-stage">
          <h2 className="irf-label">{c.howLabel}</h2>
          {c.steps.map((s, i) => (
            <article key={s.title} data-scene className="irf-act">
              <div className="irf-act__text">
                <span className="irf-act__no">{i + 1}</span>
                <h3><Words text={s.title} /></h3>
                <p>{s.text}</p>
              </div>
              <div className="irf-act__art">{STEP_SCENES[i]}</div>
            </article>
          ))}
        </div>
      </div>

      <div ref={deck} className="irf-rail irf-rail--deck" style={{ '--len': 5.5 } as CSSProperties}>
        <div className="irf-stage">
          <h2 className="irf-label">{c.scopeLabel}</h2>
          <div className="irf-deck">
            {c.scope.map((row, i) => (
              <article key={row.title} data-scene className="irf-card" style={{ '--tone': `var(--ic-${i + 1})` } as CSSProperties}>
                <div className="irf-card__art">{SCOPE_SCENES[i]}</div>
                <div className="irf-card__text"><h3>{row.title}</h3><p>{row.text}</p></div>
              </article>
            ))}
          </div>
        </div>
      </div>

      <div ref={result} className="irf-rail" style={{ '--len': 6 } as CSSProperties}>
        <div className="irf-stage">
          <h2 className="irf-label">{c.evidenceLabel}</h2>
          <div className="irf-result">
            <div className="irf-result__list">
              <p className="irf-result__lead">{c.report.title}</p>
              {c.report.items.map(item => (
                <article key={item.title} data-scene className="irf-point">
                  <h3>{item.title}</h3>
                  <div className="irf-point__more"><p>{item.text}</p></div>
                </article>
              ))}
            </div>
            <div className="irf-result__paper" data-on=""><ReportScene /></div>
          </div>
        </div>
      </div>
    </>
  )
}

export function NumbersRow({ items }: { items: { n: string; label: string; icon: ReactNode }[] }) {
  const ref = useRef<HTMLDivElement>(null)
  useScrub(ref, 'view')
  return (
    <div ref={ref} className="irf-nums">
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
export function CheckStage({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  const narrow = useMobile(900)
  const ref = useRef<HTMLDivElement>(null)
  useScrub(ref, 'view')
  return (
    <div ref={ref} className="irf-check">
      <div data-scene className="irf-check__head"><h2><Words text={title} /></h2><p>{text}</p></div>
      <div data-scene className="irf-check__body">{children}{narrow ? <div data-scene className="irf-check__art"><ProbeSceneDown /></div> : <div className="irf-check__art"><ProbeScene /></div>}</div>
    </div>
  )
}

type LinkGroup = { title: string; links: { label: string; href: string }[] }
export function LabStage({ title, text, role, paragraphs, topics, groups }: { title: string; text: string; role: string; paragraphs: readonly string[]; topics: string[]; groups: LinkGroup[] }) {
  const ref = useRef<HTMLDivElement>(null)
  const narrow = useMobile(900)
  useScrub(ref, narrow ? 'view' : 'pin')
  const ext = { target: '_blank', rel: 'noopener noreferrer' }
  const who = (
    <div className="irf-who">
      <div><strong>Laura Serna Gaviria</strong><span>{role}</span></div>
      {groups.map(g => <div key={g.title}><strong>{g.title}</strong><span className="irf-who__links">{g.links.map(l => <a key={l.label} href={l.href} {...ext}>{l.label}</a>)}</span></div>)}
    </div>
  )
  // Handy: ein kompakter Block statt vier Bildschirmen, die langen Texte klappen einzeln auf.
  if (narrow) return (
    <div ref={ref} className="irf-labm">
      <div data-scene>
        <div className="irf-labm__art">{STRIPS.lab}</div>
        <h2><Words text={title} /></h2>
      </div>
      <p>{text}</p>
      <div className="irf-labm__more">
        {paragraphs.map((p, i) => <details key={i} name="lab"><summary>{topics[i]}</summary><p>{p}</p></details>)}
      </div>
      {who}
    </div>
  )
  return (
    <div ref={ref} className="irf-rail" style={{ '--len': 5.5 } as CSSProperties}>
      <div className="irf-stage">
        {[text, ...paragraphs].map((p, i) => (
          <div key={i} data-scene className="irf-act irf-act--lab">
            <div className="irf-act__text">{i === 0 && <h2><Words text={title} /></h2>}<p>{p}</p></div>
            <div className="irf-act__art">{LAB_SCENES[i]}</div>
          </div>
        ))}
        {who}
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
  useScrub(ref, 'view')
  // Am Handy liegt der Umschlag beim Tippen oft unter dem Bildrand: zum Einpacken ins Bild holen.
  useEffect(() => {
    if (sent && narrow) ref.current?.querySelector('.irf-letter')?.scrollIntoView({ block: 'end', behavior: 'smooth' })
  }, [sent, narrow])
  return (
    <div ref={ref} className="irf-contact">
      <div data-scene className="irf-contact__left">
        <h2><Words text={title} /></h2>
        <p>{text}</p>
        <div className="irf-contact__art">{STRIPS.contact}</div>
        <p className="irf-mails__head">{mailHeading}</p>
        <div className="irf-mails">
          {mails.map((m, i) => <a key={m.value} href={m.href} className="k k-in" style={{ '--a': .3 + i * .1, '--b': .55 + i * .1, '--dx': '-90px', '--dy': '0px' } as CSSProperties}><span>{m.label}</span><strong>{m.value}</strong></a>)}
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
    <div ref={ref} className="irf-rail irf-rail--flow" style={{ '--len': 2.6 } as CSSProperties}>
      <div className="irf-stage">
        <div data-scene className="irf-act irf-act--drop">
          <div className="irf-act__text"><h2 id={id}><Words text={title} /></h2><p>{text}</p>{children}</div>
          <div className="irf-act__art"><ClearanceScene /></div>
        </div>
      </div>
    </div>
  )
}
