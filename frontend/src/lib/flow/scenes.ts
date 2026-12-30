// Diagramme als reine Geometrie: Linien (gleich viele Stützpunkte) und Marken (kurze dicke Striche: Punkte, Balken, Zellen).
// Jede Szene benutzt denselben Vorrat, dadurch lässt sich jede in jede andere überführen (siehe FlowCanvas).
// Alle Werte stammen aus einer festen Zufallsfolge und sind Illustration, keine Messdaten.
export const NL = 132 // Linien je Szene
export const NP = 28 // Stützpunkte je Linie
export const NM = 340 // Marken je Szene
export const INK = { text: 0, sig: 1, ok: 2 } as const
type Pt = number[]
type Line = { p: Pt[]; c: number; a: number; w: number; run: boolean }
type Mark = { x: number; y: number; X: number; Y: number; w: number; c: number; a: number; round: boolean }
export type Panel = { x: number; y: number; w: number; h: number; r: number; fill: number[]; edge: number[]; back: number; accent?: boolean }
// s: „deutsch|englisch“ oder ein Text für beide; c, a: Farbe und Deckkraft; code: Schreibmaschinenschrift, mid: mittig gesetzt
export type Label = { x: number; y: number; s: string; size: number; c?: number; a?: number; code?: boolean; mid?: boolean }
export type Scene = {
  box: [number, number]; stretch: boolean; device: number // Stufe auf dem Gerät, -1: flach auf der Seite
  panel: Panel | null; labels: Label[]
  lp: Float32Array; ls: Float32Array // Linien: Punkte; Farbe, Deckkraft, Stärke, läuft
  mp: Float32Array; ms: Float32Array // Marken: zwei Endpunkte; Farbe, Deckkraft, Stärke, rund
}

const { text, sig, ok } = INK
const TAU = Math.PI * 2
const rand = (n: number) => { const s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s) }
const seq = (n: number) => Array.from({ length: n }, (_, i) => i)
const polar = (cx: number, cy: number, r: number, w: number, sx = 1): Pt => [cx + Math.cos(w) * r * sx, cy + Math.sin(w) * r]
const arc = (cx: number, cy: number, r: number, from = 0, to = TAU, sx = 1) => seq(NP).map(i => polar(cx, cy, r, from + (to - from) * i / (NP - 1), sx))
const flow = (x: number, y: number, X: number, Y: number) => bez([x, y], [(x + X) / 2, y], [(x + X) / 2, Y], [X, Y])
const drop = (x: number, y: number, X: number, Y: number) => bez([x, y], [x, (y + Y) / 2], [X, (y + Y) / 2], [X, Y])
const sunflower = (cx: number, cy: number, n: number, k: number) => seq(n).map(i => polar(cx, cy, k * Math.sqrt(i + .5), i * 2.39996))
function bez(a: Pt, b: Pt, c: Pt, d: Pt): Pt[] {
  return seq(NP).map(i => { const t = i / (NP - 1), s = 1 - t, A = s * s * s, B = 3 * s * s * t, C = 3 * s * t * t, D = t * t * t; return [A * a[0] + B * b[0] + C * c[0] + D * d[0], A * a[1] + B * b[1] + C * c[1] + D * d[1]] })
}
// Auf genau NP Punkte bringen, Ecken bleiben scharf: zusätzliche Punkte gehen in die längsten Strecken.
function fit(p: Pt[]): Pt[] {
  if (p.length === NP) return p
  if (p.length > NP) return seq(NP).map(i => p[Math.round(i * (p.length - 1) / (NP - 1))])
  const len = p.slice(1).map((q, i) => Math.hypot(q[0] - p[i][0], q[1] - p[i][1])), n = len.map(() => 1)
  for (let k = p.length; k < NP; k++) { let m = 0; len.forEach((l, i) => { if (l / n[i] > len[m] / n[m]) m = i }); n[m]++ }
  return [p[0], ...len.flatMap((_, i) => seq(n[i]).map(j => { const u = (j + 1) / n[i]; return [p[i][0] + (p[i + 1][0] - p[i][0]) * u, p[i][1] + (p[i + 1][1] - p[i][1]) * u] }))]
}

class Sketch {
  lines: Line[] = []; marks: Mark[] = []; panel: Panel | null = null; labels: Label[] = []
  line(p: Pt[], a = .4, c: number = text, w = 1.2, run = false) { this.lines.push({ p: fit(p), a, c, w, run }); return this }
  dot(x: number, y: number, r = 2, a = .85, c: number = text) { this.marks.push({ x, y, X: x, Y: y, w: r * 2, a, c, round: true }); return this }
  bar(x: number, y: number, X: number, Y: number, w: number, a = .4, c: number = text) { this.marks.push({ x, y, X, Y, w, a, c, round: false }); return this }
  ring(x: number, y: number, r: number, a = .8, c: number = text, w = 1.2) { return this.line(arc(x, y, r), a, c, w) }
  target(x: number, y: number, r = 11, c: number = sig) { return this.ring(x, y, r, 1, c, 1.7).dot(x, y, 3, 1, c).bar(x - r - 7, y, x - r, y, 1.6, 1, c).bar(x + r, y, x + r + 7, y, 1.6, 1, c).bar(x, y - r - 7, x, y - r, 1.6, 1, c).bar(x, y + r, x, y + r + 7, 1.6, 1, c) }
  check(x: number, y: number, r = 11, c: number = ok) { return this.ring(x, y, r, 1, c, 1.6).line([[x - r * .42, y], [x - r * .12, y + r * .32], [x + r * .44, y - r * .32]], 1, c, 1.8) }
  // Agent als Rechenkern: Orbit, Sternpolygone, Kern
  agent(x: number, y: number, r: number, v: number) {
    const n = 5 + v % 4, at = (i: number) => polar(x, y, r * .62, i / n * TAU - Math.PI / 2)
    this.line(arc(x, y, r, v, v + 4.4), .95, sig, 1.4).line(arc(x, y, r * .84), .3)
    for (const k of [1, 2]) this.line(seq(n + 1).map(i => at(i * k % n)), .4, text, 1)
    seq(n).forEach(i => this.dot(...(at(i) as [number, number]), Math.max(1.5, r * .055)))
    return this.dot(x, y, Math.max(2.4, r * .1), 1, sig)
  }
  // Gleich große Listen: überzählige Plätze liegen unsichtbar auf vorhandenen Teilen. Danach in gleich volle Spalten geteilt und
  // je Spalte nach Höhe geordnet: so wird oben links wieder oben links, und beim Übergang fließen die Teile, statt sich zu kreuzen.
  done(w: number, h: number, stretch = false): Scene {
    const spread = <A, >(list: A[], x: (a: A) => number, y: (a: A) => number, n: number, col: number) => { const s = [...list].sort((a, b) => x(a) - x(b) || y(a) - y(b)); let last = -1
      const all = seq(n).map(i => { const k = Math.floor(i * s.length / n), first = k !== last; last = k; return { it: s[k], first } })
      return seq(Math.ceil(n / col)).flatMap(c => all.slice(c * col, (c + 1) * col).sort((a, b) => y(a.it) - y(b.it))) }
    // Alle stillen Linien laufen von links nach rechts, sonst klappen sie beim Übergang um
    this.lines.forEach(l => { const a = l.p[0], b = l.p[NP - 1]; if (!l.run && b[0] - a[0] + (b[1] - a[1]) * .3 < 0) l.p.reverse() })
    if (this.lines.length > NL || this.marks.length > NM) console.warn('flow: Szene zu groß', this.lines.length, this.marks.length)
    if (!this.lines.length) this.line([[w / 2, h / 2], [w / 2 + 1, h / 2]], 0)
    if (!this.marks.length) this.lines.forEach(l => this.dot(l.p[14][0], l.p[14][1], 1, 0))
    const lp = new Float32Array(NL * NP * 2), ls = new Float32Array(NL * 4), mp = new Float32Array(NM * 4), ms = new Float32Array(NM * 4)
    spread(this.lines, l => l.p[0][0] + l.p[NP - 1][0], l => l.p[0][1] + l.p[NP - 1][1], NL, 12).forEach(({ it, first }, i) => { it.p.forEach((q, j) => { lp[(i * NP + j) * 2] = q[0]; lp[(i * NP + j) * 2 + 1] = q[1] }); ls.set([it.c, first ? it.a : 0, it.w, first && it.run ? 1 : 0], i * 4) })
    spread(this.marks, m => m.x + m.X, m => m.y + m.Y, NM, 20).forEach(({ it, first }, i) => { mp.set([it.x, it.y, it.X, it.Y], i * 4); ms.set([it.c, first ? it.a : 0, it.w, it.round ? 1 : 0], i * 4) })
    return { box: [w, h], stretch, device: -1, panel: this.panel, labels: this.labels, lp, ls, mp, ms }
  }
}
const CARD = { fill: [18, 18, 22, .82], edge: [232, 232, 240, .17], back: 0 }

