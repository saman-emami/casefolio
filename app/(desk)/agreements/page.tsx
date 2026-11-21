import { redirect } from "next/navigation";
import { decideAgreement } from "@/lib/actions";
import { AgreementComposer } from "@/components/agreement-composer";
import { ErrorNote } from "@/components/error-note";
import { StatusPill } from "@/components/status-pill";
import { SubmitButton } from "@/components/submit-button";
import { readDb } from "@/lib/db";
import { directionLabel, formatDay } from "@/lib/format";
import { formFields } from "@/lib/queries";
import { getSession } from "@/lib/session";

export const metadata = { title: "Agreements" };

export default async function AgreementsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");
  const { error } = await searchParams;
  const db = readDb();
  const agreements = db.agreements
    .filter(
      (agreement) =>
        agreement.proposerOrgId === session.org.id || agreement.partnerOrgId === session.org.id,
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const catalog = db.forms
    .filter((form) => form.status === "published")
    .map((form) => ({
      id: form.id,
      orgId: form.orgId,
      title: form.title,
      fields: formFields(form).map((field) => ({
        id: field.id,
        label: `${field.sectionTitle} · ${field.label}`,
      })),
    }));

  return (
    <div className="mx-auto max-w-5xl">
      <p className="text-xs tracking-[0.16em] text-muted-foreground uppercase">Between offices</p>
      <h1 className="mt-2 font-serif text-4xl">Agreements</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
        Two offices can join the databases their forms have already built. They name the fields, both sides
        accept, and only sealed rows cross. Anything not named stays where it was collected.
      </p>
      <div className="mt-6">
        <ErrorNote message={error} />
      </div>
      <ul className="mt-2 divide-y divide-border">
        {agreements.map((agreement) => {
          const partnerId =
            agreement.proposerOrgId === session.org.id ? agreement.partnerOrgId : agreement.proposerOrgId;
          const partner = db.orgs.find((org) => org.id === partnerId);
          const mine = agreement.proposerOrgId === session.org.id;
          return (
            <li key={agreement.id} className="py-5">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="font-serif text-2xl">{partner?.name}</h2>
                <StatusPill status={agreement.status} />
              </div>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed">{agreement.purpose}</p>
              <p className="mt-2 text-xs text-muted-foreground">
                {directionLabel(agreement.direction)} · {mine ? "You proposed it" : "They proposed it"} ·{" "}
                {formatDay(agreement.createdAt)}
              </p>
              <ul className="mt-3 space-y-1 text-sm text-muted-foreground">
                {agreement.datasets.map((dataset) => {
                  const form = db.forms.find((item) => item.id === dataset.formId);
                  const labels = form
                    ? dataset.fieldIds
                        .map((fieldId) => formFields(form).find((field) => field.id === fieldId)?.label)
                        .filter(Boolean)
                        .join(", ")
                    : dataset.fieldIds.join(", ");
                  const owner = db.orgs.find((org) => org.id === dataset.orgId);
                  return (
                    <li key={`${dataset.orgId}-${dataset.formId}`}>
                      {owner?.name} · {form?.title}: {labels}
                    </li>
                  );
                })}
              </ul>
              {agreement.terms ? <p className="mt-3 max-w-2xl text-sm">{agreement.terms}</p> : null}
              {session.user.role === "admin" && agreement.status === "proposed" && !mine ? (
                <div className="mt-4 flex gap-2">
                  <form action={decideAgreement}>
                    <input type="hidden" name="id" value={agreement.id} />
                    <input type="hidden" name="decision" value="active" />
                    <SubmitButton className="h-9">Accept</SubmitButton>
                  </form>
                  <form action={decideAgreement}>
                    <input type="hidden" name="id" value={agreement.id} />
                    <input type="hidden" name="decision" value="declined" />
                    <SubmitButton variant="outline" className="h-9">
                      Decline
                    </SubmitButton>
                  </form>
                </div>
              ) : null}
              {session.user.role === "admin" && agreement.status === "active" ? (
                <form action={decideAgreement} className="mt-4">
                  <input type="hidden" name="id" value={agreement.id} />
                  <input type="hidden" name="decision" value="revoke" />
                  <SubmitButton variant="outline" className="h-9">
                    Revoke
                  </SubmitButton>
                </form>
              ) : null}
            </li>
          );
        })}
        {agreements.length === 0 ? (
          <li className="py-8 text-sm text-muted-foreground">No agreements yet.</li>
        ) : null}
      </ul>
      {session.user.role === "admin" ? (
        <div className="mt-10">
          <AgreementComposer orgs={db.orgs} forms={catalog} myOrgId={session.org.id} />
        </div>
      ) : (
        <p className="mt-8 text-sm text-muted-foreground">An administrator proposes and accepts agreements.</p>
      )}
    </div>
  );
}
