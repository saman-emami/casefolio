import Link from "next/link";
import { SignupForm } from "@/components/auth-forms";

export const metadata = { title: "Start a pilot" };

export default function SignupPage() {
  return (
    <div className="mx-auto grid min-h-screen w-full max-w-6xl items-center gap-12 px-6 py-12 lg:grid-cols-[0.8fr_1.2fr]">
      <div>
        <Link href="/" className="font-serif text-3xl italic">
          Casefolio
        </Link>
        <h1 className="mt-8 font-serif text-4xl tracking-tight">Open an office</h1>
        <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">
          You become its administrator: you design forms, sign cases, and decide which fields another office may
          read. A national ID is stored on the account and shown when you sign.
        </p>
      </div>
      <div className="rounded-xl bg-card p-6 ring-1 ring-foreground/10">
        <SignupForm />
        <p className="mt-4 text-sm text-muted-foreground">
          Already have a desk? <Link href="/login" className="underline">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
