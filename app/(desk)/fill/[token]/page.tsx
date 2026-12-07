import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ErrorNote } from "@/components/error-note";
import { SectionForm } from "@/components/section-form";
import { readDb } from "@/lib/db";
import { getSession } from "@/lib/session";

export const metadata = { title: "Your part" };

export default async function FillPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ error?: string; done?: string }>;
}) {
  const session = await getSession();
  const { token } = await params;
  if (!session) redirect(`/login?next=/fill/${token}`);
  const { error, done } = await searchParams;
  const db = await readDb();
  const invite = db.invites.find((item) => item.token === token);
  if (!invite) notFound();
  const file = db.cases.find((item) => item.id === invite.caseId);
  const form = file ? db.forms.find((item) => item.id === file.formId) : undefined;
  const section = form?.sections.find((item) => item.id === invite.sectionId);
  if (!file || !form || !section) notFound();
  if (file.orgId === session.org.id) redirect(`/cases/${file.id}`);

  const response = file.responses.find((item) => item.sectionId === section.id);
  const mine = response?.userId === session.user.id;
  const locked = file.status === "sealed" || file.status === "approving";
  const org = db.orgs.find((item) => item.id === file.orgId);

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-4xl">{section.title}</h1>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
        {file.title}, kept by {org?.name}. You are filling the {section.filledBy.toLowerCase()} part. The rest of
        the file stays with that office. Your signature on this account is {session.user.name}
        {session.user.nationalId ? `, identity ${session.user.nationalId}` : ""}.
      </p>
      <ErrorNote message={error} />
      {done ? (
        <p className="mb-6 rounded-lg border border-success/30 bg-success/10 px-4 py-3 text-sm text-success">
          Your part is in the file. You can close this page.
          {file.seal ? (
            <>
              {" "}
              The sealed copy is{" "}
              <Link href={`/verify/${file.seal.code}`} className="underline">
                {file.seal.code}
              </Link>
              .
            </>
          ) : null}
        </p>
      ) : null}
      {locked && !mine ? (
        <p className="text-sm">This part is already closed.</p>
      ) : response && !mine ? (
        <p className="text-sm">Someone has already completed this part.</p>
      ) : locked && mine ? (
        <dl className="mt-6 grid gap-3">
          {section.fields.map((field) => (
            <div key={field.id}>
              <dt className="text-xs text-muted-foreground">{field.label}</dt>
              <dd className="text-sm">{response?.values[field.id] || "—"}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <SectionForm section={section} caseId={file.id} token={token} values={response?.values} />
      )}
    </div>
  );
}
