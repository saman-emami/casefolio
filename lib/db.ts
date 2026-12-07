import { hashPassword } from "better-auth/crypto";
import { and, asc, eq, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { hashCase, newId, sealCode } from "./crypto";
import * as schema from "./schema";
import type {
  CaseStatus,
  DB,
  DatasetShare,
  FieldType,
  Section,
  ShareDirection,
} from "./types";

type Database = ReturnType<typeof drizzle<typeof schema>>;
type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

const globalForDb = globalThis as unknown as { sql?: postgres.Sql };

export function getDb() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set. Copy .env.example to .env.");
  if (!globalForDb.sql) globalForDb.sql = postgres(url, { max: 10, prepare: false });
  return drizzle(globalForDb.sql, { schema });
}

function iso(value: Date) {
  return value.toISOString();
}

export async function readDb(): Promise<DB> {
  const database = getDb();
  const [
    userRows,
    orgRows,
    membershipRows,
    roleRows,
    assignmentRows,
    formRows,
    sectionRows,
    fieldRows,
    approverRows,
    caseRows,
    responseRows,
    approvalRows,
    auditRows,
    sealRows,
    agreementRows,
    datasetRows,
    datasetFieldRows,
    inviteRows,
    accessRows,
  ] = await Promise.all([
    database.select().from(schema.user),
    database.select().from(schema.organization),
    database.select().from(schema.membership),
    database.select().from(schema.officeRole),
    database.select().from(schema.roleAssignment),
    database.select().from(schema.form),
    database.select().from(schema.formSection).orderBy(asc(schema.formSection.position)),
    database.select().from(schema.formField).orderBy(asc(schema.formField.position)),
    database.select().from(schema.formApprover).orderBy(asc(schema.formApprover.position)),
    database.select().from(schema.caseFile),
    database.select().from(schema.caseResponse),
    database.select().from(schema.caseApproval),
    database.select().from(schema.caseAudit).orderBy(asc(schema.caseAudit.at)),
    database.select().from(schema.seal),
    database.select().from(schema.agreement),
    database.select().from(schema.agreementDataset),
    database.select().from(schema.agreementField),
    database.select().from(schema.invite),
    database.select().from(schema.accessEvent).orderBy(asc(schema.accessEvent.at)),
  ]);

  const membershipByUser = new Map(membershipRows.map((row) => [row.userId, row]));
  const roleName = new Map(roleRows.map((row) => [row.id, row.name]));

  const db: DB = {
    users: userRows.flatMap((row) => {
      const membership = membershipByUser.get(row.id);
      if (!membership) return [];
      return [
        {
          id: row.id,
          name: row.name,
          email: row.email,
          passwordHash: "",
          nationalId: row.nationalId,
          phone: row.phone,
          orgId: membership.organizationId,
          role: membership.access,
          title: row.title,
        },
      ];
    }),
    orgs: orgRows.map((row) => ({
      id: row.id,
      name: row.name,
      sector: row.sector,
      city: row.city,
    })),
    roles: roleRows.map((row) => ({
      id: row.id,
      orgId: row.organizationId,
      name: row.name,
      description: row.description,
    })),
    assignments: assignmentRows.map((row) => ({ userId: row.userId, roleId: row.roleId })),
    forms: formRows.map((row) => ({
      id: row.id,
      orgId: row.organizationId,
      title: row.title,
      description: row.description,
      status: row.status,
      createdAt: iso(row.createdAt),
      updatedAt: iso(row.updatedAt),
      sections: sectionRows
        .filter((section) => section.formId === row.id)
        .map((section) => ({
          id: section.id,
          title: section.title,
          description: section.description,
          roleId: section.roleId,
          filledBy: roleName.get(section.roleId) ?? "Unknown role",
          fields: fieldRows
            .filter((field) => field.sectionId === section.id)
            .map((field) => ({
              id: field.id,
              label: field.label,
              type: field.type as FieldType,
              required: field.required,
              placeholder: field.placeholder ?? undefined,
              options: field.options ?? undefined,
            })),
        })),
      approvers: approverRows
        .filter((step) => step.formId === row.id)
        .map((step, index) => ({
          id: step.id,
          roleId: step.roleId,
          role: roleName.get(step.roleId) ?? "Unknown role",
          order: index + 1,
        })),
    })),
    cases: caseRows.map((row) => {
      const stamp = sealRows.find((item) => item.caseId === row.id);
      return {
        id: row.id,
        orgId: row.organizationId,
        formId: row.formId,
        title: row.title,
        status: row.status,
        responses: responseRows
          .filter((response) => response.caseId === row.id)
          .map((response) => ({
            sectionId: response.sectionId,
            userId: response.userId,
            values: response.values,
            completedAt: iso(response.completedAt),
          })),
        approvals: approvalRows
          .filter((approval) => approval.caseId === row.id)
          .map((approval) => ({
            stepId: approval.stepId,
            userId: approval.userId,
            decision: approval.decision,
            comment: approval.comment,
            signedAt: iso(approval.signedAt),
          })),
        audit: auditRows
          .filter((event) => event.caseId === row.id)
          .map((event) => ({
            id: event.id,
            at: iso(event.at),
            actorId: event.actorId,
            action: event.action,
            detail: event.detail,
          })),
        createdBy: row.createdBy,
        createdAt: iso(row.createdAt),
        updatedAt: iso(row.updatedAt),
        seal: stamp
          ? {
              code: stamp.code,
              hash: stamp.hash,
              sealedAt: iso(stamp.sealedAt),
              sealedBy: stamp.sealedBy,
            }
          : undefined,
      };
    }),
    agreements: agreementRows.map((row) => ({
      id: row.id,
      proposerOrgId: row.proposerOrgId,
      partnerOrgId: row.partnerOrgId,
      status: row.status,
      direction: row.direction,
      datasets: datasetRows
        .filter((dataset) => dataset.agreementId === row.id)
        .map((dataset) => ({
          orgId: dataset.organizationId,
          formId: dataset.formId,
          fieldIds: datasetFieldRows
            .filter((field) => field.datasetId === dataset.id)
            .map((field) => field.fieldId),
        })),
      purpose: row.purpose,
      terms: row.terms,
      createdBy: row.createdBy,
      createdAt: iso(row.createdAt),
      decidedAt: row.decidedAt ? iso(row.decidedAt) : undefined,
    })),
    invites: inviteRows.map((row) => ({
      token: row.token,
      caseId: row.caseId,
      sectionId: row.sectionId,
      createdBy: row.createdBy,
      createdAt: iso(row.createdAt),
    })),
    accessLog: accessRows.map((row) => ({
      id: row.id,
      at: iso(row.at),
      actorId: row.actorId,
      agreementId: row.agreementId,
      detail: row.detail,
    })),
  };
  return db;
}

