import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { MarketingHeader } from "@/components/marketing";
import { readDb } from "@/lib/db";
import { formatWhen } from "@/lib/format";
import { origin } from "@/lib/origin";
import { integrity, sortedApprovers } from "@/lib/queries";

export const metadata = { title: "Verification" };

export default async function VerifyPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const db = await readDb();
  const normalized = decodeURIComponent(code).toUpperCase();
  const file = db.cases.find((item) => item.seal?.code.toUpperCase() === normalized);
  if (!file || !file.seal) notFound();
  const form = db.forms.find((item) => item.id === file.formId);
  const org = db.orgs.find((item) => item.id === file.orgId);
  const check = integrity(file);
  const url = `${await origin()}/verify/${file.seal.code}`;
  const qr = await QRCode.toString(url, {
    type: "svg",
    margin: 0,
    width: 120,
    color: { dark: "#ededed", light: "#00000000" },
  });

  return (
    <div className="min-h-screen">
      <MarketingHeader />
      <article className="mx-auto mt-10 w-full max-w-xl rounded-xl border border-border bg-card p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className={`flex items-center gap-2 text-sm ${check?.intact ? "text-success" : "text-destructive"}`}>
              <span className="size-1.5 rounded-full bg-current" />
              {check?.intact ? "Genuine" : "Altered since it was sealed"}
            </p>
            <h1 className="mt-3 text-3xl">{file.title}</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {form?.title} · {org?.name}
              {org?.city ? `, ${org.city}` : ""}
            </p>
          </div>
          <div dangerouslySetInnerHTML={{ __html: qr }} />
        </div>
        <dl className="mt-6 grid gap-3 text-sm">
          <div className="flex justify-between gap-4 border-t border-border pt-3">
            <dt className="text-muted-foreground">Code</dt>
            <dd className="font-mono">{file.seal.code}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Sealed</dt>
            <dd>{formatWhen(file.seal.sealedAt)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Hash</dt>
            <dd className="max-w-[16rem] truncate font-mono text-xs">{file.seal.hash}</dd>
          </div>
        </dl>
        <h2 className="mt-6 text-xl">Signatures</h2>
        <ol className="mt-2 space-y-2 text-sm">
          {form
            ? sortedApprovers(form).map((step) => {
                const approval = file.approvals.find((item) => item.stepId === step.id);
                const user = approval ? db.users.find((item) => item.id === approval.userId) : undefined;
                return (
                  <li key={step.id} className="flex justify-between gap-4">
                    <span>{step.role}</span>
                    <span className="text-muted-foreground">{user ? user.name : "Missing"}</span>
                  </li>
                );
              })
            : null}
        </ol>
        <p className="mt-6 text-sm leading-relaxed text-muted-foreground">
          {check?.intact
            ? "The answers and signatures still match the seal. The values themselves stay with the office that collected them."
            : "The stored seal does not match the answers now on file. Treat this copy as untrustworthy."}
        </p>
      </article>
    </div>
  );
}
