#version 300 es
precision highp float;
precision highp int;

// Offline renderer for the Dr Dent film. SCENE is injected by render.mjs:
//   0 = molar film (enamel / dentin / pulp / implant / scan ring)
//   1 = front teeth (braces, shade comparison)
//   2 = clear aligner above an arch
//   3 = veneer in front of an incisor
//   4 = mirror behind a molar
out vec4 outColor;

uniform vec2 uRes;
uniform vec2 uTile;      // tile origin in px
uniform float uSample;   // sample index
uniform float uSamples;  // total samples
uniform vec3 uCam;       // distance, target y, fov scale
uniform vec2 uAspect;
uniform vec2 uRot;       // yaw, pitch
uniform float uEnamelY;
uniform float uCut;      // cut plane z for dentin (2 = whole)
uniform float uDentinY;
uniform float uDentinOp;
uniform float uImplantY;
uniform float uImplantOp;
uniform float uImplantSpin;
uniform float uScanY;
uniform float uScanOp;
uniform float uGoldPulp;
uniform float uStain;
uniform float uBraces;
uniform float uPivot;    // pushes arches forward so they turn about their middle

const float PI = 3.14159265;
const int ENAMEL = 0, DENTIN = 1, PULP = 2, GOLD = 3, RING = 4, GUM = 5, STEEL = 6, GLASS = 7, MIRROR = 8;

mat3 R;
float gFrac;
bool gSkipGlass = false;

float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}
float smax(float a, float b, float k) { return -smin(-a, -b, k); }

float supere(vec3 p, vec3 r, float k) {
  vec3 q = abs(p) / r;
  return (pow(pow(q.x, k) + pow(q.y, k) + pow(q.z, k), 1.0 / k) - 1.0) * min(r.x, min(r.y, r.z));
}

// ---------- molar ----------
float crownSdf(vec3 p) {
  // widest above the middle, pinched at the neck
  float t = clamp((p.y + 0.15) / 1.05, 0.0, 1.0);
  float s = mix(0.76, 1.0, smoothstep(0.0, 0.5, t)) - 0.10 * smoothstep(0.55, 1.0, t);
  vec3 q = vec3(p.x / s, p.y - 0.38, p.z / s);
  float body = supere(q, vec3(0.80, 0.74, 0.70), 3.2) * 0.80;
  // grooves running down the cheek and side faces
  float up = smoothstep(0.05, 0.80, p.y);
  body += 0.040 * up * exp(-pow((p.x - 0.03) / 0.11, 2.0)) * smoothstep(0.2, 0.6, abs(p.z));
  body += 0.030 * up * exp(-pow(p.z / 0.10, 2.0)) * smoothstep(0.3, 0.7, abs(p.x));
  // chewing surface
  vec2 a = p.xz;
  vec2 c = vec2(0.40, 0.33);
  float H = 0.75;
  H += 0.23 * exp(-dot(a - c * vec2(1.0, 1.0), a - c * vec2(1.0, 1.0)) / 0.075);
  H += 0.21 * exp(-dot(a - c * vec2(-1.0, 1.0), a - c * vec2(-1.0, 1.0)) / 0.085);
  H += 0.20 * exp(-dot(a - c * vec2(1.0, -1.0), a - c * vec2(1.0, -1.0)) / 0.080);
  H += 0.23 * exp(-dot(a - c * vec2(-1.0, -1.0), a - c * vec2(-1.0, -1.0)) / 0.080);
  float gx = a.x + 0.05 * sin(a.y * 9.0);
  float gz = a.y + 0.05 * sin(a.x * 8.0);
  H -= 0.045 * exp(-gx * gx / 0.0022) + 0.055 * exp(-gz * gz / 0.0022);
  return smax(body, (p.y - H) * 0.62, 0.16);
}

float rootsSdf(vec3 p) {
  float t = clamp((0.12 - p.y) / 1.80, 0.0, 1.0);
  p.x += 0.10 * t * t;
  float sx = p.x < 0.0 ? 0.96 : 1.0;
  float cx = 0.29 + 0.25 * sin(min(t * 1.25, 1.0) * PI * 0.62) - 0.10 * t * t;
  float r = mix(0.33, 0.055, pow(t, 0.85));
  vec2 q = vec2(abs(p.x) * sx - cx, p.z / 1.30);
  float d = length(q) - r;
  d = smax(d, -1.62 - p.y, 0.12);
  d = smax(d, p.y - 0.25, 0.1);
  return d * 0.80;
}