/* ---------- Sicherheitsfreigabe ---------- */
function clearance() {
  const s = new Sketch()
  s.panel = { x: 190, y: 62, w: 220, h: 316, r: 12, ...CARD, fill: [22, 21, 24, .94], accent: true }
  s.line([[288, 0], [299, 74]], .4).line([[312, 0], [301, 74]], .4).line([[282, 79], [318, 79]], .4, text, 5)
  seq(30).forEach(i => s.line(arc(...(polar(300, 184, 38, i / 30 * TAU) as [number, number]), 46), .17, text, 1))
  s.agent(300, 184, 46, 3)
  ;[[52, 84], [30, 220], [52, 356], [548, 84], [570, 220], [548, 356]].forEach(([x, y], i) => { const l = x < 300, row = (Math.floor(y / 140) - 1) * 34
    seq(5).forEach(j => s.line(flow(l ? x + 24 : x - 24, y + (j - 2) * 2.4, l ? 190 : 410, 220 + row + (j - 2) * 5), j === 2 ? .95 : .2, j === 2 ? sig : text, 1.2, j === 2))
    s.agent(x, y, 22, i) })
  ;[[296, 92], [310, 64], [324, 78]].forEach(([y, w]) => s.bar(216, y, 216 + w, y, 4))
  seq(34).filter(i => rand(i + 4) > .34).forEach(i => s.bar(216 + i * 5, 342, 216 + i * 5, 360, 1.6, .7))
  return s.check(376, 308, 15, sig).done(600, 440)
}

