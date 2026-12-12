import Link from "next/link";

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
        className="focus:bg-ink sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to content
      </a>
      <header className="border-line bg-paper/90 border-b backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Link
            href={`/${regionId}`}
            className="text-ink focus-visible:outline-accent flex items-center gap-2 font-serif text-xl font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4"
          >
            <span aria-hidden className="bg-accent size-2.5 rounded-full" />
            Student Perks
          </Link>
          <span className="text-ink-soft text-sm">{regionName}</span>
        </div>
      </header>
    </>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-line mt-24 border-t">
      <div className="text-ink-soft mx-auto max-w-6xl px-5 py-10 text-sm leading-relaxed">
        <p className="max-w-2xl">
          Every perk links to its official source and shows when we last checked
          it. Details change, so confirm on the official page before you rely on
          one. Not affiliated with any university. Saved perks stay in this
          browser only.
        </p>
      </div>
    </footer>
  );
}
