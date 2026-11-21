import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { redirect } from "next/navigation";
import { readDb } from "@/lib/db";
import { formatWhen } from "@/lib/format";
import { nextApproval, personName } from "@/lib/queries";
import { getSession } from "@/lib/session";
import { StatusPill } from "@/components/status-pill";

export const metadata = { title: "Overview" };

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  const db = readDb();
  const mine = db.cases
    .filter((file) => file.orgId === session.org.id)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const collecting = mine.filter((file) => file.status === "open" || file.status === "returned").length;
  const approving = mine.filter((file) => file.status === "approving");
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

  const stats = [
    ["Collecting", collecting],
    ["Waiting on a signature", approving.length],
    ["Sealed records", sealed],
    ["Live agreements", activeAgreements],
  ];

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-4xl md:text-5xl">{session.org.name}</h1>
      <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted-foreground">
        {session.org.sector}. {session.user.name}, {session.user.title.toLowerCase()}. Cases stay in this office
        until an agreement says otherwise.
      </p>

      <dl className="mt-8 grid overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(([label, value], index) => (
          <div
            key={label}
            className={`px-5 py-4 ${index < stats.length - 1 ? "border-b sm:border-b-0 sm:border-r border-border" : ""} ${index === 1 ? "lg:border-r" : ""}`}
          >
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="mt-2 text-3xl tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      {incoming.length ? (
        <Link
          href="/agreements"
          className="mt-6 flex items-center justify-between gap-4 rounded-xl border border-warning/30 bg-warning/10 px-5 py-4 text-sm text-warning"
        >
          {incoming.length === 1
            ? "Another office wants to connect records with you."
            : `${incoming.length} offices want to connect records with you.`}{" "}
          Review the agreement.
          <ArrowUpRight className="size-4 shrink-0" strokeWidth={1.75} />
        </Link>
      ) : null}

      <div className="mt-10 grid gap-10 lg:grid-cols-[1.2fr_0.8fr]">
        <section>
          <h2 className="text-2xl">Recent cases</h2>
          <ul className="mt-4 divide-y divide-border">
            {mine.slice(0, 6).map((file) => {
              const form = db.forms.find((item) => item.id === file.formId);
              return (
                <li key={file.id}>
                  <Link href={`/cases/${file.id}`} className="fine-hover -mx-3 flex items-baseline justify-between gap-4 rounded-md px-3 py-3">
                    <span>
                      <span className="block">{file.title}</span>
                      <span className="text-xs text-muted-foreground">{form?.title}</span>
                    </span>
                    <StatusPill status={file.status} />
                  </Link>
                </li>
              );
            })}
            {mine.length === 0 ? (
              <li className="py-6 text-sm text-muted-foreground">
                No cases yet. Publish a form, then open the first one.
              </li>
            ) : null}
          </ul>
        </section>
        <section>
          <h2 className="text-2xl">Next signature</h2>
          <ul className="mt-4 space-y-3">
            {approving.map((file) => {
              const form = db.forms.find((item) => item.id === file.formId);
              const step = form ? nextApproval(form, file) : undefined;
              return (
                <li key={file.id} className="rounded-xl bg-card px-4 py-3 ring-1 ring-foreground/10">
                  <Link href={`/cases/${file.id}`} className="font-medium">
                    {file.title}
                  </Link>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Waiting on {step?.role ?? "a seal"}.
                  </p>
                </li>
              );
            })}
            {approving.length === 0 ? (
              <li className="text-sm text-muted-foreground">Nothing is waiting for a signature.</li>
            ) : null}
          </ul>
          {elsewhere.length ? (
            <div className="mt-8">
              <h2 className="text-2xl">Parts you filled elsewhere</h2>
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
                        statusWord(file.status)
                      )}
                      {" · "}
                      {formatWhen(file.updatedAt)}
                      {" · "}
                      kept by {personName(db, file.createdBy).split(" ")[0] === "Unknown" ? "another office" : db.orgs.find((org) => org.id === file.orgId)?.name}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}

function statusWord(status: string) {
  if (status === "open") return "Still being filled";
  if (status === "approving") return "In approval";
  if (status === "returned") return "Returned for changes";
  return status;
}
