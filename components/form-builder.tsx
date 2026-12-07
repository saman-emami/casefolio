"use client";

import { useState } from "react";
import { saveForm } from "@/lib/actions";
import type { Field, FieldType, Section } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import Link from "next/link";
import { ErrorNote } from "./error-note";

type RoleOption = { id: string; name: string; holders: string };

type Editor = {
  id: string;
  title: string;
  description: string;
  status: "draft" | "published";
  sections: Section[];
  approvers: { id: string; roleId: string }[];
};

const types: { value: FieldType; label: string }[] = [
  { value: "text", label: "Short text" },
  { value: "textarea", label: "Long text" },
  { value: "email", label: "Email" },
  { value: "phone", label: "Phone" },
  { value: "number", label: "Number" },
  { value: "date", label: "Date" },
  { value: "select", label: "Choice" },
];

function uid(prefix: string) {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

function move<T>(list: T[], index: number, dir: -1 | 1) {
  const target = index + dir;
  if (target < 0 || target >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(index, 1);
  next.splice(target, 0, item);
  return next;
}

export function FormBuilder({ initial, roles }: { initial: Editor; roles: RoleOption[] }) {
  const [form, setForm] = useState<Editor>(initial);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [pending, setPending] = useState(false);

  async function persist(status: "draft" | "published") {
    setPending(true);
    setError("");
    setSaved("");
    const result = await saveForm({ ...form, status });
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setForm({ ...form, status });
    setSaved(status === "published" ? "Published. You can open cases from it." : "Draft saved.");
  }

  function patchSection(id: string, patch: Partial<Section>) {
    setForm({
      ...form,
      sections: form.sections.map((section) => (section.id === id ? { ...section, ...patch } : section)),
    });
  }

  function patchField(sectionId: string, fieldId: string, patch: Partial<Field>) {
    setForm({
      ...form,
      sections: form.sections.map((section) =>
        section.id === sectionId
          ? {
              ...section,
              fields: section.fields.map((field) => (field.id === fieldId ? { ...field, ...patch } : field)),
            }
          : section,
      ),
    });
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div className="grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
        <Input
          value={form.title}
          onChange={(event) => setForm({ ...form, title: event.target.value })}
          className="h-auto border-0 bg-transparent px-3 py-2 text-4xl font-medium leading-none tracking-[-0.04em] shadow-none md:text-4xl focus-visible:ring-0"
          aria-label="Form title"
        />
        <div className="no-print flex gap-2">
          <Button variant="outline" className="h-10" disabled={pending} onClick={() => persist("draft")}>
            Save draft
          </Button>
          <Button className="h-10" disabled={pending} onClick={() => persist("published")}>
            {pending ? "Saving…" : "Publish"}
          </Button>
        </div>
      </div>
      <Textarea
        value={form.description}
        onChange={(event) => setForm({ ...form, description: event.target.value })}
        placeholder="What has to be true before this form is finished?"
        className="mt-2 min-h-16 border-0 bg-transparent px-3 py-2 text-sm leading-normal shadow-none md:text-sm focus-visible:ring-0"
      />
      <div className="mt-4 flex items-center gap-3 text-sm text-muted-foreground">
        <span>{form.status === "published" ? "Published" : "Draft"}</span>
        {saved ? <span className="text-success">{saved}</span> : null}
      </div>
      <ErrorNote message={error} />

      <div className="mt-8 grid items-start gap-10 lg:grid-cols-[1fr_280px]">
        <div className="space-y-6">
          {form.sections.map((section, index) => (
            <section key={section.id} className="rounded-xl bg-card p-5 ring-1 ring-foreground/10">
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs text-muted-foreground">Part {index + 1}</p>
                <div className="flex gap-1">
                  <Button type="button" variant="ghost" className="h-7 px-2" onClick={() => setForm({ ...form, sections: move(form.sections, index, -1) })}>
                    Up
                  </Button>
                  <Button type="button" variant="ghost" className="h-7 px-2" onClick={() => setForm({ ...form, sections: move(form.sections, index, 1) })}>
                    Down
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-7 px-2 text-destructive"
                    onClick={() => {
                      if (form.sections.length === 1) return;
                      setForm({ ...form, sections: form.sections.filter((item) => item.id !== section.id) });
                    }}
                  >
                    Remove
                  </Button>
                </div>
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1.5 text-sm">
                  Section
                  <Input value={section.title} onChange={(event) => patchSection(section.id, { title: event.target.value })} />
                </label>
                <label className="grid gap-1.5 text-sm">
                  Filled by
                  <Select
                    value={section.roleId}
                    onValueChange={(value) => {
                      const role = roles.find((item) => item.id === value);
                      patchSection(section.id, { roleId: value, filledBy: role?.name ?? section.filledBy });
                    }}
                  >
                    <SelectTrigger className="w-full" aria-label="Role that fills this part">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {roles.map((role) => (
                        <SelectItem key={role.id} value={role.id}>
                          {role.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <span className="text-xs text-muted-foreground">
                    {roles.find((role) => role.id === section.roleId)?.holders
                      ? `${roles.find((role) => role.id === section.roleId)?.holders} can fill this part.`
                      : "Nobody holds this role. Assign it on People, or send a link from the case."}
                  </span>
                </label>
              </div>
              <label className="mt-3 grid gap-1.5 text-sm">
                Note for that person
                <Input
                  value={section.description}
                  onChange={(event) => patchSection(section.id, { description: event.target.value })}
                />
              </label>
              <div className="mt-5 space-y-3">
                {section.fields.map((field) => (
                  <div key={field.id} className="grid gap-2 border-t border-border pt-3 sm:grid-cols-[1fr_140px_auto]">
                    <Input
                      value={field.label}
                      aria-label="Field label"
                      onChange={(event) => patchField(section.id, field.id, { label: event.target.value })}
                    />
                    <Select
                      value={field.type}
                      onValueChange={(value) => patchField(section.id, field.id, { type: value as FieldType })}
                    >
                      <SelectTrigger className="w-full" aria-label="Field type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {types.map((type) => (
                          <SelectItem key={type.value} value={type.value}>
                            {type.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <div className="flex items-center gap-3">
                      <label className="flex items-center gap-2 text-xs text-muted-foreground">
                        <input
                          type="checkbox"
                          checked={field.required}
                          onChange={(event) => patchField(section.id, field.id, { required: event.target.checked })}
                        />
                        Required
                      </label>
                      <button
                        type="button"
                        className="text-xs text-destructive"
                        onClick={() => {
                          if (section.fields.length === 1) return;
                          patchSection(section.id, {
                            fields: section.fields.filter((item) => item.id !== field.id),
                          });
                        }}
                      >
                        Remove
                      </button>
                    </div>
                    {field.type === "select" ? (
                      <Input
                        className="sm:col-span-3"
                        placeholder="Choices, separated by commas"
                        value={(field.options || []).join(", ")}
                        onChange={(event) =>
                          patchField(section.id, field.id, {
                            options: event.target.value.split(",").map((item) => item.trim()),
                          })
                        }
                      />
                    ) : null}
                  </div>
                ))}
              </div>
              <Button
                type="button"
                variant="outline"
                className="mt-4 h-8"
                onClick={() =>
                  patchSection(section.id, {
                    fields: [
                      ...section.fields,
                      { id: uid("fld"), label: "New field", type: "text", required: true },
                    ],
                  })
                }
              >
                Add field
              </Button>
            </section>
          ))}
          <Button
            type="button"
            variant="outline"
            className="h-10"
            onClick={() =>
              setForm({
                ...form,
                sections: [
                  ...form.sections,
                  {
                    id: uid("sec"),
                    title: "New section",
                    description: "",
                    roleId: roles[0].id,
                    filledBy: roles[0].name,
                    fields: [{ id: uid("fld"), label: "Full name", type: "text", required: true }],
                  },
                ],
              })
            }
          >
            Add a person&apos;s section
          </Button>
        </div>

        <aside className="rounded-xl border border-border bg-card p-5 lg:sticky lg:top-6">
          <h2 className="text-base">Signatures</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Only someone who holds the role can sign. The file seals itself after the last signature.
          </p>
          <ol className="mt-5 space-y-3">
            {form.approvers.map((step, index) => (
              <li key={step.id} className="grid grid-cols-[auto_1fr] items-center gap-2">
                <span className="w-5 text-center text-xs text-muted-foreground tabular-nums">{index + 1}</span>
                <Select
                  value={step.roleId}
                  onValueChange={(value) =>
                    setForm({
                      ...form,
                      approvers: form.approvers.map((item) =>
                        item.id === step.id ? { ...item, roleId: value } : item,
                      ),
                    })
                  }
                >
                  <SelectTrigger className="w-full" aria-label={`Role for signature ${index + 1}`}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {roles.map((role) => (
                      <SelectItem key={role.id} value={role.id}>
                        {role.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-xs text-muted-foreground">
            <Link href="/people" className="underline">
              Edit who holds these roles
            </Link>
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              type="button"
              variant="secondary"
              className="h-8"
              onClick={() =>
                setForm({
                  ...form,
                  approvers: [...form.approvers, { id: uid("step"), roleId: roles[0].id }],
                })
              }
            >
              Add approver
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="h-8 text-muted-foreground"
              onClick={() => {
                if (form.approvers.length === 1) return;
                setForm({ ...form, approvers: form.approvers.slice(0, -1) });
              }}
            >
              Remove last
            </Button>
          </div>
        </aside>
      </div>
    </div>
  );
}
