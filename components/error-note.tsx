export function ErrorNote({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="mb-6 rounded-lg bg-[#f6e2dc] px-4 py-3 text-sm text-[#8c2f2a]">
      {message}
    </p>
  );
}
