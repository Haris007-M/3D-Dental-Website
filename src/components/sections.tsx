import Image from "next/image";
import { clinic, nav, questions, visitSteps } from "@/lib/clinic";

export function Visit() {
  return (
    <section id="visit" className="pool-aqua relative overflow-hidden py-20 text-navy md:py-32">
      {/* Something real for the cards to bend and blur. */}
      <Image src="/images/treatment-aligners.webp" alt="" width={1200} height={1000} sizes="(max-width: 767px) 130vw, 64rem" className="absolute max-w-none max-md:top-40 max-md:-right-1/3 max-md:w-[130%] md:top-[2%] md:right-[2%] md:w-[min(62vw,64rem)]" />
      <div className="relative mx-auto max-w-[93rem] px-5 md:px-10">
        <h2 className="section-title max-w-[14ch]">Your first visit, start to finish</h2>
        <ol className="mt-12 grid gap-4 md:gap-5 sm:grid-cols-2 max-sm:mt-56 md:mt-[min(17vw,16rem)] lg:grid-cols-4">
          {visitSteps.map((s, i) => (
            <li key={s.title} className="glass glass-live relative rounded-[2rem] p-6 md:p-7">
              <span aria-hidden className="block font-display text-[clamp(4rem,6.5vw,6.5rem)] leading-none tracking-[-0.04em] text-[#0b6b74]">
                {i + 1}
              </span>
              <h3 className="mt-5 font-display text-3xl">{s.title}</h3>
              <p className="mt-2 max-w-[32ch] text-[1.0625rem] leading-relaxed">{s.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function Questions() {
  return (
    <section id="questions" className="pool-light py-20 text-navy md:py-32">
      <div className="mx-auto grid max-w-[93rem] gap-10 px-5 md:px-10 lg:grid-cols-[5fr_7fr]">
        <div>
          <h2 className="section-title max-w-[9ch]">Fair questions</h2>
          <Image src="/images/treatment-rootcanal.webp" alt="" width={1000} height={1000} sizes="28rem" className="reveal mt-8 hidden w-full max-w-[28rem] lg:block" />
        </div>
        <div className="grid content-start gap-3">
          {questions.map((f) => (
            <details key={f.q} name="faq" className="faq glass relative rounded-[1.75rem] px-6 md:px-8">
              <summary className="flex min-h-16 cursor-pointer items-center justify-between gap-6 py-5 font-display text-2xl leading-tight md:text-3xl">
                {f.q}
                <svg aria-hidden width="20" height="20" viewBox="0 0 20 20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="shrink-0 transition-transform duration-300">
                  <path d="M10 2v16M2 10h16" />
                </svg>
              </summary>
              <p className="max-w-[60ch] pb-7 text-[1.0625rem] leading-relaxed">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="pool-dark text-mist">
      <div className="mx-auto max-w-[93rem] px-5 pt-16 pb-8 md:px-10 md:pt-24">
        <div className="flex flex-col gap-12 md:flex-row md:items-end md:justify-between">
          <div className="flex items-center gap-5 md:gap-8">
            <Image src="/brand/mark-light.webp" alt="" width={548} height={602} sizes="180px" className="h-24 w-auto md:h-40" />
            <Image src="/brand/wordmark-light.webp" alt="Dr Dent Clinic" width={953} height={321} sizes="400px" className="h-16 w-auto md:h-32" />
          </div>
          <ul className="grid grid-cols-2 gap-x-10">
            {nav.map((n) => (
              <li key={n.href}>
                <a href={n.href} className="flex min-h-12 items-center underline-offset-4 hover:underline">{n.label}</a>
              </li>
            ))}
          </ul>
        </div>
        <p className="mt-14 text-sm">© {new Date().getFullYear()} {clinic.name}</p>
      </div>
    </footer>
  );
}
