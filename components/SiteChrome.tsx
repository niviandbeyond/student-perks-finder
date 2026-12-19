import Link from "next/link";
import type { ReactNode } from "react";
import { SITE } from "@/lib/site-config";

export function SiteHeader({
  regionId,
  regionName,
}: {
  regionId: string;
  regionName: string;
}) {
  return (
    <>
      <a
        href="#main"
        className="focus:border-ink focus:bg-paper sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:border-[3px] focus:px-4 focus:py-2 focus:font-extrabold"
      >
        Skip to content
      </a>
      <header className="border-ink bg-paper border-b-[3px]">
        <div className="mx-auto flex min-h-16 max-w-5xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 py-2">
          <Link
            href={`/${regionId}`}
            className="font-display focus-visible:outline-pink flex items-center gap-2 text-2xl tracking-wide focus-visible:outline-3 focus-visible:outline-offset-4"
          >
            <span
              aria-hidden
              className="border-ink bg-pink flex size-9 items-center justify-center rounded-lg border-[3px] text-lg text-white shadow-[2px_2px_0_#000]"
            >
              %
            </span>
            {SITE.name}
          </Link>
          <nav
            aria-label="Sections"
            className="flex items-center gap-1 sm:gap-2"
          >
            <Link
              href={`/${regionId}`}
              className="hover:bg-cream focus-visible:outline-pink rounded-lg px-2 py-1 font-extrabold focus-visible:outline-3"
            >
              Perks
            </Link>
            <Link
              href={`/${regionId}/holidays`}
              className="hover:bg-cream focus-visible:outline-pink rounded-lg px-2 py-1 font-extrabold focus-visible:outline-3"
            >
              Holidays
            </Link>
            <Link
              href={`/${regionId}/settle-in`}
              className="hover:bg-cream focus-visible:outline-pink rounded-lg px-2 py-1 font-extrabold focus-visible:outline-3"
            >
              Settle in
            </Link>
            <Link
              href={`/${regionId}/pr-points`}
              className="hover:bg-cream focus-visible:outline-pink rounded-lg px-2 py-1 font-extrabold focus-visible:outline-3"
            >
              PR points
            </Link>
            <span className="border-ink bg-lemon hidden rounded-lg border-2 px-2.5 py-0.5 text-sm font-extrabold sm:inline">
              {regionName}
            </span>
          </nav>
        </div>
      </header>
    </>
  );
}

export function Hero({
  kicker,
  title,
  children,
}: {
  kicker: ReactNode;
  title: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="pt-10 sm:pt-14">
      {kicker}
      <h1 className="font-display mt-4 max-w-4xl text-5xl leading-[1.02] tracking-wide text-white [text-shadow:3px_3px_0_#000,-1px_-1px_0_#000,1px_-1px_0_#000,-1px_1px_0_#000] sm:text-7xl">
        {title}
      </h1>
      <p className="border-ink bg-paper shadow-brut-lg mt-5 max-w-2xl rounded-2xl border-[3px] p-4 text-lg font-bold sm:text-xl">
        {children}
      </p>
    </section>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-ink bg-paper mt-20 border-t-[3px]">
      <div className="text-soft mx-auto max-w-5xl px-5 py-8 text-sm font-semibold">
        <p className="max-w-2xl">
          Every perk links to its official source and shows when it was last
          checked. Details change, so confirm on the official page before you
          rely on one. Not affiliated with any university.
        </p>
        <p className="font-display text-ink mt-4 text-xl tracking-wide">
          Powered by {SITE.poweredBy}
        </p>
      </div>
    </footer>
  );
}
