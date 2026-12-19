import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PageSkeleton } from "@/components/PageSkeleton";
import { PrPointsCalculator } from "@/components/PrPointsCalculator";
import { Hero, SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { getCity, getCityIds, getPrPoints } from "@/lib/data";

export async function generateStaticParams() {
  return (await getCityIds()).map((city) => ({ city }));
}

async function load(id: string) {
  const [data, points] = await Promise.all([getCity(id), getPrPoints()]);
  if (!data) notFound();
  return { city: data.city, points };
}

export async function generateMetadata(
  props: PageProps<"/[city]/pr-points">,
): Promise<Metadata> {
  await load((await props.params).city);
  return {
    title: "PR points calculator: now and from 1 July 2027",
    description:
      "Add up your skilled visa (subclass 189) points under the current test and the new test starting 1 July 2027, side by side, with the official source for every number.",
  };
}

async function PrPointsPage(props: PageProps<"/[city]/pr-points">) {
  const { city, points } = await load((await props.params).city);

  return (
    <>
      <SiteHeader regionId={city.id} regionName={city.name} />
      <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-5">
        <Hero
          kicker={
            <span className="border-ink bg-grape font-display shadow-brut inline-block -rotate-1 rounded-xl border-[3px] px-4 py-1.5 text-lg tracking-wide">
              PR points calculator
            </span>
          }
          title="Your points now and from July 2027"
        >
          Australia&apos;s skilled visa points test changes on 1 July 2027. Add
          up your points under both, side by side. Every number links to Home
          Affairs or the registered regulations.
        </Hero>
        <PrPointsCalculator data={points} />
      </main>
      <SiteFooter />
    </>
  );
}

export default function Page(props: PageProps<"/[city]/pr-points">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <PrPointsPage {...props} />
    </Suspense>
  );
}
