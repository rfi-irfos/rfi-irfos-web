// Zeichnungen der Unterseiten, unabhängig von FlowCanvas: hier sind mehrere Bilder gleichzeitig zu sehen.
// Jede Zeichnung liegt um den Nullpunkt (Platz rund 560 x 480). u: Fortschritt 0 bis 1, t: Sekunden für leise Dauerbewegung.
// Alle Werte sind Illustration aus einer festen Zufallsfolge, keine Messdaten.
type Pt = [number, number]
type Ctx = CanvasRenderingContext2D
const TAU = Math.PI * 2, DARK = ['12,12,16', '232,232,240', '242,100,58', '84,200,172'], HC = ['0,0,0', '255,255,255', '255,212,0', '125,255,217']
let g: Ctx, [BG, T, S, O] = DARK, german = true
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const sm = (x: number) => { x = clamp(x); return x * x * (3 - 2 * x) }
const rnd = (i: number) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v) }
const seq = (n: number) => Array.from({ length: n }, (_, i) => i)
const pol = (r: number, w: number): Pt => [r * Math.cos(w), r * Math.sin(w)]
const mix = (a: number, b: number, u: number) => a + (b - a) * u
const say = (de: string, en: string) => german ? de : en

function ln(p: Pt[], a = .6, c = T, w = 1.4, dash: number[] = []) { if (a < .01 || p.length < 2) return; g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.strokeStyle = `rgba(${c},${a})`; g.lineWidth = w; g.setLineDash(dash); g.stroke(); g.setLineDash([]) }
function bz(a: Pt, b: Pt, c = T, al = .6, w = 1.4, u = 1) { const n = 26, p: Pt[] = []; for (let i = 0; i <= n * u; i++) p.push([mix(a[0], b[0], i / n), mix(a[1], b[1], sm(i / n))]); ln(p, al, c, w) }
function dt(x: number, y: number, r = 4, a = 1, c = T) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = `rgba(${c},${a})`; g.fill() }
function rg(x: number, y: number, r: number, a = .8, c = T, w = 1.6, to = 1) { g.beginPath(); g.arc(x, y, r, -TAU / 4, to * TAU - TAU / 4); g.strokeStyle = `rgba(${c},${a})`; g.lineWidth = w; g.stroke() }
function bx(x: number, y: number, w: number, h: number, a: number, c = T) { g.fillStyle = `rgba(${c},${a})`; g.fillRect(x, y, w, h) }
function tx(s: string, x: number, y: number, size: number, a = 1, c = T, al: CanvasTextAlign = 'left', w = 600) { g.font = `${w} ${size}px "Plus Jakarta Sans", system-ui, sans-serif`; g.textAlign = al; g.fillStyle = `rgba(${c},${a})`; g.fillText(s, x, y) }
function rr(x: number, y: number, w: number, h: number, a: number, c = T, fill = 0, r = 9) { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = `rgba(${BG},${Math.min(1, a * 1.4)})`; g.fill(); if (fill) { g.fillStyle = `rgba(${c},${fill * a})`; g.fill() } g.strokeStyle = `rgba(${c},${a})`; g.lineWidth = 1.8; g.stroke() }
function tick(x: number, y: number, u: number, r = 13) { rg(x, y, r, .35, O); if (u <= 0) return; dt(x, y, r * sm(u * 2), 1, O); if (u > .5) ln([[x - r * .42, y], [x - r * .1, y + r * .34], [x + r * .46, y - r * .32]], 1, BG, 2.6) }
function run(a: Pt, b: Pt, t: number, i: number) { const f = (t * .32 + i * .37) % 1; dt(mix(a[0], b[0], f), mix(a[1], b[1], sm(f)), 4, Math.sin(f * Math.PI), O) }

const NET: Pt[] = seq(64).map(i => pol(30 + 200 * Math.sqrt(rnd(i + 2)), i * 2.39996))
const LINKS = NET.flatMap((a, i) => NET.flatMap((b, j) => j > i && Math.hypot(a[0] - b[0], a[1] - b[1]) < 72 ? [[a, b, i] as const] : []))
const WAY = ([[-215, 60], [-120, -30], [-20, 40], [80, -50], [200, 30]] as Pt[]).map(z => NET.reduce((m, q, i) => Math.hypot(q[0] - z[0], q[1] - z[1]) < Math.hypot(NET[m][0] - z[0], NET[m][1] - z[1]) ? i : m, 0))

