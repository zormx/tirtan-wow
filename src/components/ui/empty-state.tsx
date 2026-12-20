import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";

export function EmptyState({ title, description, actionHref, actionLabel }: {
  title: string;
  description: string;
  actionHref?: string;
  actionLabel?: string;
}) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-card border border-dashed border-line bg-surface p-6 md:p-8">
      <h3 className="text-lg font-bold">{title}</h3>
      <p className="max-w-prose text-muted">{description}</p>
      {actionHref && actionLabel ? (
        <Link href={actionHref} className={buttonClasses("secondary", "md", "mt-2")}>
          {actionLabel}
        </Link>
      ) : null}
    </div>
  );
}
