import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { redirect } from "next/navigation";
import { ChartAreaInteractive } from "@/components/chart-area-interactive";
import { DataTable, type CaseRow } from "@/components/data-table";
import { SectionCards } from "@/components/section-cards";
import { readDb } from "@/lib/db";
import { formatWhen } from "@/lib/format";
import { nextApproval } from "@/lib/queries";
import { getSession } from "@/lib/session";

export const metadata = { title: "Overview" };

function dayKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  const db = await readDb();
  const mine = db.cases
    .filter((file) => file.orgId === session.org.id)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const collecting = mine.filter((file) => file.status === "open" || file.status === "returned").length;
  const approving = mine.filter((file) => file.status === "approving");
  const nextForm = db.forms.find((item) => item.id === approving[0]?.formId);
  const nextStep = nextForm && approving[0] ? nextApproval(nextForm, approving[0]) : undefined;
  const sealed = mine.filter((file) => file.status === "sealed").length;
  const activeAgreements = db.agreements.filter(
    (agreement) =>
      agreement.status === "active" &&
      (agreement.proposerOrgId === session.org.id || agreement.partnerOrgId === session.org.id),
  ).length;
  const incoming = db.agreements.filter(
    (agreement) => agreement.status === "proposed" && agreement.partnerOrgId === session.org.id,
  );
  const elsewhere = db.cases.filter(
    (file) => file.orgId !== session.org.id && file.responses.some((response) => response.userId === session.user.id),
  );

  const end = new Date();
  end.setHours(12, 0, 0, 0);
  const start = new Date(end);
  start.setDate(start.getDate() - 89);
  const buckets = new Map<string, { date: string; opened: number; sealed: number }>();
  for (let cursor = new Date(start); cursor <= end; cursor.setDate(cursor.getDate() + 1)) {
    const date = dayKey(cursor);
    buckets.set(date, { date, opened: 0, sealed: 0 });
  }
  for (const file of mine) {
    const opened = buckets.get(dayKey(new Date(file.createdAt)));
    if (opened) opened.opened += 1;
    if (file.seal) {
      const sealedDay = buckets.get(dayKey(new Date(file.seal.sealedAt)));
      if (sealedDay) sealedDay.sealed += 1;
    }
  }

  const rows: CaseRow[] = mine.map((file) => ({
    id: file.id,
    title: file.title,
    form: db.forms.find((item) => item.id === file.formId)?.title ?? "Form",
    status: file.status,
    updated: file.updatedAt,
    href: `/cases/${file.id}`,
  }));

  return (
    <>
      <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
        {session.org.sector}. {session.user.name}, {session.user.title.toLowerCase()}. Cases stay in this office until
        an agreement says otherwise.
      </p>
      {incoming.length ? (
        <Link
          href="/agreements"
          className="flex items-center justify-between gap-4 rounded-xl border border-warning/30 bg-warning/10 px-5 py-4 text-sm text-warning"
        >
          {incoming.length === 1
            ? "Another office wants to connect records with you."
            : `${incoming.length} offices want to connect records with you.`}{" "}
          Review the agreement.
          <ArrowUpRight className="size-4 shrink-0" strokeWidth={1.75} />
        </Link>
      ) : null}
      <SectionCards
        cards={[
          {
            label: "Collecting",
            value: collecting,
            note: collecting ? "Open" : "Clear",
            detail: collecting ? "Still being filled" : "Nothing is waiting to be filled",
          },
          {
            label: "Waiting on a signature",
            value: approving.length,
            note: approving.length ? "Signing" : "Clear",
            detail: nextStep ? `Next: ${nextStep.role}` : "Nothing is waiting for a signature",
          },
          {
            label: "Sealed records",
            value: sealed,
            note: "Checkable",
            detail: "The code still resolves",
          },
          {
            label: "Live agreements",
            value: activeAgreements,
            note: activeAgreements ? "Active" : "None",
            detail: "Shared fields both offices accepted",
          },
        ]}
      />
      <ChartAreaInteractive data={[...buckets.values()]} />
      <DataTable data={rows} />
      {elsewhere.length ? (
        <section>
          <h2 className="text-base font-medium tracking-normal">Parts you filled elsewhere</h2>
          <ul className="mt-3 space-y-3 text-sm">
            {elsewhere.map((file) => (
              <li key={file.id}>
                <span className="block">{file.title}</span>
                <span className="text-muted-foreground">
                  {file.status === "sealed" && file.seal ? (
                    <Link href={`/verify/${file.seal.code}`} className="underline">
                      {file.seal.code}
                    </Link>
                  ) : (
                    file.status
                  )}
                  {" · "}
                  {formatWhen(file.updatedAt)}
                  {" · "}
                  {db.orgs.find((org) => org.id === file.orgId)?.name}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
