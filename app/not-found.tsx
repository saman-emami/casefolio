import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-6">
      <p className="font-serif text-3xl italic">Casefolio</p>
      <h1 className="mt-6 font-serif text-4xl">This page is not in the file.</h1>
      <Link href="/" className="mt-6 text-sm underline">
        Back to the start
      </Link>
    </div>
  );
}