float cej(vec3 p) { return -0.06 + 0.13 * p.x * p.x - 0.12 * p.z * p.z; }

float implantSdf(vec3 p, out float part) {
  part = 0.0;
  float c = cos(uImplantSpin), s = sin(uImplantSpin);
  p.xz = mat2(c, -s, s, c) * p.xz;
  float rad = length(p.xz);
  float a = atan(p.z, p.x) / (2.0 * PI);
  float y = p.y;
  float t = clamp((-0.18 - y) / 1.42, 0.0, 1.0);
  float core = mix(0.285, 0.155, t * t);
  float ph = fract(y * 7.2 - a);
  float th = smoothstep(0.0, 0.42, ph) * (1.0 - smoothstep(0.55, 0.96, ph));
  th *= smoothstep(-0.26, -0.36, y);
  float screw = rad - core - 0.085 * th * mix(1.0, 0.75, t);
  screw = smax(screw, y + 0.18, 0.03);
  screw = smax(screw, -1.60 - y, 0.12);
  screw *= 0.55;
  // cutting flute near the tip
  // abutment
  float ab = rad - mix(0.30, 0.19, clamp((y + 0.16) / 0.62, 0.0, 1.0));
  ab = smax(ab, y - 0.46, 0.04);
  ab = smax(ab, -0.165 - y, 0.02) * 0.85;
  float collar = max(rad - 0.33, abs(y + 0.15) - 0.025) - 0.012;
  ab = min(ab, collar);
  if (ab < screw) part = 1.0;
  return min(screw, ab);
}

// ---------- front teeth ----------
vec3 toothSpec(int i) { // half width, half height, half depth
  if (i == 0) return vec3(0.246, 0.33, 0.13);
  if (i == 1) return vec3(0.200, 0.285, 0.12);
  if (i == 2) return vec3(0.222, 0.33, 0.15);
  if (i == 3) return vec3(0.212, 0.27, 0.20);
  if (i == 4) return vec3(0.202, 0.25, 0.21);
  return vec3(0.290, 0.24, 0.26);
}
float toothTheta(int i) {
  if (i == 0) return 0.23;
  if (i == 1) return 0.64;
  if (i == 2) return 1.02;
  if (i == 3) return 1.41;
  if (i == 4) return 1.78;
  return 2.23;
}

float incisor(vec3 q, vec3 r, int i) {
  // q.y points to the gum, so -y is the biting edge
  float t = clamp((q.y + r.y) / (2.0 * r.y), 0.0, 1.0);
  float w = mix(1.0, 0.80, smoothstep(0.35, 1.0, t));
  float dep = mix(0.62, 1.15, smoothstep(0.0, 0.7, t));
  vec3 k = vec3(q.x / w, q.y, (q.z + 0.05 * t) / dep);
  float d = supere(k, r, 3.8) * 0.70;
  if (i == 2) d = smax(d, (-q.y - r.y + 0.42 * abs(q.x)) * 0.8 + 0.02, 0.06); // canine tip
  // very soft vertical lobes
  d += 0.0012 * cos(q.x / r.x * 5.5) * smoothstep(0.7, 0.1, t);
  return d;
}

float gRad = 1.28;
float archTeeth(vec3 p, out vec3 lp, out int id) {
  float d = 1e3; id = 0; lp = p;
  float sx = p.x < 0.0 ? -1.0 : 1.0;
  p.x = abs(p.x);
  for (int i = 0; i < 6; i++) {
    float th = toothTheta(i) / gRad;
    vec3 r = toothSpec(i);
    vec3 q = p - vec3(gRad * sin(th), 0.0, gRad * cos(th) - gRad);
    float bd = length(q) - 0.45;
    if (bd > d) continue;
    float c = cos(th), s = sin(th);
    q.xz = vec2(c * q.x - s * q.z, s * q.x + c * q.z);
    q.y -= r.y - 0.33 + (i == 1 ? 0.025 : 0.0);
    float k = incisor(q, r, i);
    if (k < d) { d = k; id = i; lp = vec3(q.x * sx, q.y, q.z); }
  }
  return d;
}

