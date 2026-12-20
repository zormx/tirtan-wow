export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-[1240px] px-4 py-16" role="status" aria-live="polite">
      <p className="text-muted">در حال بارگذاری…</p>
      <div className="mt-6 grid gap-4 md:grid-cols-3" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-48 rounded-card border border-line bg-surface" />
        ))}
      </div>
    </div>
  );
}
