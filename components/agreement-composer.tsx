"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { proposeAgreement } from "@/lib/actions";
import type { ShareDirection } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ErrorNote } from "./error-note";

export type CatalogForm = {
  id: string;
  orgId: string;
  title: string;
  fields: { id: string; label: string }[];
};

export function AgreementComposer({
  orgs,
  forms,
  myOrgId,
}: {
  orgs: { id: string; name: string; sector: string; city: string }[];
  forms: CatalogForm[];
  myOrgId: string;
}) {
  const router = useRouter();
  const partners = orgs.filter((org) => org.id !== myOrgId);
  const [partnerOrgId, setPartnerOrgId] = useState(partners[0]?.id ?? "");
  const [direction, setDirection] = useState<ShareDirection>("mutual");
  const [purpose, setPurpose] = useState("");
  const [terms, setTerms] = useState(
    "Only sealed records. Only the fields named here. Either office can revoke this later.",
  );
  const [ourFormId, setOurFormId] = useState(forms.find((form) => form.orgId === myOrgId)?.id ?? "");
  const [theirFormId, setTheirFormId] = useState("");
  const [ourFields, setOurFields] = useState<string[]>([]);
  const [theirFields, setTheirFields] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const ourForms = forms.filter((form) => form.orgId === myOrgId);
  const theirForms = forms.filter((form) => form.orgId === partnerOrgId);
  const ourForm = ourForms.find((form) => form.id === ourFormId) ?? ourForms[0];
  const theirForm = theirForms.find((form) => form.id === theirFormId) ?? theirForms[0];
  const needOurs = direction === "mutual" || direction === "proposer_shares";
  const needTheirs = direction === "mutual" || direction === "partner_shares";

  const summary = useMemo(() => {
    if (direction === "mutual") return "Each office can read the other's chosen fields.";
    if (direction === "proposer_shares") return "They can read our fields. We do not read theirs.";
    return "We can read their fields. They do not read ours.";
  }, [direction]);

  function toggle(list: string[], id: string, set: (next: string[]) => void) {
    set(list.includes(id) ? list.filter((item) => item !== id) : [...list, id]);
  }

  async function submit() {
    setPending(true);
    setError("");
    const result = await proposeAgreement({
      partnerOrgId,
      direction,
      purpose,
      terms,
      ours: needOurs && ourForm ? { formId: ourForm.id, fieldIds: ourFields } : undefined,
      theirs: needTheirs && theirForm ? { formId: theirForm.id, fieldIds: theirFields } : undefined,
    });
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setPurpose("");
    setOurFields([]);
    setTheirFields([]);
    router.refresh();
  }

  if (!partners.length) {
    return <p className="text-sm text-muted-foreground">No other office is on this pilot yet.</p>;
  }

  return (
    <div className="rounded-xl bg-card p-5 ring-1 ring-foreground/10">
      <h2 className="text-2xl">Propose an agreement</h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">{summary}</p>
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <label className="grid gap-1.5 text-sm">
          Other office
          <select
            className="h-10 rounded-lg border border-input bg-card px-2"
            value={partnerOrgId}
            onChange={(event) => {
              setPartnerOrgId(event.target.value);
              setTheirFormId("");
              setTheirFields([]);
            }}
          >
            {partners.map((org) => (
              <option key={org.id} value={org.id}>
                {org.name} · {org.city}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1.5 text-sm">
          Who can read
          <select
            className="h-10 rounded-lg border border-input bg-card px-2"
            value={direction}
            onChange={(event) => setDirection(event.target.value as ShareDirection)}
          >
            <option value="mutual">Both sides</option>
            <option value="proposer_shares">Only they read us</option>
            <option value="partner_shares">Only we read them</option>
          </select>
        </label>
      </div>
      <label className="mt-4 grid gap-1.5 text-sm">
        Why connect the records
        <Input
          value={purpose}
          onChange={(event) => setPurpose(event.target.value)}
          placeholder="So a student does not carry the same fact to two counters."
        />
      </label>
      <label className="mt-4 grid gap-1.5 text-sm">
        Terms
        <Textarea value={terms} onChange={(event) => setTerms(event.target.value)} />
      </label>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        {needOurs ? (
          <FieldPicker
            title="Fields we offer"
            forms={ourForms}
            formId={ourForm?.id ?? ""}
            onForm={(id) => {
              setOurFormId(id);
              setOurFields([]);
            }}
            selected={ourFields}
            onToggle={(id) => toggle(ourFields, id, setOurFields)}
            empty="Publish a form before you can offer fields."
          />
        ) : null}
        {needTheirs ? (
          <FieldPicker
            title="Fields we ask to read"
            forms={theirForms}
            formId={theirForm?.id ?? ""}
            onForm={(id) => {
              setTheirFormId(id);
              setTheirFields([]);
            }}
            selected={theirFields}
            onToggle={(id) => toggle(theirFields, id, setTheirFields)}
            empty="That office has no published form yet."
          />
        ) : null}
      </div>
      <ErrorNote className="mt-6" message={error} />
      <Button className="mt-4 h-10" disabled={pending} onClick={submit}>
        {pending ? "Sending…" : "Send agreement"}
      </Button>
    </div>
  );
}

function FieldPicker({
  title,
  forms,
  formId,
  onForm,
  selected,
  onToggle,
  empty,
}: {
  title: string;
  forms: CatalogForm[];
  formId: string;
  onForm: (id: string) => void;
  selected: string[];
  onToggle: (id: string) => void;
  empty: string;
}) {
  const form = forms.find((item) => item.id === formId);
  return (
    <div>
      <p className="text-sm font-medium">{title}</p>
      {forms.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">{empty}</p>
      ) : (
        <>
          <select
            className="mt-2 h-10 w-full rounded-lg border border-input bg-card px-2 text-sm"
            value={form?.id ?? ""}
            onChange={(event) => onForm(event.target.value)}
          >
            {forms.map((item) => (
              <option key={item.id} value={item.id}>
                {item.title}
              </option>
            ))}
          </select>
          <ul className="mt-3 space-y-2">
            {(form?.fields ?? []).map((field) => (
              <li key={field.id}>
                <label className="flex items-start gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="mt-1"
                    checked={selected.includes(field.id)}
                    onChange={() => onToggle(field.id)}
                  />
                  <span>{field.label}</span>
                </label>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