async function audit(
  tx: Transaction,
  caseId: string,
  at: Date,
  actorId: string,
  action: string,
  detail: string,
) {
  await tx.insert(schema.caseAudit).values({
    id: newId("aud"),
    caseId,
    at,
    actorId,
    action,
    detail,
  });
}

export async function createOfficeForUser(input: {
  userId: string;
  orgName: string;
  sector: string;
  city: string;
  title: string;
}) {
  const now = new Date();
  const orgId = newId("org");
  const roleId = newId("role");
  await getDb().transaction(async (tx) => {
    await tx.insert(schema.organization).values({
      id: orgId,
      name: input.orgName,
      sector: input.sector,
      city: input.city,
      createdAt: now,
    });
    await tx.insert(schema.membership).values({
      id: newId("mem"),
      organizationId: orgId,
      userId: input.userId,
      access: "admin",
    });
    await tx.insert(schema.officeRole).values({
      id: roleId,
      organizationId: orgId,
      name: input.title,
      description: "Created with the office.",
    });
    await tx.insert(schema.roleAssignment).values({ roleId, userId: input.userId });
  });
}

export async function addColleague(input: {
  orgId: string;
  name: string;
  email: string;
  password: string;
  title: string;
  access: "admin" | "member";
  roleIds: string[];
}): Promise<"ok" | "email" | "role"> {
  const database = getDb();
  const existing = await database
    .select({ id: schema.user.id })
    .from(schema.user)
    .where(eq(schema.user.email, input.email));
  if (existing.length) return "email";
  const roles = await database
    .select({ id: schema.officeRole.id })
    .from(schema.officeRole)
    .where(eq(schema.officeRole.organizationId, input.orgId));
  const allowed = new Set(roles.map((role) => role.id));
  if (input.roleIds.some((roleId) => !allowed.has(roleId))) return "role";
  const now = new Date();
  const userId = newId("user");
  const password = await hashPassword(input.password);
  await database.transaction(async (tx) => {
    await tx.insert(schema.user).values({
      id: userId,
      name: input.name,
      email: input.email,
      emailVerified: true,
      createdAt: now,
      updatedAt: now,
      title: input.title,
      nationalId: "",
      phone: "",
    });
    await tx.insert(schema.account).values({
      id: newId("acc"),
      accountId: userId,
      providerId: "credential",
      userId,
      password,
      createdAt: now,
      updatedAt: now,
    });
    await tx.insert(schema.membership).values({
      id: newId("mem"),
      organizationId: input.orgId,
      userId,
      access: input.access,
    });
    if (input.roleIds.length) {
      await tx.insert(schema.roleAssignment).values(
        input.roleIds.map((roleId) => ({ roleId, userId })),
      );
    }
  });
  return "ok";
}