/* ---------- Ablauf ---------- */
const TREE = [0, 1, 2, 2, 1, 2, 3, 3, 2, 1, 2, 2, 0, 1, 1]
function access() {
  const s = new Sketch(), rows = TREE.map((d, i) => ({ x: 26 + d * 18, y: 52 + i * 24, w: 44 + rand(i + 2) * 74 }))
  rows.forEach(({ x, y, w }, i) => {
    if (TREE[i]) { let j = i - 1; while (TREE[j] >= TREE[i]) j--; s.line([[x - 12, rows[j].y + 6], [x - 12, y], [x - 4, y]], .16) }
    s.bar(x, y, x + 7, y, 7, TREE[i + 1] > TREE[i] ? .8 : .35).bar(x + 15, y, x + 15 + w, y, 4)
    s.line(flow(x + w + 22, y, 330, 220 + (i - 7) * 2.2), i % 4 === 1 ? .95 : .34, i % 4 === 1 ? sig : text, 1.2, i % 4 === 1)
  })
  s.line([[330, 184], [330, 256]], .8, text, 1.6).line([[336, 184], [336, 256]], .8, text, 1.6)
  s.line([[323, 164], [343, 164], [343, 179], [323, 179], [323, 164]], 1, sig, 1.5).line([[327, 164], [327, 158], [330, 153], [333, 152], [336, 153], [339, 158], [339, 164]], 1, sig, 1.5)
  s.labels = [{ x: 304, y: 140, s: 'read-only', size: 12 }]
  seq(11).forEach(i => s.line(flow(336, 220 + (i - 5) * 3, 418, 220 + (i - 5) * 9), .8, sig))
  s.ring(484, 220, 58, .25).ring(484, 220, 104, .14)
  sunflower(484, 220, 92, 5.2).forEach(([x, y]) => s.dot(x, y, 1.5, .8))
  seq(120).forEach(i => { const w = i / 120 * TAU, a = polar(484, 220, 63, w), b = polar(484, 220, 67 + rand(i) ** 2 * 34, w), hot = i > 19 && i < 40; s.bar(a[0], a[1], b[0], b[1], 1.6, hot ? 1 : .6, hot ? sig : text) })
  return s.done(600, 440)
}
function examine() {
  const s = new Sketch(), C = 24, R = 12, x0 = 14, y0 = 116, p = 21.4
  const heat = (c: number, r: number) => Math.min(1, Math.max(0, .34 + .3 * Math.sin(c * .4 + r * .28) * Math.cos(r * .55 - c * .12) + (rand(c * 31 + r * 7) - .5) * .5))
  const hits = [[5, 3], [12, 8], [18, 4]]
  seq(C).forEach(c => { const sum = seq(R).reduce((n, r) => n + heat(c, r), 0) / R; s.bar(x0 + c * p + 9, 104, x0 + c * p + 9, 104 - (sum - .12) * 190, 8, .4)
    seq(R).forEach(r => { const hit = hits.some(h => h[0] === c && h[1] === r), v = heat(c, r), y = y0 + r * p + 9; s.bar(x0 + c * p, y, x0 + c * p + 18, y, 18, hit ? 1 : [.06, .13, .26, .44, .62][Math.min(4, Math.floor(v * 5))], hit ? sig : text) }) })
  seq(R).forEach(r => { const sum = seq(C).reduce((n, c) => n + heat(c, r), 0) / C; s.bar(x0 + C * p + 10, y0 + r * p + 9, x0 + C * p + 10 + (sum - .12) * 150, y0 + r * p + 9, 8, .4) })
  hits.forEach(([c, r]) => { const x = x0 + c * p - 4, y = y0 + r * p - 4; s.line([[x, y], [x + 26, y], [x + 26, y + 26], [x, y + 26], [x, y]], 1, sig, 1.7).line([[x + 13, 104], [x + 13, y]], .5, sig).line([[x + 26, y + 13], [x0 + C * p + 8, y + 13]], .5, sig) })
  s.line([[x0, 106], [x0 + C * p, 106]], .3).line([[x0 + C * p + 6, y0], [x0 + C * p + 6, y0 + R * p]], .3)
  // Gitterlinien geben dem Morph genug Material
  seq(C + 1).forEach(c => s.line([[x0 + c * p - 1.7, y0 - 2], [x0 + c * p - 1.7, y0 + R * p - 1]], .07)); seq(R + 1).forEach(r => s.line([[x0 - 2, y0 + r * p - 1.7], [x0 + C * p - 1, y0 + r * p - 1.7]], .07))
  return s.done(600, 440)
}
const LAYERS = [3, 5, 7, 7, 5, 1]
const node = (l: number, i: number): [number, number] => [36 + l * 105, 146 + (i - (LAYERS[l] - 1) / 2) * 38 + (rand(l * 9 + i) - .5) * 14]
function verify() {
  const s = new Sketch(), route = [1, 3, 2, 5, 1, 0]
  LAYERS.slice(0, 5).forEach((n, l) => seq(n).forEach(i => new Set(seq(3).map(j => Math.floor(rand(l * 50 + i * 7 + j) * LAYERS[l + 1]))).forEach(to => s.line(flow(...node(l, i), ...node(l + 1, to)), .24))))
  LAYERS.forEach((n, l) => seq(n).forEach(i => s.dot(...node(l, i), 3.4, .9)))
  route.forEach((n, l) => { const [x, y] = node(l, n); if (l < 5) s.line(flow(x, y, ...node(l + 1, route[l + 1])), 1, sig, 2, true).ring(x, y, 9, 1, sig, 1.6).dot(x, y, 3.6, 1, sig); else s.target(x, y) })
  const risk = (u: number): Pt => [36 + u * 528, 410 - 88 * Math.exp(-((Math.log(u * 6 + .25) - .35) ** 2) / .5)]
  s.line(seq(NP).map(i => risk(i / (NP - 1))), .85, text, 1.5).line([[36, 410], [564, 410]], .4)
  seq(60).forEach(i => { const u = i / 59, [x, y] = risk(u); s.bar(x, 409, x, Math.min(408, y + 3), 5, u > .64 ? .85 : .1, u > .64 ? sig : text) })
  seq(21).forEach(i => s.bar(36 + i * 26.4, 412, 36 + i * 26.4, i % 5 ? 416 : 420, 1.3))
  return s.line([[450, 330], [450, 410]], 1, sig, 1.7).line([[444, 330], [456, 330]], 1, sig, 1.7).done(600, 440)
}
const SRC = [[0, 60, 34], [1, 90, 40, 26], [1, 48, 110], [2, 70, 30, 88], [2, 120, 52], [2, 84, 66, 40], [2, 52, 96, 60], [1, 40], [1, 104, 38], [0, 28]]
const STEPS = [9, 9, 8, 8, 6, 5, 5, 3, 2, 2, 1, 0, 0]
function fix() {
  const s = new Sketch(); s.panel = { x: 20, y: 24, w: 560, h: 236, r: 10, ...CARD }
  s.line([[54, 24], [54, 260]], .15).bar(54, 121, 580, 121, 42, .13, sig).bar(54, 163, 580, 163, 42, .13, ok)
  SRC.forEach(([ind, ...w], i) => { const y = 48 + i * 21, c = i === 3 || i === 4 ? sig : i === 5 || i === 6 ? ok : text; let x = 74 + ind * 22; w.forEach(n => { s.bar(x, y, x + n, y, 4.5, c === text ? .38 : .95, c); x += n + 10 }); s.bar(34, y, 41, y, 1.4)
    if (c !== text) { s.line([[60, y], [67, y]], 1, c, 1.6); if (c === ok) s.line([[63.5, y - 3.5], [63.5, y + 3.5]], 1, c, 1.6) } })
  s.line([[112, 111], [336, 111]], 1, sig, 1.5).line([[112, 132], [300, 132]], 1, sig, 1.5)
  seq(4).forEach(i => s.line([[40, 308 + i * 30], [560, 308 + i * 30]], .13)); seq(13).forEach(i => s.line([[40 + i * 42, 300], [40 + i * 42, 398]], .07).bar(40 + i * 42, 398, 40 + i * 42, 404, 1.3))
  STEPS.forEach((v, i) => { if (i) { const a = 398 - STEPS[i - 1] * 10, b = 398 - v * 10, x = 40 + i * 42; s.line([[x - 42, a], [x, a], [x, b]], 1, ok, 1.8, true); if (a !== b) s.dot(x, b, 3.4, 1, ok); seq(4).forEach(j => s.bar(x - 38 + j * 10, 397, x - 38 + j * 10, a + 3, 7, a > 395 ? 0 : .16, ok)) } })
  return s.check(560, 398).done(600, 440)
}

