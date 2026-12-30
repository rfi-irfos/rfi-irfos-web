// Eine Zeichenfläche hinter dem Text für alle Diagramme der Startseite. Platzhalter im Layout tragen data-flow="szene"
// (mehrere Namen: mehrere Stufen am selben Platz). Beim Scrollen gehen die Linien ohne Schnitt von Szene zu Szene über.
// Schnell, weil pro Bild kein CSS berechnet wird: Layout wird nur bei Größenänderung gemessen, gezeichnet nur bei Änderung.
import { useEffect, useRef } from 'react'
import { SOFT, tailOf } from '../../hooks/useScrub'
import { pageZoom } from './shared'
import { getScene, NL, NM, NP, type Panel, type Scene } from '../../lib/flow/scenes'

type Key = { sc: Scene; at: number; lead: number; hold: number; x: number; y: number; w: number; h: number; pin: number; way: number; alpha: number; far: boolean }
type Rail = { stage: HTMLElement; top: number; end: number; h: number; prev: boolean; next: boolean; was: string }
const clamp = (v: number) => v < 0 ? 0 : v > 1 ? 1 : v
const ease = (v: number) => v * v * (3 - 2 * v)
// Gemeinsamer Bogen auf dem Weg: Nachbarn schwingen zusammen, wer an seinem Platz bleibt, bleibt ruhig
const arch = (v: number, n: number, x: number, y: number, X: number, Y: number) => Math.sin(Math.PI * v) * Math.sin(n * 9) * Math.min(1, Math.hypot(X - x, Y - y) / 160) * 34
// Umriss eines abgerundeten Rechtecks: Richtung der Rundung und zugehörige Ecke
const seqRim = (n: number) => Array.from({ length: n }, (_, i) => { const q = Math.floor(i / n * 4), w = (q + (i % (n / 4)) / (n / 4 - 1)) * Math.PI / 2; return [Math.cos(w), Math.sin(w), q === 0 || q === 3 ? 1 : -1, q < 2 ? 1 : -1] })
const PALETTE = {
  dark: [[232, 232, 240], [242, 100, 58], [84, 200, 172]],
  hc: [[255, 255, 255], [255, 212, 0], [125, 255, 217]],
}
// Farben auf 5 Bit je Kanal, damit pro Bild keine neuen Zeichenketten entstehen
const lut: string[] = []
const paint = (r: number, g: number, b: number) => { const k = r >> 3 << 10 | g >> 3 << 5 | b >> 3; return lut[k] ??= `rgb(${(k >> 10) * 8 + 4},${(k >> 5 & 31) * 8 + 4},${(k & 31) * 8 + 4})` }
const isStraight = new WeakMap<Scene, Uint8Array>()
function straight(s: Scene) {
  let f = isStraight.get(s)
  if (!f) { f = new Uint8Array(NL); for (let i = 0; i < NL; i++) { const o = i * NP * 2, e = o + NP * 2 - 2, dx = s.lp[e] - s.lp[o], dy = s.lp[e + 1] - s.lp[o + 1], l = Math.hypot(dx, dy); let ok = 1; for (let j = 1; j < NP - 1; j++) if (Math.abs((s.lp[o + j * 2] - s.lp[o]) * dy - (s.lp[o + j * 2 + 1] - s.lp[o + 1]) * dx) > .4 * l + .01) { ok = 0; break } f[i] = l < .5 ? 0 : ok } isStraight.set(s, f) }
  return f
}

