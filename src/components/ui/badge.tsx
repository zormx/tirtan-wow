import { cn } from "@/components/ui/cn";

export type BadgeTone = "neutral" | "brand" | "success" | "danger" | "warning";

const tones: Record<BadgeTone, string> = {
  neutral: "border-line bg-elevated text-fg",
  brand: "border-brand/50 bg-brand/10 text-brand-text",
  success: "border-success/40 bg-success/10 text-success-text",
  danger: "border-danger/50 bg-danger/10 text-danger-text",
  warning: "border-line bg-elevated text-fg",
};

export function Badge({ tone = "neutral", children, className }: {
  tone?: BadgeTone;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-control border px-2 py-0.5 text-xs font-semibold whitespace-nowrap",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
