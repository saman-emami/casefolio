import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { readDb } from "@/lib/db";
import { formatWhen } from "@/lib/format";
import { origin } from "@/lib/origin";
import { integrity, sortedApprovers } from "@/lib/queries";

export const metadata = { title: "Verification" };

export default async function VerifyPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const db = readDb();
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
    color: { dark: "#221f1b", light: "#00000000" },
  });

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-xl flex-col px-6 py-12">
      <Link href="/" className="font-serif text-3xl italic">
        Casefolio
      </Link>
      <article className="mt-10 rounded-xl bg-card p-6 ring-1 ring-foreground/10">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className={`text-xs tracking-[0.16em] uppercase ${check?.intact ? "text-[#1f4a40]" : "text-[#8c2f2a]"}`}>
              {check?.intact ? "Genuine" : "Altered since it was sealed"}
            </p>
            <h1 className="mt-2 font-serif text-3xl">{file.title}</h1>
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
        <h2 className="mt-6 font-serif text-xl">Signatures</h2>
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
