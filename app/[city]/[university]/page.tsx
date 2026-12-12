import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/PageSkeleton";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PerkFinder } from "@/components/PerkFinder";
import { Hero, SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { getCity, getCityIds } from "@/lib/data";

export async function generateStaticParams() {
  const params = [];
  for (const city of await getCityIds()) {
    const data = await getCity(city);
    for (const u of data?.universities ?? [])
      params.push({ city, university: u.id });
  }
  return params;
}

async function load(params: PageProps<"/[city]/[university]">["params"]) {
  const { city, university } = await params;
  const data = await getCity(city);
  const uni = data?.universities.find((u) => u.id === university);
  return data && uni ? { ...data, uni } : null;
}

export async function generateMetadata({
  params,
}: PageProps<"/[city]/[university]">): Promise<Metadata> {
  const data = await load(params);
  return data
    ? {
        title: `${data.uni.shortName} student perks · ${data.city.name}`,
        description: `Perks for ${data.uni.name} students: your uni's own support plus everything available in ${data.city.name}.`,
      }
    : {};
}

async function UniversityPage({ params }: PageProps<"/[city]/[university]">) {
  const data = await load(params);
  if (!data) notFound();
  const { city, uni, universities, perks } = data;
  const relevant = perks.filter(
    (p) =>
      p.status !== "ended" &&
      (p.universities === "all" || p.universities.includes(uni.id)),
  );
  const own = relevant.filter((p) => p.universities !== "all").length;

  return (
    <>
      <SiteHeader regionId={city.id} regionName={city.name} />
      <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-5">
        <Hero
          kicker={
            <Link
              href={`/${city.id}`}
              className="press border-ink bg-paper shadow-brut focus-visible:outline-pink inline-flex min-h-11 items-center gap-1 rounded-xl border-[3px] px-4 font-extrabold focus-visible:outline-3 focus-visible:outline-offset-2"
            >
              <span aria-hidden>←</span> All universities
            </Link>
          }
          title={`${uni.name} perks`}
        >
          {own} {own === 1 ? "perk" : "perks"} only at {uni.shortName}, plus{" "}
          {relevant.length - own} every student in {city.name} can get.
        </Hero>
        <PerkFinder
          perks={relevant}
          universities={universities}
          region={{ id: city.id, name: city.name }}
          uni={uni}
        />
      </main>
      <SiteFooter />
    </>
  );
}

// Params are read inside Suspense so client navigation shows a shell instantly.
export default function Page(props: PageProps<"/[city]/[university]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <UniversityPage {...props} />
    </Suspense>
  );
}
