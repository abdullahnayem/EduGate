export default function Loading() {
  return (
    <div className="container-page py-16" role="status" aria-busy="true">
      <span className="sr-only">Loading articles…</span>
      <div className="skeleton h-12 w-2/3 max-w-lg" />
      <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="skeleton h-80" />
        ))}
      </div>
    </div>
  );
}
