import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/PageSkeleton";
import { notFound } from "next/navigation";
import { HolidayPlanner } from "@/components/HolidayPlanner";
import { Hero, SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { ExternalLink, Panel, SectionTitle } from "@/components/ui";
import { getCity, getCityIds, getHolidays } from "@/lib/data";
import { formatDate } from "@/lib/format";

export async function generateStaticParams() {
  const ids = await getCityIds();
  const withHolidays = await Promise.all(
    ids.map(async (city) => ((await getHolidays(city)) ? { city } : null)),
  );
  return withHolidays.filter((p) => p !== null);
}

async function load(id: string) {
  const [data, holidays] = await Promise.all([getCity(id), getHolidays(id)]);
  if (!data || !holidays) notFound();
  return { city: data.city, holidays };
}

export async function generateMetadata(
  props: PageProps<"/[city]/holidays">,
): Promise<Metadata> {
  const { city } = await load((await props.params).city);
  return {
    title: `Public holidays and long weekends in ${city.name}`,
    description: `Every public holiday in ${city.name}, and the days to take off for the longest breaks.`,
  };
}

async function HolidaysPage(props: PageProps<"/[city]/holidays">) {
  const { city, holidays } = await load((await props.params).city);

  return (
    <>
      <SiteHeader regionId={city.id} regionName={city.name} />
      <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-5">
        <Hero
          kicker={
            <span className="border-ink bg-pink font-display shadow-brut inline-block -rotate-1 rounded-xl border-[3px] px-4 py-1.5 text-lg tracking-wide text-white">
              {holidays.days.length} public holidays
            </span>
          }
          title={`Get the most out of every holiday in ${city.name}`}
        >
          Long weekends you get for free, and the few days to take off to turn a
          holiday into a proper break. Plan trips home, study blocks or extra
          shifts.
        </Hero>

        <HolidayPlanner holidays={holidays} timeZone={city.timezone} />

        <section aria-labelledby="all" className="mt-14">
          <SectionTitle id="all">Every public holiday</SectionTitle>
          <Panel className="mt-4 overflow-hidden">
            <table className="w-full text-left">
              <tbody>
                {holidays.days.map((d) => (
                  <tr
                    key={d.date}
                    className="border-ink/20 border-b-2 last:border-0"
                  >
                    <td className="px-4 py-2.5 font-extrabold whitespace-nowrap">
                      <time dateTime={d.date}>{formatDate(d.date)}</time>
                    </td>
                    <td className="px-4 py-2.5 font-semibold">{d.name}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
          <ul className="mt-4 list-disc space-y-1 pl-5 text-sm font-semibold">
            {holidays.notes.map((n, i) => (
              <li key={i}>{n}</li>
            ))}
            <li>
              Uni classes can still run on some public holidays. Check your
              timetable.
            </li>
          </ul>
          <p className="mt-4 flex flex-wrap items-center gap-3 text-sm font-semibold">
            <ExternalLink href={holidays.sourceUrl} tone="teal">
              {holidays.sourceName}
            </ExternalLink>
            Checked{" "}
            <time dateTime={holidays.verifiedOn}>
              {formatDate(holidays.verifiedOn)}
            </time>
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

// Params are read inside Suspense so client navigation shows a shell instantly.
export default function Page(props: PageProps<"/[city]/holidays">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <HolidaysPage {...props} />
    </Suspense>
  );
}
