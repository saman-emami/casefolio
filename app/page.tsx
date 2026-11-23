import Link from "next/link";
import {
  Archive,
  BadgeCheck,
  Building2,
  Eye,
  Factory,
  FilePen,
  Hospital,
  Landmark,
  Link2,
  PenLine,
  ShieldCheck,
  Stamp,
  UserRound,
} from "lucide-react";
import { HeroConstellation } from "@/components/hero-constellation";
import { buttonVariants } from "@/components/ui/button";
import { MarketingFooter, MarketingHeader } from "@/components/marketing";
import { cn } from "@/lib/utils";

const offices = [
  ["Northbridge University", "University", Building2],
  ["Harbor Municipal Registry", "Municipality", Landmark],
  ["St. Linden Hospital", "Hospital", Hospital],
  ["Kish Engineering", "Company", Factory],
] as const;

const flow = [
  [PenLine, "Design", "Name the sections, who fills each one, and who signs afterwards."],
  [Link2, "Invite", "A link on a phone. No software to install."],
  [FilePen, "Fill", "Each person writes their own part, when they can."],
  [Stamp, "Approve", "Signers are called in order. One signature, then the next."],
  [BadgeCheck, "Seal", "The file is archived with a code anyone can check, including on paper."],
] as const;

const questions = [
  [UserRound, "Who is this person?", "An account is tied to a name, and optionally a national ID checked once."],
  [PenLine, "Did they really sign?", "A signature is bound to that account and kept with the role they signed as."],
  [ShieldCheck, "Was it changed afterwards?", "Answers and signatures are hashed. If they change, the seal breaks."],
  [Eye, "Who else has seen it?", "People outside the office see only their part. Shared fields are written to an access log."],
  [Archive, "Can we show it in five years?", "The code still resolves. The check says whether the record is the one that was sealed."],
] as const;

