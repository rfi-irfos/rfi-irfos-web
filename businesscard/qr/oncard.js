// The small QR code shown on the card itself: white dots straight on the background, no tile, no logo.
// Run from businesscard/:  node qr/oncard.js
const fs = require("fs"), path = require("path");
const STUDIO = path.join(process.env.HOME, "projects/fluxpost/fluxpost/static/studio");
const run = require(path.join(STUDIO, "tests/unit/load.js")).load();
const svg = run(`qrSvg(${JSON.stringify({ url: "https://businesscard.rfi-irfos.com", utm: false, dark: "#ffffff", light: "none", shape: "dot" })}).svg`);
fs.writeFileSync("public/qr.svg", svg.replace("<svg ", '<svg width="400" height="400" '));
