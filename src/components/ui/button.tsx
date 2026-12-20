import { cn } from "@/components/ui/cn";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "md" | "lg";

/** Class names for buttons and links styled as buttons. Min touch target 44px (md) / 52px (lg). */
export function buttonClasses(variant: ButtonVariant = "primary", size: ButtonSize = "md", extra?: string): string {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-control font-semibold no-underline",
    "transition-colors duration-150 select-none",
    "disabled:cursor-not-allowed disabled:opacity-50",
    size === "md" ? "min-h-11 px-4 text-[15px]" : "min-h-[52px] px-6 text-base",
    variant === "primary" && "bg-brand text-on-brand hover:brightness-95",
    variant === "secondary" && "border border-line bg-surface text-fg hover:bg-elevated",
    variant === "ghost" && "text-fg hover:bg-elevated",
    variant === "danger" && "bg-danger text-on-danger hover:brightness-95",
    extra,
  );
}