/* ---------- Prüfumfang: liegt jeweils auf einer Karte ---------- */
const card = () => { const s = new Sketch(); s.panel = { x: 0, y: 0, w: 680, h: 440, r: 26, ...CARD, fill: [18, 18, 22, 0], edge: [232, 232, 240, 0] }; return s }
function deps() {
  const s = card(), cx = 340, cy = 220, at = (n: number, r: number) => (i: number) => polar(cx, cy, r, (i + .5) / n * TAU, 1.6), d1 = at(7, 58), d2 = at(21, 118), d3 = at(63, 180)
  ;[58, 118, 180].forEach(r => s.line(arc(cx, cy, r, 0, TAU, 1.6), .13))
  seq(63).forEach(i => s.line([[cx, cy], d1(Math.floor(i / 9)), d2(Math.floor(i / 3)), d3(i)], .22).dot(...(d3(i) as [number, number]), 2, .8))
  seq(21).forEach(i => s.dot(...(d2(i) as [number, number]), 3, .9)); seq(7).forEach(i => s.dot(...(d1(i) as [number, number]), 4.4))
  const way = [d3(40), d2(13), d1(4)]; way.slice(1).forEach(([x, y]) => s.dot(x, y, 4.6, 1, sig))
  return s.line([...way, [cx, cy]], 1, sig, 2, true).target(way[0][0], way[0][1], 10).ring(cx, cy, 12, 1, text, 1.6).dot(cx, cy, 5).done(680, 440)
}
function roles() {
  const s = card(), X = (c: number) => 176 + c * 34, Y = (r: number) => 72 + r * 37, may = (r: number) => Math.ceil(13 - r * 1.45)
  const br = (a: number, b: number, x: number, xa: number, xb = xa): Pt[] => [[xa, a], [x, a], [x, b], [xb, b]]
  ;[br(Y(0), Y(1), 124, 156), br(Y(2), Y(3), 132, 156), br(Y(4), Y(5), 126, 156), br(Y(6), Y(7), 134, 156), br(Y(.5), Y(2.5), 96, 124, 132), br(Y(4.5), Y(6.5), 100, 126, 134), br(Y(1.5), Y(5.5), 68, 96, 100), br(Y(3.5), Y(8), 44, 68, 156)].forEach(p => s.line(p, .5, text, 1.3))
  seq(14).forEach(c => s.line([[X(c), 52], [X(c), 388]], .1)); seq(9).forEach(r => s.line([[164, Y(r)], [X(13) + 12, Y(r)]], .1))
  seq(9).forEach(r => seq(14).forEach(c => s.dot(X(c), Y(r), c < may(r) - 4 ? 7.4 : c < may(r) ? 4.6 : 1.8, c < may(r) - 4 ? .35 + rand(r * 14 + c) * .55 : c < may(r) ? .3 : .22)))
  s.line(seq(9).flatMap(k => { const r = 8 - k, x = X(may(r)) - 17; return [[x, Y(r) + 18], [x, Y(r) - 18]] }), 1, ok, 1.7)
  return s.line([[164, Y(6)], [X(11) - 12, Y(6)]], .8, sig, 1.4, true).line([[X(11), 52], [X(11), Y(6) - 12]], .8, sig, 1.4).target(X(11), Y(6), 11).done(680, 440)
}
function gates() {
  const s = card(), AX = [70, 230, 390, 610], way = (y: number[]) => bezChain(y.map((v, k) => [AX[k], v]))
  seq(64).forEach(i => { const y = [56 + i * 5.2, 60 + rand(i + 1) * 320, 60 + rand(i + 40) * 320, 60 + rand(i + 80) * 320], may = rand(i + 40) < .58, hot = i % 16 === 5
    s.line(way(may ? y : y.slice(0, 3)), may ? hot ? .9 : .27 : .16, may && hot ? ok : text, 1.2, may && hot); if (!may) s.bar(397, y[2] - 4, 397, y[2] + 4, 1.5, .8) })
  AX.forEach(x => { s.line([[x, 44], [x, 396]], .85, text, 1.5); seq(18).forEach(i => s.bar(x - (i % 4 ? 4 : 8), 50 + i * 20, x + (i % 4 ? 4 : 8), 50 + i * 20, 1.3, .7)) })
  return s.bar(390, 246, 390, 382, 14, .2, sig).line(way([230, 320, 312, 150]), 1, sig, 2.2, true).target(390, 312, 10).done(680, 440)
}
function bezChain(p: Pt[]): Pt[] {
  const n = p.length - 1
  return seq(NP).map(i => { const u = i / (NP - 1) * n, k = Math.min(n - 1, Math.floor(u)), t = u - k, e = t * t * (3 - 2 * t); return [p[k][0] + (p[k + 1][0] - p[k][0]) * t, p[k][1] + (p[k + 1][1] - p[k][1]) * e] })
}
function leak() {
  const s = card(), src = [[50, 134], [158, 224], [248, 334], [358, 400]], dst = [[50, 160], [184, 268], [292, 358], [384, 400]]
  seq(84).forEach(i => { const k = i % 4, bad = i % 21 === 6, d = bad ? 3 : Math.floor(rand(i + 5) * 3), at = (b: number[], u: number) => b[0] + 3 + u * (b[1] - b[0] - 6)
    s.line(flow(98, at(src[k], rand(i + 20)), 582, at(dst[d], rand(i + 60))), bad ? 1 : i % 17 === 4 ? .85 : .2, bad ? sig : i % 17 === 4 ? ok : text, bad ? 1.9 : 1.2, bad || i % 17 === 4) })
  src.forEach(([a, b]) => { s.bar(92, a, 92, b, 9, .85); seq(4).forEach(i => { const y = a + 6 + i * (b - a - 12) / 3; s.bar(50, y, 62 + rand(a + i) * 16, y, 1.5) }) })
  dst.forEach(([a, b], j) => { s.bar(588, a, 588, b, 9, j === 3 ? 1 : .85, j === 3 ? sig : text); if (j < 3) seq(4).forEach(i => { const y = a + 6 + i * (b - a - 12) / 3; s.bar(604, y, 614 + rand(a + i) * 20, y, 1.5) }) })
  return s.target(626, 392, 9).done(680, 440)
}
function switches() {
  const s = card(), off: Record<number, number> = { 2: 560, 5: 110, 8: 520 }
  seq(26).forEach(i => s.line([[70 + i * 21.6, 48], [70 + i * 21.6, 392]], i % 5 ? .05 : .15).bar(70 + i * 21.6, 392, 70 + i * 21.6, i % 5 ? 397 : 402, 1.4))
  seq(10).forEach(i => { const y = 66 + i * 34, lo = 180 + rand(i + 3) * 160, w = 76 + rand(i + 13) * 88, mid = lo + w * (.3 + rand(i + 23) * .4), bad = off[i]
    s.line([[70, y], [610, y]], .14).bar(lo, y, lo + w, y, 15, .13).line([[lo, y - 7.5], [lo + w, y - 7.5], [lo + w, y + 7.5], [lo, y + 7.5], [lo, y - 7.5]], .4)
    if (bad) s.line([[bad, y], [mid, y]], .9, sig, 1.5, true).ring(bad, y, 6, 1, sig, 1.7).dot(mid, y, 5, 1, ok); else s.bar(mid - 13, y, mid + 13, y, 1.5, .8).dot(mid, y, 4.2) })
  return s.done(680, 440)
}

