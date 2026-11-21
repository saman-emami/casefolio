export function ErrorNote({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="mb-6 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
      {message}
    </p>
  );
}