float gumSdf(vec3 p) {
  float th = atan(p.x, p.z + gRad);
  float rad = length(vec2(p.x, p.z + gRad));
  float at = abs(th) * gRad;
  float sc = 0.0;
  for (int i = 0; i < 6; i++) {
    float w = toothSpec(i).x;
    float u = clamp((at - toothTheta(i)) / w, -1.2, 1.2);
    sc = max(sc, (1.0 - u * u) * (i == 1 ? 0.10 : 0.145));
  }
  float edge = 0.10 + sc;
  float swell = 0.03 * smoothstep(0.0, 0.14, sc) * smoothstep(0.75, 0.25, p.y);
  float band = abs(rad - gRad + 0.02) - 0.135 - swell;
  float d = smax(band, edge - p.y, 0.07);
  #if SCENE == 1
  float cap = uBraces > 0.5 ? 0.62 : 1.05;
#else
  float cap = 0.60;
#endif
  d = smax(d, p.y - cap, 0.2);
  d = smax(d, at - 2.62, 0.2);
  return d * 0.7;
}

float boxSdf(vec3 p, vec3 b, float r) {
  vec3 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
}

vec2 un(vec2 a, vec2 b) { return a.x < b.x ? a : b; }

vec2 map(vec3 wp) {
  vec3 p = R * wp;
  p.z -= uPivot;
  vec2 res = vec2(1e3, -1.0);

#if SCENE == 0
  // enamel shell
  vec3 pe = p - vec3(0.0, uEnamelY, 0.0);
  float cr = crownSdf(pe);
  float shell = smax(cr, -(cr + 0.115), 0.02);
  shell = smax(shell, cej(pe) - pe.y, 0.035);
  if (uImplantOp > gFrac) {
    // solid crown with a socket for the abutment
    float solid = smax(cr, cej(pe) - pe.y, 0.05);
    float socket = max(length(pe.xz) - 0.345, pe.y - 0.50);
    shell = smax(solid, -socket, 0.02);
  }
  if (uGoldPulp > 0.5) shell = smax(shell, pe.z - uCut, 0.015);
  res = vec2(shell, float(ENAMEL));

  if (uDentinOp > gFrac) {
    vec3 pd = p - vec3(0.0, uDentinY, 0.0);
    float cd = crownSdf(pd);
    float ro = rootsSdf(pd);
    float inner = smax(cd + 0.12, cej(pd) - 0.10 - pd.y, 0.05);
    float neck = smax(cd + 0.02, pd.y - cej(pd) + 0.01, 0.05);
    float den = smin(min(inner, neck), ro, 0.16);
    if (uCut < 1.5) {
      float pu = smin(cd + 0.36, ro + 0.115 + 0.05 * smoothstep(-0.2, -1.5, pd.y) * -1.0, 0.12);
      vec3 hc = (pd - vec3(0.0, 0.10, 0.0)) / vec3(0.40, 0.15, 0.24);
      float ch = (length(hc) - 1.0) * 0.15;
      vec3 hn = vec3(abs(pd.x) - 0.27, pd.y - 0.24, pd.z);
      ch = smin(ch, length(hn * vec3(1.0, 0.55, 0.7)) - 0.075, 0.10);
      pu = smin(pu, ch, 0.14);
      pu = smax(pu, -1.50 - pd.y, 0.05);
      if (uGoldPulp > 0.5) pu = smax(pu, pd.z - uCut - 0.03, 0.03);
      den = smax(den, pd.z - uCut, 0.015);
      den = smax(den, -(pu - 0.012), 0.012);
      res = un(res, vec2(pu, float(PULP)));
    }
    res = un(res, vec2(den, float(DENTIN)));
  }
  if (uImplantOp > gFrac) {
    vec3 pi_ = p - vec3(0.0, uImplantY, 0.0);
    float part;
    float im = implantSdf(pi_, part);
    res = un(res, vec2(im, part > 0.5 ? float(GOLD) : float(STEEL)));
  }
  if (uScanOp > gFrac) {
    vec2 q = vec2(length(p.xz) - 1.16, p.y - uScanY);
    float ring = length(q) - 0.020;
    res = un(res, vec2(ring, float(RING)));
  }
#endif

#if SCENE == 1
  vec3 lp; int id;
  float d = archTeeth(p, lp, id);
  res = vec2(d, float(ENAMEL));
  res = un(res, vec2(gumSdf(p), float(GUM)));
  if (uBraces > 0.5) {
    float z = lp.z - 0.15;
    vec3 b = vec3(lp.x, p.y + 0.02, z);
    float br = boxSdf(b, vec3(0.085, 0.085, 0.04), 0.02);
    br = max(br, -boxSdf(b - vec3(0.0, 0.0, 0.05), vec3(0.2, 0.020, 0.035), 0.004));
    br = max(br, -boxSdf(vec3(abs(b.x) - 0.0, b.y, b.z - 0.05), vec3(0.022, 0.2, 0.03), 0.004));
    res = un(res, vec2(br * 0.8, float(STEEL)));
    float rad = length(vec2(p.x, p.z + gRad));
    float wire = length(vec2(rad - gRad - 0.185, p.y + 0.02)) - 0.013;
    res = un(res, vec2(wire, float(GOLD)));
  }
#endif

#if SCENE == 2
  vec3 lp; int id;
  vec3 pt = p; pt.y = -pt.y;             // lower arch: biting edge up
  float d = archTeeth(pt - vec3(0.0, 0.42, 0.0), lp, id);
  res = vec2(d, float(ENAMEL));
  res = un(res, vec2(gumSdf(pt - vec3(0.0, 0.42, 0.0)), float(GUM)));
  if (!gSkipGlass) {
    vec3 pa = pt - vec3(0.0, -0.36, 0.0);
    float a = archTeeth(pa, lp, id);
    float sh = abs(a - 0.035) - 0.012;
    sh = smax(sh, pa.y - 0.14, 0.02);
    res = un(res, vec2(sh * 0.9, float(GLASS)));
  }
#endif

#if SCENE == 3
  vec3 r = vec3(0.62, 0.86, 0.30);
  float t0 = incisor(p, r, 0);
  // prepared tooth: slightly slimmer front face, plus a root
  vec3 q = p - vec3(0.0, 0.62, -0.02);
  float tt = clamp(q.y / 1.5, 0.0, 1.0);
  float root = (length(vec2(q.x, q.z)) - mix(0.42, 0.07, tt)) * 0.8;
  root = smax(root, q.y - 1.42, 0.1);
  root = smax(root, -q.y - 0.3, 0.1);
  float prep = smax(t0 + 0.03, p.z - 0.20 + 0.10 * smoothstep(0.1, -0.8, p.y), 0.10);
  float core = smin(prep, root, 0.30);
  res = vec2(core, p.y > 0.80 ? float(DENTIN) : float(ENAMEL));
  vec3 v = p - vec3(0.0, 0.0, uEnamelY);
  float t1 = incisor(v, r * 1.015, 0);
  float ven = smax(abs(t1 + 0.022) - 0.022, 0.10 - v.z, 0.03);
  ven = smax(ven, v.y - 0.72 + 0.25 * v.x * v.x, 0.05);
  res = un(res, vec2(ven * 0.9, float(ENAMEL)));
#endif

#if SCENE == 4
  float cr = crownSdf(p);
  float ro = rootsSdf(p);
  float en = smax(cr, cej(p) - p.y, 0.03);
  float body = smin(smax(cr + 0.02, p.y - cej(p), 0.05), ro, 0.16);
  res = vec2(en, float(ENAMEL));
  res = un(res, vec2(body, float(DENTIN)));
  // mirror lives in world space so it always faces the lens
  vec3 m0 = wp - vec3(0.98, 1.02, -0.42);
  vec3 mn = normalize(vec3(-0.50, -0.26, 0.82));
  vec3 mx = normalize(cross(vec3(0, 1, 0), mn));
  vec3 m = vec3(dot(m0, mx), dot(m0, cross(mn, mx)), dot(m0, mn));
  float disc = max(length(m.xy) - 0.60, abs(m.z) - 0.012);
  float rim = length(vec2(length(m.xy) - 0.61, m.z)) - 0.045;
  res = un(res, vec2(disc, float(MIRROR)));
  vec3 h = m - vec3(0.44, -0.44, 0.0);
  vec3 hd = normalize(vec3(0.72, -0.70, 0.05));
  float hh = clamp(dot(h, hd), 0.0, 1.15);
  float hr = 0.038 + 0.035 * smoothstep(0.55, 0.75, hh) + 0.006 * sin(hh * 60.0) * step(0.9, hh);
  float handle = length(h - hd * hh) - hr;
  res = un(res, vec2(min(rim, handle * 0.9), float(GOLD)));
#endif
  return res;
}