export async function setColleague(input: {
  orgId: string;
  userId: string;
  access: "admin" | "member";
  roleIds: string[];
}): Promise<"ok" | "missing" | "last-admin" | "role"> {
  return getDb().transaction(async (tx) => {
    const [member] = await tx
      .select()
      .from(schema.membership)
      .where(and(eq(schema.membership.userId, input.userId), eq(schema.membership.organizationId, input.orgId)))
      .for("update");
    if (!member) return "missing";
    const admins = await tx
      .select({ userId: schema.membership.userId })
      .from(schema.membership)
      .where(and(eq(schema.membership.organizationId, input.orgId), eq(schema.membership.access, "admin")));
    if (member.access === "admin" && input.access === "member" && admins.length < 2) return "last-admin";
    const roles = await tx
      .select({ id: schema.officeRole.id })
      .from(schema.officeRole)
      .where(eq(schema.officeRole.organizationId, input.orgId));
    const allowed = new Set(roles.map((role) => role.id));
    if (input.roleIds.some((roleId) => !allowed.has(roleId))) return "role";
    await tx
      .update(schema.membership)
      .set({ access: input.access })
      .where(eq(schema.membership.id, member.id));
    if (allowed.size) {
      await tx
        .delete(schema.roleAssignment)
        .where(
          and(
            eq(schema.roleAssignment.userId, input.userId),
            inArray(schema.roleAssignment.roleId, [...allowed]),
          ),
        );
    }
    if (input.roleIds.length) {
      await tx.insert(schema.roleAssignment).values(
        input.roleIds.map((roleId) => ({ roleId, userId: input.userId })),
      );
    }
    return "ok";
  });
}

export async function createRole(input: { orgId: string; name: string; description: string }) {
  await getDb().insert(schema.officeRole).values({
    id: newId("role"),
    organizationId: input.orgId,
    name: input.name,
    description: input.description,
  });
}

export async function deleteRole(orgId: string, roleId: string): Promise<string | null> {
  const database = getDb();
  const [role] = await database
    .select()
    .from(schema.officeRole)
    .where(and(eq(schema.officeRole.id, roleId), eq(schema.officeRole.organizationId, orgId)));
  if (!role) return "That role is not in your office.";
  const used = await database
    .select({ title: schema.form.title })
    .from(schema.formSection)
    .innerJoin(schema.form, eq(schema.form.id, schema.formSection.formId))
    .where(eq(schema.formSection.roleId, roleId));
  const signing = await database
    .select({ title: schema.form.title })
    .from(schema.formApprover)
    .innerJoin(schema.form, eq(schema.form.id, schema.formApprover.formId))
    .where(eq(schema.formApprover.roleId, roleId));
  const titles = [...new Set([...used, ...signing].map((row) => row.title))];
  if (titles.length) return `${role.name} is still on ${titles.join(", ")}.`;
  await database.delete(schema.officeRole).where(eq(schema.officeRole.id, roleId));
  return null;
}

export async function insertForm(input: {
  orgId: string;
  userId: string;
  roleId: string;
}) {
  const now = new Date();
  const id = newId("form");
  await getDb().transaction(async (tx) => {
    await tx.insert(schema.form).values({
      id,
      organizationId: input.orgId,
      title: "Untitled form",
      description: "",
      status: "draft",
      createdAt: now,
      updatedAt: now,
    });
    const sectionId = newId("sec");
    await tx.insert(schema.formSection).values({
      id: sectionId,
      formId: id,
      title: "Applicant",
      description: "",
      roleId: input.roleId,
      position: 0,
    });
    await tx.insert(schema.formField).values({
      id: newId("fld"),
      sectionId,
      label: "Full name",
      type: "text",
      required: true,
      position: 0,
    });
    await tx.insert(schema.formApprover).values({
      id: newId("step"),
      formId: id,
      roleId: input.roleId,
      position: 0,
    });
  });
  return id;
}

