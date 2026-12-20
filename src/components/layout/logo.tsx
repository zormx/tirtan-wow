import Link from "next/link";

/** Wordmark placeholder until the official logo file is provided. Replace this component to switch to an image. */
export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" className={`inline-flex items-center gap-2 no-underline ${className ?? ""}`} aria-label="Titan Shop، صفحه اصلی">
      <span aria-hidden="true" className="inline-block size-2.5 rounded-full bg-brand" />
      <span className="ltr-text text-[17px] font-extrabold tracking-tight text-fg">Titan Shop</span>
    </Link>
  );
}
