import Image from "next/image";
import { nav } from "@/lib/clinic";
import { MenuLink } from "./menu-link";
import { Refract } from "./refract";

export function Header() {
  return (
    <header className="fixed inset-x-3 top-3 z-50 md:inset-x-6 md:top-5">
      <div className="mx-auto flex max-w-[88rem] items-center justify-between gap-4 rounded-full glass glass-live header-glass relative py-2 pr-2 pl-4 md:pl-5">
        <Refract bezel={22} strength={46} blur={5} />
        <a href="#home" className="flex min-h-12 items-center gap-2" aria-label="Dr Dent Clinic, back to top">
          <Image src="/brand/mark.webp" alt="" width={548} height={602} sizes="44px" className="h-9 w-auto sm:h-11" preload />
          <Image src="/brand/wordmark.webp" alt="" width={953} height={321} sizes="110px" className="h-7 w-auto sm:h-8" preload />
        </a>
        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex gap-1">
            {nav.map((n) => (
              <li key={n.href}>
                <a href={n.href} className="flex min-h-12 items-center rounded-full px-4 text-navy transition-colors hover:bg-white/60">
                  {n.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-2">
          <a href="#book" className="btn btn-navy max-sm:px-4 max-sm:text-[0.95rem]">Book a visit</a>
          <button type="button" popoverTarget="menu" className="grid size-12 place-items-center rounded-full bg-white/60 text-navy lg:hidden" aria-label="Menu">
            <svg width="20" height="12" viewBox="0 0 20 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
              <path d="M1 1.5h18M1 10.5h18" />
            </svg>
          </button>
        </div>
      </div>
      <MobileMenu />
    </header>
  );
}

function MobileMenu() {
  return (
    <nav id="menu" popover="auto" aria-label="Menu" className="menu inset-auto top-20 right-3 left-3 m-0 w-auto rounded-3xl glass glass-live menu-glass p-3">
      <ul>
        {nav.map((n) => (
          <li key={n.href}>
            <MenuLink href={n.href}>{n.label}</MenuLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

