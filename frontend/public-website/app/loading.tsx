export default function Loading() {
  return (
    <div className="container-page py-16" role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">Loading…</span>
      <div className="skeleton h-4 w-32" />
      <div className="skeleton mt-5 h-12 w-3/4 max-w-2xl" />
      <div className="skeleton mt-4 h-5 w-full max-w-xl" />
      <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="skeleton h-48" />
        ))}
      </div>
    </div>
  );
}
