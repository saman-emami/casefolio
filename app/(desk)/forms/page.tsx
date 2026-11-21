import Link from "next/link";
import { redirect } from "next/navigation";
import { createForm, openCase } from "@/lib/actions";
import { readDb } from "@/lib/db";
import { formatDay } from "@/lib/format";
import { getSession } from "@/lib/session";
import { ErrorNote } from "@/components/error-note";
import { StatusPill } from "@/components/status-pill";
import { SubmitButton } from "@/components/submit-button";

export const metadata = { title: "Forms" };

export default async function FormsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");
  const { error } = await searchParams;
  const forms = readDb()
    .forms.filter((form) => form.orgId === session.org.id)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs tracking-[0.16em] text-muted-foreground uppercase">Design</p>
          <h1 className="mt-2 font-serif text-4xl">Forms</h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
            A form is a sequence of parts, each written by a named role, then a sequence of signatures.
          </p>
        </div>
        {session.user.role === "admin" ? (
          <form action={createForm}>
            <SubmitButton className="h-10">New form</SubmitButton>
          </form>
        ) : null}
      </div>
      <div className="mt-6">
        <ErrorNote message={error} />
      </div>
      <ul className="divide-y divide-border">
        {forms.map((form) => (
          <li key={form.id} className="flex flex-wrap items-center justify-between gap-4 py-5">
            <div>
              <Link href={`/forms/${form.id}`} className="font-serif text-2xl">
                {form.title}
              </Link>
              <p className="mt-1 text-sm text-muted-foreground">
                {form.sections.length} {form.sections.length === 1 ? "section" : "sections"} ·{" "}
                {form.approvers.length} {form.approvers.length === 1 ? "signature" : "signatures"} · updated{" "}
                {formatDay(form.updatedAt)}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <StatusPill status={form.status} />
              {form.status === "published" ? (
                <form action={openCase}>
                  <input type="hidden" name="formId" value={form.id} />
                  <SubmitButton variant="outline" className="h-9" pendingLabel="Opening…">
                    Open a case
                  </SubmitButton>
                </form>
              ) : null}
            </div>
          </li>
        ))}
        {forms.length === 0 ? (
          <li className="py-10 text-sm text-muted-foreground">
            This office has no forms yet. The first one can be a single section and a single signature.
          </li>
        ) : null}
      </ul>
    </div>
  );
}
