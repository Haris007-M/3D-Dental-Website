/** Film settings. Beat ranges follow tools/film/timeline.mjs. */
export const FILM = {
  frames: 160,
  base: "/frames/v1",
  /** Always kept decoded, so a fast flick never shows a gap. */
  anchorEvery: 16,
  /** Frames decoded either side of the playhead. */
  reach: 9,
} as const;

export const frameUrl = (i: number, size: "lg" | "sm") =>
  `${FILM.base}/${size}/${String(i).padStart(3, "0")}.webp`;

export type Beat = {
  /** Fully visible between in[1] and out[0]; fades across the pairs. */
  in: readonly [number, number];
  out: readonly [number, number];
  /** Frame shown while this beat is up when motion is reduced. */
  still: number;
};

export const BEATS = {
  hero: { in: [-1, -0.5], out: [0.07, 0.13], still: 0 },
  scan: { in: [0.17, 0.21], out: [0.29, 0.33], still: 38 },
  layers: { in: [0.46, 0.5], out: [0.575, 0.61], still: 82 },
  implant: { in: [0.69, 0.73], out: [0.81, 0.85], still: 116 },
  whole: { in: [0.9, 0.95], out: [2, 3], still: 159 },
} as const satisfies Record<string, Beat>;

export type BeatName = keyof typeof BEATS;

const ramp = (a: number, b: number, x: number) => Math.min(1, Math.max(0, (x - a) / (b - a)));

export const beatOpacity = ({ in: i, out: o }: Beat, u: number) =>
  Math.min(ramp(i[0], i[1], u), 1 - ramp(o[0], o[1], u));

/** Order that makes the whole film scrubbable early, then fills in the gaps. */
export function loadOrder(total: number) {
  const order: number[] = [];
  const seen = new Set<number>();
  for (const step of [16, 8, 4, 2, 1])
    for (let i = 0; i < total; i += step)
      if (!seen.has(i)) {
        seen.add(i);
        order.push(i);
      }
  return order;
}