/* ---------- Das bekommen Sie: fünf Bilder, die am Ende im Bericht zusammenlaufen ---------- */
type At = [number, number]
const AREAS = ['Webanwendungen|Web apps', 'Mobile Apps|Mobile apps', 'APIs', 'Cloud', 'Quellcode|Source code', 'Abhängigkeiten|Dependencies']
// Prüfumfang als Polarraster: sechs Sektoren, jede Zelle eine Prüfung
function coverage() {
  const s = new Sketch(), cx = 350, cy = 280, gap = .07
  seq(6).forEach(i => { const from = i * TAU / 6 - TAU / 4 + gap, wide = TAU / 6 - gap * 2
    seq(7).forEach(k => seq(7).forEach(j => { const r = 78 + k * 20, w = from + wide * (j + .5) / 7, half = wide / 7 * .39, a = polar(cx, cy, r, w - half), b = polar(cx, cy, r, w + half), v = rand(i * 60 + k * 7 + j); s.bar(a[0], a[1], b[0], b[1], 12, v > .97 ? 1 : .14 + v * .72, v > .97 ? sig : ok) }))
    s.line(arc(cx, cy, 214, from, from + wide), .8, text, 1.6).line(arc(cx, cy, 58, from, from + wide), .4)
    s.line([polar(cx, cy, 214, from + wide / 2), polar(cx, cy, 226, from + wide / 2)], .8, text, 1.4)
    const p = polar(cx, cy, i % 3 === 1 ? 288 : 246, from + wide / 2, 1.02); s.labels.push({ x: p[0], y: p[1] + 5, s: AREAS[i], size: 15, mid: true }) })
  seq(26).forEach(i => s.line([polar(cx, cy, 64, -.5 - i * .02), polar(cx, cy, 208, -.5 - i * .02)], .5 - i * .018))
  return s.line([polar(cx, cy, 20, -.5), polar(cx, cy, 214, -.5)], 1, text, 1.8).ring(cx, cy, 20, .9, ok, 1.8).dot(cx, cy, 5, 1, ok).done(700, 560)
}
// Ausnutzbarkeit als Höhenkarte: der Angriffspfad steigt vom Rand bis zu den Daten
function exploit() {
  const s = new Sketch(), cx = 350, cy = 236, rim = (r: number, w: number) => polar(cx, cy, r * (1 + .13 * Math.sin(w * 2 + .6) + .08 * Math.sin(w * 3 + r * .012) + .05 * Math.sin(w * 5 - r * .02)), w, 1.12)
  seq(20).forEach(i => s.line(seq(NP).map(j => rim(24 + i * 11, j / (NP - 1) * TAU)), i % 4 ? .24 : .72, i < 5 ? sig : text, i % 4 ? 1.1 : 1.6))
  seq(120).forEach(i => { const w = rand(i + 3) * TAU, a = rim(30 + rand(i + 50) * 205, w), b = polar(a[0], a[1], 7, w); s.bar(a[0], a[1], b[0], b[1], 1.2, .4) })
  const way: At[] = [[46, 500], [150, 398], [236, 330], [350, 236]]
  s.line(bez(way[0], [96, 380], [190, 470], way[2]), 1, sig, 2.4, true).line(bez(way[2], [262, 268], [330, 300], way[3]), 1, sig, 2.4, true)
  s.ring(way[0][0], way[0][1], 9, 1, sig, 1.8).dot(way[0][0], way[0][1], 3.5, 1, sig).ring(way[2][0], way[2][1], 9, 1, sig, 1.8).dot(way[2][0], way[2][1], 3.5, 1, sig).target(cx, cy, 14)
  s.labels.push({ x: 68, y: 516, s: 'Einstieg|Entry point', size: 16 }, { x: 254, y: 352, s: 'Fremdes Konto|Another account', size: 16 }, { x: 384, y: 230, s: 'Kundendaten|Customer data', size: 16 })
  return s.done(640, 540)
}
// Codestelle mit Änderung, darunter läuft der übrige Code weiter
function patch() {
  const s = new Sketch(), row = (i: number) => 124 + i * 31, code = (y: number, t: string, c: number) => s.labels.push({ x: 104, y: y + 5.5, s: t, size: 16.5, c, code: true })
  s.panel = { x: 16, y: 30, w: 608, h: 480, r: 14, fill: [13, 14, 19, .94], edge: [232, 232, 240, .2], back: 0 }
  s.line([[16, 84], [624, 84]], .16).labels.push({ x: 40, y: 63, s: 'orders.ts', size: 16, code: true }, { x: 570, y: 63, s: 'CWE-639', size: 14, a: .75, mid: true })
  s.line([[84, 84], [84, 510]], .14)
  seq(12).forEach(i => { const y = row(i); s.bar(46, y, 62, y, 2, .4); if (i === 5 || i === 6) return
    let x = 104 + [0, 1, 1, 2, 2, 0, 0, 2, 1, 0, 0, 1][i] * 26; seq(2 + Math.floor(rand(i + 9) * 4)).forEach(j => { const w = 26 + rand(i * 9 + j) * 78; if (x + w < 590) s.bar(x, y, x + w, y, 7, j % 3 === 1 ? .5 : .2, j % 5 === 3 ? ok : text); x += w + 12 }) })
  s.bar(17, row(5), 623, row(5), 29, .17, sig).bar(17, row(6), 623, row(6), 29, .2, ok).bar(18, row(5), 21, row(5), 29, 1, sig).bar(18, row(6), 21, row(6), 29, 1, ok)
  code(row(5), 'return db.order.find(id)', sig); code(row(6), 'return db.order.find(id, { owner: user.id })', ok)
  return s.done(640, 540)
}
// Schweregrad als Messuhr, darunter die Normen, auf die er sich stützt
function severity() {
  const s = new Sketch(), cx = 310, cy = 296, at = (v: number) => Math.PI + v / 10 * Math.PI
  ;([[0, 3.9, .3, text], [4, 6.9, .65, text], [7, 8.9, .95, sig], [9, 10, .45, sig]] as const).forEach(([a, b, o, c]) => s.line(arc(cx, cy, 232, at(a) + .008, at(b) - .008), o, c, 9))
  seq(101).forEach(i => { const w = at(i / 10), a = polar(cx, cy, 218, w), b = polar(cx, cy, i % 10 ? i % 5 ? 211 : 206 : 198, w); s.bar(a[0], a[1], b[0], b[1], i % 10 ? 1.2 : 2, i % 10 ? .5 : .95) })
  seq(11).forEach(i => { const p = polar(cx, cy, 182, at(i)); s.labels.push({ x: p[0], y: p[1] + 5, s: String(i), size: 14, mid: true, a: .8 }) })
  seq(90).forEach(i => { const v = i / 9, k = Math.exp(-((v - 7.4) ** 2) / 1.6) + .55 * Math.exp(-((v - 4.6) ** 2) / 2.4), a = polar(cx, cy, 84, at(v)), b = polar(cx, cy, 90 + k * 62 * (.72 + rand(i) * .28), at(v)); s.bar(a[0], a[1], b[0], b[1], 2, .3 + k * .4, v >= 7 ? sig : text) })
  s.line([polar(cx, cy, 72, at(7.5)), polar(cx, cy, 226, at(7.5))], 1, sig, 3).labels.push({ x: cx, y: cy - 14, s: '7,5|7.5', size: 44, mid: true }, { x: cx, y: cy + 14, s: 'CVSS hoch|CVSS high', size: 15, c: sig, mid: true })
  ;['OWASP ASVS', 'OWASP Top 10', 'CWE-639'].forEach((t, i) => { const x = 100 + i * 210; seq(7).forEach(j => s.line(drop(cx + (i - 1) * 40 + (j - 3) * 3, 334, x + (j - 3) * 2, 420), j === 3 ? .9 : .16, j === 3 ? ok : text, 1.3, j === 3)); s.check(x, 440, 18); s.labels.push({ x, y: 488, s: t, size: 16, mid: true }) })
  return s.done(620, 510)
}
// Eigener Server in Graz, gespeist aus Wasserkraft
function graz() {
  const s = new Sketch(), X = 372, Y = 96, w = 196, h = 372
  seq(26).forEach(i => { const v = i / 25 - .5, on = i % 6 === 3; s.line(seq(NP).map(j => { const u = j / (NP - 1), k = (1 - u) ** 1.3; return [16 + u * (X - 16), 282 + v * (54 + 250 * k) + Math.sin(u * 13 + i * .32) * 17 * k] }), on ? 1 : .24, on ? ok : text, on ? 1.8 : 1.1, on) })
  s.line([[X, Y], [X + w, Y], [X + w, Y + h], [X, Y + h], [X, Y]], .95, text, 2).line([[X + 8, Y + 8], [X + w - 8, Y + 8], [X + w - 8, Y + h - 8], [X + 8, Y + h - 8], [X + 8, Y + 8]], .3)
  seq(10).forEach(i => { const y = Y + 16 + i * 34.4, hot = i === 4; s.line([[X + 16, y], [X + w - 16, y], [X + w - 16, y + 27], [X + 16, y + 27], [X + 16, y]], hot ? 1 : .5, hot ? ok : text, hot ? 1.8 : 1.1)
    seq(11).forEach(j => s.bar(X + 28 + j * 8, y + 8, X + 28 + j * 8, y + 19, 3, .16 + rand(i * 11 + j) * .5)); seq(3).forEach(j => s.dot(X + w - 30 - j * 12, y + 13.5, 2.8, rand(i * 3 + j) > .25 || hot ? 1 : .25, rand(i * 3 + j) > .25 || hot ? ok : text)) })
  const px = X + w / 2; s.line([[px, 82], [px - 13, 60], [px - 18, 46], [px - 13, 32], [px, 26], [px + 13, 32], [px + 18, 46], [px + 13, 60], [px, 82]], 1, ok, 2.2).dot(px, 46, 5.5, 1, ok)
  s.labels.push({ x: px + 32, y: 54, s: 'Graz', size: 21 }, { x: px, y: 498, s: 'Eigener Server|Our own server', size: 16, mid: true }, { x: 16, y: 498, s: 'Ökostrom aus der Steiermark|Green power from Styria', size: 16 })
  return s.done(620, 520)
}
// Der Bericht im Obsidian-Stil. Musterbericht mit einem durchgehenden Beispiel (fremde Bestellung lesbar, CWE-639, ohne Anmeldung CVSS 7,5)
function report() {
  const s = new Sketch(), say = (x: number, y: number, t: string, size = 11, c: number = text, a = 1, code = false) => s.labels.push({ x, y, s: t, size, c, a, code })
  s.panel = { x: 62, y: 22, w: 436, h: 614, r: 6, fill: [8, 11, 22, 1], edge: [240, 243, 248, .3], back: 1 }
  seq(8).forEach(i => { const a = polar(106, 64, 13, i / 8 * Math.PI), b = polar(106, 64, -13, i / 8 * Math.PI); s.line([a, b], .95, ok, 1.4) })
  say(134, 62, 'Prüfbericht|Security report', 17); say(134, 77, 'Penetrationstest und Code Review|Penetration test and code review', 10.5, text, .75); say(414, 62, 'RFI-IRFOS', 10.5); say(414, 77, 'Muster|Sample', 10.5, text, .75)
  ;['Abdeckung|Coverage', 'Angriffspfad|Attack path', 'Fix im Code|Fix in the code'].forEach((t, i) => say(92, [118, 226, 344][i], t, 13)); say(392, 226, 'CVSS 7,5 hoch|CVSS 7.5 high', 11, sig)
  s.line([[92, 92], [468, 92]], .22).line([[92, 206], [468, 206]], .22)
  ;['Webanwendungen|Web applications', ...AREAS.slice(1)].forEach((t, i) => { const x = 92 + (i % 2) * 196, y = 140 + Math.floor(i / 2) * 23
    s.check(x + 8, y, 7.5); say(x + 23, y + 4, t); seq(5).forEach(j => s.bar(x + 134 + j * 8, y, x + 140 + j * 8, y, 9, .25 + rand(i * 7 + j) * .7, ok)) })
  seq(5).forEach(i => s.line([[92, 236 + i * 18], [468, 236 + i * 18]], .13)); seq(9).forEach(i => s.line([[92 + i * 47, 236], [92 + i * 47, 308]], .13))
  seq(4).forEach(i => s.line(seq(9).map(j => [92 + j * 47, 298 - j * (2 + i * 1.4) - rand(i * 9 + j) * 20]), .45))
  s.line([300, 292, 294, 276, 280, 262, 266, 244, 240].map((y, i) => [92 + i * 47, y]), 1, sig, 2.2, true).ring(421, 244, 9, 1, sig, 1.8).dot(421, 244, 3, 1, sig)
  s.line([[112, 350], [112, 404]], .22); say(92, 419, 'orders.ts, CWE-639', 10.5, text, .75)
  s.bar(92, 363, 468, 363, 26, .2, sig).bar(92, 391, 468, 391, 26, .2, ok)
  say(98, 367, '-', 11, sig, 1, true); say(122, 367, 'return db.order.find(id)', 11, sig, 1, true); say(98, 395, '+', 11, ok, 1, true); say(122, 395, 'return db.order.find(id, { owner: user.id })', 11, ok, 1, true)
  seq(4).forEach(i => { const y = 442 + i * 19; say(92, y + 4, ['OWASP ASVS', 'OWASP Top 10', 'CWE', 'CVSS'][i]); s.line([[190, y], [430, y]], .16).line([[220 + i * 14, y - 4], [220 + i * 14, y + 4], [220 + i * 14, y], [340 + i * 5, y], [340 + i * 5, y - 4], [340 + i * 5, y + 4]], .7, text, 1.4).dot(276 + i * 11, y, 4, 1, ok).line([[446, y], [451, y + 5], [461, y - 6]], 1, ok, 1.8) })
  s.line([[92, 520], [468, 520]], .22); say(92, 552, 'Verarbeitet in Graz|Processed in Graz', 13); say(92, 574, 'Eigener Server|Our own server'); say(92, 592, 'Ökostrom aus der Steiermark|Green power from Styria')
  s.ring(402, 578, 44, 1, ok, 1.8); seq(12).forEach(i => s.line(arc(...(polar(402, 578, 14, i / 12 * TAU) as At), 17), .4, ok, 1))
  seq(60).forEach(i => { const w = i / 60 * TAU, a = polar(402, 578, 37, w), b = polar(402, 578, i % 5 ? 40 : 43, w); s.bar(a[0], a[1], b[0], b[1], 1.3, 1, ok) })
  return s.line([[402, 596], [393, 585], [389, 575], [391, 566], [397, 561], [402, 560], [407, 561], [413, 566], [415, 575], [411, 585], [402, 596]], 1, ok, 2.4).dot(402, 574, 4.5, 1, ok).done(560, 660)
}

