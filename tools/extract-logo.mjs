// Cuts the supplied logo mockup into transparent PNG/WebP brand assets.
import sharp from "sharp";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const UP = 2;
const src = sharp(path.join(root, "tools/logo-source.png")).removeAlpha();
const meta = await src.metadata();
const W = meta.width * UP, H = meta.height * UP;
const d = await src.resize(W, H, { kernel: "lanczos3" }).raw().toBuffer();
const clamp = (x) => Math.min(1, Math.max(0, x));
const a = new Float32Array(W * H);
const bg = [237, 237, 237];
for (let i = 0; i < W * H; i++) {
  const [r, g, b] = [d[i * 3], d[i * 3 + 1], d[i * 3 + 2]];
  const sat = Math.max(r, g, b) - Math.min(r, g, b);
  const lum = 0.3 * r + 0.59 * g + 0.11 * b;
  const row = (i / W) | 0;
  a[i] =
    row > H * 0.755 ? clamp((208 - lum) / 62)
    : row > H * 0.58 ? clamp((188 - lum) / 118)
    : Math.max(clamp((sat - 22) / 40), clamp((165 - lum) / 70));
}
// Bright highlights inside the chrome tooth are nearly white: anything in the
// mark that the background cannot reach from outside is solid.
const iw = W, ih = Math.round(H * 0.54);
const seen = new Uint8Array(iw * ih), stack = [];
const push = (x, y) => {
  if (x < 0 || y < 0 || x >= iw || y >= ih) return;
  const i = y * iw + x;
  if (!seen[i] && a[i] < 0.5) { seen[i] = 1; stack.push(i); }
};
for (let x = 0; x < iw; x++) { push(x, 0); push(x, ih - 1); }
for (let y = 0; y < ih; y++) { push(0, y); push(iw - 1, y); }
while (stack.length) {
  const i = stack.pop(), x = i % iw, y = (i / iw) | 0;
  push(x + 1, y); push(x - 1, y); push(x, y + 1); push(x, y - 1);
}
// Only the outermost rim keeps soft alpha; everything further in is opaque.
let rim = seen.slice();
for (let n = 0; n < 5; n++) {
  const next = rim.slice();
  for (let y = 1; y < ih - 1; y++)
    for (let x = 1; x < iw - 1; x++) {
      const i = y * iw + x;
      if (!rim[i] && (rim[i - 1] || rim[i + 1] || rim[i - iw] || rim[i + iw])) next[i] = 1;
    }
  rim = next;
}
for (let i = 0; i < iw * ih; i++) if (!rim[i]) a[i] = 1;

const make = (white) => {
  const o = Buffer.alloc(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    const al = a[i];
    for (let c = 0; c < 3; c++) {
      let v = al > 0.02 ? (d[i * 3 + c] - bg[c] * (1 - al)) / al : 0;
      o[i * 4 + c] = Math.min(255, Math.max(0, v));
    }
    // lettering is flat colour, so state it exactly
    const row = (i / W) | 0;
    if (row > H * 0.58) {
      const flat = row > H * 0.755 ? (white ? [222, 186, 112] : [166, 126, 48]) : white ? [240, 248, 248] : [23, 42, 84];
      flat.forEach((t, c) => (o[i * 4 + c] = t));
    } else
    // on navy the dark parts turn paper-white, teal and gold stay
    if (white) {
      const [r, g, b] = [o[i * 4], o[i * 4 + 1], o[i * 4 + 2]];
      const navy = clamp((95 - Math.max(r, g)) / 45) * (b > r ? 1 : 0.4) * clamp((44 - (g - r)) / 14);
      const k = navy;
      [240, 248, 248].forEach((t, c) => (o[i * 4 + c] = o[i * 4 + c] * (1 - k) + t * k));
    }
    o[i * 4 + 3] = Math.round(al * 255);
  }
  return sharp(o, { raw: { width: W, height: H, channels: 4 } });
};
const out = (n) => path.join(root, "public/brand", n);
const mark = { left: 330, top: 110, width: 580, height: 640 };
const word = { left: 140, top: 830, width: 990, height: 360 };
for (const [suffix, white] of [["", false], ["-light", true]]) {
  const png = await make(white).png().toBuffer();
  await sharp(await sharp(png).extract(mark).toBuffer()).trim().webp({ quality: 92 }).toFile(out(`mark${suffix}.webp`));
  await sharp(await sharp(png).extract(word).toBuffer()).trim().webp({ quality: 92 }).toFile(out(`wordmark${suffix}.webp`));
}
const m = await sharp(await sharp(await make(false).png().toBuffer()).extract(mark).png().toBuffer()).trim().png().toBuffer();
await sharp(m).resize(440, 440, { fit: "contain", background: "#00000000" })
  .extend({ top: 36, bottom: 36, left: 36, right: 36, background: "#00000000" }).png()
  .toFile(path.join(root, "src/app/icon.png"));
for (const n of ["mark", "mark-light", "wordmark", "wordmark-light"]) {
  const i = await sharp(out(`${n}.webp`)).metadata();
  console.log(n, i.width, i.height);
}
