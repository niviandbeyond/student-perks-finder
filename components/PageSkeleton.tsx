// Shown for a moment while a region page reads its URL params (keeps navigation instant).
export function PageSkeleton() {
  return (
    <main
      aria-busy="true"
      className="mx-auto w-full max-w-5xl flex-1 px-5 pt-24"
    >
      <p className="sr-only">Loading…</p>
      <div aria-hidden className="animate-pulse space-y-5">
        <div className="bg-paper/60 h-14 max-w-xl rounded-2xl" />
        <div className="bg-paper/60 h-24 max-w-2xl rounded-2xl" />
        <div className="bg-paper/60 h-40 rounded-2xl" />
        <div className="bg-paper/60 h-40 rounded-2xl" />
      </div>
    </main>
  );
}
