export function SkeletonLoading() {
  return <div role="status" aria-label="Loading content" className="mx-auto w-full max-w-6xl animate-pulse space-y-6 py-10">
    <span className="sr-only">Loading content…</span>
    <div className="space-y-3">
      <div className="h-3 w-28 rounded-full bg-ivory-300" />
      <div className="h-9 w-2/3 max-w-sm rounded-lg bg-ivory-300" />
      <div className="h-4 w-3/4 max-w-lg rounded-full bg-ivory-200" />
    </div>
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {[0, 1, 2].map(index => <div key={index} className="space-y-4 rounded-2xl border border-ivory-300 bg-white p-6 shadow-soft">
        <div className="h-10 w-10 rounded-xl bg-ivory-200" />
        <div className="h-5 w-2/3 rounded-full bg-ivory-300" />
        <div className="h-4 w-full rounded-full bg-ivory-200" />
        <div className="h-4 w-4/5 rounded-full bg-ivory-200" />
      </div>)}
    </div>
  </div>;
}
