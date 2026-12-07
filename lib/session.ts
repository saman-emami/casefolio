import { headers } from "next/headers";
import { eq } from "drizzle-orm";
import { auth } from "./auth";
import { getDb } from "./db";
import { membership, officeRole, organization, roleAssignment } from "./schema";
import type { Org, PublicUser } from "./types";

export type Session = {
  user: PublicUser & { roleIds: string[] };
  org: Org;
};

export async function getSession(): Promise<Session | null> {
  const result = await auth.api.getSession({ headers: await headers() });
  if (!result) return null;
  const account = result.user as typeof result.user & {
    title?: string | null;
    nationalId?: string | null;
    phone?: string | null;
  };
  const database = getDb();
  const [member] = await database
    .select()
    .from(membership)
    .where(eq(membership.userId, account.id));
  if (!member) return null;
  const [org] = await database
    .select()
    .from(organization)
    .where(eq(organization.id, member.organizationId));
  if (!org) return null;
  const assigned = await database
    .select({ roleId: roleAssignment.roleId })
    .from(roleAssignment)
    .innerJoin(officeRole, eq(officeRole.id, roleAssignment.roleId))
    .where(eq(roleAssignment.userId, account.id));
  return {
    user: {
      id: account.id,
      name: account.name,
      email: account.email,
      nationalId: account.nationalId ?? "",
      phone: account.phone ?? "",
      orgId: org.id,
      role: member.access,
      title: account.title ?? "",
      roleIds: assigned.map((row) => row.roleId),
    },
    org: { id: org.id, name: org.name, sector: org.sector, city: org.city },
  };
}

export function holdsRole(session: Session, roleId: string) {
  return session.user.roleIds.includes(roleId);
}

export function safeNext(value: FormDataEntryValue | null) {
  const next = String(value || "");
  if (!next.startsWith("/") || next.startsWith("//")) return "/dashboard";
  return next;
}
