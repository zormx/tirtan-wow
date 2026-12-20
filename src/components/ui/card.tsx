import { cn } from "@/components/ui/cn";

export function Card({ children, className, as: Tag = "div" }: {
  children: React.ReactNode;
  className?: string;
  as?: "div" | "section" | "article";
}) {
  return <Tag className={cn("rounded-card border border-line bg-surface p-5 md:p-6", className)}>{children}</Tag>;
}