export async function replaceForm(input: {
  id: string;
  orgId: string;
  title: string;
  description: string;
  status: "draft" | "published";
  sections: Section[];
  approvers: { id: string; roleId: string }[];
}): Promise<"ok" | "missing" | "role"> {
  return getDb().transaction(async (tx) => {
    const [current] = await tx
      .select()
      .from(schema.form)
      .where(and(eq(schema.form.id, input.id), eq(schema.form.organizationId, input.orgId)));
    if (!current) return "missing";
    const roles = await tx
      .select({ id: schema.officeRole.id })
      .from(schema.officeRole)
      .where(eq(schema.officeRole.organizationId, input.orgId));
    const allowed = new Set(roles.map((role) => role.id));
    const wanted = [...input.sections.map((section) => section.roleId), ...input.approvers.map((step) => step.roleId)];
    if (wanted.some((roleId) => !allowed.has(roleId))) return "role";
    const now = new Date();
    await tx
      .update(schema.form)
      .set({
        title: input.title,
        description: input.description,
        status: input.status,
        updatedAt: now,
      })
      .where(eq(schema.form.id, input.id));
    const existing = await tx
      .select({ id: schema.formSection.id })
      .from(schema.formSection)
      .where(eq(schema.formSection.formId, input.id));
    if (existing.length) {
      await tx.delete(schema.formField).where(
        inArray(
          schema.formField.sectionId,
          existing.map((section) => section.id),
        ),
      );
    }
    await tx.delete(schema.formSection).where(eq(schema.formSection.formId, input.id));
    await tx.delete(schema.formApprover).where(eq(schema.formApprover.formId, input.id));
    for (const [index, section] of input.sections.entries()) {
      await tx.insert(schema.formSection).values({
        id: section.id,
        formId: input.id,
        title: section.title,
        description: section.description,
        roleId: section.roleId,
        position: index,
      });
      if (section.fields.length) {
        await tx.insert(schema.formField).values(
          section.fields.map((field, fieldIndex) => ({
            id: field.id,
            sectionId: section.id,
            label: field.label,
            type: field.type,
            required: field.required,
            placeholder: field.placeholder,
            options: field.type === "select" ? field.options ?? [] : null,
            position: fieldIndex,
          })),
        );
      }
    }
    await tx.insert(schema.formApprover).values(
      input.approvers.map((step, index) => ({
        id: step.id,
        formId: input.id,
        roleId: step.roleId,
        position: index,
      })),
    );
    return "ok";
  });
}

export async function openCaseRecord(input: { orgId: string; userId: string; formId: string; title: string }) {
  const now = new Date();
  const id = newId("case");
  await getDb().transaction(async (tx) => {
    await tx.insert(schema.caseFile).values({
      id,
      organizationId: input.orgId,
      formId: input.formId,
      title: input.title,
      status: "open",
      createdBy: input.userId,
      createdAt: now,
      updatedAt: now,
    });
    await audit(tx, id, now, input.userId, "Opened", `Case opened from ${input.title}.`);
  });
  return id;
}

