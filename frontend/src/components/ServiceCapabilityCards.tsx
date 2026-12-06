// Capability tiles as buttons (Simeon 05.12.2026): icon and title on the page, the explanation in a
// pop-up that does not scroll. The text also sits hidden inside each tile, so the prerendered page
// carries it for search engines.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { IconX, type Icon as TablerIcon } from '@tabler/icons-react'
import { Reveal } from './sections/shared'
import { type TileText } from './serviceDetails'

type ModalAction = { label: string; href: string }
type Props = { cards: [string, string][]; details: TileText[]; icons: TablerIcon[]; hue: (i: number) => CSSProperties; closeLabel: string; labels?: string[]; tileDescriptions?: string[]; actions?: (ModalAction | undefined)[] }

const MOTION = { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' }
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function ServiceCapabilityCards({ cards, details, icons, hue, closeLabel, labels = [], tileDescriptions = [], actions = [] }: Props) {
  const [open, setOpen] = useState<{ i: number; from: DOMRect; opener: HTMLElement } | null>(null)
  const done = useCallback(() => setOpen(null), [])
  return <>
    <div className="data-product-grid svc-tap-grid">{cards.map(([title], i) => { const Icon = icons[i % icons.length]; return <Reveal key={title} delay={(i % 3) + 1}>
      <article className="data-product svc-card svc-tap rfi-glass-flat rfi-glass-solid rfi-hover-card" style={hue(i)}>
        <div className="data-icon rfi-ri-box"><Icon size={26} stroke={1.6} /></div>
        {labels[i] && <span className="svc-card-label">{labels[i]}</span>}
        <h3><button type="button" aria-haspopup="dialog" onClick={e => { const opener = e.currentTarget; setOpen({ i, opener, from: opener.closest('article')!.getBoundingClientRect() }) }}>{title}</button></h3>
        {tileDescriptions[i] && <p className="svc-card-summary">{tileDescriptions[i]}</p>}
        <div hidden>{details[i].map((text, n) => <p key={n}>{text}</p>)}</div>
      </article>
    </Reveal> })}</div>
    {open && createPortal(<Detail title={cards[open.i][0]} text={details[open.i]} Icon={icons[open.i % icons.length]} style={hue(open.i)} from={open.from} opener={open.opener} closeLabel={closeLabel} action={actions[open.i]} onDone={done} />, document.body)}
  </>
}

function Detail({ title, text, Icon, style, from, opener, closeLabel, action, onDone }: { title: string; text: TileText; Icon: TablerIcon; style: CSSProperties; from: DOMRect; opener: HTMLElement; closeLabel: string; action?: ModalAction; onDone: () => void }) {
  const veil = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const closeBtn = useRef<HTMLButtonElement>(null)
  const closing = useRef(false)

  // Only transform and opacity move: the panel grows out of the tile and returns into it.
  const play = useCallback((direction: 'in' | 'out') => {
    const el = panel.current!, to = el.getBoundingClientRect()
    const dx = from.left + from.width / 2 - (to.left + to.width / 2), dy = from.top + from.height / 2 - (to.top + to.height / 2)
    const frames = [{ opacity: 0, transform: `translate(${dx}px, ${dy}px) scale(${Math.max(0.4, from.width / to.width * 0.8)})` }, { opacity: 1, transform: 'none' }]
    const timing: KeyframeAnimationOptions = { ...MOTION, duration: still() ? 0 : MOTION.duration, fill: 'both', direction: direction === 'in' ? 'normal' : 'reverse' }
    veil.current!.animate([{ opacity: 0 }, { opacity: 1 }], timing)
    return el.animate(frames, timing)
  }, [from])

  const leave = useCallback(() => {
    if (closing.current) return
    closing.current = true
    let ended = false
    const end = () => { if (ended) return; ended = true; onDone(); opener.focus({ preventScroll: true }) }
    // A busy phone can hold an animation back; the timer makes sure the pop-up always goes away.
    play('out').finished.then(end)
    window.setTimeout(end, MOTION.duration + 200)
  }, [play, onDone, opener])

  // Close goes through history, so the phone's back gesture and the close button share one path.
  const close = useCallback(() => { if (history.state?.svcDetail) history.back(); else leave() }, [leave])

  // The pop-up never scrolls: the type gets smaller until the whole text fits the screen.
  useLayoutEffect(() => {
    const el = panel.current!
    const fit = () => {
      let size = 16
      el.style.setProperty('--svc-fs', `${size}px`)
      el.classList.remove('is-tight')
      while (el.offsetHeight > window.innerHeight - 24 && size > 11.5) {
        el.classList.add('is-tight')
        el.style.setProperty('--svc-fs', `${size -= 0.5}px`)
      }
    }
    fit()
    document.fonts.ready.then(fit)
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [])

  useEffect(() => {
    const root = document.documentElement, bar = window.innerWidth - root.clientWidth
    const prev = { overflow: root.style.overflow, pad: document.body.style.paddingRight }
    root.style.overflow = 'hidden'
    if (bar > 0) document.body.style.paddingRight = `${bar}px`
    return () => { root.style.overflow = prev.overflow; document.body.style.paddingRight = prev.pad }
  }, [])

  useEffect(() => {
    if (!history.state?.svcDetail) history.pushState({ svcDetail: true }, '')
    play('in')
    closeBtn.current?.focus({ preventScroll: true })
  }, [play])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
      if (e.key === 'Tab') { e.preventDefault(); closeBtn.current?.focus() }
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('popstate', leave)
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('popstate', leave) }
  }, [close, leave])

  return <div className="svc-modal" onClick={close}>
    <div ref={veil} className="svc-modal-veil" />
    <div ref={panel} className="svc-modal-panel" role="dialog" aria-modal="true" aria-labelledby="svc-modal-title" style={style} onClick={e => e.stopPropagation()}>
      <button ref={closeBtn} type="button" className="svc-modal-close" onClick={close} aria-label={closeLabel}><IconX size={18} stroke={1.8} /></button>
      <div className="data-icon rfi-ri-box"><Icon size={26} stroke={1.6} /></div>
      <h2 id="svc-modal-title">{title}</h2>
      {text.filter((part): part is string => !!part?.trim()).map((part, n) => <p key={n} className={n === 0 ? 'svc-modal-lead' : undefined}>{part}</p>)}
      {action && <a className="data-cta svc-modal-action" href={action.href}>{action.label}<span aria-hidden="true">→</span></a>}
    </div>
  </div>
}