export default function HomePage() {
  return (
    <div className="min-h-screen">
      <MarketingHeader />
      <main>
        <section className="mx-auto flex min-h-[calc(100svh-4rem)] w-full max-w-6xl flex-col px-6">
          <div className="grid flex-1 items-center gap-10 py-12 md:grid-cols-[minmax(0,0.86fr)_minmax(0,1.14fr)] md:gap-4 md:py-8">
            <div>
              <h1 className="enter max-w-xl text-5xl leading-[1.02] text-balance md:text-6xl">
                Paperwork people can trust on a screen.
              </h1>
              <p className="enter enter-2 mt-6 max-w-md text-base leading-relaxed text-muted-foreground">
                Casefolio is for forms that several people fill and several people approve. Each person does their
                part. The finished case is signed, sealed, and still checkable years later.
              </p>
              <div className="enter enter-3 mt-8 flex flex-wrap gap-3">
                <Link href="/signup" className={cn(buttonVariants(), "h-10 rounded-full px-4")}>
                  Start a pilot
                </Link>
                <Link
                  href="/login"
                  className={cn(buttonVariants({ variant: "outline" }), "h-10 rounded-full px-4")}
                >
                  Open a demo office
                </Link>
              </div>
              <ul className="enter enter-4 mt-8 space-y-2 text-sm leading-relaxed text-muted-foreground">
                <li>Several people fill one file.</li>
                <li>Approvers sign in order.</li>
                <li>The seal still checks years later.</li>
              </ul>
            </div>
            <HeroConstellation />
          </div>
          <ul className="grid gap-6 border-t border-border py-8 sm:grid-cols-2 lg:grid-cols-4">
            {offices.map(([name, sector, Icon]) => (
              <li key={name} className="flex items-center gap-3 text-muted-foreground">
                <Icon className="size-4 shrink-0" strokeWidth={1.75} />
                <span>
                  <span className="block text-sm text-foreground">{name}</span>
                  <span className="text-xs">{sector}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section id="flow" className="border-t border-border">
          <div className="mx-auto grid w-full max-w-6xl items-start gap-14 px-6 py-24 lg:grid-cols-[1.05fr_0.95fr]">
            <div>
              <h2 className="max-w-lg text-4xl leading-[1.05] md:text-5xl">How a case moves</h2>
              <FilePreview />
            </div>
            <ol className="lg:pt-16">
              {flow.map(([Icon, title, body]) => (
                <li key={title} className="group flex gap-4 border-t border-border py-5">
                  <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-md border border-border text-muted-foreground transition-colors duration-150 group-hover:text-foreground">
                    <Icon className="size-4" strokeWidth={1.75} />
                  </span>
                  <div>
                    <h3 className="text-base font-medium tracking-normal">{title}</h3>
                    <p className="mt-1 max-w-md text-sm leading-relaxed text-muted-foreground">{body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="questions" className="border-t border-border">
          <div className="mx-auto grid w-full max-w-6xl gap-12 px-6 py-24 lg:grid-cols-[0.8fr_1.2fr]">
            <div>
              <h2 className="max-w-sm text-4xl leading-[1.05] md:text-5xl">The five questions an office asks</h2>
              <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted-foreground">
                Offices do not reject digital. They reject what they cannot trust. The product is built to answer
                these, every time.
              </p>
            </div>
            <ol>
              {questions.map(([Icon, title, body]) => (
                <li key={title} className="flex gap-4 border-t border-border py-5">
                  <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" strokeWidth={1.75} />
                  <div>
                    <h3 className="text-base font-medium tracking-normal">{title}</h3>
                    <p className="mt-1 max-w-lg text-sm leading-relaxed text-muted-foreground">{body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="network" className="border-t border-border">
          <div className="mx-auto grid w-full max-w-6xl items-start gap-12 px-6 py-24 lg:grid-cols-[1.1fr_0.9fr]">
            <div>
              <h2 className="max-w-md text-4xl leading-[1.05] md:text-5xl">When two databases should become one</h2>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground">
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
            <div className="rounded-xl border border-border bg-card p-6 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] fine-lift">
              <div className="flex items-center gap-2 text-sm text-success">
                <span className="size-1.5 rounded-full bg-current" />
                Active, both sides
              </div>
              <p className="mt-4 text-2xl">Northbridge University and Harbor Municipal Registry</p>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                Check a student&apos;s sealed residence against enrollment, without sending them back for paper.
              </p>
              <div className="mt-6 grid gap-4 border-t border-border pt-5 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-muted-foreground">University offers</p>
                  <p className="mt-1">Name, national ID, program</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Registry offers</p>
                  <p className="mt-1">Name, national ID, district, purpose</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-t border-border">
          <div className="mx-auto flex w-full max-w-6xl flex-wrap items-end justify-between gap-8 px-6 py-24">
            <h2 className="max-w-xl text-4xl leading-[1.05] md:text-6xl">Give one office one form.</h2>
            <div className="max-w-sm">
              <p className="text-sm leading-relaxed text-muted-foreground">
                Run it digitally, and print a checked copy when the counter still wants paper.
              </p>
              <Link href="/login" className={cn(buttonVariants(), "mt-5 h-10 rounded-full px-4")}>
                Enter the pilot
              </Link>
            </div>
          </div>
        </section>
      </main>
      <MarketingFooter />
    </div>
  );
}

function FilePreview() {
  const rows = [
    ["Applicant", "Leila Karimi"],
    ["Guarantor", "Reza Naderi"],
    ["Employer", "Kish Engineering"],
  ];
  return (
    <div className="mt-10 rounded-xl border border-border bg-card p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">Northbridge University</p>
          <p className="mt-1 text-2xl">Enrollment guarantee</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-success/15 px-2.5 py-1 text-xs font-medium text-success">
          <span className="status-live size-1.5 rounded-full bg-current" />
          Sealed
        </span>
      </div>
      <ul className="mt-6 divide-y divide-border text-sm">
        {rows.map(([role, name]) => (
          <li key={role} className="flex items-center justify-between py-3">
            <span>
              <span className="block text-xs text-muted-foreground">{role}</span>
              {name}
            </span>
            <span className="inline-flex items-center gap-1.5 text-success">
              <BadgeCheck className="size-3.5" strokeWidth={1.75} />
              In
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-2 flex items-end justify-between border-t border-border pt-4">
        <div>
          <p className="text-xs text-muted-foreground">Registrar</p>
          <p className="mt-0.5 text-sm">Amira Rahimi</p>
        </div>
        <p className="font-mono text-xs text-muted-foreground">CF-····-····</p>
      </div>
    </div>
  );
}