export async function saveSectionResponse(input: {
  caseId: string;
  sectionId: string;
  userId: string;
  orgId: string;
  roleIds: string[];
  token: string;
  values: Record<string, string>;
  action: string;
  detail: string;
}): Promise<"ok" | "missing" | "locked" | "forbidden"> {
  return getDb().transaction(async (tx) => {
    const [file] = await tx.select().from(schema.caseFile).where(eq(schema.caseFile.id, input.caseId)).for("update");
    if (!file) return "missing";
    if (file.status === "sealed" || file.status === "approving") return "locked";
    const [section] = await tx
      .select()
      .from(schema.formSection)
      .where(and(eq(schema.formSection.id, input.sectionId), eq(schema.formSection.formId, file.formId)));
    if (!section) return "missing";
    const sameOffice = file.organizationId === input.orgId;
    if (sameOffice) {
      if (!input.roleIds.includes(section.roleId)) return "forbidden";
    } else {
      const [link] = await tx
        .select({ token: schema.invite.token })
        .from(schema.invite)
        .where(
          and(
            eq(schema.invite.token, input.token),
            eq(schema.invite.caseId, input.caseId),
            eq(schema.invite.sectionId, input.sectionId),
          ),
        );
      if (!link) return "forbidden";
    }
    const now = new Date();
    const [existing] = await tx
      .select({ id: schema.caseResponse.id })
      .from(schema.caseResponse)
      .where(and(eq(schema.caseResponse.caseId, input.caseId), eq(schema.caseResponse.sectionId, input.sectionId)));
    if (existing) {
      await tx
        .update(schema.caseResponse)
        .set({ userId: input.userId, values: input.values, completedAt: now })
        .where(eq(schema.caseResponse.id, existing.id));
    } else {
      await tx.insert(schema.caseResponse).values({
        id: newId("rsp"),
        caseId: input.caseId,
        sectionId: input.sectionId,
        userId: input.userId,
        values: input.values,
        completedAt: now,
      });
    }
    await tx.update(schema.caseFile).set({ updatedAt: now }).where(eq(schema.caseFile.id, input.caseId));
    await audit(tx, input.caseId, now, input.userId, input.action, input.detail);
    return "ok";
  });
}

export async function requestApprovalRecord(input: {
  caseId: string;
  orgId: string;
  userId: string;
}): Promise<"ok" | "missing" | "locked" | "incomplete"> {
  return getDb().transaction(async (tx) => {
    const [file] = await tx
      .select()
      .from(schema.caseFile)
      .where(and(eq(schema.caseFile.id, input.caseId), eq(schema.caseFile.organizationId, input.orgId)))
      .for("update");
    if (!file) return "missing";
    if (file.status !== "open" && file.status !== "returned") return "locked";
    const sections = await tx
      .select({ id: schema.formSection.id })
      .from(schema.formSection)
      .where(eq(schema.formSection.formId, file.formId));
    const responses = await tx
      .select({ sectionId: schema.caseResponse.sectionId })
      .from(schema.caseResponse)
      .where(eq(schema.caseResponse.caseId, file.id));
    const done = new Set(responses.map((response) => response.sectionId));
    if (sections.some((section) => !done.has(section.id))) return "incomplete";
    const now = new Date();
    await tx.delete(schema.caseApproval).where(eq(schema.caseApproval.caseId, file.id));
    await tx
      .update(schema.caseFile)
      .set({ status: "approving", updatedAt: now })
      .where(eq(schema.caseFile.id, file.id));
    await audit(tx, file.id, now, input.userId, "Sent for approval", "Every section is complete.");
    return "ok";
  });
}

export async function signCase(input: {
  caseId: string;
  orgId: string;
  userId: string;
  roleIds: string[];
  stepId: string;
  comment: string;
}): Promise<"ok" | "missing" | "locked" | "order" | "role"> {
  return getDb().transaction(async (tx) => {
    const [file] = await tx
      .select()
      .from(schema.caseFile)
      .where(and(eq(schema.caseFile.id, input.caseId), eq(schema.caseFile.organizationId, input.orgId)))
      .for("update");
    if (!file) return "missing";
    if (file.status !== "approving") return "locked";
    const steps = await tx
      .select()
      .from(schema.formApprover)
      .where(eq(schema.formApprover.formId, file.formId))
      .orderBy(asc(schema.formApprover.position));
    const done = await tx.select().from(schema.caseApproval).where(eq(schema.caseApproval.caseId, file.id));
    const next = steps.find((step) => !done.some((approval) => approval.stepId === step.id));
    if (!next || next.id !== input.stepId) return "order";
    if (!input.roleIds.includes(next.roleId)) return "role";
    const [role] = await tx.select().from(schema.officeRole).where(eq(schema.officeRole.id, next.roleId));
    const now = new Date();
    await tx.insert(schema.caseApproval).values({
      id: newId("apr"),
      caseId: file.id,
      stepId: next.id,
      userId: input.userId,
      decision: "signed",
      comment: input.comment,
      signedAt: now,
    });
    await audit(
      tx,
      file.id,
      now,
      input.userId,
      `Signed as ${role?.name ?? "approver"}`,
      input.comment || "Signed without a note.",
    );
    const remaining = steps.filter((step) => step.id !== next.id && !done.some((approval) => approval.stepId === step.id));
    if (remaining.length === 0) {
      const responses = await tx.select().from(schema.caseResponse).where(eq(schema.caseResponse.caseId, file.id));
      const hash = hashCase({
        id: file.id,
        formId: file.formId,
        responses: responses.map((response) => ({
          sectionId: response.sectionId,
          userId: response.userId,
          completedAt: iso(response.completedAt),
          values: response.values,
        })),
        approvals: [
          ...done.map((approval) => ({
            stepId: approval.stepId,
            userId: approval.userId,
            decision: "signed" as const,
            comment: approval.comment,
            signedAt: iso(approval.signedAt),
          })),
          {
            stepId: next.id,
            userId: input.userId,
            decision: "signed" as const,
            comment: input.comment,
            signedAt: iso(now),
          },
        ],
      });
      await tx
        .update(schema.caseFile)
        .set({ status: "sealed" satisfies CaseStatus, updatedAt: now })
        .where(eq(schema.caseFile.id, file.id));
      await tx.insert(schema.seal).values({
        caseId: file.id,
        code: sealCode(hash),
        hash,
        sealedAt: now,
        sealedBy: input.userId,
      });
      await audit(tx, file.id, now, input.userId, "Sealed", "The record was sealed and given a verification code.");
    } else {
      await tx.update(schema.caseFile).set({ updatedAt: now }).where(eq(schema.caseFile.id, file.id));
    }
    return "ok";
  });
}