vec3 normalAt(vec3 p) {
  vec2 e = vec2(1.0, -1.0) * 0.0009;
  return normalize(e.xyy * map(p + e.xyy).x + e.yyx * map(p + e.yyx).x +
                   e.yxy * map(p + e.yxy).x + e.xxx * map(p + e.xxx).x);
}

vec2 march(vec3 ro, vec3 rd, float tmin, float tmax, int steps) {
  float t = tmin;
  for (int i = 0; i < steps; i++) {
    vec2 h = map(ro + rd * t);
    if (h.x < 0.0007 * max(t * 0.25, 1.0)) return vec2(t, h.y);
    t += h.x;
    if (t > tmax) break;
  }
  return vec2(-1.0);
}

// ---------- studio ----------
float box2(vec2 p, vec2 b, float f) {
  vec2 d = abs(p) - b;
  return 1.0 - smoothstep(0.0, f, max(d.x, d.y));
}
const vec3 KEY = vec3(-0.6076, 0.6076, 0.5115);
vec3 env2(vec3 d, float keyOn) {
  // cool wrap-around studio with brand-coloured bounce
  vec3 c = mix(vec3(0.27, 0.45, 0.50), vec3(0.78, 0.86, 0.90), smoothstep(-0.7, 0.7, d.y));
  c = mix(c, vec3(0.05, 0.17, 0.26), smoothstep(0.25, -0.9, d.z) * 0.7);
  // overhead / left key softbox
  vec3 k = KEY;
  vec3 kx = normalize(cross(vec3(0, 1, 0), k)), ky = cross(k, kx);
  if (dot(d, k) > 0.0) {
    vec2 q = vec2(dot(d, kx), dot(d, ky)) / dot(d, k);
    c += vec3(1.0, 0.97, 0.92) * 5.2 * keyOn * box2(q, vec2(0.42, 0.55), 0.12);
  }
  // tall teal rim strip, right and slightly behind
  vec3 k2 = normalize(vec3(0.95, 0.10, -0.22));
  vec3 k2x = normalize(cross(vec3(0, 1, 0), k2)), k2y = cross(k2, k2x);
  if (dot(d, k2) > 0.0) {
    vec2 q = vec2(dot(d, k2x), dot(d, k2y)) / dot(d, k2);
    c += vec3(0.25, 0.92, 1.0) * 2.4 * box2(q, vec2(0.20, 1.1), 0.12);
  }
  // soft top
  c += vec3(1.0) * 0.9 * smoothstep(0.75, 1.0, d.y);
  // thin front fill
  c += vec3(0.95, 0.98, 1.0) * 0.7 * smoothstep(0.80, 1.0, dot(d, normalize(vec3(0.35, 0.1, 0.95))));
  return c;
}

