import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { FormBuilder } from "@/components/form-builder";
import { readDb } from "@/lib/db";
import { roleHolders } from "@/lib/queries";
import { getSession } from "@/lib/session";

export const metadata = { title: "Form" };

export default async function FormPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) redirect("/login");
  const { id } = await params;
  const db = await readDb();
  const form = db.forms.find((item) => item.id === id && item.orgId === session.org.id);
  if (!form) notFound();
  const roles = db.roles
    .filter((role) => role.orgId === session.org.id)
    .map((role) => ({
      id: role.id,
      name: role.name,
      holders: roleHolders(db, role.id)
        .map((person) => person.name)
        .join(", "),
    }));
  if (session.user.role !== "admin") {
    return (
      <div className="mx-auto max-w-3xl">
        <h1 className="text-4xl">{form.title}</h1>
        <p className="mt-3 text-sm text-muted-foreground">{form.description}</p>
        <ol className="mt-8 space-y-4">
          {form.sections.map((section, index) => {
            const holders = roleHolders(db, section.roleId);
            return (
              <li key={section.id}>
                <p className="text-xs text-muted-foreground">Part {index + 1}</p>
                <p className="text-2xl">{section.title}</p>
                <p className="text-sm text-muted-foreground">
                  Filled by {section.filledBy}
                  {holders.length ? ` · ${holders.map((person) => person.name).join(", ")}` : " · nobody assigned"}
                </p>
              </li>
            );
          })}
        </ol>
      </div>
    );
  }
  if (roles.length === 0) {
    return (
      <div className="mx-auto max-w-3xl">
        <h1 className="text-4xl">{form.title}</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Add a role on <Link href="/people" className="underline">People</Link> before editing this form.
        </p>
      </div>
    );
  }
  return (
    <FormBuilder
      roles={roles}
      initial={{
        id: form.id,
        title: form.title,
        description: form.description,
        status: form.status,
        sections: form.sections,
        approvers: [...form.approvers]
          .sort((a, b) => a.order - b.order)
          .map((step) => ({ id: step.id, roleId: step.roleId })),
      }}
    />
  );
}
