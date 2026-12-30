// Capability tiles as buttons (Simeon 05.12.2026): icon and title on the page, the explanation in a
// pop-up that does not scroll. The text also sits hidden inside each tile, so the prerendered page
// carries it for search engines.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { IconArrowLeft, IconMessageCircle, IconPlus, IconX, type Icon as TablerIcon } from '@tabler/icons-react'
import { Reveal } from './sections/shared'
import { CardRow, DiveArt, Words } from './sections/PlotStages'
import type { PlotName } from '../lib/flow/plots'
import { type TileText } from './serviceDetails'

type ModalAction = { label: string; href: string }
type Talk = { label: string; open: (topic: string) => void }
type Props = { cards: [string, string][]; details: TileText[]; icons: TablerIcon[]; hue: (i: number) => CSSProperties; closeLabel: string; labels?: (string | undefined)[]; tileDescriptions?: string[]; actions?: (ModalAction | undefined)[]; talk?: Talk; deck?: { title: string; plots: PlotName[]; more: string; back: string } }

const MOTION = { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' }
const DIVE = { duration: 1150, easing: 'cubic-bezier(.6,0,.16,1)' }, DIVE_OUT = 800
// Played backwards by turning the frames around, so closing starts and lands as softly as opening.
const flip = (frames: Keyframe[]) => [...frames].reverse().map(f => typeof f.offset === 'number' ? { ...f, offset: 1 - f.offset } : f)
const plotScale = (r: DOMRect) => Math.min(r.width / 560, r.height / 490) // as drawPlot fits its picture
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function ServiceCapabilityCards({ cards, details, icons, hue, closeLabel, labels = [], tileDescriptions = [], actions = [], talk, deck }: Props) {
  const [open, setOpen] = useState<{ i: number; from: DOMRect; opener: HTMLElement } | null>(null)
  const done = useCallback(() => setOpen(null), [])
  const show = (i: number, opener: HTMLElement) => setOpen({ i, opener, from: (deck ? opener.closest('article')!.querySelector('canvas')! : opener.closest('article')!).getBoundingClientRect() })
  return <>
    {deck ? <CardRow title={deck.title} cards={cards.map(([title, text], i) => ({ title, text, plot: deck.plots[i], foot: <><button type="button" className="plt-more" aria-haspopup="dialog" aria-label={`${deck.more}: ${title}`} onClick={e => show(i, e.currentTarget)}><IconPlus size={22} stroke={2} aria-hidden /></button><div hidden>{details[i].map((part, n) => <p key={n}>{part}</p>)}</div></> }))} />
    : <div className="data-product-grid svc-tap-grid">{cards.map(([title], i) => { const Icon = icons[i % icons.length]; return <Reveal key={title} delay={(i % 3) + 1}>
      <article className="data-product svc-card svc-tap rfi-glass-flat rfi-glass-solid rfi-hover-card" style={hue(i)}>
        <div className="data-icon rfi-ri-box"><Icon size={26} stroke={1.6} /></div>
        {labels[i] && <span className="svc-card-label">{labels[i]}</span>}
        <h3><button type="button" aria-haspopup="dialog" onClick={e => show(i, e.currentTarget)}>{title}</button></h3>
        {tileDescriptions[i] && <p className="svc-card-summary">{tileDescriptions[i]}</p>}
        <div hidden>{details[i].map((text, n) => <p key={n}>{text}</p>)}</div>
      </article>
    </Reveal> })}</div>}
    {open && createPortal(<Detail talk={talk} title={cards[open.i][0]} text={details[open.i]} Icon={icons[open.i % icons.length]} style={hue(open.i)} from={open.from} opener={open.opener} closeLabel={deck?.back ?? closeLabel} plot={deck?.plots[open.i]} action={actions[open.i]} onDone={done} />, document.body)}
  </>
}

function Detail({ title, text, Icon, style, from, opener, closeLabel, plot, action, talk, onDone }: { title: string; text: TileText; Icon: TablerIcon; style: CSSProperties; from: DOMRect; opener: HTMLElement; closeLabel: string; plot?: PlotName; action?: ModalAction; talk?: Talk; onDone: () => void }) {
  const veil = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const closeBtn = useRef<HTMLButtonElement>(null)
  const closing = useRef(false)

  const motion = plot ? DIVE : MOTION, parts = text.filter((part): part is string => !!part?.trim())

  // The panel grows out of the tile and returns into it. Diving in, the tile itself opens to the full screen
  // (its outline is a clip on the ground) and the drawing travels along on the same curve.
  const play = useCallback((direction: 'in' | 'out') => {
    const el = plot ? panel.current!.querySelector('figure')! : panel.current!
    el.getAnimations().forEach(a => a.cancel()) // closing halfway through opening must measure the resting place
    const to = el.getBoundingClientRect(), k = to.width / el.offsetWidth || 1
    const dx = from.left + from.width / 2 - (to.left + to.width / 2), dy = from.top + from.height / 2 - (to.top + to.height / 2)
    const frames = [{ opacity: 0, transform: `translate(${dx / k}px, ${dy / k}px) scale(${plot ? plotScale(from) / plotScale(to) : Math.max(0.4, from.width / to.width * 0.8)})` }, { opacity: 1, transform: 'none' }]
    if (plot) {
      const ground = veil.current!, tile = opener.closest('article')!.getBoundingClientRect(), all = ground.getBoundingClientRect()
      const edge = [tile.top - all.top, all.right - tile.right, all.bottom - tile.bottom, tile.left - all.left].map(v => `${v / k}px`).join(' ')
      const way = (f: Keyframe[]) => direction === 'in' ? f : flip(f), timing: KeyframeAnimationOptions = { duration: still() ? 0 : direction === 'in' ? DIVE.duration : DIVE_OUT, easing: DIVE.easing, fill: 'both' }
      ground.animate(way([{ opacity: 0 }, { opacity: 1, offset: .1 }, { opacity: 1 }]), timing)
      ground.animate(way([{ clipPath: `inset(${edge} round 28px)`, backgroundColor: '#1c1c21' }, { clipPath: 'inset(0px 0px 0px 0px round 0px)', backgroundColor: '#101014' }]), timing)
      return el.animate(way([{ transform: frames[0].transform }, { transform: 'none' }]), timing)
    }
    const timing: KeyframeAnimationOptions = { ...motion, duration: still() ? 0 : motion.duration, fill: 'both', direction: direction === 'in' ? 'normal' : 'reverse' }
    veil.current!.animate([{ opacity: 0 }, { opacity: 1 }], timing)
    return el.animate(frames, timing)
  }, [from, plot, motion, opener])

  const leave = useCallback(() => {
    if (closing.current) return
    closing.current = true
    let ended = false
    const end = () => { if (ended) return; ended = true; onDone(); opener.focus({ preventScroll: true }) }
    // A busy phone can hold an animation back; the timer makes sure the pop-up always goes away.
    panel.current!.toggleAttribute('data-out', true)
    play('out').finished.then(end, () => undefined)
    window.setTimeout(end, motion.duration + 200)
  }, [motion, play, onDone, opener])

  // Close goes through history, so the phone's back gesture and the close button share one path.
  const close = useCallback(() => { if (history.state?.svcDetail) history.back(); else leave() }, [leave])

  // The pop-up never scrolls: the type gets smaller until the whole text fits the screen.
  useLayoutEffect(() => {
    const el = panel.current!
    if (plot) return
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
  }, [plot])

  useEffect(() => {
    const root = document.documentElement, bar = window.innerWidth - root.clientWidth
    const prev = { overflow: root.style.overflow, pad: document.body.style.paddingRight }
    root.style.overflow = 'hidden'
    if (bar > 0) document.body.style.paddingRight = `${bar}px`
    return () => { root.style.overflow = prev.overflow; document.body.style.paddingRight = prev.pad }
  }, [])

  useLayoutEffect(() => {
    if (!history.state?.svcDetail) history.pushState({ svcDetail: true }, '')
    play('in')
    closeBtn.current?.focus({ preventScroll: true })
  }, [play])

  // The drawing leaves its card for as long as it is shown large.
  useEffect(() => {
    const small = plot && opener.closest('article')
    if (!small) return
    small.setAttribute('data-away', '')
    return () => small.removeAttribute('data-away')
  }, [plot, opener])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector('.rfi-req-overlay')) return // the enquiry window on top has the keyboard
      if (e.key === 'Escape') close()
      if (e.key !== 'Tab') return
      const stops = [...panel.current!.querySelectorAll<HTMLElement>('a, button')], at = stops.indexOf(document.activeElement as HTMLElement)
      e.preventDefault()
      stops[(at + (e.shiftKey ? stops.length - 1 : 1) + (at < 0 && e.shiftKey ? 1 : 0)) % stops.length].focus()
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('popstate', leave)
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('popstate', leave) }
  }, [close, leave])

  // Diving in (Simeon 29.12.2026): the card opens to the full screen, its drawing settles half beyond the left edge, the text writes itself beside it.
  if (plot) return <div ref={panel} className="plt-dive" role="dialog" aria-modal="true" aria-labelledby="svc-modal-title">
    <div ref={veil} className="plt-dive__ground" />
    <figure><DiveArt name={plot} source={opener.closest('article')!.querySelector('canvas')!} rest={DIVE.duration / 1000} /></figure>
    <div className="plt-dive__text">
      <h2 id="svc-modal-title">{title}</h2>
      {parts.map((part, n) => <p key={n}><Words text={part} from={parts.slice(0, n).join(' ').split(' ').length} /></p>)}
      {action && <a className="data-cta" href={action.href}>{action.label}<span aria-hidden="true">→</span></a>}
      {talk && <button type="button" className="data-cta" onClick={() => talk.open(title)}><IconMessageCircle size={18} stroke={2} aria-hidden />{talk.label}</button>}
    </div>
    <button ref={closeBtn} type="button" className="plt-dive__back" onClick={close}><IconArrowLeft size={20} stroke={2} aria-hidden />{closeLabel}</button>
  </div>

  return <div className="svc-modal" onClick={close}>
    <div ref={veil} className="svc-modal-veil" />
    <div ref={panel} className="svc-modal-panel" role="dialog" aria-modal="true" aria-labelledby="svc-modal-title" style={style} onClick={e => e.stopPropagation()}>
      <button ref={closeBtn} type="button" className="svc-modal-close" onClick={close} aria-label={closeLabel}><IconX size={18} stroke={1.8} /></button>
      <div className="data-icon rfi-ri-box"><Icon size={26} stroke={1.6} /></div>
      <h2 id="svc-modal-title">{title}</h2>
      {parts.map((part, n) => <p key={n} className={n === 0 ? 'svc-modal-lead' : undefined}>{part}</p>)}
      {action && <a className="data-cta svc-modal-action" href={action.href}>{action.label}<span aria-hidden="true">→</span></a>}
      {talk && <button type="button" className="data-cta svc-modal-action" onClick={() => talk.open(title)}><IconMessageCircle size={18} stroke={2} aria-hidden />{talk.label}</button>}
    </div>
  </div>
}