vec3 env(vec3 d) { return env2(d, 1.0); }

// ---------- sampling ----------
uvec3 seed;
vec2 cp;
float hash1(uvec3 x) {
  x = x * 1664525u + 1013904223u;
  x.x += x.y * x.z; x.y += x.z * x.x; x.z += x.x * x.y;
  x ^= x >> 16u;
  x.x += x.y * x.z; x.y += x.z * x.x; x.z += x.x * x.y;
  return float(x.x) * (1.0 / 4294967295.0);
}
vec2 rnd(uint dim) {
  // R2 sequence, shifted per pixel and per dimension
  vec2 sh = vec2(hash1(uvec3(seed.xy, dim * 2u + 11u)), hash1(uvec3(seed.yx, dim * 2u + 12u)));
  return fract(sh + (uSample + 1.0) * vec2(0.7548776662, 0.5698402910));
}
mat3 basis(vec3 n) {
  float s = n.z >= 0.0 ? 1.0 : -1.0;
  float a = -1.0 / (s + n.z), b = n.x * n.y * a;
  return mat3(vec3(1.0 + s * n.x * n.x * a, s * b, -s * n.x), vec3(b, s + n.y * n.y * a, -n.y), n);
}
vec3 cosDir(vec3 n, vec2 u) {
  float r = sqrt(u.x), a = 2.0 * PI * u.y;
  return basis(n) * vec3(r * cos(a), r * sin(a), sqrt(max(0.0, 1.0 - u.x)));
}

