export default function Loading() {
  return (
    <div className="container-page py-16" role="status" aria-busy="true">
      <span className="sr-only">Loading universities…</span>
      <div className="skeleton h-28 w-full" />
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 9 }).map((_, i) => (
          <div key={i} className="skeleton h-44" />
        ))}
      </div>
    </div>
  );
}
