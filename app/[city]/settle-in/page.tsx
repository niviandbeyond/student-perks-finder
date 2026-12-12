import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/PageSkeleton";
import { notFound } from "next/navigation";
import { SettleInGuide } from "@/components/SettleInGuide";
import { Hero, SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { getCity, getCityIds, getSettleIn } from "@/lib/data";

export async function generateStaticParams() {
  const ids = await getCityIds();
  const has = await Promise.all(
    ids.map(async (city) => ((await getSettleIn(city)) ? { city } : null)),
  );
  return has.filter((p) => p !== null);
}

async function load(id: string) {
  const [data, guide] = await Promise.all([getCity(id), getSettleIn(id)]);
  if (!data || !guide) notFound();
  return { city: data.city, guide };
}

export async function generateMetadata(
  props: PageProps<"/[city]/settle-in">,
): Promise<Metadata> {
  const { city } = await load((await props.params).city);
  return {
    title: `Settle in: bank account, TFN and more in ${city.name}`,
    description: `What to sort out before you come to Australia and after you arrive in ${city.name}, step by step, from official sources.`,
  };
}

async function SettleInPage(props: PageProps<"/[city]/settle-in">) {
  const { city, guide } = await load((await props.params).city);

  return (
    <>
      <SiteHeader regionId={city.id} regionName={city.name} />
      <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-5">
        <Hero
          kicker={
            <span className="border-ink bg-pink font-display shadow-brut inline-block -rotate-1 rounded-xl border-[3px] px-4 py-1.5 text-lg tracking-wide text-white">
              Settle-in checklist
            </span>
          }
          title={`Sort out the basics in ${city.name}`}
        >
          Bank account, tax file number, ID, transport and your first job, in
          the order that works. Every step links to the official page.
        </Hero>
        <SettleInGuide steps={guide.steps} />
      </main>
      <SiteFooter />
    </>
  );
}

// Params are read inside Suspense so client navigation shows a shell instantly.
export default function Page(props: PageProps<"/[city]/settle-in">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SettleInPage {...props} />
    </Suspense>
  );
}
