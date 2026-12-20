import { AlertCircle, CheckCircle2, Info, TriangleAlert } from "lucide-react";
import { cn } from "@/components/ui/cn";

type Tone = "info" | "success" | "error" | "warning";

const toneStyles: Record<Tone, string> = {
  info: "border-line bg-elevated text-fg",
  success: "border-success/40 bg-success/10 text-fg",
  error: "border-danger/50 bg-danger/10 text-fg",
  warning: "border-brand/50 bg-brand/10 text-fg",
};

const toneIcons: Record<Tone, React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>> = {
  info: Info,
  success: CheckCircle2,
  error: AlertCircle,
  warning: TriangleAlert,
};

const toneIconColor: Record<Tone, string> = {
  info: "text-muted",
  success: "text-success-text",
  error: "text-danger-text",
  warning: "text-brand-text",
};

/** Inline status message. Meaning is carried by the icon and the text, not only by color. */
export function Alert({ tone = "info", title, children, className }: {
  tone?: Tone;
  title?: string;
  children?: React.ReactNode;
  className?: string;
}) {
  const Icon = toneIcons[tone];
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn("flex gap-3 rounded-card border p-4 text-[15px] leading-7", toneStyles[tone], className)}
    >
      <Icon aria-hidden={true} className={cn("mt-1 size-5 shrink-0", toneIconColor[tone])} />
      <div className="min-w-0">
        {title ? <p className="font-semibold">{title}</p> : null}
        {children ? <div className="text-muted [&_strong]:text-fg">{children}</div> : null}
      </div>
    </div>
  );
}
