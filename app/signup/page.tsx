import Link from "next/link";
import { SignupForm } from "@/components/auth-forms";
import { MarketingHeader } from "@/components/marketing";

export const metadata = { title: "Start a pilot" };

export default function SignupPage() {
  return (
    <div className="min-h-screen">
      <MarketingHeader />
      <main className="mx-auto grid min-h-[calc(100svh-4rem)] w-full max-w-6xl items-center gap-12 px-6 py-16 lg:grid-cols-[0.8fr_1.2fr]">
        <div>
          <h1 className="text-4xl md:text-5xl">Open an office</h1>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted-foreground">
            You become its administrator. You design forms, decide who holds each role, and choose which fields
            another office may read. Signing a case still requires the role named on that step. An optional ID number
            is stored on the account and shown when you sign.
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-6">
          <SignupForm />
          <p className="mt-4 text-sm text-muted-foreground">
            Already have a desk?{" "}
            <Link href="/login" className="text-foreground underline decoration-foreground/30">
              Sign in
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
