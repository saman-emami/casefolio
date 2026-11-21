import Link from "next/link";
import { LoginForm } from "@/components/auth-forms";

export const metadata = { title: "Sign in" };

const desks = [
  ["Amira Rahimi", "Northbridge University", "amira@northbridge.edu"],
  ["Hassan Nouri", "Harbor Municipal Registry", "hassan@harbor.gov"],
  ["Sara Lind", "St. Linden Hospital", "sara@stlinden.org"],
  ["Nima Soltani", "Kish Engineering", "nima@kish.example"],
];

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  return (
    <div className="mx-auto grid min-h-screen w-full max-w-6xl items-center gap-12 px-6 py-12 lg:grid-cols-2">
      <div>
        <Link href="/" className="font-serif text-3xl italic">
          Casefolio
        </Link>
        <h1 className="mt-8 font-serif text-4xl tracking-tight">Sign in to an office</h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
          The pilot is already staffed. Every password is <span className="font-mono text-foreground">bridge</span>.
          Amira can sign the scholar file and read Harbor&apos;s residence records. Sara is waiting on Amira to
          accept a health-clearance agreement.
        </p>
        <ul className="mt-8 divide-y divide-border">
          {desks.map(([name, office, email]) => (
            <li key={email} className="grid gap-1 py-3 text-sm sm:grid-cols-[1fr_auto] sm:items-baseline">
              <span>
                <span className="block">{name}</span>
                <span className="text-muted-foreground">{office}</span>
              </span>
              <span className="font-mono text-xs">{email}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs text-muted-foreground">
          Also: leila@northbridge.edu filled the applicant part. reza@harbor.gov filled the guarantor part.
        </p>
      </div>
      <div className="rounded-xl bg-card p-6 ring-1 ring-foreground/10">
        <LoginForm next={next} />
        <p className="mt-4 text-sm text-muted-foreground">
          New office? <Link href="/signup" className="underline">Create one</Link>
        </p>
      </div>
    </div>
  );
}
