import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const flow = [
  ["Design", "Name the sections, who fills each one, and who signs afterwards."],
  ["Invite", "A link on a phone. No software to install."],
  ["Fill", "Each person writes their own part, when they can."],
  ["Approve", "Signers are called in order. One signature, then the next."],
  ["Seal", "The file is archived with a code anyone can check, including on paper."],
];

const questions = [
  ["Who is this person?", "An account is tied to a name, and optionally a national ID checked once."],
  ["Did they really sign?", "A signature is bound to that account and kept with the role they signed as."],
  ["Was it changed afterwards?", "Answers and signatures are hashed. If they change, the seal breaks."],
  ["Who else has seen it?", "People outside the office see only their part. Shared fields are written to an access log."],
  ["Can we show it in five years?", "The code still resolves. The check says whether the record is the one that was sealed."],
];

export default function HomePage() {
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6">
        <Link href="/" className="font-serif text-3xl italic">
          Casefolio
        </Link>
        <nav className="flex items-center gap-2 text-sm">
          <Link href="/login" className={cn(buttonVariants({ variant: "ghost" }), "h-9")}>
            Sign in
          </Link>
          <Link href="/signup" className={cn(buttonVariants(), "h-9 px-3")}>
            Start a pilot
          </Link>
        </nav>
      </header>

      <main className="mx-auto w-full max-w-6xl px-6 pb-24">
        <section className="grid items-end gap-12 border-b border-border pt-8 pb-16 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <p className="text-xs tracking-[0.18em] text-muted-foreground uppercase">
              For offices that still need a seal
            </p>
            <h1 className="mt-4 max-w-xl font-serif text-5xl leading-[1.05] tracking-tight text-balance md:text-6xl">
              Paperwork people can trust on a screen.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-foreground/80">
              Casefolio is for forms that several people fill and several people approve. Each person does their
              part. The finished case is signed, sealed, and still checkable years later.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/signup" className={cn(buttonVariants(), "h-10 px-4")}>
                Start a pilot
              </Link>
              <Link href="/login" className={cn(buttonVariants({ variant: "outline" }), "h-10 px-4")}>
                Open a demo office
              </Link>
            </div>
          </div>
          <FilePreview />
        </section>

        <section className="grid gap-10 border-b border-border py-16 lg:grid-cols-[0.7fr_1.3fr]">
          <h2 className="font-serif text-3xl tracking-tight">How a case moves</h2>
          <ol>
            {flow.map(([title, body], index) => (
              <li key={title} className="grid grid-cols-[auto_1fr] gap-5 border-t border-border py-5">
                <span className="font-serif text-3xl text-[#8c2f2a]">{index + 1}</span>
                <div>
                  <h3 className="font-serif text-2xl">{title}</h3>
                  <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted-foreground">{body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="grid gap-10 border-b border-border py-16 lg:grid-cols-2">
          <div>
            <h2 className="font-serif text-3xl tracking-tight">The five questions an office asks</h2>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
              Offices do not reject digital. They reject what they cannot trust. The product is built to answer
              these, every time.
            </p>
          </div>
          <ol className="space-y-5">
            {questions.map(([title, body], index) => (
              <li key={title}>
                <p className="font-mono text-[11px] text-[#8c2f2a]">0{index + 1}</p>
                <h3 className="mt-1 font-serif text-2xl">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="grid items-start gap-12 py-16 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <h2 className="font-serif text-3xl tracking-tight">When two databases should become one</h2>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-foreground/80">
              A sealed form is already a record: a name, a district, a program, a clearance. Offices that trust
              each other can agree, field by field, to read those records. Nothing moves until both sides accept.
              Clinical notes stay at the hospital. A residence certificate can confirm an enrollment without a
              second trip to the counter.
            </p>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground">
              Either office can revoke the agreement. Every time someone opens the shared rows, the other office
              can see that they looked.
            </p>
          </div>
          <div className="rounded-xl bg-card p-6 ring-1 ring-foreground/10">
            <p className="text-xs tracking-[0.16em] text-muted-foreground uppercase">Agreement</p>
            <p className="mt-3 font-serif text-2xl">Northbridge University and Harbor Municipal Registry</p>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Check a student&apos;s sealed residence against enrollment, without sending them back for paper.
            </p>
            <div className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs text-muted-foreground uppercase">University offers</p>
                <p className="mt-1">Name, national ID, program</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase">Registry offers</p>
                <p className="mt-1">Name, national ID, district, purpose</p>
              </div>
            </div>
            <p className="mt-5 text-xs tracking-[0.14em] text-[#1f4a40] uppercase">Active · both sides</p>
          </div>
        </section>

        <section className="flex flex-wrap items-end justify-between gap-6 border-t border-border pt-12">
          <div>
            <h2 className="font-serif text-4xl tracking-tight">Give one office one form.</h2>
            <p className="mt-2 max-w-md text-sm text-muted-foreground">
              Run it digitally, and print a checked copy when the counter still wants paper.
            </p>
          </div>
          <Link href="/login" className={cn(buttonVariants(), "h-10 px-4")}>
            Enter the pilot
          </Link>
        </section>
      </main>
    </div>
  );
}

function FilePreview() {
  const rows = [
    ["Applicant", "Leila Karimi", "In"],
    ["Guarantor", "Reza Naderi", "In"],
    ["Employer", "Kish Engineering", "In"],
  ];
  return (
    <div className="relative">
      <div className="rounded-xl bg-card p-6 ring-1 ring-foreground/10">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs tracking-[0.16em] text-muted-foreground uppercase">Northbridge University</p>
            <p className="mt-2 font-serif text-2xl">Enrollment guarantee</p>
          </div>
          <div className="flex size-16 shrink-0 items-center justify-center rounded-full bg-[#8c2f2a] text-center text-[10px] tracking-[0.14em] text-[#f6f1e8] uppercase">
            Sealed
          </div>
        </div>
        <ul className="mt-6 divide-y divide-border text-sm">
          {rows.map(([role, name, state]) => (
            <li key={role} className="flex items-baseline justify-between py-2.5">
              <span>
                <span className="block text-xs text-muted-foreground">{role}</span>
                {name}
              </span>
              <span className="text-[#1f4a40]">{state}</span>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex items-end justify-between border-t border-border pt-4">
          <div>
            <p className="text-xs text-muted-foreground">Registrar</p>
            <p className="font-serif text-lg italic">Amira Rahimi</p>
          </div>
          <p className="font-mono text-xs">CF-····-····</p>
        </div>
      </div>
    </div>
  );
}