vec3 albedoOf(int m, vec3 wp) {
  vec3 p = R * wp;
  if (m == ENAMEL) {
    vec3 c = vec3(0.93, 0.925, 0.90);
#if SCENE == 1
    float g = smoothstep(-0.35, 0.35, p.y);
    c = mix(vec3(0.90, 0.91, 0.90), vec3(0.92, 0.89, 0.83), g);
    vec3 st = mix(vec3(0.80, 0.68, 0.44), vec3(0.70, 0.52, 0.28), g);
    st *= 0.95 + 0.05 * sin(p.x * 23.0 + sin(p.y * 9.0) * 2.0);
    c = mix(c, st, uStain);
#endif
    return c;
  }
  if (m == DENTIN) return vec3(0.95, 0.77, 0.54);
  if (m == PULP) return uGoldPulp > 0.5 ? vec3(0.95, 0.47, 0.16) : vec3(0.90, 0.24, 0.22);
  if (m == GUM) return vec3(0.82, 0.36, 0.36);
  return vec3(0.8);
}
vec3 f0Of(int m) {
  if (m == GOLD) return vec3(0.98, 0.72, 0.36);
  if (m == STEEL) return vec3(0.74, 0.77, 0.80);
  if (m == MIRROR) return vec3(0.93, 0.96, 0.97);
  return vec3(0.045);
}
float roughOf(int m) {
  if (m == GOLD) return 0.16;
  if (m == STEEL) return 0.22;
  if (m == MIRROR) return 0.0;
  if (m == DENTIN) return 0.38;
  if (m == PULP) return 0.16;
  if (m == GUM) return 0.20;
  return 0.10;
}
bool isMetal(int m) { return m == GOLD || m == STEEL || m == MIRROR; }

// cheap look-up for what a secondary ray lands on
vec3 bounce(vec3 p, int m) {
  if (m == RING) return vec3(0.10, 2.6, 2.7);
  vec3 n = normalAt(p);
  vec3 amb = env(n) * 0.35 + 0.18;
  float key = max(dot(n, normalize(vec3(-0.62, 0.62, 0.52))), 0.0) * 0.85;
  return (isMetal(m) ? f0Of(m) : albedoOf(m, p)) * (amb + key);
}

