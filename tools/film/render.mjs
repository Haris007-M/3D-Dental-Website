// Renders the 3D film and the treatment stills to transparent WebP.
// Raw WebGL2 inside headless Chrome; nothing here ships to visitors.
//
//   npm run film -- film  [--from 0 --to 160] [--spp 48] [--size 1000] [--every 1]
//   npm run film -- stills [name ...]
import { readFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";
import sharp from "sharp";
import { FRAMES, filmState, STILLS } from "./timeline.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");
const argv = process.argv.slice(2);
const opt = (k, d) => {
  const i = argv.indexOf(`--${k}`);
  return i < 0 ? d : argv[i + 1];
};
const mode = argv[0] ?? "film";
const names = argv.slice(1).filter((a, i, all) => !a.startsWith("--") && !all[i - 1]?.startsWith("--"));
const chrome =
  process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";

const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: true,
  protocolTimeout: 600_000,
  // a persistent profile keeps compiled shaders between runs
  userDataDir: path.join(here, `out/profile-${opt("worker", "0")}`),
  args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage();
page.on("console", (m) => console.log("[page]", m.text()));
page.on("pageerror", (e) => console.log("[error]", e.message));
await page.setContent("<!doctype html><title>render</title>");
const glsl = await readFile(path.join(here, "scene.glsl"), "utf8");

await page.evaluate((source) => {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", { antialias: false, powerPreference: "high-performance" });
  const dbg = gl.getExtension("WEBGL_debug_renderer_info");
  console.log(gl.getParameter(dbg ? dbg.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  if (!gl.getExtension("EXT_color_buffer_float")) throw new Error("float targets unavailable");
  const VS = `#version 300 es
  void main(){ vec2 p = vec2((gl_VertexID<<1)&2, gl_VertexID&2); gl_Position = vec4(p*2.0-1.0,0,1); }`;
  const RESOLVE = `#version 300 es
  precision highp float; uniform sampler2D uTex; uniform float uN; out vec4 o;
  vec3 tone(vec3 x){ // filmic shoulder that keeps whites clean
    x *= 1.02; vec3 a = x*(1.0+x/6.5)/(1.0+x*0.72); return min(a*1.08, 1.0); }
  void main(){ vec4 c = texelFetch(uTex, ivec2(gl_FragCoord.xy), 0) / uN;
    float a = clamp(c.a,0.0,1.0); vec3 k = a > 0.0005 ? c.rgb/a : vec3(0);
    k = tone(k); k = mix(vec3(dot(k,vec3(.2126,.7152,.0722))), k, 1.08);
    k = pow(clamp(k,0.0,1.0), vec3(1.0/2.2)); o = vec4(k, a); }`;
  const build = (fs) => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) {
      const sh = gl.createShader(t);
      gl.shaderSource(sh, s);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
      gl.attachShader(p, sh);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const { name } = gl.getActiveUniform(p, i);
      u[name] = gl.getUniformLocation(p, name);
    }
    return { p, u };
  };
  const cache = new Map();
  const resolve = build(RESOLVE);
  gl.bindVertexArray(gl.createVertexArray());
  let target;
  const makeTarget = (w, h) => {
    if (target?.w === w && target.h === h) return target;
    const mk = (fmt) => {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texStorage2D(gl.TEXTURE_2D, 1, fmt, w, h);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      const fb = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      return { tex, fb };
    };
    target = { w, h, acc: mk(gl.RGBA16F), out: mk(gl.RGBA8) };
    return target;
  };

  window.renderFrame = async ({ scene, w, h, spp, u }) => {
    if (!cache.has(scene)) {
      const t = performance.now();
      cache.set(scene, build(source.replace("precision highp int;", `precision highp int;\n#define SCENE ${scene}`)));
      console.log(`scene ${scene} compiled in ${Math.round(performance.now() - t)}ms`);
    }
    const { p, u: loc } = cache.get(scene);
    const t = makeTarget(w, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.acc.fb);
    gl.viewport(0, 0, w, h);
    gl.disable(gl.BLEND);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(p);
    const set = (k, v) => {
      if (!loc[k]) return;
      if (Array.isArray(v)) gl[`uniform${v.length}fv`](loc[k], v);
      else gl.uniform1f(loc[k], v);
    };
    set("uRes", [w, h]);
    set("uTile", [0, 0]);
    set("uSamples", spp);
    set("uAspect", w > h ? [w / h, 1] : [1, h / w]);
    for (const [k, v] of Object.entries(u)) set(k, v);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.enable(gl.SCISSOR_TEST);
    const tiles = 4; // small draws keep the desktop responsive and avoid driver resets
    const px = new Uint8Array(4);
    for (let s = 0; s < spp; s++) {
      set("uSample", s);
      for (let i = 0; i < tiles; i++) {
        const y0 = Math.floor((h * i) / tiles), y1 = Math.floor((h * (i + 1)) / tiles);
        gl.scissor(0, y0, w, y1 - y0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.flush();
      }
      if (s % 4 === 3) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, new Float32Array(4)), await 0;
    }
    gl.disable(gl.SCISSOR_TEST);
    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.out.fb);
    gl.useProgram(resolve.p);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, t.acc.tex);
    gl.uniform1i(resolve.u.uTex, 0);
    gl.uniform1f(resolve.u.uN, spp);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const buf = new Uint8Array(w * h * 4);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, buf);
    const err = gl.getError();
    if (err) throw new Error(`GL error ${err}`);
    let bin = "";
    for (let i = 0; i < buf.length; i += 32768) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 32768));
    return btoa(bin);
  };
}, glsl);

