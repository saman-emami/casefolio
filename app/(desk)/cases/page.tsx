import Link from "next/link";
import { redirect } from "next/navigation";
import { readDb } from "@/lib/db";
import { formatWhen } from "@/lib/format";
import { getSession } from "@/lib/session";
import { ErrorNote } from "@/components/error-note";
import { StatusPill } from "@/components/status-pill";

export const metadata = { title: "Cases" };

export default async function CasesPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");
  const { error } = await searchParams;
  const db = readDb();
  const cases = db.cases
    .filter((file) => file.orgId === session.org.id)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  return (
    <div className="mx-auto max-w-5xl">
      <p className="text-xs tracking-[0.16em] text-muted-foreground uppercase">In motion</p>
      <h1 className="mt-2 font-serif text-4xl">Cases</h1>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
        A case is one journey of a form: parts filled, signatures in order, then a seal.
      </p>
      <div className="mt-6">
        <ErrorNote message={error} />
      </div>
      <ul className="divide-y divide-border">
        {cases.map((file) => {
          const form = db.forms.find((item) => item.id === file.formId);
          const done = file.responses.length;
          const total = form?.sections.length ?? 0;
          return (
            <li key={file.id}>
              <Link href={`/cases/${file.id}`} className="flex flex-wrap items-center justify-between gap-4 py-5">
                <span>
                  <span className="block font-serif text-2xl">{file.title}</span>
                  <span className="mt-1 block text-sm text-muted-foreground">
                    {form?.title} · {done} of {total} sections · {formatWhen(file.updatedAt)}
                  </span>
                </span>
                <StatusPill status={file.status} />
              </Link>
            </li>
          );
        })}
        {cases.length === 0 ? (
          <li className="py-10 text-sm text-muted-foreground">
            No cases yet. Open one from a published form.
          </li>
        ) : null}
      </ul>
    </div>
  );
}
