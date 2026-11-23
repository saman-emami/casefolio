import { cn } from "cn";

export function ErrorNote({ message, className }: { message?: string; className?: string }) {
  if (!message) return null;
  return (
    <p className={cn("mb-6 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive", className)}>
      {message}
    </p>
  );
}
