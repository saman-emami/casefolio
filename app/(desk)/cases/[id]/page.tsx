import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import QRCode from "qrcode";
import { createInvite, requestApproval, returnCase, signStep } from "@/lib/actions";
import { CopyLink } from "@/components/copy-link";
import { ErrorNote } from "@/components/error-note";
import { SectionForm } from "@/components/section-form";
import { StatusPill } from "@/components/status-pill";
import { SubmitButton } from "@/components/submit-button";
import { readDb } from "@/lib/db";
import { formatWhen } from "@/lib/format";
import { origin } from "@/lib/origin";
import { integrity, nextApproval, roleHolders, sortedApprovers } from "@/lib/queries";
import { holdsRole } from "@/lib/session";
import { getSession } from "@/lib/session";
import type { Field } from "@/lib/types";

export const metadata = { title: "Case" };

function showValue(field: Field, value: string) {
  if (!value) return "—";
  if (field.type === "number" && !Number.isNaN(Number(value))) {
    return new Intl.NumberFormat("en").format(Number(value));
  }
  if (field.type === "date" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split("-").map(Number);
    return new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric" }).format(
      new Date(year, month - 1, day),
    );
  }
  return value;
}

export default async function CasePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");
  const { id } = await params;
  const { error } = await searchParams;
  const db = await readDb();
  const file = db.cases.find((item) => item.id === id && item.orgId === session.org.id);
  const form = file ? db.forms.find((item) => item.id === file.formId) : undefined;
  if (!file || !form) notFound();

  const editable = file.status === "open" || file.status === "returned";
  const myRoles = db.roles.filter(
    (role) => role.orgId === session.org.id && holdsRole(session, role.id),
  );
  const pending = nextApproval(form, file);
  const check = integrity(file);
  const returned = [...file.audit].reverse().find((event) => event.action === "Returned");
  let qr = "";
  if (file.seal) {
    const url = `${await origin()}/verify/${file.seal.code}`;
    qr = await QRCode.toString(url, {
      type: "svg",
      margin: 0,
      width: 132,
      color: { dark: "#ededed", light: "#00000000" },
    });
  }

  function who(userId: string) {
    const user = db.users.find((item) => item.id === userId);
    if (!user) return "Unknown person";
    const org = db.orgs.find((item) => item.id === user.orgId);
    return `${user.name}, ${user.title}${org ? ` · ${org.name}` : ""}`;
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-4xl tracking-tight">{file.title}</h1>
        <StatusPill status={file.status} />
      </div>
      <p className="mt-3 max-w-2xl text-sm text-muted-foreground">
        {form.title}. Opened by {who(file.createdBy)}.{" "}
        {session.user.role === "admin" ? "You administer this office." : "You are a member of this office."}{" "}
        {myRoles.length
          ? `You hold ${myRoles.map((role) => role.name).join(", ")}.`
          : "You do not hold a role, so you cannot fill a part or sign."}
      </p>
      <ErrorNote message={error} />
      {file.status === "returned" && returned ? (
        <p className="mb-6 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          Returned by {who(returned.actorId)}: {returned.detail}
        </p>
      ) : null}

      {file.seal ? (
        <section className="mt-8 grid gap-6 rounded-xl bg-card p-5 ring-1 ring-foreground/10 sm:grid-cols-[132px_1fr] sm:items-center">
          <div dangerouslySetInnerHTML={{ __html: qr }} />
          <div>
            <p className={`flex items-center gap-2 text-sm ${check?.intact ? "text-success" : "text-destructive"}`}>
              <span className="size-1.5 rounded-full bg-current" />
              {check?.intact ? "Seal intact" : "Seal broken"}
            </p>
            <p className="mt-1 font-mono text-lg">{file.seal.code}</p>
            <p className="mt-2 text-sm text-muted-foreground">
              Sealed {formatWhen(file.seal.sealedAt)} by {who(file.seal.sealedBy)}. The code resolves to a public
              check that does not reveal the answers.
            </p>
            <Link href={`/verify/${file.seal.code}`} className="mt-2 inline-block text-sm underline">
              Open the public check
            </Link>
          </div>
        </section>
      ) : null}

      <ol className="mt-10">
        {form.sections.map((section, index) => {
          const response = file.responses.find((item) => item.sectionId === section.id);
          const invite = db.invites.find((item) => item.caseId === file.id && item.sectionId === section.id);
          const holders = roleHolders(db, section.roleId);
          const canFill = holdsRole(session, section.roleId);
          const holderNames = holders.map((person) => person.name).join(", ");
          return (
            <li key={section.id} className="border-t border-border py-6">
              <p className="text-xs text-muted-foreground">Part {index + 1} · {section.filledBy}</p>
              <h2 className="mt-1 text-2xl">{section.title}</h2>
              {section.description ? (
                <p className="mt-1 text-sm text-muted-foreground">{section.description}</p>
              ) : null}
              <p className="mt-2 text-sm text-muted-foreground">
                {holders.length
                  ? `${holderNames} ${holders.length === 1 ? "holds" : "hold"} this role.`
                  : "Nobody in this office holds this role. Send a link to someone outside."}
              </p>
              {response ? (
                <>
                  <p className="mt-3 text-xs text-muted-foreground">
                    Completed by {who(response.userId)} · {formatWhen(response.completedAt)}
                  </p>
                  <dl className="mt-4 grid gap-3">
                    {section.fields.map((field) => (
                      <div key={field.id} className="grid gap-0.5 sm:grid-cols-[180px_1fr]">
                        <dt className="text-sm text-muted-foreground">{field.label}</dt>
                        <dd className="text-sm">{showValue(field, response.values[field.id] || "")}</dd>
                      </div>
                    ))}
                  </dl>
                </>
              ) : (
                <p className="mt-3 text-sm text-muted-foreground">Waiting on {section.filledBy}.</p>
              )}
              {editable && canFill ? (
                <div className="mt-4">
                  {response ? <p className="text-xs text-muted-foreground">Submit again to replace this part.</p> : null}
                  <SectionForm section={section} caseId={file.id} values={response?.values} />
                </div>
              ) : null}
              {editable ? (
                <div className="no-print mt-4 flex flex-wrap items-center gap-3">
                  {invite ? (
                    <>
                      <CopyLink path={`/fill/${invite.token}`} />
                      <span className="font-mono text-xs text-muted-foreground">/fill/{invite.token}</span>
                    </>
                  ) : (
                    <form action={createInvite}>
                      <input type="hidden" name="caseId" value={file.id} />
                      <input type="hidden" name="sectionId" value={section.id} />
                      <SubmitButton variant="outline" className="h-8" pendingLabel="Making link…">
                        Invite someone outside the office
                      </SubmitButton>
                    </form>
                  )}
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>

      {editable && form.sections.every((section) => file.responses.some((response) => response.sectionId === section.id)) ? (
        <form action={requestApproval} className="no-print border-t border-border py-6">
          <input type="hidden" name="caseId" value={file.id} />
          <p className="text-sm text-muted-foreground">Every part is in. The first approver can sign once you send it.</p>
          <SubmitButton className="mt-3 h-10">Send for approval</SubmitButton>
        </form>
      ) : null}

      <section className="border-t border-border py-6">
        <h2 className="text-2xl">Approval</h2>
        <ol className="mt-4 space-y-5">
          {sortedApprovers(form).map((step, index) => {
            const approval = file.approvals.find((item) => item.stepId === step.id);
            const current = file.status === "approving" && pending?.id === step.id;
            const canSign = holdsRole(session, step.roleId);
            const canReturn = canSign || session.user.role === "admin";
            const holders = roleHolders(db, step.roleId);
            const holderNames = holders.map((person) => person.name).join(", ");
            return (
              <li key={step.id} className="grid grid-cols-[auto_1fr] gap-4">
                <span
                  className={`grid size-7 place-items-center rounded-full border text-xs tabular-nums ${
                    approval ? "border-success/50 text-success" : current ? "border-foreground text-foreground" : "border-border text-muted-foreground"
                  }`}
                >
                  {index + 1}
                </span>
                <div>
                  <p className="font-medium">{step.role}</p>
                  {approval ? (
                    <p className="mt-1 text-sm text-muted-foreground">
                      Signed by {who(approval.userId)} · {formatWhen(approval.signedAt)}
                      {approval.comment ? ` · “${approval.comment}”` : ""}
                    </p>
                  ) : current ? (
                    <div className="no-print mt-3 grid gap-4">
                      {canSign ? (
                        <form action={signStep} className="grid gap-3">
                          <input type="hidden" name="caseId" value={file.id} />
                          <input type="hidden" name="stepId" value={step.id} />
                          <p className="text-sm text-muted-foreground">
                            You hold {step.role}. This signature is bound to {session.user.name}
                            {session.user.nationalId ? `, ID ${session.user.nationalId}` : ""}.
                          </p>
                          <textarea
                            name="comment"
                            placeholder="A note for the file, if you need one"
                            className="min-h-20 rounded-lg border border-input bg-card px-3 py-2 text-sm"
                          />
                          <SubmitButton className="h-10 w-fit">Sign as {step.role}</SubmitButton>
                        </form>
                      ) : (
                        <p className="text-sm text-muted-foreground">
                          {holders.length
                            ? `Waiting on ${holderNames}. Only ${step.role} can sign.`
                            : `Nobody holds ${step.role}. An administrator can assign it on People.`}
                        </p>
                      )}
                      {canReturn ? (
                        <form action={returnCase} className="grid gap-3 border-t border-border pt-3">
                          <input type="hidden" name="caseId" value={file.id} />
                          <textarea
                            name="comment"
                            required
                            placeholder="What has to change"
                            className="min-h-20 rounded-lg border border-input bg-card px-3 py-2 text-sm"
                          />
                          <SubmitButton variant="outline" className="h-10 w-fit">
                            Return the file
                          </SubmitButton>
                        </form>
                      ) : null}
                    </div>
                  ) : (
                    <p className="mt-1 text-sm text-muted-foreground">
                      {file.status === "sealed"
                        ? "Not required"
                        : holders.length
                          ? `${holderNames} can sign when this step is reached.`
                          : "Not yet"}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="border-t border-border py-6">
        <h2 className="text-2xl">History</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          The seal covers the answers and the signatures. This list is the story around them.
        </p>
        <ol className="mt-4 space-y-3">
          {[...file.audit].reverse().map((event) => (
            <li key={event.id} className="grid gap-1 text-sm sm:grid-cols-[170px_1fr]">
              <span className="text-muted-foreground">{formatWhen(event.at)}</span>
              <span>
                <span className="font-medium">{event.action}</span>
                <span className="text-muted-foreground"> · {who(event.actorId)}. {event.detail}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