export async function returnCaseRecord(input: {
  caseId: string;
  orgId: string;
  userId: string;
  roleIds: string[];
  admin: boolean;
  comment: string;
}): Promise<"ok" | "missing" | "locked" | "forbidden"> {
  return getDb().transaction(async (tx) => {
    const [file] = await tx
      .select()
      .from(schema.caseFile)
      .where(and(eq(schema.caseFile.id, input.caseId), eq(schema.caseFile.organizationId, input.orgId)))
      .for("update");
    if (!file) return "missing";
    if (file.status !== "approving") return "locked";
    const steps = await tx
      .select()
      .from(schema.formApprover)
      .where(eq(schema.formApprover.formId, file.formId))
      .orderBy(asc(schema.formApprover.position));
    const done = await tx
      .select({ stepId: schema.caseApproval.stepId })
      .from(schema.caseApproval)
      .where(eq(schema.caseApproval.caseId, file.id));
    const next = steps.find((step) => !done.some((approval) => approval.stepId === step.id));
    const holds = next ? input.roleIds.includes(next.roleId) : false;
    if (!input.admin && !holds) return "forbidden";
    const now = new Date();
    await tx.delete(schema.caseApproval).where(eq(schema.caseApproval.caseId, file.id));
    await tx
      .update(schema.caseFile)
      .set({ status: "returned", updatedAt: now })
      .where(eq(schema.caseFile.id, file.id));
    await audit(tx, file.id, now, input.userId, "Returned", input.comment);
    return "ok";
  });
}

export async function createInviteRecord(input: {
  caseId: string;
  orgId: string;
  sectionId: string;
  userId: string;
}): Promise<"ok" | "missing" | "sealed"> {
  return getDb().transaction(async (tx) => {
    const [file] = await tx
      .select()
      .from(schema.caseFile)
      .where(and(eq(schema.caseFile.id, input.caseId), eq(schema.caseFile.organizationId, input.orgId)));
    if (!file) return "missing";
    if (file.status === "sealed") return "sealed";
    const [section] = await tx
      .select({ id: schema.formSection.id })
      .from(schema.formSection)
      .where(and(eq(schema.formSection.id, input.sectionId), eq(schema.formSection.formId, file.formId)));
    if (!section) return "missing";
    const [existing] = await tx
      .select({ token: schema.invite.token })
      .from(schema.invite)
      .where(and(eq(schema.invite.caseId, input.caseId), eq(schema.invite.sectionId, input.sectionId)));
    if (existing) return "ok";
    await tx.insert(schema.invite).values({
      token: newId("inv"),
      caseId: input.caseId,
      sectionId: input.sectionId,
      createdBy: input.userId,
      createdAt: new Date(),
    });
    return "ok";
  });
}

