import { cn } from "@/components/ui/cn";

const controlBase =
  "w-full min-h-11 rounded-control border border-line bg-surface px-3 py-2 text-[15px] text-fg placeholder:text-muted/80 focus:border-brand disabled:opacity-60";

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(controlBase, className)} {...props} />;
}

export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(controlBase, "min-h-24 leading-7", className)} {...props} />;
}

export function Select({ className, children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(controlBase, "pe-8", className)} {...props}>
      {children}
    </select>
  );
}
