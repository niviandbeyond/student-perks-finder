import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PerkExplorer } from "@/components/PerkExplorer";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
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

export default async function UniversityPage({
  params,
}: PageProps<"/[city]/[university]">) {
  const data = await load(params);
  if (!data) notFound();
  const { city, uni, perks } = data;
  const relevant = perks.filter(
    (p) =>
      p.status !== "ended" &&
      (p.universities === "all" || p.universities.includes(uni.id)),
  );
  const own = relevant.filter((p) => p.universities !== "all").length;

  return (
    <>
      <SiteHeader regionId={city.id} regionName={city.name} />
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-5">
        <section className="pt-10 pb-10 sm:pt-14">
          <nav aria-label="Breadcrumb" className="text-ink-soft text-sm">
            <Link
              href={`/${city.id}`}
              className="hover:text-accent hover:underline"
            >
              All universities
            </Link>
            <span aria-hidden className="mx-2">
              /
            </span>
            <span aria-current="page" className="text-ink">
              {uni.shortName}
            </span>
          </nav>
          <h1 className="text-ink mt-4 font-serif text-4xl leading-tight font-semibold tracking-tight sm:text-5xl">
            Perks for {uni.name} students
          </h1>
          <p className="text-ink-soft mt-4 max-w-2xl text-lg leading-relaxed">
            {own} {own === 1 ? "perk" : "perks"} only at {uni.shortName}, plus{" "}
            {relevant.length - own} you can get anywhere in {city.name}. Save
            the ones you want and work through them.
          </p>
        </section>

        <PerkExplorer
          perks={relevant}
          regionName={city.name}
          university={{ id: uni.id, shortName: uni.shortName }}
        />
      </main>
      <SiteFooter />
    </>
  );
}
