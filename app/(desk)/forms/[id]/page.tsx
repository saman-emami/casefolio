import { notFound, redirect } from "next/navigation";
import { FormBuilder } from "@/components/form-builder";
import { readDb } from "@/lib/db";
import { getSession } from "@/lib/session";

export const metadata = { title: "Form" };

export default async function FormPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) redirect("/login");
  const { id } = await params;
  const form = readDb().forms.find((item) => item.id === id && item.orgId === session.org.id);
  if (!form) notFound();
  if (session.user.role !== "admin") {
    return (
      <div className="mx-auto max-w-3xl">
        <p className="text-xs tracking-[0.16em] text-muted-foreground uppercase">Form</p>
        <h1 className="mt-2 font-serif text-4xl">{form.title}</h1>
        <p className="mt-3 text-sm text-muted-foreground">{form.description}</p>
        <ol className="mt-8 space-y-4">
          {form.sections.map((section, index) => (
            <li key={section.id}>
              <p className="font-mono text-[11px] text-[#8c2f2a]">Part {index + 1}</p>
              <p className="font-serif text-2xl">{section.title}</p>
              <p className="text-sm text-muted-foreground">Filled by {section.filledBy}</p>
            </li>
          ))}
        </ol>
      </div>
    );
  }
  return (
    <FormBuilder
      initial={{
        id: form.id,
        title: form.title,
        description: form.description,
        status: form.status,
        sections: form.sections,
        approvers: [...form.approvers]
          .sort((a, b) => a.order - b.order)
          .map((step) => ({ id: step.id, role: step.role })),
      }}
    />
  );
}