/* ---------- The Squad: sechs Fragen, sechs Messbilder ---------- */
// Wer bewegt sich: viele Spuren, eine bricht aus
function moves() {
  const s = new Sketch()
  seq(9).forEach(i => s.line([[30, 40 + i * 52], [610, 40 + i * 52]], .1)); seq(12).forEach(i => s.line([[30 + i * 52.7, 40], [30 + i * 52.7, 456]], .1))
  seq(46).forEach(i => { const x = 50 + rand(i + 1) * 440, y = 160 + rand(i + 31) * 270, l = 34 + rand(i + 61) * 66, w = -.5 + rand(i + 91) * 1.1, X = x + Math.cos(w) * l, Y = Math.min(446, y + Math.sin(w) * l)
    s.line(bez([x, y], [x + l * .4, y - 10], [X - l * .3, Y + 12], [X, Y]), .42).dot(X, Y, 2.4 + rand(i + 7) * 5, .85); seq(3).forEach(j => s.dot(x + (X - x) * j / 3.4, y + (Y - y) * j / 3.4, 1.5, .4)) })
  return s.line(bez([96, 404], [260, 392], [330, 330], [540, 88]), 1, sig, 2.6, true).ring(96, 404, 7, 1, sig, 1.8).target(540, 88, 15).done(640, 480)
}
// Fließt Kapital: viele Quellen, ein Filter, wenige passen
function capital() {
  const s = new Sketch(), src = [[40, 108], [128, 178], [198, 300], [320, 372], [392, 440]]
  seq(92).forEach(i => { const [a, b] = src[i % 5], y = a + rand(i + 4) * (b - a), pass = i % 8 === 3, gate = 60 + rand(i + 44) * 360
    s.line(flow(52, y, 330, gate), pass ? .95 : .22, pass ? ok : text, pass ? 1.6 : 1.1, pass); if (pass) s.line(flow(342, gate, 552, 240 + (gate - 240) * .06), .95, ok, 1.6, true); else s.dot(326, gate, 1.8, .6) })
  src.forEach(([a, b]) => s.bar(44, a, 44, b, 9, .85)); seq(56).forEach(i => s.bar(336, 48 + i * 7, 336, 51 + i * 7, 8, .55))
  return s.ring(580, 240, 26, 1, ok, 2.2).ring(580, 240, 34, .3).check(580, 240, 13).done(640, 480)
}
// Was driftet: Plan und Wirklichkeit laufen auseinander
function drift() {
  const s = new Sketch(), plan = (u: number) => 390 - u * 270, real = (u: number) => plan(u) + 236 * Math.max(0, u - .3) ** 1.5 + Math.sin(u * 16) * 7, x = (u: number) => 40 + u * 560
  seq(22).forEach(i => { const v = i / 21 - .5; s.line(seq(NP).map(j => { const u = j / (NP - 1); return [x(u), plan(u) + v * (24 + 74 * u)] }), .2) })
  seq(64).forEach(i => { const u = .3 + i / 63 * .7; s.bar(x(u), plan(u), x(u), real(u), 2, .24 + u * .5, sig) })
  s.line([[40, 440], [610, 440]], .6).line([[40, 440], [40, 50]], .6); seq(41).forEach(i => s.bar(40 + i * 14, 440, 40 + i * 14, i % 5 ? 446 : 452, 1.4, .6))
  s.line(seq(NP).map(j => [x(j / (NP - 1)), plan(j / (NP - 1))]), 1, ok, 2.2, true).line(seq(NP).map(j => [x(j / (NP - 1)), real(j / (NP - 1))]), 1, sig, 2.4, true)
  s.labels.push({ x: 470, y: 92, s: 'Plan', size: 16, c: ok }, { x: 470, y: 340, s: 'Wirklichkeit|Reality', size: 16, c: sig })
  return s.ring(x(.3), plan(.3), 9, 1, text, 1.8).done(640, 480)
}
// Ist es wirklich fertig: jede Anforderung eine Zelle, drei fehlen
function finished() {
  const s = new Sketch(), gaps = [47, 90, 118]
  seq(15).forEach(c => s.line([[62 + c * 37, 44], [62 + c * 37, 430]], .1)); seq(10).forEach(r => s.line([[44, 62 + r * 40], [598, 62 + r * 40]], .1))
  seq(150).forEach(i => { const x = 62 + i % 15 * 37, y = 62 + Math.floor(i / 15) * 40, bad = gaps.includes(i)
    if (bad) s.line([[x - 13, y - 13], [x + 13, y - 13], [x + 13, y + 13], [x - 13, y + 13], [x - 13, y - 13]], 1, sig, 2).line([[x - 5, y - 5], [x + 5, y + 5]], 1, sig, 2).line([[x + 5, y - 5], [x - 5, y + 5]], 1, sig, 2); else s.bar(x - 13, y, x + 13, y, 26, .16 + rand(i + 2) * .62, ok) })
  return s.done(640, 470)
}
// Sind wir sichtbar: Rangverlauf, eine Linie steigt auf Platz eins
function ranking() {
  const s = new Sketch(), N = 12, C = 8, own = [10, 10, 8, 7, 4, 3, 1, 0], x = (c: number) => 64 + c * 74, y = (r: number) => 40 + r * 35
  const cols = seq(C).map(c => { const rest = seq(N - 1).map(i => ({ i, k: i + (rand(i * 5 + c) - .5) * (2 + c * .7) })).sort((a, b) => a.k - b.k).map(e => e.i); rest.splice(own[c], 0, -1); return rest })
  seq(C).forEach(c => s.line([[x(c), 26], [x(c), 440]], .16)); seq(N).forEach(r => s.bar(34, y(r), 46, y(r), 2, .5))
  seq(N).forEach(n => { const me = n === N - 1, rows = cols.map(col => col.indexOf(me ? -1 : n)); seq(C - 1).forEach(c => s.line(flow(x(c), y(rows[c]), x(c + 1), y(rows[c + 1])), me ? 1 : .32, me ? ok : text, me ? 3 : 1.3, me)); rows.forEach((r, c) => s.dot(x(c), y(r), me ? 6 : 3, me ? 1 : .7, me ? ok : text)) })
  return s.ring(x(C - 1), y(0), 13, 1, ok, 2).done(640, 460)
}
// Sind wir exponiert: Angriffsfläche ringsum, der Strahl findet offene Stellen
function exposed() {
  const s = new Sketch(), cx = 320, cy = 240, open = [9, 25, 38]
  ;[52, 104, 156, 206].forEach((r, i) => s.ring(cx, cy, r, i === 3 ? .8 : .24, text, i === 3 ? 1.8 : 1.1)); seq(24).forEach(i => s.line([polar(cx, cy, 52, i / 24 * TAU), polar(cx, cy, 206, i / 24 * TAU)], .1))
  seq(34).forEach(i => s.line([polar(cx, cy, 26, -.7 - i * .018), polar(cx, cy, 204, -.7 - i * .018)], .55 - i * .015, ok)); s.line([[cx, cy], polar(cx, cy, 206, -.7)], 1, ok, 2)
  seq(120).forEach(i => { const a = polar(cx, cy, 212, i / 120 * TAU), b = polar(cx, cy, i % 10 ? 217 : 223, i / 120 * TAU); s.bar(a[0], a[1], b[0], b[1], 1.3, .6) })
  seq(46).forEach(i => { const w = i / 46 * TAU, r = 70 + rand(i + 12) * 126, p = polar(cx, cy, r, w); if (!open.includes(i)) { s.dot(p[0], p[1], 2 + rand(i) * 2.6, .8); return }
    const q = polar(cx, cy, 206, w); s.line([q, p], 1, sig, 1.9, true).line([p, polar(cx, cy, 22, w)], .6, sig, 1.4).target(p[0], p[1], 9) })
  return s.ring(cx, cy, 20, 1, text, 1.8).dot(cx, cy, 5, 1).done(640, 480)
}