function start(base: HTMLCanvasElement, over: HTMLCanvasElement) {
  const g = base.getContext('2d'), o = over.getContext('2d')
  if (!g || !o) return () => {}
  let stages: Rail[] = [], keys: Key[] = [], W = 0, H = 0, dpr = 1, pos = NaN, last = 0, raf = 0, sign = '', dirty = true, count = 0, overDirty = false, pal = PALETTE.dark, tick = 0, mat: number[] | null = null, german = true, anchor = NaN, zoom = 1, held: Key | null = null
  const wp = new Float32Array(NL * NP * 2), run = new Uint8Array(NL)

  // Zeichnungen im Textfluss hängen fest an der Seite: so scrollt der Browser sie mit dem Text, ohne Nachlauf und ohne Neuzeichnen.
  const box = base.parentElement!
  const hold = (at: number) => { if (Object.is(at, anchor)) return; anchor = at; const free = Number.isNaN(at); box.style.position = free ? '' : 'absolute'; box.style.transform = free ? '' : `translateY(${at / zoom}px)` }

  const layout = () => {
    hold(NaN); zoom = pageZoom()
    const r = base.getBoundingClientRect()
    W = r.width; H = r.height; dpr = Math.min(window.devicePixelRatio || 1, W < 700 ? 2 : 1.5)
    for (const c of [base, over]) { const w = Math.round(W * dpr), h = Math.round(H * dpr); if (c.width !== w || c.height !== h) { c.width = w; c.height = h } }
    german = document.documentElement.lang.startsWith('de')
    pal = document.documentElement.dataset.theme === 'hc' ? PALETTE.hc : PALETTE.dark
    const sy = window.scrollY, vh = window.innerHeight, slots = [...document.querySelectorAll<HTMLElement>('[data-flow]')]
    count = slots.length; keys = []; const old = stages; stages = []
    const rails = new Map<Element, { el: HTMLElement; name: string }[]>()
    for (const el of slots) {
      const rail = el.closest<HTMLElement>('.irf-rail'), stage = rail?.querySelector<HTMLElement>('.irf-stage'), names = el.dataset.flow!.split(' ')
      if (rail && stage && getComputedStyle(stage).position === 'sticky') { const list = rails.get(rail) ?? []; names.forEach(name => list.push({ el, name })); rails.set(rail, list); if (list.length === names.length) keys.push({ rail } as never); continue }
      const b = el.getBoundingClientRect(); if (!b.width) continue
      const at = b.top + sy + b.height / 2 - vh / 2
      keys.push({ sc: getScene(names[0]), at, lead: vh * .22, hold: vh * .3, x: b.left, y: b.top + sy, w: b.width, h: b.height, pin: -1, way: 0, alpha: 1, far: true })
    }
    // Stehende Bühnen: Platz der Zeichnung innerhalb der Bühne, Zeitpunkt aus der Schiene
    keys = keys.flatMap(k => {
      const rail = (k as unknown as { rail?: HTMLElement }).rail
      if (!rail) return [k]
      const list = rails.get(rail)!, R = rail.getBoundingClientRect(), S = rail.querySelector('.irf-stage')!.getBoundingClientRect(), top = R.top + sy, way = R.height - S.height, tail = tailOf(rail, vh), use = way - tail, n = list.length, deck = rail.classList.contains('irf-rail--deck')
      const stage = rail.querySelector<HTMLElement>('.irf-stage')!
      stages.push({ stage, top, end: top + way, h: S.height, prev: !!stages.at(-1)?.next, next: tail > 0, was: old.find(r => r.stage === stage)?.was ?? '' })
      return list.map(({ el, name }, i) => { const b = el.getBoundingClientRect(), seg = use / (deck ? Math.max(1, n - 1) : n), at = top + (deck ? i : i + .5) * seg, h = seg * .17
        return { sc: getScene(name), at, lead: i ? h : at - top + (stages.at(-1)!.prev ? 0 : vh * .12), hold: i < n - 1 ? h : Math.max(tail ? 0 : h, top + (tail ? way - vh * .32 : way) - at), x: b.left, y: b.top - S.top, w: b.width, h: b.height, pin: top, way, alpha: 1, far: i === n - 1 } })
    })
    // Steht die erste Zeichnung schon beim Laden im Bild (Squad), ist sie sofort fertig statt halb verformt
    if (keys.length && keys[0].at - keys[0].lead > vh * .5) keys.unshift({ ...keys[0], sc: getScene('stream'), at: keys[0].at - keys[0].lead - vh * .7, lead: 0, hold: 0, alpha: 0 })
    // Jeder Wechsel braucht Weg: liegen zwei Plätze zu nah beieinander, stehen beide Zeichnungen kürzer still, sonst springt die Form.
    for (let i = 1; i < keys.length; i++) {
      const a = keys[i - 1], b = keys[i], miss = vh * .55 - (b.at - b.lead - a.at - a.hold), give = Math.max(0, a.hold) + Math.max(0, b.lead)
      if (miss > 0 && give > 0) { const f = 1 - Math.min(1, miss / give); if (a.hold > 0) a.hold *= f; if (b.lead > 0) b.lead *= f }
    }
    dirty = true;
  }
  const topOf = (k: Key, s: number) => k.pin < 0 ? k.y - s : k.y + (s < k.pin ? k.pin - s : s > k.pin + k.way ? k.pin + k.way - s : 0)

  // Das Gerät unter dem gekippten Diagramm: drei Platten, unten ein Band aus Leuchtpunkten
  const RIM = seqRim(64)
  const paintDevice = (g: CanvasRenderingContext2D, sa: Scene, sb: Scene, u: number, k: number, s: number, cx: number, cy: number, m: number[], part = 3) => {
    const px = (x: number, y: number) => cx + (m[0] * x + m[2] * y) * s, py = (x: number, y: number, z: number) => cy + (m[1] * x + m[3] * y) * s + z * s * k
    const slab = (grow: number, top: number, high: number, cap: string, side: number[]) => {
      const pts = RIM.map(([c, v, ex, ey]) => { const r = 26 + grow * .5; return [ex * (300 + grow - r) + c * r, ey * (220 + grow - r) + v * r, c, v] })
      pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], nx = p[2] + q[2], ny = p[3] + q[3]; if (nx + ny <= .02) return
        const l = .55 + .45 * Math.max(0, (ny - nx) / 2.83 + .5), css = `rgb(${side.map(v => Math.round(v * l)).join(',')})`
        g.beginPath(); g.moveTo(px(p[0], p[1]), py(p[0], p[1], top)); g.lineTo(px(q[0], q[1]), py(q[0], q[1], top)); g.lineTo(px(q[0], q[1]), py(q[0], q[1], top + high)); g.lineTo(px(p[0], p[1]), py(p[0], p[1], top + high)); g.closePath(); g.fillStyle = g.strokeStyle = css; g.lineWidth = .8; g.fill(); g.stroke() })
      g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(px(p[0], p[1]), py(p[0], p[1], top)) : g.moveTo(px(p[0], p[1]), py(p[0], p[1], top))); g.closePath(); g.fillStyle = cap; g.fill()
    }
    const sig = pal[1]
    if (part & 1) {
    // Weicher Bodenschatten: runder Verlauf, flach gedrückt
    const rad = 560 * s * m[0] * 1.45
    g.save(); g.translate(cx, py(0, 0, 112)); g.scale(1, .56)
    const shade = g.createRadialGradient(0, 0, rad * .45, 0, 0, rad); shade.addColorStop(0, 'rgba(0,0,0,.6)'); shade.addColorStop(.6, 'rgba(0,0,0,.28)'); shade.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = shade; g.beginPath(); g.arc(0, 0, rad, 0, 7); g.fill(); g.restore()
    const plane = (grow: number, z: number, high: number, rgb: number[], fill: number, edge: number) => {
      const c = rgb.join(',')
      slab(grow, z, high, `rgba(${c},${fill})`, rgb.map(v => v * .5))
      g.lineWidth = 1; g.strokeStyle = `rgba(${c},${edge})`; g.stroke()
    }
    g.globalAlpha = .28; slab(56, 84, 8, '#17171c', [70, 70, 78]); g.globalAlpha = 1
    plane(56, 84, 0, [232, 232, 240], .02, .22)
    g.globalAlpha = .55; slab(40, 46, 4, '#1a1a20', sig.map(v => v * .7)); g.globalAlpha = 1
    plane(40, 46, 0, sig, .07, .7)
    slab(28, 0, 9, '#141418', [52, 52, 58])
    g.lineWidth = 1; g.strokeStyle = 'rgba(255,255,255,.2)'; g.stroke()
    }
    if (!(part & 2)) return
    // Leuchtband: jede Stufe hat ihr eigenes Muster, beim Übergang laufen die Säulen um
    const lit = (d: number, c: number) => d < 0 ? 0 : 1 + 4 * [.5 + .5 * Math.sin(c * .5), Math.abs(Math.sin(c * 2.4) * Math.cos(c * .31)), Math.exp(-(((c % 26) - 9) ** 2) / 26), 1 - (c % 26) / 26][d]
    const N = 52, R = 5, dot = Math.max(1, 4.2 * s)
    for (let group = 0; group < 2; group++) {
      g.beginPath()
      for (let c = 0; c < N; c++) { const v = lit(sa.device, c) + (lit(sb.device, c) - lit(sa.device, c)) * u
        const f = c / (N - 1), left = f < .56, x = left ? -316 + f / .56 * 632 : 356, y = left ? 276 : 236 - (f - .57) / .43 * 472
        for (let r = 0; r < R; r++) if ((R - r <= v + .5 ? 1 : 0) === group) { const X = px(x, y), Y = py(x, y, 56 + r * 10.5); g.rect(X - dot / 2, Y - dot / 2, dot, dot) } }
      g.globalAlpha = group ? .8 : .1; g.fillStyle = paint(sig[0], sig[1], sig[2]); g.fill()
    }
    g.globalAlpha = 1
  }

  // Beim Ein- und Ausklappen erst deckend auf eine eigene Fläche, dann als Ganzes blenden: sonst scheinen die Platten durch
  let buf: CanvasRenderingContext2D | null = null, body: CanvasRenderingContext2D | null = null, bodyKey = ''
  const drawDevice = (sa: Scene, sb: Scene, u: number, k: number, s: number, cx: number, cy: number, m: number[], fade: number) => {
    const alpha = clamp(k * 1.8 - .8) * fade
    if (alpha < .01) return
    // Steht das Gerät, ändert sich nur das Leuchtband: Körper einmal zeichnen, danach als Bild einsetzen
    if (alpha > .99 && k > .999) {
      const id = `${s.toFixed(4)}|${W}|${H}|${dpr}|${pal[1]}`
      body ??= document.createElement('canvas').getContext('2d')
      if (!body) return
      if (id !== bodyKey) { bodyKey = id; body.canvas.width = base.width; body.canvas.height = base.height; body.setTransform(dpr, 0, 0, dpr, 0, 0); paintDevice(body, sa, sb, u, 1, s, W / 2, H / 2, m, 1) }
      g.drawImage(body.canvas, Math.round((cx - W / 2) * dpr) / dpr, Math.round((cy - H / 2) * dpr) / dpr, W, H)
      return paintDevice(g, sa, sb, u, 1, s, cx, cy, m, 2)
    }
    if (alpha > .99) return paintDevice(g, sa, sb, u, k, s, cx, cy, m)
    buf ??= document.createElement('canvas').getContext('2d')
    if (!buf) return
    if (buf.canvas.width !== base.width || buf.canvas.height !== base.height) { buf.canvas.width = base.width; buf.canvas.height = base.height }
    buf.setTransform(dpr, 0, 0, dpr, 0, 0); buf.clearRect(0, 0, W, H)
    paintDevice(buf, sa, sb, u, k, s, cx, cy, m)
    g.globalAlpha = alpha; g.drawImage(buf.canvas, 0, 0, W, H); g.globalAlpha = 1
  }

  const drawPanel = (a: Panel | null, b: Panel | null, u: number, A: number[], B: number[], fade: number) => {
    const p = a ?? b, q = b ?? a
    if (!p || !q) return
    const mix = (x: number, y: number) => x + (y - x) * u, alpha = (a ? b ? 1 : 1 - clamp(u * 2.2) : clamp(u * 2.2 - 1.2)) * fade
    if (alpha < .01) return
    // Fehlt das Blatt auf einer Seite, bleibt es an seinem Platz und blendet nur
    const TA = a ? A : B, TB = b ? B : A
    const x = mix(TA[0] + p.x * TA[2], TB[0] + q.x * TB[2]), y = mix(TA[1] + p.y * TA[3], TB[1] + q.y * TB[3]), w = mix(p.w * TA[2], q.w * TB[2]), h = mix(p.h * TA[3], q.h * TB[3]), r = mix(p.r * TA[2], q.r * TB[2])
    const css = (m: number[], n: number[], k = 1) => `rgba(${Math.round(mix(m[0], n[0]))},${Math.round(mix(m[1], n[1]))},${Math.round(mix(m[2], n[2]))},${(mix(m[3], n[3]) * alpha * k).toFixed(3)})`
    const box = () => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h) }
    const edge = (e: Panel) => e.accent ? [...pal[1], .9] : e.edge, back = mix(p.back, q.back)
    if (back > .02) for (const t of [.045, -.03]) { g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(t * back); g.translate(-x - w / 2, -y - h / 2); g.fillStyle = css([18, 22, 36, 1], [18, 22, 36, 1], back); box(); g.fill(); g.strokeStyle = css([240, 243, 248, .16], [240, 243, 248, .16], back); g.lineWidth = 1; g.stroke(); g.restore() }
    g.fillStyle = css(p.fill, q.fill); box(); g.fill(); g.strokeStyle = css(edge(p), edge(q)); g.lineWidth = 1.2; g.stroke()
  }

  const draw = (a: Key, b: Key, u: number, ya: number, yb: number, da: number, db: number) => {
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, W, H)
    const place = (k: Key, y: number) => { const [bw, bh] = k.sc.box; if (k.sc.stretch) { const sx = k.w / bw, sy = Math.min(k.h / bh, sx * 1.5); return [k.x, y + (k.h - bh * sy) / 2, sx, sy] } const s = Math.min(k.w / bw, k.h / bh) * (k.sc.device >= 0 && W >= 700 ? .85 : 1); return [k.x + (k.w - bw * s) / 2, y + (k.h - bh * s) / 2, s, s] }
    const A = place(a, ya), B = place(b, yb), sa = a.sc, sb = b.sc, still = u <= 0 || u >= 1
    const fade = (a.alpha + (b.alpha - a.alpha) * ease(u)) * (a.far && !still ? 1 - .62 * Math.sin(Math.PI * u) : 1)
    if (fade < .01) return
    // Kippen: 0 flach auf der Seite, 1 liegt es auf dem Gerät
    const e = ease(u), ka = sa.device < 0 ? 0 : 1, kb = sb.device < 0 ? 0 : 1, k = ka + (kb - ka) * e
    mat = null
    if (k > .001) {
      const S = A[2] + (B[2] - A[2]) * e, m = W < 700 ? .56 : .6, t = (v: number, to: number) => v + (to - v) * k, M = [t(1, .866 * m), t(0, .5 * m), t(0, -.866 * m), t(1, .5 * m)]
      const cx = (a.x + a.w / 2) * (1 - e) + (b.x + b.w / 2) * e, my = (ya + a.h / 2) * (1 - e) + (yb + b.h / 2) * e, cy = my - 52 * S * k
      drawDevice(sa, sb, e, k, S, cx, cy, M, fade)
      mat = [M[0], M[1], M[2], M[3], cx - M[0] * cx - M[2] * my, cy - M[1] * cx - M[3] * my]
      g.setTransform(dpr * mat[0], dpr * mat[1], dpr * mat[2], dpr * mat[3], dpr * mat[4], dpr * mat[5])
    }
    drawPanel(sa.panel, sb.panel, e, A, B, fade)
    g.lineJoin = 'round'; g.globalAlpha = 1
    const thin = (W < 700 ? .92 : 1) * (1 + k * .35)
    let key = -1
    // Marken: dicke kurze Striche
    const ms = Math.min(A[2], A[3]), mt = Math.min(B[2], B[3])
    for (let i = 0; i < NM; i++) {
      const j = i * 4, v = still ? u : ease(clamp(u * 1.4 - i / NM * .4)), al = (sa.ms[j + 1] + (sb.ms[j + 1] - sa.ms[j + 1]) * v) * fade
      if (al < .02) continue
      const x0 = A[0] + sa.mp[j] * A[2], y0 = A[1] + sa.mp[j + 1] * A[3], x1 = A[0] + sa.mp[j + 2] * A[2], y1 = A[1] + sa.mp[j + 3] * A[3]
      const bow = still ? 0 : arch(v, i / NM, x0, y0, B[0] + sb.mp[j] * B[2], B[1] + sb.mp[j + 1] * B[3])
      const X0 = x0 + (B[0] + sb.mp[j] * B[2] - x0) * v, Y0 = y0 + (B[1] + sb.mp[j + 1] * B[3] - y0) * v + bow, X1 = x1 + (B[0] + sb.mp[j + 2] * B[2] - x1) * v, Y1 = y1 + (B[1] + sb.mp[j + 3] * B[3] - y1) * v + bow
      const lw = Math.max(.9, sa.ms[j + 2] * ms + (sb.ms[j + 2] * mt - sa.ms[j + 2] * ms) * v), cap = v < .5 ? sa.ms[j + 3] : sb.ms[j + 3], ca = pal[sa.ms[j]], cb = pal[sb.ms[j]]
      const r = ca[0] + (cb[0] - ca[0]) * v, gr = ca[1] + (cb[1] - ca[1]) * v, bl = ca[2] + (cb[2] - ca[2]) * v
      const sk = (((r >> 3) * 32 + (gr >> 3)) * 32 + (bl >> 3)) * 64 * 256 * 2 + Math.round(al * 40) * 512 + Math.round(lw * 5) * 2 + cap
      if (sk !== key) { if (key >= 0) g.stroke(); key = sk; g.beginPath(); g.strokeStyle = paint(r, gr, bl); g.globalAlpha = Math.min(1, Math.round(al * 40) / 40); g.lineWidth = lw; g.lineCap = cap ? 'round' : 'butt' }
      g.moveTo(X0, Y0); g.lineTo(X0 === X1 && Y0 === Y1 ? X1 + .01 : X1, Y1)
    }
    if (key >= 0) g.stroke()
    // Linien, erst die leisen, dann die Signale obenauf
    const fa = straight(sa), fb = straight(sb)
    g.lineCap = 'round'
    for (let pass = 0; pass < 2; pass++) {
      key = -1
      for (let i = 0; i < NL; i++) {
        const j = i * 4, v = still ? u : ease(clamp(u * 1.4 - i / NL * .4)), raw = sa.ls[j + 1] + (sb.ls[j + 1] - sa.ls[j + 1]) * v
        if ((raw > .7 ? 1 : 0) !== pass) continue
        const al = raw * fade
        run[i] = 0
        if (al < .02) continue
        const drift = ((i * .618 % 1) - .5) * 9, off = drift * (da + (db - da) * v) + (still ? 0 : arch(v, i / NL, A[0] + sa.lp[i * NP * 2 + NP] * A[2], A[1] + sa.lp[i * NP * 2 + NP + 1] * A[3], B[0] + sb.lp[i * NP * 2 + NP] * B[2], B[1] + sb.lp[i * NP * 2 + NP + 1] * B[3]))
        const lw = (sa.ls[j + 2] + (sb.ls[j + 2] - sa.ls[j + 2]) * v) * thin, ca = pal[sa.ls[j]], cb = pal[sb.ls[j]], r = ca[0] + (cb[0] - ca[0]) * v, gr = ca[1] + (cb[1] - ca[1]) * v, bl = ca[2] + (cb[2] - ca[2]) * v
        const sk = (((r >> 3) * 32 + (gr >> 3)) * 32 + (bl >> 3)) * 64 * 64 + Math.round(al * 40) * 64 + Math.round(lw * 10)
        if (sk !== key) { if (key >= 0) g.stroke(); key = sk; g.beginPath(); g.strokeStyle = paint(r, gr, bl); g.globalAlpha = Math.min(1, Math.round(al * 40) / 40); g.lineWidth = lw }
        run[i] = (v < .5 ? sa.ls[j + 3] : sb.ls[j + 3])
        const step = (v <= 0 || fb[i]) && (v >= 1 || fa[i]) && !run[i] ? NP - 1 : 1, base = i * NP * 2
        // Nur stille Hintergrundlinien driften, Signale bleiben genau am Platz
        const shift = raw > .7 || raw < .3 && (v <= 0 ? fa[i] : v >= 1 ? fb[i] : 0) ? (still ? 0 : off - drift * (da + (db - da) * v)) : off
        for (let p = 0; p < NP; p += step) {
          const n = base + p * 2, x = A[0] + sa.lp[n] * A[2], y = A[1] + sa.lp[n + 1] * A[3], X = x + (B[0] + sb.lp[n] * B[2] - x) * v, Y = y + (B[1] + sb.lp[n + 1] * B[3] - y) * v + shift
          wp[n] = X; wp[n + 1] = Y
          if (p) g.lineTo(X, Y); else g.moveTo(X, Y)
        }
      }
      if (key >= 0) g.stroke()
    }
    // Beschriftung: erst aus-, dann einblenden
    for (const [s, P, al] of [[sa, A, 1 - clamp(u * 4)], [sb, B, clamp(u * 4 - 3)]] as const) if (al > .02) s.labels.forEach(l => {
      const size = l.c === undefined ? Math.max(11, l.size * P[2]) : l.size * P[2], c = pal[l.c ?? 0]
      g.globalAlpha = al * fade * (l.a ?? 1); g.textAlign = l.mid ? 'center' : 'start'; g.fillStyle = paint(c[0], c[1], c[2])
      g.font = l.code ? `500 ${size}px "JetBrains Mono", ui-monospace, monospace` : `600 ${size}px "Plus Jakarta Sans", system-ui, sans-serif`
      g.fillText(l.s.split('|')[l.s.includes('|') && !german ? 1 : 0], P[0] + l.x * P[2], P[1] + l.y * P[3])
    })
  }

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame)
    const dt = Math.min(.1, (now - last) / 1000); last = now
    if (++tick % 40 === 0 && document.querySelectorAll('[data-flow]').length !== count) layout()
    if (keys.length < 2) { if (dirty) { dirty = false; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, base.width, base.height); o.clearRect(0, 0, over.width, over.height) } return }
    const s = window.scrollY
    // Bühnen blenden: überlappende lösen sich im Stand ab, alleinstehende beim Herein- und Hinausfahren
    for (const r of stages) {
      const into = r.prev ? (s - r.top + r.h * .22) / (r.h * .15) : (s - r.top + r.h * .85) / (r.h * .4), out = r.next ? (s - r.end + r.h * .34) / (r.h * .17) : (s - r.end - r.h * .4) / (r.h * .4)
      const v = (clamp(into) * (1 - clamp(out))).toFixed(2)
      if (v !== r.was) { r.was = v; r.stage.style.opacity = v; r.stage.style.pointerEvents = +v < .5 ? 'none' : '' }
    }
    if (Number.isNaN(pos) || Math.abs(s - pos) > H * 2.5) pos = s
    pos += (s - pos) * (1 - Math.exp(-dt * SOFT)); if (Math.abs(s - pos) < .3) pos = s
    let k = 0; while (k < keys.length - 2 && pos > keys[k + 1].at + keys[k + 1].hold) k++
    const a = keys[k], b = keys[k + 1], from = a.at + a.hold, to = b.at - b.lead, u = clamp((pos - from) / Math.max(1, to - from)), rest = u <= 0 ? a : u >= 1 ? b : null
    let ya = topOf(a, s), yb = topOf(b, s)
    const seen = (u < 1 && ya < H && ya + a.h > -40) || (u > 0 && yb < H && yb + b.h > -40)
    // Ruht die Szene im Fluss und war sie beim Zeichnen ganz im Bild, bleibt die Fläche dort hängen
    if (rest && rest.pin < 0 && rest.alpha > 0 && seen) {
      const y = rest.y - s
      if (held !== rest) hold(NaN)
      if (Number.isNaN(anchor) && y > 24 && y + rest.h < H - 24) { hold(s); held = rest }
      if (!Number.isNaN(anchor)) { ya = topOf(a, anchor); yb = topOf(b, anchor) }
    } else hold(NaN)
    const fixed = Number.isNaN(anchor), move = (k: Key) => k.pin < 0 ? 0 : (pos - k.at) / H
    const now2 = `${k}|${seen ? `${u.toFixed(4)}|${ya.toFixed(1)}|${yb.toFixed(1)}|${fixed ? pos.toFixed(0) : 'fest'}` : '-'}`
    if (dirty || now2 !== sign) { sign = now2; dirty = false; if (seen) draw(a, b, u, ya, yb, move(a), move(b)); else { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, base.width, base.height) } }
    // Signale laufen nur auf fertigen Diagrammen und brauchen kein Neuzeichnen der Szene
    const calm = seen && (u <= 0 || u >= 1) && (u >= 1 ? b : a).alpha > 0
    if (overDirty || calm) { o.setTransform(dpr, 0, 0, dpr, 0, 0); o.clearRect(0, 0, W, H); overDirty = false }
    if (calm) {
      const S = (u >= 1 ? b : a).sc; overDirty = true
      if (mat) o.setTransform(dpr * mat[0], dpr * mat[1], dpr * mat[2], dpr * mat[3], dpr * mat[4], dpr * mat[5])
      for (let i = 0; i < NL; i++) if (run[i]) { const t = (now / 3600 + i * .618) % 1, f = t * (NP - 1), p = Math.floor(f), n = (i * NP + p) * 2, m = f - p, c = pal[S.ls[i * 4]]; o.globalAlpha = Math.min(1, Math.sin(Math.PI * t) * 3); o.fillStyle = paint(c[0], c[1], c[2]); o.beginPath(); o.arc(wp[n] + (wp[n + 2] - wp[n]) * m, wp[n + 1] + (wp[n + 3] - wp[n + 1]) * m, W < 700 ? 2.6 : 3.2, 0, 7); o.fill() }
    }
  }
  layout(); raf = requestAnimationFrame(frame)
  const ro = new ResizeObserver(layout); ro.observe(document.body); ro.observe(base)
  const mo = new MutationObserver(layout); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'lang'] })
  document.fonts?.ready.then(layout)
  return () => { hold(NaN); for (const r of stages) r.stage.style.opacity = r.stage.style.pointerEvents = ''; cancelAnimationFrame(raf); ro.disconnect(); mo.disconnect() }
}

export function FlowCanvas() {
  const base = useRef<HTMLCanvasElement>(null), over = useRef<HTMLCanvasElement>(null)
  useEffect(() => start(base.current!, over.current!), [])
  return <div className="irf-flow" aria-hidden="true"><canvas ref={base} /><canvas ref={over} /></div>
}