vec3 shade(vec3 p, vec3 rd, int m, uint dim) {
  if (m == RING) return vec3(0.25, 3.0, 3.1);
  vec3 n = normalAt(p);
  vec3 v = -rd;
  float nv = clamp(dot(n, v), 0.0, 1.0);
  vec3 f0 = f0Of(m);
  float ro = roughOf(m);
  vec3 F = f0 + (1.0 - f0) * pow(1.0 - nv, 5.0) * (1.0 - ro * 0.6);

  // specular
  vec3 rr = reflect(rd, n);
  rr = normalize(rr + ro * ro * 2.2 * (cosDir(rr, rnd(dim + 1u)) - rr * 0.5));
  if (dot(rr, n) < 0.0) rr = reflect(rr, n);
  vec2 h = march(p + n * 0.004, rr, 0.004, 5.0, 40);
  vec3 spec = h.x > 0.0 ? bounce(p + rr * h.x, int(h.y + 0.5)) : env(rr);
  vec3 col = F * min(spec, vec3(7.0));

  if (!isMetal(m)) {
    vec3 al = albedoOf(m, p);
    // diffuse: one real bounce into the studio
    vec3 dd = cosDir(n, rnd(dim + 2u));
    vec2 g = march(p + n * 0.006, dd, 0.006, 4.0, 32);
    vec3 irr = g.x > 0.0 ? bounce(p + dd * g.x, int(g.y + 0.5)) : env2(dd, 0.0);
    // softbox sampled directly, so the penumbra stays clean
    vec2 lu = rnd(dim + 3u) * 2.0 - 1.0;
    vec3 lx = normalize(cross(vec3(0, 1, 0), KEY));
    vec3 ld = normalize(KEY + lx * lu.x * 0.46 + cross(KEY, lx) * lu.y * 0.60);
    float nl = dot(n, ld);
    if (nl > 0.0) {
      vec2 sh = march(p + n * 0.006, ld, 0.006, 4.0, 30);
      if (sh.x < 0.0) irr += vec3(1.0, 0.97, 0.92) * 1.30 * nl;
    }
    // light bleeding through the material
    float sss = m == ENAMEL ? 0.20 : m == GUM ? 0.22 : m == PULP ? 0.25 : 0.14;
    vec3 tint = m == ENAMEL ? vec3(0.86, 0.96, 1.0) : al;
    vec3 thru = env(normalize(n * 0.35 + rd * 0.25 + vec3(-0.35, 0.55, 0.2)));
    col += (1.0 - F) * al * irr * (1.0 - sss) * 0.80;
    col += sss * al * tint * (0.35 + 0.35 * min(thru, vec3(2.0)));
#if SCENE == 0
    // scan light on the surface
    if (uScanOp > 0.0) {
      vec3 q = R * p;
      float dy = q.y - uScanY;
      float line = exp(-dy * dy / 0.0011) * 2.2 + exp(-dy * dy / 0.05) * 0.45;
      vec2 g2 = vec2(atan(q.z, q.x) * 7.0, q.y * 9.0);
      vec2 gd = abs(fract(g2) - 0.5);
      float mesh = smoothstep(0.035, 0.012, min(0.5 - gd.x, 0.5 - gd.y));
      mesh *= smoothstep(0.0, 0.05, dy) * smoothstep(0.95, 0.10, dy) * 0.75;
      col = mix(col, vec3(0.02, 0.60, 0.66), clamp(mesh, 0.0, 1.0) * uScanOp);
      col += vec3(0.05, 0.95, 1.0) * line * uScanOp * 0.75;
    }
#endif
  }
  return col;
}

void main() {
  vec2 px = gl_FragCoord.xy + uTile;
  seed = uvec3(uvec2(px), 7u);
  gFrac = (uSample + 0.5) / uSamples;
  // decorrelate dissolve order from the pixel jitter
  gFrac = fract(gFrac * 1.0 + 0.0);

  float cy = cos(uRot.x), sy = sin(uRot.x), cx = cos(uRot.y), sx = sin(uRot.y);
  mat3 ry = mat3(cy, 0, sy, 0, 1, 0, -sy, 0, cy);
  mat3 rx = mat3(1, 0, 0, 0, cx, -sx, 0, sx, cx);
  R = ry * rx;

  vec2 j = rnd(0u);
  // tent filter
  j = mix(1.0 - sqrt(2.0 - 2.0 * j) , sqrt(2.0 * j) - 1.0, step(j, vec2(0.5)));
  vec2 uv = ((px + j * 0.9) / uRes * 2.0 - 1.0) * uAspect;

  vec3 ro = vec3(0.0, uCam.y, uCam.x);
  vec3 rd = normalize(vec3(uv * uCam.z, -1.0));

  vec3 col = vec3(0.0);
  float alpha = 0.0;
  vec2 h = march(ro, rd, max(uCam.x - 3.2, 0.1), uCam.x + 3.5, 110);
  float through = 1.0;
#if SCENE == 2
  if (h.x > 0.0 && int(h.y + 0.5) == GLASS) {
    vec3 p = ro + rd * h.x;
    vec3 n = normalAt(p);
    float nv = clamp(abs(dot(n, -rd)), 0.0, 1.0);
    float F = 0.07 + 0.80 * pow(1.0 - nv, 2.6);
    vec3 r = env(reflect(rd, n));
    col += (F * min(r, vec3(7.0)) + 0.05 * vec3(0.75, 0.95, 1.0));
    alpha += clamp(F + 0.10, 0.0, 1.0);
    through = 1.0 - alpha;
    gSkipGlass = true;
    h = march(ro, rd, h.x, uCam.x + 3.5, 110);
  }
  gSkipGlass = true;
#endif
  if (h.x > 0.0) {
    vec3 p = ro + rd * h.x;
    col += through * shade(p, rd, int(h.y + 0.5), 1u);
    alpha += through;
  }
  outColor = vec4(min(col, vec3(12.0)), alpha);
}
