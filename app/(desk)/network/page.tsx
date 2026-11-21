import Link from "next/link";
import { redirect } from "next/navigation";
import { noteNetworkView } from "@/lib/actions";
import { readDb } from "@/lib/db";
import { formatDay, formatWhen } from "@/lib/format";
import { networkFor, personName } from "@/lib/queries";
import { getSession } from "@/lib/session";
import { Input } from "@/components/ui/input";

export const metadata = { title: "Network" };

export default async function NetworkPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");
  await noteNetworkView();
  const { q = "" } = await searchParams;
  const db = readDb();
  const blocks = networkFor(db, session.org.id, q);
  const log = db.accessLog
    .filter((event) => {
      const agreement = db.agreements.find((item) => item.id === event.agreementId);
      if (!agreement) return false;
      return agreement.proposerOrgId === session.org.id || agreement.partnerOrgId === session.org.id;
    })
    .slice(-8)
    .reverse();

  return (
    <div className="mx-auto max-w-5xl">
      <p className="text-xs tracking-[0.16em] text-muted-foreground uppercase">Connected records</p>
      <h1 className="mt-2 font-serif text-4xl">Network</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
        This is the larger database: your partners&apos; sealed rows, limited to the fields you both named.
        Opening this page is written into the access log the other office can see.
      </p>
      <form className="mt-6 flex max-w-md gap-2" action="/network">
        <Input name="q" defaultValue={q} placeholder="Search a name, an ID, a code" />
      </form>

      {blocks.length === 0 ? (
        <p className="mt-10 text-sm text-muted-foreground">
          No active agreement lets you read another office yet.{" "}
          <Link href="/agreements" className="underline">
            Propose one
          </Link>
          .
        </p>
      ) : (
        <div className="mt-10 space-y-12">
          {blocks.map((block) => (
            <section key={block.agreement.id}>
              <h2 className="font-serif text-3xl">{block.partnerName}</h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">{block.purpose}</p>
              {block.outbound.length ? (
                <div className="mt-4 text-sm">
                  <p className="font-medium">You are sharing</p>
                  <ul className="mt-1 text-muted-foreground">
                    {block.outbound.map((item) => (
                      <li key={item.formTitle}>
                        {item.formTitle}: {item.labels.join(", ")}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {block.inbound.length === 0 ? (
                <p className="mt-4 text-sm text-muted-foreground">This agreement does not let you read their rows.</p>
              ) : (
                block.inbound.map((dataset) => (
                  <div key={dataset.formTitle} className="mt-6">
                    <p className="text-xs tracking-[0.14em] text-muted-foreground uppercase">
                      {dataset.sourceOrg} · {dataset.formTitle}
                    </p>
                    {dataset.rows.length === 0 ? (
                      <p className="mt-2 text-sm text-muted-foreground">No sealed rows match.</p>
                    ) : (
                      <ul className="mt-3 divide-y divide-border">
                        {dataset.rows.map((row) => (
                          <li key={row.caseId} className="grid gap-3 py-4 md:grid-cols-[1fr_2fr]">
                            <div>
                              <p className="font-medium">{row.title}</p>
                              <p className="mt-1 text-xs text-muted-foreground">
                                Sealed {formatDay(row.sealedAt)}
                              </p>
                              <Link href={`/verify/${row.code}`} className="font-mono text-xs underline">
                                {row.code}
                              </Link>
                            </div>
                            <dl className="grid gap-2 sm:grid-cols-2">
                              {row.values.map((item) => (
                                <div key={item.fieldId}>
                                  <dt className="text-xs text-muted-foreground">{item.label}</dt>
                                  <dd className="text-sm">{item.value || "—"}</dd>
                                </div>
                              ))}
                            </dl>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))
              )}
            </section>
          ))}
        </div>
      )}

      <section className="mt-14 border-t border-border pt-6">
        <h2 className="font-serif text-2xl">Who has looked</h2>
        <ul className="mt-4 space-y-2 text-sm">
          {log.map((event) => (
            <li key={event.id} className="grid gap-1 sm:grid-cols-[170px_1fr]">
              <span className="text-muted-foreground">{formatWhen(event.at)}</span>
              <span>
                {personName(db, event.actorId)}. {event.detail}
              </span>
            </li>
          ))}
          {log.length === 0 ? <li className="text-muted-foreground">No one has opened a shared record yet.</li> : null}
        </ul>
      </section>
    </div>
  );
}
