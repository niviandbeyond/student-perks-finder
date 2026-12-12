import { ButtonLink, Panel } from "@/components/ui";

export default function NotFound() {
  return (
    <main id="main" className="mx-auto w-full max-w-2xl flex-1 px-5 py-20">
      <Panel className="p-8 text-center">
        <h1 className="font-display text-6xl tracking-wide">Page not found</h1>
        <p className="mt-3 text-lg font-semibold">
          That page or university isn&apos;t here. Pick your uni from the list
          instead.
        </p>
        <ButtonLink href="/" tone="pink" size="lg" className="mt-6">
          See all perks
        </ButtonLink>
      </Panel>
    </main>
  );
}
