// Lock screen variants with the QR renderer of the FluxPost Asset-Studio.
// Run from businesscard/:  node qr/variants.js
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const STUDIO = path.join(process.env.HOME, "projects/fluxpost/fluxpost/static/studio");
const run = require(path.join(STUDIO, "tests/unit/load.js")).load();
const data = (f, type) => `data:image/${type};base64,` + fs.readFileSync(f).toString("base64");
run(`A.logo = { src: "${data("public/logo-512.png", "png")}", iw: 512, ih: 512, name: "logo" }`);
const bg = data("public/bg.webp", "webp");
const V = {
  a: { shape: "dot", stops: ["#070d18", "#070d18"] },
  b: { shape: "round", stops: ["#a1105f", "#3511b8", "#04558c"] },
  c: { shape: "diamond", stops: ["#2a0b7a", "#05466e"] },
  d: { shape: "round", stops: ["#04222b", "#04222b"], ring: true },
};
for (const [id, v] of Object.entries(V)) {
  let svg = run(`qrSvg(${JSON.stringify({ url: "https://businesscard.rfi-irfos.com", utm: false, dark: "#010203", light: "#ffffff", shape: v.shape, asset: "logo", cs: 14 })}).svg`);
  const grad = v.stops.map((c, i) => `<stop offset="${i / (v.stops.length - 1)}" stop-color="${c}"/>`).join("");
  const n = +svg.match(/viewBox="[-\d.]+ [-\d.]+ ([\d.]+)/)[1];
  svg = svg.replace(/#010203/g, "url(#g)").replace(">", `><defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${n}" y2="${n}">${grad}</linearGradient></defs>`);
  const ring = v.ring ? "padding:16px;background:linear-gradient(135deg,#ff4f6d,#7b2cff,#00c8ff);box-shadow:0 0 90px rgba(123,44,255,.8)" : "padding:0;box-shadow:0 30px 80px rgba(0,0,0,.6)";
  const html = `<!doctype html><meta charset="utf-8"><style>@font-face{font-family:J;font-weight:200 800;src:url(../public/plus-jakarta-sans-latin.woff2)}
body{margin:0;width:1170px;height:2532px;background:url(${bg}) center/cover;font-family:J;color:#fff;text-align:center;overflow:hidden}
.f{position:absolute;left:215px;top:1040px;width:740px;box-sizing:border-box;border-radius:72px;${ring}}
.q{background:#fff;border-radius:58px;padding:40px}.q svg{display:block;width:100%;height:auto}
h1{position:absolute;top:1870px;width:100%;margin:0;font-size:84px}p{position:absolute;top:1995px;width:100%;margin:0;font-size:42px}</style>
<div class="f"><div class="q">${svg}</div></div><h1>RFI-IRFOS</h1><p>Digital Business Card</p>`;
  fs.writeFileSync(`qr/${id}.html`, html);
  execFileSync("google-chrome", ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--window-size=1170,2532", "--virtual-time-budget=4000", `--screenshot=${path.resolve(`qr/lockscreen-${id}.png`)}`, "file://" + path.resolve(`qr/${id}.html`)], { stdio: "ignore", timeout: 60000 });
  fs.unlinkSync(`qr/${id}.html`);
}