const shoot = async (job) => {
  const b64 = await page.evaluate((j) => window.renderFrame(j), job);
  return sharp(Buffer.from(b64, "base64"), { raw: { width: job.w, height: job.h, channels: 4 } }).flip();
};
const webp = { quality: 80, alphaQuality: 90, effort: 5, smartSubsample: true };

try {
  if (mode === "film") {
    const size = +opt("size", 1000), spp = +opt("spp", 48), every = +opt("every", 1);
    const from = +opt("from", 0), to = +opt("to", FRAMES);
    const out = path.resolve(root, opt("out", "public/frames/v1"));
    await mkdir(path.join(out, "lg"), { recursive: true });
    await mkdir(path.join(out, "sm"), { recursive: true });
    for (let f = from; f < to; f += every) {
      const t = Date.now();
      const img = await shoot({ scene: 0, w: size, h: size, spp, u: filmState(f / (FRAMES - 1)) });
      const png = await img.png({ compressionLevel: 1 }).toBuffer();
      const name = `${String(f).padStart(3, "0")}.webp`;
      const [a] = await Promise.all([
        sharp(png).webp(webp).toFile(path.join(out, "lg", name)),
        sharp(png).resize(620).webp({ ...webp, quality: 76 }).toFile(path.join(out, "sm", name)),
      ]);
      console.log(`${name} ${Date.now() - t}ms ${(a.size / 1024).toFixed(0)}KB`);
    }
  } else {
    const out = path.resolve(root, opt("out", "public/images"));
    await mkdir(out, { recursive: true });
    const scale = +opt("scale", 1);
    for (const [name, s] of Object.entries(STILLS)) {
      if (names.length && !names.includes(name)) continue;
      const t = Date.now();
      const w = Math.round(s.w * scale), h = Math.round(s.h * scale);
      const img = await shoot({ scene: s.scene, w, h, spp: +opt("spp", 96), u: s.u });
      const info = await img.webp({ ...webp, quality: 84 }).toFile(path.join(out, `${name}.webp`));
      console.log(`${name} ${Date.now() - t}ms ${(info.size / 1024).toFixed(0)}KB`);
    }
  }
} finally {
  await browser.close();
}
