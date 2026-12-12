import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/PageSkeleton";
import { notFound } from "next/navigation";
import { PerkFinder } from "@/components/PerkFinder";
import { Hero, SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { getCity, getCityIds } from "@/lib/data";

export async function generateStaticParams() {
  return (await getCityIds()).map((city) => ({ city }));
}

export async function generateMetadata({
  params,
}: PageProps<"/[city]">): Promise<Metadata> {
  const data = await getCity((await params).city);
  return data
    ? {
        title: `Student perks in ${data.city.name}`,
        description: `Free and discounted perks for uni students in ${data.city.name}, with steps to get each one and the catch.`,
      }
    : {};
}

async function CityPage({ params }: PageProps<"/[city]">) {
  const data = await getCity((await params).city);
  if (!data) notFound();
  const { city, universities, perks } = data;
  const live = perks.filter((p) => p.status !== "ended");

  return (
    <>
      <SiteHeader regionId={city.id} regionName={city.name} />
      <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-5">
        <Hero
          kicker={
            <span className="border-ink bg-pink font-display shadow-brut inline-block -rotate-1 rounded-xl border-[3px] px-4 py-1.5 text-lg tracking-wide text-white">
              {live.length} perks · {universities.length} universities
            </span>
          }
          title={`Stop missing out on student perks in ${city.name}`}
        >
          Cheaper myki, free counselling, free food, free software and money
          help. Pick your uni and open any perk to see exactly how to claim it.
        </Hero>
        <PerkFinder
          perks={live}
          universities={universities}
          region={{ id: city.id, name: city.name }}
        />
      </main>
      <SiteFooter />
    </>
  );
}

// Params are read inside Suspense so client navigation shows a shell instantly.
export default function Page(props: PageProps<"/[city]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <CityPage {...props} />
    </Suspense>
  );
}