const PLOTS = {
  // Frühwarnung: Höhenlinien, innen die Schwelle
  contour(u: number, t: number) {
    seq(17).forEach(i => ln(seq(61).map(j => { const w = j / 60 * TAU, r = (22 + i * 13) * (1 + .14 * Math.sin(w * 2 + .6 + i * .05) + .08 * Math.sin(w * 3 + t * .15 + i * .1)); return [r * Math.cos(w) * .9 + 12, r * Math.sin(w)] }), (i % 4 ? .25 : .7) * sm(u * 2 - i * .05), i < 4 ? S : T, i % 4 ? 1.1 : 1.8))
    dt(12, 0, 5, u, S); const r = t * .4 % 1; rg(12, 0, 20 + r * 200, .7 * (1 - r) * u, S); const k = sm(u * 3 - 1); ln([[42, -36], [120, -214]], .8 * k, S); tx(say('Schwelle', 'Threshold'), 128, -218, 20, k, S)
  },
  // Zugang zum Weltmodell: viele Ströme laufen in einen Kern, von dort geordnet in die eigenen Abläufe
  feeds(u: number, t: number) {
    seq(13).forEach(i => { const y = -204 + i * 34, k = sm(u * 2.4 - i * .06), a: Pt = [-262, y], b: Pt = [-30, y * .2]; bz(a, b, T, (i % 3 ? .3 : .6) * k, 1.4, k); dt(-262, y, 3.4, .9 * k); if (u >= 1) { const f = (t * .16 + rnd(i)) % 1; dt(mix(a[0], b[0], f), mix(a[1], b[1], sm(f)), 3.6, Math.sin(f * Math.PI), S) } })
    const k = sm(u * 2.4 - .8); dt(-8, 0, 66, k, BG); seq(4).forEach(i => rg(-8, 0, 46 + i * 7, (.9 - i * .2) * k, S, i ? 1.2 : 2.6)); seq(3).forEach(i => rr(-30, -24 + i * 17, 44, 12, k, T, .3, 4))
    ;['API', say('Datenfeed', 'Data feed')].forEach((n, i) => { const y = -84 + i * 168, f = sm(u * 3 - 1.4 - i * .25), a: Pt = [60, y * .22], b: Pt = [124, y]; bz(a, b, O, f, 2.2, f); rr(124, y - 36, 146, 72, f, O, .07, 14); tx(n, 197, y + 8, 23, f, T, 'center'); if (u >= 1) run(a, b, t, i) })
  },
  net(u: number, t: number) {
    LINKS.forEach(([a, b, i]) => ln([a, b], .32 * sm(u * 2 - i / 64), T, 1))
    WAY.slice(1).forEach((k, i) => { const a = NET[WAY[i]], b = NET[k]; bz(a, b, O, 1, 2.4, sm(u * 5 - i)); if (u * 5 > i + 1) run(a, b, t, i) })
    NET.forEach((q, i) => { const on = WAY.includes(i); dt(q[0], q[1], on ? 7 : 3, sm(u * 3 - i / 64), on ? O : T) }); rg(0, 0, 236, .25)
  },
  market(u: number) {
    seq(6).forEach(i => ln([[-250, -180 + i * 72], [250, -180 + i * 72]], .1))
    seq(18).forEach(k => { const h = k === 6; ln(seq(Math.floor(100 * sm(u * 1.6)) + 1).map(i => { const x = i / 100; return [-250 + x * 500, 130 - x * (h ? 220 : 90 + k * 5) - Math.sin(x * 9 + k) * (h ? 22 : 16) - (rnd(i + k * 100) - .5) * 14] }), h ? 1 : .18, h ? O : T, h ? 2.8 : 1) })
    seq(50).forEach(i => { const h = rnd(i) * 56 * sm(u * 2 - i / 50); bx(-250 + i * 10, 200 - h, 5, h, .4, i > 38 ? O : T) })
  },
  radar(u: number, t: number) {
    [70, 140, 210].forEach(r => rg(0, 0, r, .25)); rg(0, 0, 222, .9); seq(72).forEach(i => ln([pol(214, i / 72 * TAU), pol(222, i / 72 * TAU)], .6))
    seq(26).forEach(i => ln([[0, 0], pol(212, t * .7 - i * .02)], .55 - i * .02, O))
    seq(40).forEach(i => { const q = pol(30 + rnd(i) * 175, rnd(i + 90) * TAU); dt(q[0], q[1], 2 + rnd(i + 7) * 3, .7 * sm(u * 3 - i / 40)) })
    ;([[-120, -70], [90, 110], [130, -90]] as Pt[]).forEach((q, i) => { const k = sm(u * 4 - 1 - i * .7); ln([[0, 0], q], .8 * k, S); rg(q[0], q[1], 13, k, S, 2); dt(q[0], q[1], 4, k, S) })
  },
  fit(u: number) {
    const f = (x: number) => 130 - 250 / (1 + Math.exp(-(x - .5) * 9)); ln([[-240, -190], [-240, 190], [250, 190]], .6)
    seq(15).forEach(j => ln(seq(50).map(i => [-240 + i / 49 * 480, f(i / 49) + (j - 7) * 7 * (1.5 - u)]), .14 * sm(u * 2), O, 1)); ln(seq(50).filter(i => i / 49 < u * 1.5).map(i => [-240 + i / 49 * 480, f(i / 49)]), 1, O, 2.8)
    seq(70).forEach(i => { const x = rnd(i), y = f(x) + (rnd(i + 200) - .5) * 80, k = sm(u * 3 - i / 70); ln([[-240 + x * 480, y - 9], [-240 + x * 480, y + 9]], .3 * k); dt(-240 + x * 480, y, 3.4, .9 * k) })
  },
  matrix(u: number, t: number) {
    seq(117).forEach(i => { const c = i % 13, r = Math.floor(i / 13), v = rnd(i), hot = v > .95; bx(-247 + c * 38, -166 + r * 38, 29, 29, (hot ? 1 : .14 + v * .7 * (.8 + .2 * Math.sin(t * 2 + i))) * sm(u * 2.4 - (c + r) / 22), hot ? S : O) })
  },
  // Überwachung: 24 Stunden als Ring, der Zeiger läuft weiter
  watch(u: number, t: number) {
    rg(0, 0, 200, .3); rg(0, 0, 214, .8)
    seq(96).forEach(i => { const w = i / 96 * TAU - TAU / 4, h = 14 + rnd(i) * 56, on = i / 96 < u; ln([pol(118, w), pol(118 + h * (on ? 1 : .3), w)], on ? .9 : .25, on && rnd(i + 5) > .94 ? S : on ? O : T, 3) })
    const w = (u < 1 ? u : t * .05) * TAU - TAU / 4; ln([pol(74, w), pol(206, w)], 1, T, 2); tx('24/7', 0, 16, 46, 1, T, 'center', 700)
    ;[0, 6, 12, 18].forEach(h => { const q = pol(236, h / 24 * TAU - TAU / 4); tx(String(h), q[0], q[1] + 7, 20, .7, T, 'center') })
  },
  path(u: number, t: number) {
    const P: Pt[] = [[-250, 150], [-140, 60], [-60, 120], [50, -10], [130, 50], [230, -130]]
    seq(6).forEach(r => ln([[-250, -170 + r * 68], [250, -170 + r * 68]], .12)); seq(24).forEach(i => bz(P[0], [230, -160 + i * 14], T, .13 * sm(u * 2), 1, sm(u * 2)))
    P.slice(1).forEach((q, i) => bz(P[i], q, S, 1, 2.8, sm(u * 5 - i))); P.forEach((q, i) => { const k = sm(u * 5 - i + 1); rg(q[0], q[1], i === 5 ? 20 : 11, k, S, 2); dt(q[0], q[1], 4, k, S) })
    if (u >= 1) { const f = t * .16 % 1 * 5, i = Math.floor(f); dt(mix(P[i][0], P[i + 1][0], f - i), mix(P[i][1], P[i + 1][1], sm(f - i)), 6, 1, T) }
    tx(say('Ziel', 'Target'), 230, -165, 24, sm(u * 5 - 4), S, 'center')
  },
  code(u: number) {
    g.beginPath(); g.roundRect(-250, -190, 500, 380, 12); g.fillStyle = 'rgba(13,14,19,.95)'; g.fill(); g.strokeStyle = `rgba(${T},.22)`; g.lineWidth = 1.2; g.stroke()
    tx('orders.ts', -226, -152, 22, .9); ln([[-250, -132], [250, -132]], .16)
    seq(9).forEach(i => { if (i === 4 || i === 5) return; let x = -220 + [0, 1, 1, 2, 0, 0, 1, 1, 0][i] * 24; seq(3).forEach(j => { const w = 30 + rnd(i * 5 + j) * 80; bx(x, -108 + i * 32, w * sm(u * 3 - i * .15), 7, j % 2 ? .5 : .22); x += w + 10 }) })
    const a = sm(u * 3 - 1), b = sm(u * 3 - 1.8); bx(-249, 6, 498 * a, 32, .22, S); bx(-249, 40, 498 * b, 32, .22, O); tx('−  find(id)', -220, 29, 21, a, S, 'left', 500); tx('+  find(id, { owner })', -220, 63, 21, b, O, 'left', 500)
  },
  neuro(u: number, t: number) {
    const L = [9, 14, 14, 6], X = [-230, -80, 70, 220], at = (l: number, i: number): Pt => [X[l], (i - (L[l] - 1) / 2) * 30]
    L.slice(1).forEach((n, l) => seq(L[l]).forEach(i => seq(n).forEach(j => { const hot = (i * 7 + j * 3 + l) % 23 === 0, a = at(l, i), b = at(l + 1, j); bz(a, b, hot ? O : T, (hot ? .9 : .09) * sm(u * 3 - l), hot ? 1.8 : 1); if (hot && u >= 1) run(a, b, t, i + j) })))
    L.forEach((n, l) => seq(n).forEach(i => dt(...at(l, i), 5, sm(u * 3 - l + .5), (i + l) % 5 ? T : O))); const k = sm(u * 3 - 2); ln([[145, -205], [145, 215]], k, S, 2, [8, 7]); tx(say('Prüfgrenze', 'Test boundary'), 145, -218, 22, k, S, 'center')
  },
  check(u: number) {
    ['NIS2', say('DSGVO', 'GDPR'), 'ISO 27001', 'SOC 2', say('Lieferkette', 'Supply chain')].forEach((n, i) => { const y = -160 + i * 80, k = sm(u * 5 - i); tx(n, -262, y + 9, 25, .5 + .5 * k); seq(26).forEach(j => { const on = j / 26 < k * (.86 + rnd(i) * .14); bx(-76 + j * 10, y - 12, 6, 24, on ? .85 : .13, on ? O : T) }); tick(236, y, k) })
  },
  // App: der Prüfstrahl fährt durch, einzelne Module sprechen mit fremden Servern
  phone(u: number, t: number) {
    g.beginPath(); g.roundRect(-112, -222, 224, 444, 34); g.fillStyle = 'rgba(13,14,19,.95)'; g.fill(); g.strokeStyle = `rgba(${T},.9)`; g.lineWidth = 2; g.stroke(); ln([[-26, -200], [26, -200]], .5, T, 5)
    seq(28).forEach(i => { const c = i % 4, r = Math.floor(i / 4), y = -168 + r * 50, hot = [2, 13, 20].includes(i); bx(-88 + c * 46, y, 38, 38, y + 180 < u * 400 ? hot ? 1 : .5 : .12, y + 180 < u * 400 ? hot ? S : O : T) })
    ;([[2, 0, 1], [13, 2, 1], [20, 1, -1]] as const).forEach(([i, k, d]) => { const a: Pt = [-88 + i % 4 * 46 + (d > 0 ? 38 : 0), -149 + Math.floor(i / 4) * 50], e: Pt = [d * 236, -150 + k * 130], f = sm(u * 4 - 1.4 - k * .6); bz(a, e, S, .9, 1.8, f); if (f === 1) { rg(e[0], e[1], 16, 1, S, 2); dt(e[0], e[1], 5, 1, S); run(a, e, t, k) } })
    const y = -190 + (u < 1 ? u : .5 - .5 * Math.cos(t * .5)) * 380; ln([[-130, y], [130, y]], 1, O, 2.4)
  },
  // Personenbezogene Felder werden an der Grenze unkenntlich
  mask(u: number, t: number) {
    seq(9).forEach(r => { let x = -262; const y = -184 + r * 44, w0 = [36, 74, 46, 58].map((v, j) => v * (.7 + rnd(r * 4 + j) * .5)); seq(4).forEach(j => { bx(x, y, w0[j], 14, j === 1 || j === 3 ? .9 : .28, j === 1 || j === 3 ? S : T); x += w0[j] + 10 })
      x = 34; const k = sm(u * 3 - r * .2); seq(4).forEach(j => { const w = w0[j]; if (j === 1 || j === 3) { for (let q = 0; q < w - 4; q += 8) ln([[x + q, y + 14], [x + q + 6, y]], .95 * k, O, 2) } else bx(x, y, w, 14, .28 * k); x += w + 10 })
      const f = (t * .25 + rnd(r)) % 1; if (u >= 1) dt(-20 + f * 46, y + 7, 3, Math.sin(f * Math.PI), O) })
    ln([[2, -222], [2, 222]], 1, O, 2, [8, 7])
  },
  // Produkt als Schichten aus Bausteinen, eine davon ist verwundbar und wird ersetzt
  cube(u: number, t: number) {
    seq(6).forEach(i => { const y = 150 - i * 62 * sm(u * 2) + Math.sin(t * .6 + i) * 2, hot = i === 3, fixed = hot && u > .8, c = hot ? fixed ? O : S : T, k = sm(u * 4 - i * .4), P: Pt[] = [[0, y - 74], [210, y], [0, y + 74], [-210, y], [0, y - 74]]
      g.beginPath(); P.forEach((q, j) => j ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.fillStyle = `rgba(${BG},${.82 * k})`; g.fill(); if (hot) { g.fillStyle = `rgba(${c},${.22 * k})`; g.fill() }
      ln(P, (hot ? 1 : .6) * k, c, hot ? 2.4 : 1.3); ln([[-210, y], [-210, y + 12], [0, y + 86], [210, y + 12], [210, y]], (hot ? 1 : .6) * k, c, hot ? 2.4 : 1.3)
      seq(5).forEach(j => { const v = (j + 1) / 6; ln([[-210 * (1 - v), y + 74 * v], [210 * v, y - 74 * (1 - v)]], .16 * k, c, 1); ln([[210 * (1 - v), y + 74 * v], [-210 * v, y - 74 * (1 - v)]], .16 * k, c, 1) }) })
  },
  // Härten: Schild, an dem die Angriffe enden
  // Schild aus Platten: offene Stellen werden der Reihe nach geschlossen
  fix(u: number, t: number) {
    const edge = (k: number) => { g.beginPath(); g.moveTo(0, -212 * k); g.bezierCurveTo(46 * k, -176 * k, 104 * k, -160 * k, 172 * k, -158 * k); g.bezierCurveTo(178 * k, -20 * k, 160 * k, 118 * k, 0, 214 * k); g.bezierCurveTo(-160 * k, 118 * k, -178 * k, -20 * k, -172 * k, -158 * k); g.bezierCurveTo(-104 * k, -160 * k, -46 * k, -176 * k, 0, -212 * k); g.closePath() }
    const R = 27, open = [9, 22, 31, 44, 58], turn = Math.floor(t / 2.4) % open.length, sweep = -230 + 460 * (t * .16 % 1)
    g.save(); edge(1); g.fillStyle = `rgba(${BG},.9)`; g.fill(); g.clip(); let n = 0
    seq(12).forEach(r => seq(9).forEach(c => {
      const x = (c - 4) * R * 1.732 + (r % 2 ? R * .866 : 0), y = -220 + r * R * 1.5, k = sm(u * 3.2 - (y + 220) / 260), i = n++, hole = open.indexOf(i), hot = u >= 1 ? hole === turn : hole >= 0
      if (k < .01) return
      g.beginPath(); seq(6).forEach(q => { const p = pol((R - 2.5) * k, q / 6 * TAU + TAU / 12); if (q) g.lineTo(x + p[0], y + p[1]); else g.moveTo(x + p[0], y + p[1]) }); g.closePath()
      const near = u >= 1 ? Math.exp(-(((y - sweep) / 34) ** 2)) * .4 : 0, heal = hot ? 1 - sm(t % 2.4 / 1.4 - .5) : 0
      g.fillStyle = `rgba(${O},${(.12 + rnd(i) * .3 + near) * k})`; g.fill(); if (heal > 0) { g.fillStyle = `rgba(${S},${heal * k})`; g.fill() }
    }))
    g.restore(); const k = sm(u * 2); edge(1); g.strokeStyle = `rgba(${O},${k})`; g.lineWidth = 3.4; g.stroke(); edge(1.09); g.strokeStyle = `rgba(${T},${.3 * k})`; g.lineWidth = 1.2; g.stroke()
  },
  // Angriff: von außen durch drei Schichten bis zu den Daten, die übrigen Versuche bleiben hängen
  breach(u: number, t: number) {
    const X = [-110, 20, 150], N = ['WAF', 'API', 'DB'], G = [70, -70, 30], W: Pt[] = [[-245, 0], [-110, 70], [20, -70], [150, 30], [238, -30]]
    X.forEach((x, i) => { const k = sm(u * 4 - i * .5); seq(17).forEach(j => { const y = -176 + j * 22; if (Math.abs(y - G[i]) > 18) bx(x - 7, y - 9, 14, 18, (.3 + rnd(i * 20 + j) * .35) * k) }); tx(N[i], x, -200, 24, k, T, 'center', 700); [-1, 1].forEach(d => ln([[x - 16, G[i] + d * 22], [x + 16, G[i] + d * 22]], k, S, 2.4)) })
    seq(11).forEach(i => { const l = i % 3, y = -165 + i * 33, q = sm(u * 4 - .6 - i * .12), a: Pt = l ? [X[l - 1], G[l - 1]] : W[0], b: Pt = [X[l] - 13, y]; if (Math.abs(y - G[l]) < 30) return; bz(a, b, T, .3 * q, 1.2, q); if (q > .95) { ln([[b[0] - 5, y - 5], [b[0] + 5, y + 5]], .85, T, 2); ln([[b[0] - 5, y + 5], [b[0] + 5, y - 5]], .85, T, 2) } })
    W.slice(1).forEach((q, i) => bz(W[i], q, S, 1, 3.2, sm(u * 5 - 1 - i))); if (u >= 1) { const f = t * .2 % 1 * 4, i = Math.floor(f); dt(mix(W[i][0], W[i + 1][0], f - i), mix(W[i][1], W[i + 1][1], sm(f - i)), 7, 1, T) }
    dt(-245, 0, 15, 1, BG); rg(-245, 0, 15, 1, S, 2.4); dt(-245, 0, 5, 1, S); const k = sm(u * 5 - 4); rg(238, -30, 24, .4 + .6 * k, k > .5 ? S : T, 2.4); rg(238, -30, 13, .4 + .6 * k, k > .5 ? S : T, 2); dt(238, -30, 5, .4 + .6 * k, k > .5 ? S : T); if (u >= 1) { const r = t * .5 % 1; rg(238, -30, 24 + r * 18, .7 * (1 - r), S) }
  },
  // Domain von außen: die Einträge hängen an der Domain und werden einzeln geprüft
  dns(u: number, t: number) {
    const k = sm(u * 3); rg(-170, 0, 84, k, T, 2.2); [0, 1, 2].forEach(i => { g.beginPath(); g.ellipse(-170, 0, 28 + i * 24, 84, 0, 0, TAU); g.strokeStyle = `rgba(${T},${.3 * k})`; g.lineWidth = 1.2; g.stroke() }); [-42, 0, 42].forEach(y => { const w = Math.sqrt(84 * 84 - y * y); ln([[-170 - w, y], [-170 + w, y]], .3 * k) })
    ;['DNSSEC', 'SPF', 'DKIM', 'DMARC', 'TLS', 'HSTS'].forEach((n, i) => { const y = -190 + i * 76, q = sm(u * 4 - .7 - i * .4), bad = i === 3; bz([-86, 0], [40, y], bad ? S : O, .8 * q, 2, q); if (u >= 1) run([-86, 0], [40, y], t, i); rr(40, y - 26, 210, 52, q, bad ? S : T, bad ? .16 : 0); tx(n, 62, y + 10, 27, q); if (bad) { rg(222, y, 13, q, S, 2.4); ln([[222, y - 6], [222, y + 2]], q, S, 3); dt(222, y + 7, 1.8, q, S) } else tick(222, y, q) })
  },
  // Tracker: was schon vor der Einwilligung gesendet wird
  beacon(u: number, t: number) {
    const x0 = 20, x = -262 + 524 * sm(u * 1.4); ['SDK 1', 'SDK 2', 'SDK 3', 'SDK 4', 'SDK 5'].forEach((n, i) => { const y = -120 + i * 70; ln([[-262, y], [262, y]], .18); tx(n, -262, y - 14, 20, .75); seq(17).forEach(j => { const q = -160 + j * 26 + rnd(i * 20 + j) * 14; if (q > x || rnd(i * 31 + j) < .42 || i > 2 && q < x0) return; const c = q < x0 ? S : O, h = 12 + rnd(i * 7 + j) * 20; ln([[q, y], [q, y - h]], .95, c, 3.4); if (u >= 1 && Math.floor(t * 3 + i) % 17 === j) rg(q, y - h, 7, .9, c) }) })
    ln([[x0, -178], [x0, 190]], .9, T, 2, [8, 7]); tx(say('Einwilligung', 'Consent'), x0, -192, 26, 1, T, 'center'); tx(say('davor', 'before'), -130, 214, 24, sm(u * 3 - 1), S, 'center'); tx(say('danach', 'after'), 150, 214, 24, sm(u * 3 - 1.6), O, 'center')
  },
  // Lieferkette: Ebenen von Lieferanten, die Größe zeigt das Risiko
  supply(u: number, t: number) {
    const A = seq(4).map((i): Pt => [-20, -165 + i * 110]), B = seq(9).map((i): Pt => [-228, -200 + i * 50]), hot = 6
    B.forEach((b, i) => { const a = A[Math.floor(i * 4 / 9)], h = i === hot, q = sm(u * 3 - i * .1); bz(b, a, h ? S : T, (h ? 1 : .35) * q, h ? 2.4 : 1.4, q); if (h && u >= 1) run(b, a, t, 1); dt(b[0], b[1], 13 * q, 1, BG); rg(b[0], b[1], (h ? 19 : 8 + rnd(i) * 7) * q, q, h ? S : T, 2); dt(b[0], b[1], 4 * q, 1, h ? S : T) })
    A.forEach((a, i) => { const h = i === 2, q = sm(u * 3 - .8 - i * .15); bz(a, [205, 0], h ? S : O, .9 * q, h ? 2.6 : 2, q); if (u >= 1) run(a, [205, 0], t, i); rr(a[0] - 30, a[1] - 24, 60, 48, q, h ? S : O, .2); tx('BADC'[i], a[0], a[1] + 9, 26, q, T, 'center', 700) }); const k = sm(u * 3 - 1.6); dt(205, 0, 50 * k, 1, BG); rg(205, 0, 50 * k, 1, T, 2.4); rg(205, 0, 36 * k, .3); dt(205, 0, 11 * k, 1, O)
  },
  // Architektur: Vertrauenszonen ineinander, jeder Übergang hat einen Prüfpunkt
  zones(u: number, t: number) {
    [['Internet', 262, 215], ['Edge', 196, 155], ['App', 130, 95], [say('Daten', 'Data'), 64, 40]].forEach((z, i) => { const [n, w, h] = z as [string, number, number], q = sm(u * 4 - i * .7); rr(-w, -h, w * 2, h * 2, q, i === 3 ? O : T, i === 3 ? .22 : .03, 16); if (i < 3) tx(n, -w + 18, -h + 32, 23, .85 * q); else tx(n, 0, 9, 27, q, T, 'center', 700) })
    ;[-1, 1].forEach((d, i) => { const q = sm(u * 3 - 1.4); ln([[262 * d, 0], [262 * d - 198 * d * q, 0]], q, O, 2.4); [196, 130, 64].forEach((x, j) => { const k = sm(u * 6 - 3.2 - j * .6); dt(x * d, 0, 11 * k, 1, BG); rg(x * d, 0, 11 * k, 1, S, 2.4); dt(x * d, 0, 4 * k, 1, S) }); if (u >= 1) run([262 * d, 0], [64 * d, 0], t, i) })
  },
  // Kontrollen und Belege: ein Beleg deckt mehrere Kontrollen
  evidence(u: number, t: number) {
    const L = ['A.5', 'A.8', 'CC6', 'CC7', 'Art. 21'], M = [[0, 1], [1, 3], [2, 0], [3, 3], [4, 2], [2, 3], [4, 1], [0, 2]]
    M.forEach(([a, b], i) => { const p: Pt = [-138, -168 + a * 84], q: Pt = [92, -150 + b * 100], k = sm(u * 4 - .6 - i * .25); bz(p, q, i % 3 ? O : T, .8 * k, 2, k); if (u >= 1 && i % 2) run(q, p, t, i) })
    L.forEach((n, i) => { const k = sm(u * 4 - i * .3); rr(-262, -192 + i * 84, 124, 48, k); tx(n, -200, -159 + i * 84, 25, k, T, 'center') })
    seq(4).forEach(i => { const y = -186 + i * 100, k = sm(u * 4 - .5 - i * .4); rr(92, y, 166, 72, k, O, .12); bx(112, y + 20, 74 * k, 7, .8); bx(112, y + 36, 54 * k, 7, .4); bx(112, y + 52, 64 * k, 7, .4); tick(228, y + 36, sm(u * 4 - 1.6 - i * .4)) })
  },
  // Behebung: offene Funde sinken nach jedem Fix, gestapelt nach Schwere
  burn(u: number, t: number) {
    const H = [20, 19, 19, 16, 15, 12, 11, 9, 7, 5, 4, 2, 1], X = (i: number) => -240 + i * 38; ln([[-250, -190], [-250, 170], [256, 170]], .6); seq(4).forEach(i => ln([[-250, -170 + i * 85], [256, -170 + i * 85]], .1))
    H.forEach((h, i) => { const q = sm(u * 3 - i * .12); seq(h).forEach(j => { const top = j < h * .2; bx(X(i), 160 - (h - j) * 16.4 * q, 28, 12, (top ? 1 : .62) * q, top ? S : O) }) })
    const n = Math.max(2, Math.floor(sm(u * 2 - .6) * H.length)), P = H.slice(0, n).map((h, i): Pt => [X(i) + 14, 160 - h * 16.4 - 14]); if (u > .35) { ln(P, 1, T, 2.4); const e = P[P.length - 1]; dt(e[0], e[1], 6 + (u >= 1 ? Math.sin(t * 2) : 0), 1, T) } tx(say('offene Funde', 'open findings'), -60, -150, 25, sm(u * 3 - 1.4)); tx('0', 236, 206, 26, sm(u * 3 - 2), O, 'center', 700)
  },
  // Datenflüsse einer App: was in der EU bleibt und was hinausgeht
  flows(u: number, t: number) {
    const k = sm(u * 2.4); rg(-70, 0, 178, .9 * k, O, 2, k); rg(-70, 0, 188, .2 * k, O); tx('EU', -70, -138, 32, k, O, 'center', 700); rr(-104, -58, 68, 116, k, T, .06, 13); ln([[-80, -46], [-60, -46]], .6 * k, T, 3); seq(6).forEach(i => bx(-92 + i % 2 * 24, -30 + Math.floor(i / 2) * 26, 18, 18, .6 * k, O))
    ;([[-206, -56], [-190, 84], [-34, 134]] as Pt[]).forEach((q, i) => { const f = sm(u * 3 - .7 - i * .2); bz([-70, 0], q, O, .8 * f, 2, f); rg(q[0], q[1], 13, f, O, 2.2); dt(q[0], q[1], 5, f, O); if (u >= 1) run([-70, 0], q, t, i) })
    ;[['US', -130], ['US', 0], ['CN', 130]].forEach(([n, y], i) => { const f = sm(u * 3 - 1.3 - i * .25), a: Pt = [-36, (y as number) * .25], b: Pt = [204, y as number]; bz(a, b, S, f, 2.4, f); if (u >= 1) run(a, b, t, i + 4); dt(b[0], b[1], 29 * f, 1, BG); rg(b[0], b[1], 29 * f, 1, S, 2.4); tx(n as string, b[0], b[1] + 9, 25, f, T, 'center', 700) })
  },
  // Datenort und Kontrolle: Server in Graz, europäische Endpunkte, Rollen, Freigaben, Protokoll, Bestätigung, Merge
  graz(u: number, t: number) {
    seq(7).forEach(i => rg(0, 40, 150 + i * 26, .16 * sm(u * 2 - i * .1)))
    seq(5).forEach(i => { const y = -120 + i * 70, k = sm(u * 3 - i * .35); g.beginPath(); g.roundRect(-190, y, 380, 56, 8); g.fillStyle = `rgba(${BG},${k})`; g.fill(); g.strokeStyle = `rgba(${T},${.7 * k})`; g.lineWidth = 1.6; g.stroke()
      seq(18).forEach(j => ln([[-60 + j * 12, y + 16], [-60 + j * 12, y + 40]], .3 * k)); seq(3).forEach(j => dt(-164 + j * 22, y + 28, 5, k * (j ? .35 + .65 * Math.abs(Math.sin(t * (1 + rnd(i * 3 + j)) + i)) : 1), O)) })
    const k = sm(u * 3 - 1.6); dt(0, -186, 22 * k, 1, S); ln([[-15, -176], [0, -146], [15, -176]], k, S, 8); dt(0, -186, 8 * k, 1, BG); tx('Graz', 40, -176, 34, k, T, 'left', 700)
  },
  europe(u: number, t: number) {
    seq(12).forEach(i => { const q = pol(206, i / 12 * TAU - TAU / 4 + t * .03), k = sm(u * 3 - i * .1); dt(q[0], q[1], 10 * k, 1, S) }); rg(0, 0, 206, .22); rg(0, 0, 150, .14)
    seq(9).forEach(i => { const q = pol(140, i / 9 * TAU + .3), k = sm(u * 3 - .8 - i * .1); bz(q, [0, 0], O, .75 * k, 1.8, k); rg(q[0], q[1], 9, k, T, 2); if (u >= 1) run(q, [0, 0], t, i) })
    dt(0, 0, 50, 1, BG); rg(0, 0, 50, 1, O, 2.4, sm(u * 2)); tx('EU', 0, 13, 36, sm(u * 2), T, 'center', 700)
  },
  roles(u: number) {
    ['Admin', 'Engineer', 'Analyst', 'Auditor'].forEach((n, i) => { const y = -150 + i * 98, k = sm(u * 4 - i * .7); ln([[-262, y + 48], [262, y + 48]], .14); tx(n, -262, y + 10, 30, .4 + .6 * k); seq(5).forEach(j => { const x = -56 + j * 74, on = j < 5 - i, q = sm(u * 5 - i * .7 - j * .25); g.beginPath(); g.roundRect(x - 23, y - 23, 46, 46, 10); g.strokeStyle = `rgba(${T},.3)`; g.lineWidth = 1.6; g.stroke(); if (on && q > 0) { g.fillStyle = `rgba(${O},${q})`; g.fill(); ln([[x - 9, y], [x - 2, y + 8], [x + 11, y - 9]], q, BG, 3.4) } }) })
  },
  gate(u: number, t: number) {
    const k = sm(u * 2); rg(-205, 0, 48, k, T, 2.2); rg(-205, 0, 32, .4 * k); tx(say('KI', 'AI'), -205, 11, 30, k, T, 'center', 700); ln([[-20, -210], [-20, 210]], .5, T, 1.6, [8, 7])
    ;[say('Lesen', 'Read'), say('Prüfen', 'Check'), say('Ändern', 'Change')].forEach((n, i) => { const y = -140 + i * 140, on = i < 2, q = sm(u * 4 - 1 - i * .6), a: Pt = [-157, 0], m: Pt = [-50, y]; bz(a, m, on ? O : S, .9 * q, 2.4, q); if (on) { ln([[10, y], [10 + 70 * q, y]], .9 * q, O, 2.4); if (u >= 1) run(a, m, t, i) }
      g.beginPath(); g.roundRect(-52, y - 17, 64, 34, 17); g.fillStyle = `rgba(${on ? O : BG},1)`; g.fill(); g.strokeStyle = `rgba(${on ? O : S},1)`; g.lineWidth = 2; g.stroke(); dt(on ? mix(-35, -5, q) : -35, y, 11, 1, on ? BG : S); tx(n, 96, y + 11, 30, on ? q : .55 * q) })
  },
  vault(u: number) {
    g.beginPath(); g.roundRect(-262, -190, 220, 300, 12); g.fillStyle = `rgba(${BG},.9)`; g.fill(); g.strokeStyle = `rgba(${T},.8)`; g.lineWidth = 2; g.stroke(); tx('PDF', -238, -142, 34, 1, S, 'left', 700); seq(8).forEach(i => bx(-238, -112 + i * 24, (110 + rnd(i) * 60) * sm(u * 3 - i * .15), 7, .4))
    ln([[20, -190], [20, 190]], .3, T, 2); seq(6).forEach(i => { const y = -180 + i * 70, k = sm(u * 5 - i * .7); tick(20, y, k); bx(54, y - 12, 160 * k, 8, .8); bx(54, y + 6, (70 + rnd(i) * 80) * k, 6, .3) })
  },
  human(u: number) {
    const k = sm(u * 1.8), q = sm(u * 3 - 1.6); seq(6).forEach(i => rg(0, 0, 130 + i * 20, .16 * k)); rg(0, 0, 118, 1, T, 2.4, k); rg(0, -34, 36, k, T, 3)
    g.beginPath(); g.arc(0, 78, 66, Math.PI * 1.06, Math.PI * 1.94); g.strokeStyle = `rgba(${T},${k})`; g.lineWidth = 3; g.stroke(); dt(96, 82, 46, q, BG); tick(96, 82, q, 38)
  },
  merge(u: number, t: number) {
    const a = sm(u * 2), b = sm(u * 3 - .6), c = sm(u * 3 - 1.7); ln([[-262, 70], [-262 + 524 * a, 70]], .7, T, 2.4); bz([-190, 70], [-80, -70], O, 1, 2.8, b); ln([[-80, -70], [-80 + 110 * b, -70]], b, O, 2.8); bz([30, -70], [140, 70], O, 1, 2.8, c); if (u >= 1) { run([-190, 70], [-80, -70], t, 0); run([30, -70], [140, 70], t, 1) }
    ;[-190, 140].forEach(x => { dt(x, 70, 13, a, BG); rg(x, 70, 13, a, T, 3) }); [-80, 30].forEach(x => { dt(x, -70, 13, b, BG); rg(x, -70, 13, b, O, 3) }); tx('Fix', -25, -100, 30, b, O, 'center'); tx('Merge', 140, 122, 28, c, T, 'center'); tick(236, 70, sm(u * 3 - 2), 26); tx('Retest', 236, 10, 28, sm(u * 3 - 2), T, 'center')
  },
}
export type PlotName = keyof typeof PLOTS
export const palette = () => { const hc = document.documentElement.dataset.theme === 'hc', c = (hc ? HC : DARK).map(v => v.split(',').map(Number)); return { hc, text: c[1], main: c[2], ok: c[3] } }
const begin = (c: Ctx) => { g = c; [BG, T, S, O] = document.documentElement.dataset.theme === 'hc' ? HC : DARK; german = document.documentElement.lang.startsWith('de'); g.lineCap = g.lineJoin = 'round' }

export function drawPlot(c: Ctx, name: PlotName, w: number, h: number, u: number, t: number, ghost = 0) {
  begin(c); const s = Math.min(w / 560, h / 490); g.translate(w / 2, h / 2); g.scale(s, s)
  if (ghost) { g.globalAlpha = ghost; PLOTS[name](1, t); g.globalAlpha = 1 }
  PLOTS[name](u, t)
}

// Ein Tag nach dem Vorfall: die erste Stunde gehört der Reaktion, nach 24 Stunden ist der Fix da
export function drawClock(c: Ctx, w: number, h: number, u: number) {
  begin(c); const s = Math.min(w, h) / 680, H = u * 24, size = Math.max(22, 13 / s); g.translate(w / 2, h / 2); g.scale(s, s)
  seq(96).forEach(i => { const v = i / 96 * TAU - TAU / 4, on = i / 4 < H; ln([pol(262, v), pol(270 + (i % 4 ? 8 : 20), v)], on ? 1 : .3, on ? O : T, i % 4 ? 1.4 : 2.4) })
  ;[0, 6, 12, 18].forEach(v => { const q = pol(v % 12 ? 314 : 312, v / 24 * TAU - TAU / 4); tx(v + ' h', q[0], q[1] + size * .33, size, .9, T, 'center') })
  seq(12).forEach(j => { rg(0, 0, 206 + j * 4, .1); if (u > 0) rg(0, 0, 206 + j * 4, j === 6 ? 1 : .4, O, j === 6 ? 3 : 1, u) })
  if (u > 0) seq(8).forEach(j => rg(0, 0, 150 + j * 4, .95 - j * .08, S, 2.4, Math.min(1 / 24, u))); rg(0, 0, 164, .15)
  const v = u * TAU - TAU / 4; ln([pol(74, v), pol(262, v)], 1, T, 2); tx(Math.floor(H + .001) + ' h', 0, 19, 56, 1, T, 'center', 700)
}
