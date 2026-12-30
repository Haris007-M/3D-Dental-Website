// Choreography of the film. Keep the beat ranges in step with BEATS in
// src/lib/film.ts, which places the copy over the same moments.
export const FRAMES = 160;

const clamp = (x) => Math.min(1, Math.max(0, x));
const ease = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * t * (t * (t * 6 - 15) + 10);
};
const mix = (a, b, t) => a + (b - a) * t;
const track = (u, keys) => {
  let v = keys[0][1];
  for (let i = 1; i < keys.length; i++) v = mix(v, keys[i][1], ease(keys[i - 1][0], keys[i][0], u));
  return v;
};

const base = {
  uCam: [9, -0.35, 0.235],
  uRot: [0, 0],
  uEnamelY: 0,
  uCut: 2,
  uDentinY: 0,
  uDentinOp: 1,
  uImplantY: 0,
  uImplantOp: 0,
  uImplantSpin: 0,
  uScanY: 1.6,
  uScanOp: 0,
  uGoldPulp: 0,
  uStain: 0,
  uBraces: 0,
  uPivot: 0,
};

/** u in 0..1 -> shader uniforms */
export function filmState(u) {
  const yaw = track(u, [
    [0, -0.5], [0.16, 0.1], [0.34, 0.75], [0.46, 0.22], [0.60, -0.1], [0.84, -0.75], [1, -1.2],
  ]);
  const pitch = track(u, [
    [0, 0.3], [0.16, 0.12], [0.34, 0.1], [0.46, 0.16], [0.84, 0.12], [1, 0.62],
  ]);
  const zoom = track(u, [
    [0, 0.162], [0.16, 0.168], [0.34, 0.168], [0.46, 0.212], [0.72, 0.212], [0.84, 0.172], [1, 0.142],
  ]);
  const targetY = track(u, [
    [0, -0.32], [0.34, -0.36], [0.46, 0.12], [0.72, 0.10], [0.84, -0.33], [1, -0.16],
  ]);
  return {
    ...base,
    uCam: [9, targetY, zoom],
    uRot: [yaw, pitch],
    uScanY: track(u, [[0.15, 1.55], [0.33, -1.85]]),
    uScanOp: ease(0.14, 0.18, u) * (1 - ease(0.29, 0.33, u)),
    uEnamelY: track(u, [[0.34, 0], [0.46, 0.92], [0.70, 0.92], [0.83, 0]]),
    uCut: track(u, [[0.40, 0.95], [0.50, 0.02]]) + (u < 0.4 ? 1 : 0),
    uDentinY: track(u, [[0.59, 0], [0.69, -0.9]]),
    uDentinOp: 1 - ease(0.61, 0.68, u),
    uImplantY: track(u, [[0.61, -1.0], [0.75, 0]]),
    uImplantOp: ease(0.63, 0.69, u),
    uImplantSpin: track(u, [[0.61, 0], [0.80, 9.5]]),
  };
}

export const STILLS = {
  "treatment-checkup-v2": {
    scene: 4, w: 1200, h: 1000,
    u: { ...base, uCam: [9, 0.0, 0.215], uRot: [-0.45, 0.42] },
  },
  "treatment-rootcanal": {
    scene: 0, w: 1000, h: 1000,
    u: { ...base, uCam: [9, -0.33, 0.165], uRot: [0.38, 0.12], uCut: 0.02, uGoldPulp: 1, uEnamelY: 0.0 },
  },
  "treatment-implant": {
    scene: 0, w: 1000, h: 1000,
    u: { ...base, uCam: [9, 0.0, 0.195], uRot: [-0.6, 0.2], uDentinOp: 0, uImplantOp: 1, uEnamelY: 0.72, uImplantSpin: 1.1 },
  },
  "treatment-braces-v2": {
    scene: 1, w: 1200, h: 1000,
    u: { ...base, uCam: [9, 0.12, 0.170], uRot: [-0.42, 0.10], uBraces: 1, uPivot: 0.88 },
  },
  "treatment-aligners": {
    scene: 2, w: 1200, h: 1000,
    u: { ...base, uCam: [9, 0.0, 0.172], uRot: [-0.42, 0.60], uPivot: 0.88 },
  },
  "treatment-veneers": {
    scene: 3, w: 1000, h: 1000,
    u: { ...base, uCam: [9, 0.50, 0.185], uRot: [-0.80, 0.08], uEnamelY: 0.80 },
  },
  "smile-before": {
    scene: 1, w: 1800, h: 900,
    u: { ...base, uCam: [9, 0.07, 0.054], uRot: [0, 0.02], uStain: 1 },
  },
  "smile-after": {
    scene: 1, w: 1800, h: 900,
    u: { ...base, uCam: [9, 0.07, 0.054], uRot: [0, 0.02], uStain: 0 },
  },
};
