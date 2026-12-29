// Ablauf als Faserstrang, von der Grafikkarte gezeichnet (WebGL): drei Bündel winden sich umeinander, jede Faser hat eine eigene Bahn und Tiefe.
// pos (0 bis 1) schiebt den Ausschnitt von der ersten zur letzten Station. Farbe: Blau am Anfang, Gelb in der Mitte, Orange am Ende.
// Am Handy läuft der Strang senkrecht. Rückgabe: Platz und Sichtbarkeit der Stationen, Icons und Texte darauf sind HTML.
import { clamp, palette } from './plots'

const SEG = 170, FIBRES = 132, COOL = [116, 172, 240], WARM = [246, 190, 92], TAU = Math.PI * 2
const sm = (x: number) => { x = clamp(x); return x * x * (3 - 2 * x) }
const rnd = (i: number) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v) }
const blend = (a: number[], b: number[], u: number) => a.map((v, i) => Math.round(v + (b[i] - v) * u))

// hue und die Mittellinie stehen auch unten in TypeScript, weil die Stationen dieselben Werte brauchen.
const VERT = `precision highp float;
attribute vec2 p; attribute vec4 a; attribute float f;
uniform vec2 size; uniform float from, stp, t, mid, base, last, px, sway, tall; uniform vec3 cool, warm, full, white;
varying vec4 col; varying float edge, wide;
float s(float x) { x = clamp(x, 0., 1.); return x * x * (3. - 2. * x); }
vec3 at(float u) {
  float q = from + u / stp, A = q * 1.9 - t * .12 + a.x * 2.0943951, B = q * a.w + a.z - t * .07, r = a.y * (1. + .22 * sin(q * f + a.z * 3.));
  float y = mid + (sin(q * .8 - t * .16) + .4 * sin(q * 1.7 - t * .11)) * sway + base * (.84 + .16 * sin(q * 1.1 - t * .2)) * (.52 * sin(A) + r * sin(B));
  return vec3(tall > .5 ? vec2(y, u * size.y) : vec2(u * size.x, y), .52 * cos(A) + r * cos(B));
}
void main() {
  float u = p.x, q = from + u / stp;
  vec3 c = at(u), n = at(u + .002); vec2 d = normalize(n.xy - c.xy);
  float z = clamp((c.z + .95) / 1.9, 0., 1.);
  wide = px * mix(.35, .95, z); edge = p.y * (wide + px * .75);
  vec2 v = c.xy + vec2(-d.y, d.x) * edge;
  vec3 h = q < 0. ? mix(cool, white, s(-q)) : q < last * .5 ? mix(mix(cool, warm, s(q / last * 2.)), white, .55 * sin(q / last * 6.2831853)) : q < last ? mix(warm, full, s(q / last * 2. - 1.)) : mix(full, white, s(q - last));
  float k = mix(.1, .85, z * z) * s(u * 9.) * s((1. - u) * 9.);
  col = vec4(mix(h, white, .3 * (1. - a.x * .5)), k);
  gl_Position = vec4(v / size * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
}`
// Kantenglättung rechnerisch über den Abstand zur Fasermitte
const FRAG = `precision highp float;
varying vec4 col; varying float edge, wide; uniform float px;
void main() { float k = col.a * clamp((wide - abs(edge)) / px + .5, 0., 1.); gl_FragColor = vec4(col.rgb * k, k); }`

export type River = (pos: number, n: number, t: number, tall: boolean) => { x: number; y: number; k: number; own: string }[]
export function makeRiver(el: HTMLCanvasElement): River {
  const g = el.getContext('webgl', { antialias: false, premultipliedAlpha: true })
  const at: Record<string, WebGLUniformLocation | null> = {}
  if (g) {
    const prog = g.createProgram()!
    for (const [kind, src] of [[g.VERTEX_SHADER, VERT], [g.FRAGMENT_SHADER, FRAG]] as const) { const s = g.createShader(kind)!; g.shaderSource(s, src); g.compileShader(s); g.attachShader(prog, s) }
    g.linkProgram(prog); g.useProgram(prog)
    // Je Faser ein Streifen; doppelte Randpunkte verbinden die Streifen unsichtbar zu einem einzigen Zeichenbefehl
    const data: number[] = []
    for (let i = 0; i < FIBRES; i++) {
      const own = [i % 3, i % 11 ? .08 + .42 * Math.sqrt(rnd(i + 40)) : .54 + .24 * rnd(i + 40), rnd(i + 9) * TAU, 1.5 + rnd(i + 70) * 1.3, 2.4 + rnd(i + 3) * 3.4]
      for (let j = 0; j <= SEG; j++) for (const side of [-1, 1]) { const row = [j / SEG, side, ...own]; data.push(...row); if ((!j && side < 0) || (j === SEG && side > 0)) data.push(...row) }
    }
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array(data), g.STATIC_DRAW)
    for (const [name, len, off] of [['p', 2, 0], ['a', 4, 2], ['f', 1, 6]] as const) { const l = g.getAttribLocation(prog, name); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, len, g.FLOAT, false, 28, off * 4) }
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA)
    for (const u of ['size', 'from', 'stp', 't', 'mid', 'base', 'last', 'px', 'sway', 'tall', 'cool', 'warm', 'full', 'white']) at[u] = g.getUniformLocation(prog, u)
  }
  return (pos, n, t, tall) => {
    const w = el.clientWidth, h = el.clientHeight, step = tall ? .36 : .33, mid = tall ? 52 : h * .38, base = tall ? 36 : h * .2, sway = tall ? 4 : h * .022, end = n - 1
    if (!w || !h) return []
    const first = -(tall ? .14 : .2) / step, from = first + (end - (tall ? .74 : .8) / step - first) * pos
    const { hc, text: white, main: full, ok } = palette(), cool = hc ? ok : COOL, warm = hc ? full : WARM
    if (g) {
      // Die Seite steht auf zoom .9: nur mit der tatsächlichen Breite trifft jeder Bildpunkt genau einen Bildschirmpunkt.
      const d = el.getBoundingClientRect().width / w * Math.min(window.devicePixelRatio || 1, 2), W = Math.round(w * d), H = Math.round(h * d)
      if (el.width !== W || el.height !== H) { el.width = W; el.height = H }
      g.viewport(0, 0, W, H); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT)
      g.uniform2f(at.size, w, h)
      for (const [k, v] of Object.entries({ from, stp: step, t, mid, base, last: end, px: 1 / d, sway, tall: tall ? 1 : 0 })) g.uniform1f(at[k], v)
      for (const [k, v] of Object.entries({ cool, warm, full, white })) g.uniform3f(at[k], v[0] / 255, v[1] / 255, v[2] / 255)
      g.drawArrays(g.TRIANGLE_STRIP, 0, (tall ? 63 : FIBRES) * (SEG * 2 + 4))
    }
    const hue = (q: number) => q < end / 2 ? blend(blend(cool, warm, sm(q / end * 2)), white, .55 * Math.sin(q / end * TAU)) : blend(warm, full, sm(q / end * 2 - 1))
    return Array.from({ length: n }, (_, i) => {
      const u = (i - from) * step, v = mid + (Math.sin(i * .8 - t * .16) + .4 * Math.sin(i * 1.7 - t * .11)) * sway
      return { x: tall ? v : u * w, y: tall ? u * h : v, k: tall ? sm((u + .01) / .1) * sm((.98 - u) / .12) : sm((u - .07) / .09) * sm((.93 - u) / .09), own: String(hue(i)) }
    })
  }
}
