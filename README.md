# Dr Dent Clinic

Next.js (App Router), TypeScript and Tailwind CSS v4.

```
npm install
npm run dev      # http://localhost:3000
npm run build && npm run start
```

## Clinic details

`src/lib/clinic.ts` holds every clinic fact. The booking form opens WhatsApp with a ready-made
message to the number in that file; there is no server or database.

## How the 3D works

The tooth is a film, not live 3D. `tools/film` renders 160 transparent WebP frames offline with
raw WebGL2 (no three.js), and the page draws the right one onto a canvas as you scroll.

| File | Role |
| --- | --- |
| `tools/film/scene.glsl` | The models, materials and studio light |
| `tools/film/timeline.mjs` | The movement in the film, and the treatment stills |
| `src/lib/film.ts` | When each piece of copy appears over the film |
| `src/lib/frame-store.ts` | Downloads frames and decodes a small window of them |

To re-render (needs Chrome; about 12 minutes on integrated graphics):

```
npm run film -- film --size 960 --spp 36
npm run film -- stills --spp 56
```

Frames are cached for a year, so write changed frames to `public/frames/v2` with
`--out public/frames/v2` and update `FILM.base` in `src/lib/film.ts`.
