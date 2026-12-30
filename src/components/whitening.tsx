"use client";

import Image from "next/image";
import { useRef } from "react";
import { Refract } from "./refract";

export function Whitening() {
  const frame = useRef<HTMLDivElement>(null);
  return (
    <section id="whitening" className="pool-light py-20 text-navy md:py-32">
      <div className="mx-auto max-w-[93rem] px-5 md:px-10">
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <h2 className="section-title max-w-[12ch]">How bright is up to you.</h2>
          <p className="max-w-[42ch] text-[1.0625rem] leading-relaxed">
            Whitening lifts years of tea, coffee and colour out of your enamel. It won’t change crowns or
            fillings, so we choose the shade with you first.
          </p>
        </div>
        <div
          ref={frame}
          className="reveal relative mt-10 aspect-[4/3] overflow-hidden rounded-[2rem] bg-[linear-gradient(#0d4a56,#0a2f3d)] [--x:50%] sm:aspect-[2/1] md:mt-14 md:rounded-[2.75rem]"
        >
          <Image src="/images/smile-after.webp" alt="3D illustration of front teeth after whitening" fill sizes="(max-width: 1488px) 100vw, 1408px" className="object-cover" />
          <Image src="/images/smile-before.webp" alt="The same teeth with a yellow, stained shade" fill sizes="(max-width: 1488px) 100vw, 1408px" className="object-cover [clip-path:inset(0_calc(100%-var(--x))_0_0)]" />
          <div aria-hidden className="pointer-events-none absolute inset-y-0 left-(--x) w-0.5 -translate-x-1/2 bg-white">
            <span className="absolute top-1/2 left-1/2 glass glass-live lens grid size-20 -translate-1/2 place-items-center rounded-full text-navy md:size-28">
              <Refract bezel={40} strength={70} blur={0} />
              <svg width="26" height="14" viewBox="0 0 26 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M7 1 1 7l6 6M19 1l6 6-6 6" />
              </svg>
            </span>
          </div>
          <span aria-hidden className="glass chip absolute bottom-4 left-4 rounded-full px-4 py-1.5 text-sm font-semibold text-navy md:bottom-6 md:left-6">Before</span>
          <span aria-hidden className="glass chip absolute right-4 bottom-4 rounded-full px-4 py-1.5 text-sm font-semibold text-navy md:right-6 md:bottom-6">After</span>
          <input
            type="range"
            min={0}
            max={100}
            defaultValue={50}
            aria-label="Compare shade before and after whitening"
            onInput={(e) => frame.current?.style.setProperty("--x", `${e.currentTarget.value}%`)}
            className="compare absolute inset-0 size-full cursor-ew-resize opacity-0"
          />
        </div>
        <p className="mt-4 text-sm">Drag to compare. This is an illustration, not a patient photo; results vary.</p>
      </div>
    </section>
  );
}