export async function proposeAgreementRecord(input: {
  orgId: string;
  userId: string;
  partnerOrgId: string;
  direction: ShareDirection;
  purpose: string;
  terms: string;
  datasets: DatasetShare[];
}) {
  const now = new Date();
  const id = newId("agr");
  await getDb().transaction(async (tx) => {
    await tx.insert(schema.agreement).values({
      id,
      proposerOrgId: input.orgId,
      partnerOrgId: input.partnerOrgId,
      status: "proposed",
      direction: input.direction,
      purpose: input.purpose,
      terms: input.terms,
      createdBy: input.userId,
      createdAt: now,
    });
    for (const dataset of input.datasets) {
      const datasetId = newId("set");
      await tx.insert(schema.agreementDataset).values({
        id: datasetId,
        agreementId: id,
        organizationId: dataset.orgId,
        formId: dataset.formId,
      });
      if (dataset.fieldIds.length) {
        await tx.insert(schema.agreementField).values(
          dataset.fieldIds.map((fieldId) => ({ datasetId, fieldId })),
        );
      }
    }
  });
}

export async function decideAgreementRecord(input: {
  id: string;
  orgId: string;
  decision: string;
}): Promise<"ok" | "bad"> {
  return getDb().transaction(async (tx) => {
    const [current] = await tx.select().from(schema.agreement).where(eq(schema.agreement.id, input.id)).for("update");
    if (!current) return "bad";
    const now = new Date();
    if (input.decision === "revoke") {
      const party = current.proposerOrgId === input.orgId || current.partnerOrgId === input.orgId;
      if (!party || current.status !== "active") return "bad";
      await tx
        .update(schema.agreement)
        .set({ status: "revoked", decidedAt: now })
        .where(eq(schema.agreement.id, current.id));
      return "ok";
    }
    if (current.partnerOrgId !== input.orgId || current.status !== "proposed") return "bad";
    if (input.decision !== "active" && input.decision !== "declined") return "bad";
    await tx
      .update(schema.agreement)
      .set({ status: input.decision, decidedAt: now })
      .where(eq(schema.agreement.id, current.id));
    return "ok";
  });
}

export async function noteAccess(input: { userId: string; orgId: string }) {
  const database = getDb();
  const now = new Date();
  const rows = await database
    .select({
      id: schema.agreement.id,
      proposerOrgId: schema.agreement.proposerOrgId,
      partnerOrgId: schema.agreement.partnerOrgId,
    })
    .from(schema.agreement)
    .where(eq(schema.agreement.status, "active"));
  const active = rows.filter(
    (agreement) => agreement.proposerOrgId === input.orgId || agreement.partnerOrgId === input.orgId,
  );
  if (!active.length) return;
  const datasets = await database
    .select()
    .from(schema.agreementDataset)
    .where(
      inArray(
        schema.agreementDataset.agreementId,
        active.map((agreement) => agreement.id),
      ),
    );
  const orgs = await database.select().from(schema.organization);
  const recent = await database
    .select()
    .from(schema.accessEvent)
    .where(eq(schema.accessEvent.actorId, input.userId));
  for (const agreement of active) {
    const shares = datasets.filter((dataset) => dataset.agreementId === agreement.id && dataset.organizationId !== input.orgId);
    if (!shares.length) continue;
    const already = recent.find(
      (event) => event.agreementId === agreement.id && now.getTime() - event.at.getTime() < 60_000,
    );
    if (already) continue;
    const partnerId = agreement.proposerOrgId === input.orgId ? agreement.partnerOrgId : agreement.proposerOrgId;
    const partner = orgs.find((org) => org.id === partnerId);
    await database.insert(schema.accessEvent).values({
      id: newId("acc"),
      at: now,
      actorId: input.userId,
      agreementId: agreement.id,
      detail: `Opened ${partner?.name ?? "a partner"} records under this agreement.`,
    });
  }
  const log = await database
    .select({ id: schema.accessEvent.id })
    .from(schema.accessEvent)
    .orderBy(asc(schema.accessEvent.at));
  if (log.length > 300) {
    await database.delete(schema.accessEvent).where(
      inArray(
        schema.accessEvent.id,
        log.slice(0, log.length - 300).map((event) => event.id),
      ),
    );
  }
}

export async function roleNameInUse(orgId: string, name: string) {
  const [row] = await getDb()
    .select({ id: schema.officeRole.id })
    .from(schema.officeRole)
    .where(and(eq(schema.officeRole.organizationId, orgId), eq(schema.officeRole.name, name)));
  return Boolean(row);
}