/* ---------- Unter den Zahlen: ein ruhiger Strom quer über die Seite ---------- */
const stream = () => { const s = new Sketch()
  seq(96).forEach(i => { const v = i / 95 - .5; s.line(seq(NP).map(j => { const u = j / (NP - 1); return [u * 1000, 150 + v * (60 + 190 * Math.sin(u * Math.PI * 2 - .6) ** 2) + Math.sin(u * 7 + i * .02) * 26] }), i % 19 === 9 ? .5 : .09, i % 19 === 9 ? sig : text, 1, i % 19 === 9) })
  return s.done(1000, 300, true) }

/* ---------- Domain-Test: Fühler zu vier Messpunkten ---------- */
const GLYPH: Pt[][][] = [
  [[[-13, -9], [13, -9], [13, 9], [-13, 9], [-13, -9]], [[-13, -9], [0, 1], [13, -9]]],
  [[[-10, -2], [10, -2], [10, 12], [-10, 12], [-10, -2]], [[-6, -2], [-6, -8], [-3, -12], [0, -13], [3, -12], [6, -8], [6, -2]]],
  [[[-12, -11], [12, -11], [12, -2], [-12, -2], [-12, -11]], [[-12, 3], [12, 3], [12, 12], [-12, 12], [-12, 3]]],
  [[[-6, -9], [-14, 0], [-6, 9]], [[6, -9], [14, 0], [6, 9]]],
]
function gauge(s: Sketch, x: number, y: number, i: number) {
  const bad = i === 2, c = bad ? sig : ok
  s.ring(x, y, 38, .2); seq(48).forEach(n => { const w = n / 48 * TAU, a = polar(x, y, n % 4 ? 34 : 31, w), b = polar(x, y, 37, w); s.bar(a[0], a[1], b[0], b[1], 1.3, .5) })
  GLYPH[i].forEach(g => s.line(g.map(q => [x + q[0], y + q[1]]), .9, text, 1.5)); s.line(arc(x, y, 43, -Math.PI / 2, -Math.PI / 2 + [.92, .86, .34, .78][i] * TAU), .95, c, 2)
  if (bad) s.line([[x + 27, y - 35], [x + 35, y - 27]], 1, c, 2).line([[x + 35, y - 35], [x + 27, y - 27]], 1, c, 2); else s.line([[x + 26, y - 31], [x + 30, y - 27], [x + 37, y - 35]], 1, c, 2)
}
function probe(down: boolean) {
  const s = new Sketch()
  seq(4).forEach(i => { const x = down ? 50 + i * 100 : 258, y = down ? 140 : 60 + i * 120
    seq(9).forEach(j => { const k = j - 4, mid = !k, o = (i - 1.5) * (down ? 12 : 16); s.line(down ? drop(200 + o + k * 1.4, 0, x + k * 4, 94) : flow(0, 240 + o + k * 1.7, 212, y + k * 5), mid ? 1 : .2, mid ? i === 2 ? sig : ok : text, mid ? 1.7 : 1.1, mid) }); gauge(s, x, y, i) })
  return down ? s.done(400, 190) : s.done(320, 480)
}

