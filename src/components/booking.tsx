"use client";

import { useState, type FormEvent } from "react";
import { clinic, treatments } from "@/lib/clinic";

/** There is no server: the form writes a WhatsApp message the visitor sends themselves. */
export function Booking() {
  const [opened, setOpened] = useState("");

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const get = (k: string) => String(d.get(k) ?? "").trim();
    const text = [
      `Hello ${clinic.name}, I’d like to book a visit.`,
      `Name: ${get("name")}`,
      `Phone: ${get("phone")}`,
      `Reason: ${get("reason")}`,
      get("day") && `Preferred day: ${get("day")}`,
      get("note") && `Note: ${get("note")}`,
    ].filter(Boolean).join("\n");
    const url = `https://wa.me/${clinic.whatsapp}?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank", "noopener");
    setOpened(url);
  };

  return (
    <section id="book" className="pool-aqua py-20 text-navy md:py-32">
      <div className="mx-auto grid max-w-[93rem] gap-12 px-5 md:px-10 lg:grid-cols-[6fr_7fr] lg:gap-16">
        <div>
          <h2 id="book-title" className="section-title max-w-[9ch]">Come and sit down.</h2>
          <p className="mt-6 max-w-[38ch] text-lg leading-relaxed">
            Fill in the form and it becomes a WhatsApp message to the clinic. Prefer to talk? Just call.
          </p>
          <address className="mt-10 grid gap-1 not-italic">
            <a href={clinic.phoneHref} className="w-fit font-display text-[clamp(1.8rem,3vw,2.8rem)] underline-offset-8 hover:underline">{clinic.phoneDisplay}</a>
            <a href={clinic.mapHref} target="_blank" rel="noopener" className="flex min-h-12 w-fit max-w-[30ch] items-center text-lg leading-snug underline decoration-navy/40 underline-offset-4 hover:decoration-navy">{clinic.address}</a>
          </address>
          <p className="glass relative mt-8 inline-flex min-h-12 items-center rounded-full px-6 text-lg font-semibold">{clinic.hours}</p>
        </div>

        <form onSubmit={submit} aria-labelledby="book-title" className="glass relative grid gap-6 rounded-[2rem] p-6 md:rounded-[2.75rem] md:p-10">
          <div className="field">
            <label htmlFor="name">Your name</label>
            <input id="name" name="name" autoComplete="name" required maxLength={80} enterKeyHint="next" />
          </div>
          <div className="field">
            <label htmlFor="phone">Phone number</label>
            <input
              id="phone" name="phone" type="tel" autoComplete="tel" required
              pattern="[+0-9 \-\(\)]{7,20}" title="Use digits, spaces, + or -, at least 7 characters" enterKeyHint="next"
            />
          </div>
          <div className="field">
            <label htmlFor="reason">What is it about?</label>
            <select id="reason" name="reason" required defaultValue="">
              <option value="" disabled>Choose one</option>
              {treatments.map((t) => <option key={t.id}>{t.name}</option>)}
              <option>Whitening</option>
              <option>Pain or emergency</option>
              <option>Something else</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="day">Preferred day (optional)</label>
            <input id="day" name="day" type="date" />
          </div>
          <div className="field">
            <label htmlFor="note">Anything we should know? (optional)</label>
            <textarea id="note" name="note" rows={3} maxLength={500} />
          </div>
          <button type="submit" className="btn btn-navy w-full justify-center text-lg">Continue on WhatsApp</button>
          <p aria-live="polite" className="text-sm leading-relaxed">
            {opened && (
              <>
                WhatsApp should now be open with your message. Press send there to finish.{" "}
                <a href={opened} target="_blank" rel="noopener" className="font-semibold underline">Open it again</a>
              </>
            )}
          </p>
        </form>
      </div>
    </section>
  );
}
