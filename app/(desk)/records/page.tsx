import Link from "next/link";
import { redirect } from "next/navigation";
import { readDb } from "@/lib/db";
import { formatDay } from "@/lib/format";
import { formFields, valueFor } from "@/lib/queries";
import { getSession } from "@/lib/session";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const metadata = { title: "Records" };

export default async function RecordsPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  const db = await readDb();
  const forms = db.forms.filter((form) => form.orgId === session.org.id);

  return (
    <div className="w-full min-w-0">
      <h1 className="text-4xl">Records</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
        A sealed case becomes a row. Nothing here is shared until an agreement names the fields.
      </p>
      {forms.length === 0 ? (
        <p className="mt-8 text-sm text-muted-foreground">Design a form first. Rows appear after a case is sealed.</p>
      ) : (
        <Tabs defaultValue={forms[0].id} className="mt-8 w-full min-w-0">
          <TabsList className="max-w-full overflow-x-auto">
            {forms.map((form) => (
              <TabsTrigger key={form.id} value={form.id}>
                {form.title}
              </TabsTrigger>
            ))}
          </TabsList>
          {forms.map((form) => {
            const fields = formFields(form);
            const labelCount = new Map<string, number>();
            for (const field of fields) {
              labelCount.set(field.label, (labelCount.get(field.label) ?? 0) + 1);
            }
            const rows = db.cases.filter(
              (file) => file.formId === form.id && file.orgId === session.org.id && file.status === "sealed",
            );
            return (
              <TabsContent key={form.id} value={form.id} className="mt-4 min-w-0">
                {rows.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No sealed rows for this form yet.</p>
                ) : (
                  <div className="w-full min-w-0 overflow-x-auto rounded-xl bg-card ring-1 ring-foreground/10">
                    <table className="w-full min-w-[720px] text-left text-sm">
                      <thead className="text-xs text-muted-foreground">
                        <tr>
                          <th className="px-4 py-3 font-medium">Case</th>
                          <th className="px-4 py-3 font-medium">Sealed</th>
                          <th className="px-4 py-3 font-medium">Code</th>
                          {fields.map((field) => (
                            <th key={field.id} className="px-4 py-3 font-medium whitespace-nowrap">
                              {(labelCount.get(field.label) ?? 0) > 1
                                ? `${field.sectionTitle} · ${field.label}`
                                : field.label}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((file) => (
                          <tr key={file.id} className="border-t border-border">
                            <td className="px-4 py-3 whitespace-nowrap">
                              <Link href={`/cases/${file.id}`} className="underline">
                                {file.title}
                              </Link>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              {file.seal ? formatDay(file.seal.sealedAt) : "—"}
                            </td>
                            <td className="px-4 py-3 font-mono text-xs whitespace-nowrap">
                              {file.seal ? (
                                <Link href={`/verify/${file.seal.code}`}>{file.seal.code}</Link>
                              ) : (
                                "—"
                              )}
                            </td>
                            {fields.map((field) => (
                              <td key={field.id} className="px-4 py-3 whitespace-nowrap">
                                {valueFor(file, field.id) || "—"}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </TabsContent>
            );
          })}
        </Tabs>
      )}
    </div>
  );
}
