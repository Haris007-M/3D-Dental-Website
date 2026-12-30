"use client";

import { useEffect, useRef } from "react";
import { BEATS, FILM, beatOpacity, frameUrl, type BeatName } from "@/lib/film";
import { clinic } from "@/lib/clinic";
import { FrameStore } from "@/lib/frame-store";

const LAYERS = [
  { name: "Enamel", note: "The hard shell", top: "17%", left: "73%" },
  { name: "Pulp", note: "Nerve and blood supply", top: "47%", left: "64%" },
  { name: "Dentin", note: "Carries the signal", top: "66%", left: "66.5%" },
];

export function Film() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const poster = useRef<HTMLImageElement>(null);
  const night = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = root.current!;
    const cv = canvas.current!;
    const ctx = cv.getContext("2d");
    if (!ctx) return;

    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const beats = (Object.keys(BEATS) as BeatName[]).map((name) => ({
      beat: BEATS[name],
      els: [...section.querySelectorAll<HTMLElement>(`[data-beat="${name}"]`)],
      last: -1,
    }));

    let top = 0;
    let span = 1;
    let current = -1;
    let drawn = -1;
    let raf = 0;
    let before = 0;
    let store: FrameStore | null = null;

    const measure = () => {
      top = section.getBoundingClientRect().top + scrollY;
      span = Math.max(1, section.offsetHeight - innerHeight);
      const side = Math.min(960, Math.round(cv.clientWidth * Math.min(devicePixelRatio, 2)));
      if (side && cv.width !== side) {
        cv.width = cv.height = side;
        drawn = -1;
      }
    };

    const target = () => Math.min(1, Math.max(0, (scrollY - top) / span));

    const paint = (u: number) => {
      let frame = u * (FILM.frames - 1);
      if (reduced.matches) {
        const up = beats.reduce((a, b) => (beatOpacity(b.beat, u) >= beatOpacity(a.beat, u) ? b : a));
        frame = up.beat.still;
      }
      store?.seek(frame);
      const hit = store?.nearest(frame);
      if (hit && hit.index !== drawn) {
        ctx.clearRect(0, 0, cv.width, cv.height);
        ctx.drawImage(hit.bitmap, 0, 0, cv.width, cv.height);
        if (drawn < 0 && poster.current) poster.current.style.visibility = "hidden";
        drawn = hit.index;
      }
      for (const b of beats) {
        const o = Math.round(beatOpacity(b.beat, u) * 100) / 100;
        if (o === b.last) continue;
        b.last = o;
        for (const el of b.els) {
          // Reaching exactly 1 makes Chrome redraw the text, which drops frames mid-scroll.
          el.style.opacity = String(Math.min(o, 0.999));
          el.style.visibility = o === 0 ? "hidden" : "visible";
          el.style.pointerEvents = o < 0.5 ? "none" : "";
          if (!reduced.matches) el.style.transform = `translate3d(0, ${(1 - o) * 24}px, 0)`;
        }
      }
      const dark = Math.min(1, Math.max(0, Math.min((u - 0.12) / 0.05, (0.38 - u) / 0.05)));
      if (night.current) night.current.style.opacity = dark.toFixed(2);
    };

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - before) / 1000);
      before = now;
      const goal = target();
      const gap = goal - current;
      const settled = Math.abs(gap) < 0.0004 || reduced.matches;
      current = settled ? goal : current + gap * (1 - Math.exp(-dt * 10));
      paint(current);
      raf = settled ? 0 : requestAnimationFrame(tick);
    };
    const wake = () => {
      if (raf) return;
      before = performance.now();
      raf = requestAnimationFrame(tick);
    };
    const onScroll = () => {
      // Off-screen and already at the matching end: nothing to do.
      if (scrollY > top + span + innerHeight && current === 1) return;
      wake();
    };
    const onResize = () => {
      measure();
      wake();
    };

    measure();
    current = target();
    store = new FrameStore(cv.width > 640 ? "lg" : "sm", wake);
    paint(current);
    void store.load();

    // Draw every hidden card once, all but invisible, so the graphics card does its
    // first-time setup now instead of in the middle of a scroll.
    const hidden = beats.filter((b) => b.last === 0);
    for (const b of hidden)
      for (const el of b.els) {
        el.style.visibility = "visible";
        el.style.opacity = "0.004";
      }
    const warmed = setTimeout(() => {
      for (const b of hidden)
        if (b.last === 0)
          for (const el of b.els) {
            el.style.visibility = "hidden";
            el.style.opacity = "0";
          }
    }, 1500);

    addEventListener("scroll", onScroll, { passive: true });
    const ro = new ResizeObserver(onResize);
    ro.observe(section);
    ro.observe(cv);
    return () => {
      clearTimeout(warmed);
      cancelAnimationFrame(raf);
      removeEventListener("scroll", onScroll);
      ro.disconnect();
      store?.dispose();
    };
  }, []);

  return (
    <section ref={root} id="home" aria-label="Introduction" className="relative h-[640svh] bg-aqua">
      <div className="sticky top-0 h-svh overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(70%_60%_at_50%_45%,#dff3f3_0%,#a9dcde_55%,#7fc8cb_100%)]" />
        <div
          ref={night}
          className="absolute inset-0 bg-[radial-gradient(60%_60%_at_50%_45%,#1d4a72_0%,#16284f_60%,#101d3b_100%)] opacity-0 will-change-[opacity]"
        />

        {/* The word sits behind the tooth; the frames are transparent. */}
        <h1
          data-beat="hero"
          className="absolute inset-x-0 top-[40svh] text-center font-display leading-none text-navy max-md:inset-y-0"
        >
          <span className="block text-[clamp(1.35rem,min(2.4vw,4.4svh),2.6rem)] max-md:absolute max-md:inset-x-0 max-md:top-[max(5.6rem,11.5svh)] md:-translate-x-[min(24vw,46svh)]">
            Every reason to
          </span>{" "}
          <span className="block text-[clamp(7.4rem,min(28vw,52svh),33rem)] leading-[0.8] tracking-[-0.045em] max-md:absolute max-md:inset-x-0 max-md:top-[56svh] max-md:text-[min(37vw,20svh)]">Smile</span>
        </h1>

        <div className="absolute left-1/2 top-[55svh] aspect-square w-[min(88svh,96vw)] -translate-x-1/2 -translate-y-1/2 max-md:top-[40.5svh] max-md:w-[min(53svh,130vw)]">
          <picture>
            <source media="(max-width: 767px)" srcSet={frameUrl(0, "sm")} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={poster}
              src={frameUrl(0, "lg")}
              width={960}
              height={960}
              alt=""
              fetchPriority="high"
              className="absolute inset-0 size-full"
            />
          </picture>
          <canvas
            ref={canvas}
            role="img"
            aria-label="A 3D molar turns, is scanned, opens into its layers and is rebuilt on an implant"
            className="absolute inset-0 size-full"
          />
          <ul data-beat="layers" className="beat absolute inset-0 text-navy">
            {LAYERS.map((l) => (
              <li key={l.name} className="absolute flex items-start gap-2" style={{ top: l.top, left: l.left }}>
                <span aria-hidden className="mt-[0.7em] h-px w-6 shrink-0 bg-navy md:w-14" />
                <span className="relative leading-tight md:glass-flat md:-mt-2.5 md:rounded-2xl md:px-4 md:py-2.5">
                  <span className="block font-semibold max-md:text-sm">{l.name}</span>
                  <span className="hidden text-sm whitespace-nowrap md:block">{l.note}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div data-beat="hero" className="absolute inset-x-5 bottom-8 md:inset-x-10 md:bottom-10">
          <div className="mx-auto flex max-w-[88rem] flex-col items-start gap-5 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="glass-flat relative mb-4 inline-flex min-h-10 items-center rounded-full px-4 font-semibold text-navy">
                {clinic.hours}
              </p>
              <p className="max-w-[19rem] text-lg leading-snug text-navy">
                Gentle, precise dentistry in F-10, Islamabad, from first check-up to full rebuild.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <a href="#book" className="btn btn-navy">Book a visit</a>
              <a href="#treatments" className="btn btn-glass glass-flat">See treatments</a>
            </div>
          </div>
        </div>

        <Copy beat="scan" side="left" light title="We look before we touch.">
          A digital scan maps every surface of the tooth, so you see the problem on screen before anyone
          suggests a fix.
        </Copy>
        <Copy beat="layers" side="left" title="Which layer hurts?">
          Decay in enamel can mean a small filling. Once it reaches the pulp, it’s a root canal. Finding it
          early keeps treatment simple.
        </Copy>
        <Copy beat="implant" side="right" title="Lost one? Rebuild it.">
          A titanium implant takes the place of the root. A ceramic crown sits on top, shaped and shaded to
          match its neighbours.
        </Copy>
        <Copy beat="whole" side="left" title="Whole again.">
          Tell us what you’d like to change and we’ll show you how to get there.
          <a href="#book" className="btn btn-navy mt-6 flex w-fit">Book a visit</a>
        </Copy>
      </div>
    </section>
  );
}

function Copy({
  beat, side, title, light, children,
}: {
  beat: BeatName; side: "left" | "right"; title: string; light?: boolean; children: React.ReactNode;
}) {
  return (
    <div
      data-beat={beat}
      className={`beat absolute inset-x-3 bottom-4 rounded-[1.75rem] p-5 md:inset-x-auto md:bottom-auto md:top-[32svh] md:w-[min(29vw,26rem)] md:rounded-[2.25rem] md:p-8 ${
        side === "left" ? "md:left-[max(1.5rem,calc(50vw-44rem))]" : "md:right-[max(1.5rem,calc(50vw-44rem))]"
      } ${light ? "glass-flat-dark text-mist" : "glass-flat text-navy"}`}
    >
      <h2 className="font-display text-[clamp(1.9rem,3.1vw,3.3rem)] leading-[1.02] tracking-[-0.02em] text-balance">
        {title}
      </h2>
      <div className="mt-3 md:mt-4 max-w-[38ch] text-[1.0625rem] leading-relaxed">{children}</div>
    </div>
  );
}