/* ---------- Lab ---------- */
function emergence() {
  const s = new Sketch(), pts = sunflower(300, 220, 190, 14.3).map(([x, y], i) => [x + (rand(i) - .5) * 9, y + (rand(i + 300) - .5) * 9]), adj: number[][] = pts.map(() => [])
  pts.forEach((p, i) => seq(i).map(j => ({ j, l: Math.hypot(p[0] - pts[j][0], p[1] - pts[j][1]) })).sort((a, b) => a.l - b.l).slice(0, 3).forEach(({ j }) => { adj[i].push(j); adj[j].push(i) }))
  // Netz in wenige lange Züge zerlegen, damit jede Kante genau einmal gezeichnet wird
  for (let start = 0, n = 0; n < 122; n++) { while (start < pts.length && !adj[start].length) start++; if (start === pts.length) break
    let i = start; const way = [pts[i]]; while (way.length < NP && adj[i].length) { const j = adj[i].pop()!; adj[j].splice(adj[j].indexOf(i), 1); way.push(pts[j]); i = j } s.line(way, .36) }
  pts.forEach(([x, y], i) => s.dot(x, y, i < 26 ? 3.8 : 2.4, i < 26 ? 1 : .85, i < 26 ? sig : text))
  return s.ring(300, 220, 206, .14).done(600, 440)
}
function stack() {
  const s = new Sketch()
  ;['KERNEL', 'ERIS', 'SELFGRAPH', "Laura's Agents"].forEach((name, i) => { const y = 350 - i * 74, at = (u: number, v: number): Pt => [220 + (u - v) * 160, y - 62 + (u + v) * 62], top = i === 3
    s.line([at(0, 0), at(1, 0), at(1, 1), at(0, 1), at(0, 0)], top ? 1 : .6, top ? sig : text, 1.6).line([[60, y], [60, y + 9], [220, y + 71], [380, y + 9], [380, y]], .35)
    seq(8).forEach(n => { const u = (n + 1) / 9; s.line([at(u, 0), at(u, 1)], .13).line([at(0, u), at(1, u)], .13) })
    seq(81).forEach(n => { const r = rand(n + i * 90), [x, yy] = at((n % 9 + .5) / 9, (Math.floor(n / 9) + .5) / 9); if (r > .6) s.dot(x, yy, r > .93 ? 3.4 : 1.9, r > .93 ? 1 : .75, r > .93 ? sig : text) })
    s.bar(386, y + 4, 426, y + 4, 1.4); s.labels.push({ x: 438, y: y + 10, s: name, size: 18 }) })
  ;[[70, 34], [220, 22], [370, 34]].forEach(([x, y], i) => { seq(5).forEach(j => s.line(drop(x + (j - 2) * 3, y + 24, 220 + (i - 1) * 60 + (j - 2) * 9, 128), j === 2 ? 1 : .2, j === 2 ? sig : text, 1.3, j === 2)); s.agent(x, y, 21, i) })
  return s.done(600, 440)
}

/* ---------- Kontakt: Nachricht, zwölf Stunden, Mensch ---------- */
function contact() {
  const s = new Sketch(), y = 116
  seq(9).forEach(k => { const j = k - 4, mid = !j, a = mid ? 1 : .18, c = mid ? sig : text; s.line(bez([178, y + j * 2], [240, y + j * 7], [314, y + j * 7], [372, y + j * 2]), a, c, 1.3, mid).line(bez([528, y + j * 2], [590, y + j * 7], [660, y + j * 7], [718, y + j * 2]), a, c, 1.3, mid).line(bez([784, 180 + j], [700, 226 + j * 2], [200, 226 + j * 2], [116, 160 + j]), a, mid ? ok : c, 1.3, mid) })
  s.line([[60, 78], [172, 78], [172, 154], [60, 154], [60, 78]], .85, text, 1.6).line([[60, 80], [116, 120], [172, 80]], .85, text, 1.6).line([[60, 152], [98, 110]], .5).line([[172, 152], [134, 110]], .5)
  s.ring(450, y, 76, 1, sig, 1.7).ring(450, y, 69, .2).line([[450, 70], [450, y], [482, 134]], .9, text, 1.8).dot(450, y, 4, 1, sig)
  ;[[450, 60, 66, 57], [784, 72, 66, 61]].forEach(([x, n, a, b]) => seq(n).forEach(i => { const w = i / n * TAU, p = polar(x, y, a, w), q = polar(x, y, i % 5 ? a - 4 : b, w); s.bar(p[0], p[1], q[0], q[1], 1.4) }))
  return s.ring(784, y, 58, .25).ring(784, 98, 17, .9, text, 1.7).line(arc(784, 150, 32, Math.PI, TAU), .9, text, 1.7).done(900, 230)
}

// Der Ablauf läuft auf einem Gerät: der Körper bleibt, der Deckel zeigt je Schritt ein anderes Diagramm
const onDevice = (build: () => Scene, step: number) => () => ({ ...build(), device: step })
const BUILD: Record<string, () => Scene> = {
  clearance, access: onDevice(access, 0), examine: onDevice(examine, 1), verify: onDevice(verify, 2), fix: onDevice(fix, 3), deps, roles, gates, leak, switches, stream, emergence, stack, contact,
  probe: () => probe(false), probeDown: () => probe(true),
  coverage, exploit, patch, severity, graz, report, moves, capital, drift, finished, ranking, exposed,
}
const cache = new Map<string, Scene>()
export function getScene(name: string): Scene {
  let s = cache.get(name)
  if (!s) cache.set(name, s = BUILD[name]())
  return s
}
