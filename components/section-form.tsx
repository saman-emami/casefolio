import { saveSection } from "@/lib/actions";
import type { Field, Section } from "@/lib/types";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { SubmitButton } from "./submit-button";

function inputType(type: Field["type"]) {
  if (type === "email") return "email";
  if (type === "phone") return "tel";
  if (type === "number") return "number";
  if (type === "date") return "date";
  return "text";
}

export function SectionForm({
  section,
  caseId,
  token,
  values,
}: {
  section: Section;
  caseId: string;
  token?: string;
  values?: Record<string, string>;
}) {
  return (
    <form action={saveSection} className="mt-4 grid gap-4">
      <input type="hidden" name="caseId" value={caseId} />
      <input type="hidden" name="sectionId" value={section.id} />
      {token ? <input type="hidden" name="token" value={token} /> : null}
      {section.fields.map((field) => (
        <label key={field.id} className="grid gap-1.5 text-sm">
          <span>
            {field.label}
            {field.required ? null : <span className="text-muted-foreground"> · optional</span>}
          </span>
          {field.type === "textarea" ? (
            <Textarea name={`f_${field.id}`} defaultValue={values?.[field.id] ?? ""} required={field.required} />
          ) : field.type === "select" ? (
            <select
              name={`f_${field.id}`}
              defaultValue={values?.[field.id] ?? ""}
              required={field.required}
              className="h-10 rounded-lg border border-input bg-card px-2"
            >
              <option value="">Choose</option>
              {(field.options || []).filter(Boolean).map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          ) : (
            <Input
              name={`f_${field.id}`}
              type={inputType(field.type)}
              defaultValue={values?.[field.id] ?? ""}
              required={field.required}
            />
          )}
        </label>
      ))}
      <SubmitButton className="h-10 w-fit" pendingLabel="Saving…">
        Submit this section
      </SubmitButton>
    </form>
  );
}
