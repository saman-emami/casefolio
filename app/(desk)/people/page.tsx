import { redirect } from "next/navigation";
import { addPerson, addRole, removeRole, savePerson } from "@/lib/actions";
import { ErrorNote } from "@/components/error-note";
import { SubmitButton } from "@/components/submit-button";
import { Input } from "@/components/ui/input";
import { readDb } from "@/lib/db";
import { roleHolders, roleUsage } from "@/lib/queries";
import { getSession } from "@/lib/session";

export const metadata = { title: "People" };

const selectClass = "h-10 rounded-lg border border-input bg-card px-2 text-sm";

export default async function PeoplePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");
  const { error } = await searchParams;
  const db = await readDb();
  const people = db.users
    .filter((person) => person.orgId === session.org.id)
    .sort((a, b) => a.name.localeCompare(b.name));
  const roles = db.roles
    .filter((role) => role.orgId === session.org.id)
    .sort((a, b) => a.name.localeCompare(b.name));
  const admin = session.user.role === "admin";
  const adminCount = people.filter((person) => person.role === "admin").length;
  const mine = roles.filter((role) => session.user.roleIds.includes(role.id));

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-4xl">People</h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
        An administrator runs the office: forms, agreements, and who holds each role. A role is separate.
        Only the people who hold it can fill that part of a case or sign that step.
      </p>
      <p className="mt-3 text-sm">
        {admin ? "You are an administrator." : "You are a member."}{" "}
        {mine.length
          ? `You hold ${mine.map((role) => role.name).join(", ")}.`
          : "You do not hold a role, so you cannot fill a part or sign."}
      </p>
      <div className="mt-6">
        <ErrorNote message={error} />
      </div>

      <h2 className="mt-10 text-2xl">Office</h2>
      <ul className="mt-2 divide-y divide-border">
        {people.map((person) => {
          const held = new Set(
            db.assignments.filter((item) => item.userId === person.id).map((item) => item.roleId),
          );
          const heldNames = roles.filter((role) => held.has(role.id)).map((role) => role.name);
          const onlyAdmin = person.role === "admin" && adminCount < 2;
          return (
            <li key={person.id} className="py-5">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <div>
                  <p className="text-lg">
                    {person.name}
                    {person.id === session.user.id ? <span className="text-muted-foreground"> · You</span> : null}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {person.title} · <span className="font-mono">{person.email}</span>
                  </p>
                </div>
                <p className="text-sm">{person.role === "admin" ? "Administrator" : "Member"}</p>
              </div>
              {admin ? (
                <form action={savePerson} className="mt-4 grid gap-4">
                  <input type="hidden" name="userId" value={person.id} />
                  <label className="grid max-w-xs gap-1.5 text-sm">
                    Access
                    <select name="access" defaultValue={person.role} className={selectClass}>
                      <option value="member" disabled={onlyAdmin}>
                        Member
                      </option>
                      <option value="admin">Administrator</option>
                    </select>
                  </label>
                  {onlyAdmin ? (
                    <p className="text-xs text-muted-foreground">This is the only administrator. Give someone else the job before changing it.</p>
                  ) : null}
                  <fieldset>
                    <legend className="text-sm">Roles</legend>
                    {roles.length ? (
                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2">
                        {roles.map((role) => (
                          <label key={role.id} className="flex items-center gap-2 text-sm">
                            <input
                              type="checkbox"
                              name="roleId"
                              value={role.id}
                              defaultChecked={held.has(role.id)}
                            />
                            {role.name}
                          </label>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-2 text-sm text-muted-foreground">Add a role below before assigning one.</p>
                    )}
                  </fieldset>
                  <SubmitButton variant="outline" className="h-9 w-fit" pendingLabel="Saving…">
                    Save {person.name.split(" ")[0]}
                  </SubmitButton>
                </form>
              ) : (
                <p className="mt-2 text-sm text-muted-foreground">
                  {heldNames.length ? heldNames.join(", ") : "No role assigned."}
                </p>
              )}
            </li>
          );
        })}
      </ul>

      {admin ? (
        <form action={addPerson} className="mt-2 grid gap-3 border-t border-border pt-6">
          <h2 className="text-2xl">Add a person</h2>
          <p className="max-w-xl text-sm text-muted-foreground">
            They sign in with this email and password. Nothing is emailed.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1.5 text-sm">
              Name
              <Input name="name" required />
            </label>
            <label className="grid gap-1.5 text-sm">
              Job title
              <Input name="title" required />
            </label>
            <label className="grid gap-1.5 text-sm">
              Email
              <Input name="email" type="email" autoComplete="off" required />
            </label>
            <label className="grid gap-1.5 text-sm">
              Password
              <Input name="password" type="password" autoComplete="new-password" required minLength={6} />
            </label>
          </div>
          <label className="grid max-w-xs gap-1.5 text-sm">
            Access
            <select name="access" defaultValue="member" className={selectClass}>
              <option value="member">Member</option>
              <option value="admin">Administrator</option>
            </select>
          </label>
          {roles.length ? (
            <fieldset>
              <legend className="text-sm">Roles</legend>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2">
                {roles.map((role) => (
                  <label key={role.id} className="flex items-center gap-2 text-sm">
                    <input type="checkbox" name="roleId" value={role.id} />
                    {role.name}
                  </label>
                ))}
              </div>
            </fieldset>
          ) : null}
          <SubmitButton className="h-10 w-fit" pendingLabel="Adding…">
            Add to the office
          </SubmitButton>
        </form>
      ) : null}

      <h2 className="mt-12 text-2xl">Roles</h2>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
        Put a role on a form, then give it to the people who should do that job. Someone without the role
        sees the answers and cannot change them.
      </p>
      <ul className="mt-4 divide-y divide-border">
        {roles.map((role) => {
          const holders = roleHolders(db, role.id);
          const usage = roleUsage(db, role.id);
          return (
            <li key={role.id} className="py-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium">{role.name}</p>
                  {role.description ? (
                    <p className="mt-1 text-sm text-muted-foreground">{role.description}</p>
                  ) : null}
                </div>
                {admin && usage.length === 0 ? (
                  <form action={removeRole}>
                    <input type="hidden" name="roleId" value={role.id} />
                    <SubmitButton variant="ghost" className="h-8 text-destructive" pendingLabel="Removing…">
                      Remove
                    </SubmitButton>
                  </form>
                ) : null}
              </div>
              <p className="mt-2 text-sm">
                {holders.length ? holders.map((person) => person.name).join(", ") : "Nobody holds this yet."}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {usage.length ? usage.join(" · ") : "Not used on a form yet."}
              </p>
            </li>
          );
        })}
        {roles.length === 0 ? (
          <li className="py-6 text-sm text-muted-foreground">This office has no roles yet.</li>
        ) : null}
      </ul>
      {admin ? (
        <form action={addRole} className="mt-2 grid gap-3 border-t border-border pt-6">
          <h2 className="text-2xl">New role</h2>
          <label className="grid gap-1.5 text-sm">
            Name
            <Input name="name" placeholder="Credit committee" required />
          </label>
          <label className="grid gap-1.5 text-sm">
            What this role does
            <Input name="description" placeholder="Signs a loan after the loan officer" />
          </label>
          <SubmitButton variant="outline" className="h-10 w-fit" pendingLabel="Adding…">
            Add role
          </SubmitButton>
        </form>
      ) : null}
    </div>
  );
}
