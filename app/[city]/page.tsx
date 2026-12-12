import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PerkExplorer } from "@/components/PerkExplorer";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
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

export default async function CityPage({ params }: PageProps<"/[city]">) {
  const data = await getCity((await params).city);
  if (!data) notFound();
  const { city, universities, perks } = data;
  const live = perks.filter((p) => p.status !== "ended");
  const general = live.filter((p) => p.universities === "all");
  const countFor = (id: string) =>
    live.filter((p) => p.universities !== "all" && p.universities.includes(id))
      .length;

  return (
    <>
      <SiteHeader regionId={city.id} regionName={city.name} />
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-5">
        <section className="pt-14 pb-12 sm:pt-20">
          <p className="text-accent text-sm font-medium tracking-wide uppercase">
            For uni students in {city.name}
          </p>
          <h1 className="text-ink mt-3 max-w-3xl font-serif text-4xl leading-[1.1] font-semibold tracking-tight sm:text-6xl">
            The student perks you&apos;re missing, in one place.
          </h1>
          <p className="text-ink-soft mt-5 max-w-2xl text-lg leading-relaxed">
            Cheaper transport, free counselling, food support, software and
            money help. Each perk has clear steps, what to bring, the catch, and
            a link to the official source.
          </p>
        </section>

        <section aria-labelledby="pick-uni" className="pb-16">
          <h2
            id="pick-uni"
            className="text-ink font-serif text-2xl font-semibold sm:text-3xl"
          >
            Where do you study?
          </h2>
          <p className="text-ink-soft mt-1">
            See your uni&apos;s own perks alongside everything you can get in{" "}
            {city.name}.
          </p>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {universities.map((u) => {
              const n = countFor(u.id);
              return (
                <li key={u.id}>
                  <Link
                    href={`/${city.id}/${u.id}`}
                    className="group border-line bg-surface hover:border-ink/30 focus-visible:outline-accent flex h-full items-center justify-between gap-4 rounded-2xl border px-5 py-4 transition hover:shadow-[0_8px_30px_-12px_rgb(10_34_54/0.18)] focus-visible:outline-2 focus-visible:outline-offset-2"
                  >
                    <span>
                      <span className="text-ink block font-semibold">
                        {u.name}
                      </span>
                      <span className="text-ink-soft mt-0.5 block text-sm">
                        {n} {n === 1 ? "uni perk" : "uni perks"} +{" "}
                        {general.length} for everyone
                      </span>
                    </span>
                    <span
                      aria-hidden
                      className="text-ink-faint group-hover:text-accent transition group-hover:translate-x-0.5"
                    >
                      →
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        <PerkExplorer perks={general} regionName={city.name} />
      </main>
      <SiteFooter />
    </>
  );
}
