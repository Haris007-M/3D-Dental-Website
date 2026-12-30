"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { treatments } from "@/lib/clinic";

const FIRST_OPEN = treatments.findIndex((t) => t.id === "braces");

export function Treatments() {
  const [open, setOpen] = useState(FIRST_OPEN);
  const hover = useRef<{ i: number; timer: ReturnType<typeof setTimeout> } | null>(null);

  const cancelHover = () => {
    if (hover.current) clearTimeout(hover.current.timer);
    hover.current = null;
  };
  useEffect(() => cancelHover, []);

  // A mouse opens a pane by resting on it. The short wait stops panes flapping when the
  // pointer only sweeps across, and listening for movement (not enter) means scrolling
  // the page under a still pointer opens nothing. Touch keeps tap to open.
  const onMove = (e: PointerEvent, i: number) => {
    if (e.pointerType !== "mouse" || i === open || hover.current?.i === i) return;
    cancelHover();
    hover.current = {
      i,
      timer: setTimeout(() => {
        hover.current = null;
        setOpen(i);
      }, 90),
    };
  };

  return (
    <section id="treatments" className="overflow-hidden pool-dark text-mist">
      <div className="mx-auto max-w-[93rem] px-5 py-20 md:px-10 md:py-24">
        <h2 className="section-title mb-8 lg:mb-10 lg:text-[clamp(2.7rem,5.2vw,5.5rem)]">What can we fix for you?</h2>
        <div className="[container-type:inline-size]">
          <ul className="panes">
            {treatments.map((t, i) => (
              <li key={t.id} className="pane" data-id={t.id} data-open={i === open} onPointerMove={(e) => onMove(e, i)} onPointerLeave={cancelHover}>
                <div className="pane-image">
                  <Image src={t.image} alt={i === open ? t.alt : ""} fill sizes="(max-width: 767px) 22rem, 40rem" className="object-contain" />
                </div>
                <h3>
                  <button type="button" aria-expanded={i === open} aria-controls={`treatment-${t.id}`} onClick={() => setOpen(i)}>
                    <span className="pane-label">{t.name}</span>
                  </button>
                </h3>
                <div id={`treatment-${t.id}`} className="pane-text" inert={i !== open}>
                  <p aria-hidden className="font-display text-[clamp(1.9rem,3.2vw,2.9rem)] leading-none">{t.name}</p>
                  <p className="mt-3 max-w-[48ch] text-[1.0625rem] leading-normal">{t.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
