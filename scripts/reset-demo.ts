import { config } from "dotenv";
import { execSync } from "node:child_process";
import { hashPassword } from "better-auth/crypto";
import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { getDb } from "../lib/db";
import { buildSeed } from "../lib/seed";
import * as schema from "../lib/schema";

config({ path: ".env" });

function startDatabase() {
  execSync("docker compose up -d --wait", { stdio: "inherit" });
}

function date(value: string) {
  return new Date(value);
}

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set. Copy .env.example to .env.");
  const host = new URL(url).hostname;
  if (host === "localhost" || host === "127.0.0.1") startDatabase();

  const database = getDb();
  await migrate(database, { migrationsFolder: "./drizzle" });
  await database.execute(sql`
    TRUNCATE TABLE
      access_event,
      agreement_field,
      agreement_dataset,
      agreement,
      invite,
      seal,
      case_audit,
      case_approval,
      case_response,
      case_file,
      form_field,
      form_approver,
      form_section,
      form,
      role_assignment,
      office_role,
      membership,
      organization,
      session,
      account,
      verification,
      "user"
    RESTART IDENTITY CASCADE
  `);

  const seed = buildSeed();
  const now = new Date();
  const password = await hashPassword("demo");

  await database.transaction(async (tx) => {
    await tx.insert(schema.organization).values(
      seed.orgs.map((org) => ({
        id: org.id,
        name: org.name,
        sector: org.sector,
        city: org.city,
        createdAt: now,
      })),
    );
    await tx.insert(schema.user).values(
      seed.users.map((person) => ({
        id: person.id,
        name: person.name,
        email: person.email,
        emailVerified: true,
        createdAt: now,
        updatedAt: now,
        title: person.title,
        nationalId: person.nationalId,
        phone: person.phone,
      })),
    );
    await tx.insert(schema.account).values(
      seed.users.map((person) => ({
        id: `acc_${person.id}`,
        accountId: person.id,
        providerId: "credential",
        userId: person.id,
        password,
        createdAt: now,
        updatedAt: now,
      })),
    );
    await tx.insert(schema.membership).values(
      seed.users.map((person) => ({
        id: `mem_${person.id}`,
        organizationId: person.orgId,
        userId: person.id,
        access: person.role,
      })),
    );
    await tx.insert(schema.officeRole).values(
      seed.roles.map((role) => ({
        id: role.id,
        organizationId: role.orgId,
        name: role.name,
        description: role.description,
      })),
    );
    await tx.insert(schema.roleAssignment).values(seed.assignments);
    await tx.insert(schema.form).values(
      seed.forms.map((form) => ({
        id: form.id,
        organizationId: form.orgId,
        title: form.title,
        description: form.description,
        status: form.status,
        createdAt: date(form.createdAt),
        updatedAt: date(form.updatedAt),
      })),
    );
    await tx.insert(schema.formSection).values(
      seed.forms.flatMap((form) =>
        form.sections.map((section, index) => ({
          id: section.id,
          formId: form.id,
          title: section.title,
          description: section.description,
          roleId: section.roleId,
          position: index,
        })),
      ),
    );
    await tx.insert(schema.formField).values(
      seed.forms.flatMap((form) =>
        form.sections.flatMap((section) =>
          section.fields.map((field, index) => ({
            id: field.id,
            sectionId: section.id,
            label: field.label,
            type: field.type,
            required: field.required,
            placeholder: field.placeholder,
            options: field.options ?? null,
            position: index,
          })),
        ),
      ),
    );
    await tx.insert(schema.formApprover).values(
      seed.forms.flatMap((form) =>
        form.approvers.map((step) => ({
          id: step.id,
          formId: form.id,
          roleId: step.roleId,
          position: step.order - 1,
        })),
      ),
    );
    await tx.insert(schema.caseFile).values(
      seed.cases.map((file) => ({
        id: file.id,
        organizationId: file.orgId,
        formId: file.formId,
        title: file.title,
        status: file.status,
        createdBy: file.createdBy,
        createdAt: date(file.createdAt),
        updatedAt: date(file.updatedAt),
      })),
    );
    const responses = seed.cases.flatMap((file) =>
      file.responses.map((response) => ({
        id: `${file.id}_${response.sectionId}`,
        caseId: file.id,
        sectionId: response.sectionId,
        userId: response.userId,
        values: response.values,
        completedAt: date(response.completedAt),
      })),
    );
    if (responses.length) await tx.insert(schema.caseResponse).values(responses);
    const approvals = seed.cases.flatMap((file) =>
      file.approvals.map((approval) => ({
        id: `${file.id}_${approval.stepId}`,
        caseId: file.id,
        stepId: approval.stepId,
        userId: approval.userId,
        decision: approval.decision,
        comment: approval.comment,
        signedAt: date(approval.signedAt),
      })),
    );
    if (approvals.length) await tx.insert(schema.caseApproval).values(approvals);
    const events = seed.cases.flatMap((file) =>
      file.audit.map((event) => ({
        id: event.id,
        caseId: file.id,
        at: date(event.at),
        actorId: event.actorId,
        action: event.action,
        detail: event.detail,
      })),
    );
    if (events.length) await tx.insert(schema.caseAudit).values(events);
    const seals = seed.cases.flatMap((file) =>
      file.seal
        ? [
            {
              caseId: file.id,
              code: file.seal.code,
              hash: file.seal.hash,
              sealedAt: date(file.seal.sealedAt),
              sealedBy: file.seal.sealedBy,
            },
          ]
        : [],
    );
    if (seals.length) await tx.insert(schema.seal).values(seals);
    await tx.insert(schema.agreement).values(
      seed.agreements.map((item) => ({
        id: item.id,
        proposerOrgId: item.proposerOrgId,
        partnerOrgId: item.partnerOrgId,
        status: item.status,
        direction: item.direction,
        purpose: item.purpose,
        terms: item.terms,
        createdBy: item.createdBy,
        createdAt: date(item.createdAt),
        decidedAt: item.decidedAt ? date(item.decidedAt) : null,
      })),
    );
    for (const item of seed.agreements) {
      for (const [index, dataset] of item.datasets.entries()) {
        const datasetId = `${item.id}_${index}`;
        await tx.insert(schema.agreementDataset).values({
          id: datasetId,
          agreementId: item.id,
          organizationId: dataset.orgId,
          formId: dataset.formId,
        });
        if (dataset.fieldIds.length) {
          await tx.insert(schema.agreementField).values(
            dataset.fieldIds.map((fieldId) => ({ datasetId, fieldId })),
          );
        }
      }
    }
    if (seed.invites.length) {
      await tx.insert(schema.invite).values(
        seed.invites.map((invite) => ({
          token: invite.token,
          caseId: invite.caseId,
          sectionId: invite.sectionId,
          createdBy: invite.createdBy,
          createdAt: date(invite.createdAt),
        })),
      );
    }
  });

  console.log("Demo data restored.");
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
