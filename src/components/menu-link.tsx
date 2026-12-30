"use client";

export function MenuLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      onClick={(e) => e.currentTarget.closest<HTMLElement>("[popover]")?.hidePopover()}
      className="flex min-h-14 items-center rounded-2xl px-4 font-display text-2xl text-navy active:bg-mist"
    >
      {children}
    </a>
  );
}
