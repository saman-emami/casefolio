import {
  boolean,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

function at(name: string) {
  return timestamp(name, { withTimezone: true, mode: "date" }).notNull();
}

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: at("created_at"),
  updatedAt: at("updated_at"),
  title: text("title").notNull().default(""),
  nationalId: text("national_id").notNull().default(""),
  phone: text("phone").notNull().default(""),
});

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at", { withTimezone: true, mode: "date" }).notNull(),
  token: text("token").notNull().unique(),
  createdAt: at("created_at"),
  updatedAt: at("updated_at"),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
});

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true, mode: "date" }),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true, mode: "date" }),
  scope: text("scope"),
  password: text("password"),
  createdAt: at("created_at"),
  updatedAt: at("updated_at"),
});

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true, mode: "date" }).notNull(),
  createdAt: at("created_at"),
  updatedAt: at("updated_at"),
});

export const organization = pgTable("organization", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  sector: text("sector").notNull(),
  city: text("city").notNull(),
  createdAt: at("created_at"),
});

export const membership = pgTable(
  "membership",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    access: text("access").$type<"admin" | "member">().notNull(),
  },
  (table) => [uniqueIndex("membership_user").on(table.userId)],
);

export const officeRole = pgTable(
  "office_role",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
  },
  (table) => [uniqueIndex("office_role_org_name").on(table.organizationId, table.name)],
);

export const roleAssignment = pgTable(
  "role_assignment",
  {
    roleId: text("role_id")
      .notNull()
      .references(() => officeRole.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.roleId, table.userId] })],
);

export const form = pgTable("form", {
  id: text("id").primaryKey(),
  organizationId: text("organization_id")
    .notNull()
    .references(() => organization.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  status: text("status").$type<"draft" | "published">().notNull(),
  createdAt: at("created_at"),
  updatedAt: at("updated_at"),
});

export const formSection = pgTable("form_section", {
  id: text("id").primaryKey(),
  formId: text("form_id")
    .notNull()
    .references(() => form.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  roleId: text("role_id")
    .notNull()
    .references(() => officeRole.id),
  position: integer("position").notNull(),
});

export const formField = pgTable("form_field", {
  id: text("id").primaryKey(),
  sectionId: text("section_id")
    .notNull()
    .references(() => formSection.id, { onDelete: "cascade" }),
  label: text("label").notNull(),
  type: text("type").notNull(),
  required: boolean("required").notNull(),
  placeholder: text("placeholder"),
  options: jsonb("options").$type<string[] | null>(),
  position: integer("position").notNull(),
});

export const formApprover = pgTable("form_approver", {
  id: text("id").primaryKey(),
  formId: text("form_id")
    .notNull()
    .references(() => form.id, { onDelete: "cascade" }),
  roleId: text("role_id")
    .notNull()
    .references(() => officeRole.id),
  position: integer("position").notNull(),
});

export const caseFile = pgTable("case_file", {
  id: text("id").primaryKey(),
  organizationId: text("organization_id")
    .notNull()
    .references(() => organization.id, { onDelete: "cascade" }),
  formId: text("form_id")
    .notNull()
    .references(() => form.id),
  title: text("title").notNull(),
  status: text("status").$type<"open" | "approving" | "sealed" | "returned">().notNull(),
  createdBy: text("created_by")
    .notNull()
    .references(() => user.id),
  createdAt: at("created_at"),
  updatedAt: at("updated_at"),
});

export const caseResponse = pgTable(
  "case_response",
  {
    id: text("id").primaryKey(),
    caseId: text("case_id")
      .notNull()
      .references(() => caseFile.id, { onDelete: "cascade" }),
    sectionId: text("section_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id),
    values: jsonb("values").$type<Record<string, string>>().notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true, mode: "date" }).notNull(),
  },
  (table) => [uniqueIndex("case_response_section").on(table.caseId, table.sectionId)],
);

export const caseApproval = pgTable("case_approval", {
  id: text("id").primaryKey(),
  caseId: text("case_id")
    .notNull()
    .references(() => caseFile.id, { onDelete: "cascade" }),
  stepId: text("step_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id),
  decision: text("decision").$type<"signed">().notNull(),
  comment: text("comment").notNull().default(""),
  signedAt: timestamp("signed_at", { withTimezone: true, mode: "date" }).notNull(),
});

export const caseAudit = pgTable("case_audit", {
  id: text("id").primaryKey(),
  caseId: text("case_id")
    .notNull()
    .references(() => caseFile.id, { onDelete: "cascade" }),
  at: timestamp("at", { withTimezone: true, mode: "date" }).notNull(),
  actorId: text("actor_id")
    .notNull()
    .references(() => user.id),
  action: text("action").notNull(),
  detail: text("detail").notNull(),
});

export const seal = pgTable("seal", {
  caseId: text("case_id")
    .primaryKey()
    .references(() => caseFile.id, { onDelete: "cascade" }),
  code: text("code").notNull().unique(),
  hash: text("hash").notNull(),
  sealedAt: timestamp("sealed_at", { withTimezone: true, mode: "date" }).notNull(),
  sealedBy: text("sealed_by")
    .notNull()
    .references(() => user.id),
});

export const agreement = pgTable("agreement", {
  id: text("id").primaryKey(),
  proposerOrgId: text("proposer_org_id")
    .notNull()
    .references(() => organization.id),
  partnerOrgId: text("partner_org_id")
    .notNull()
    .references(() => organization.id),
  status: text("status").$type<"proposed" | "active" | "declined" | "revoked">().notNull(),
  direction: text("direction").$type<"mutual" | "proposer_shares" | "partner_shares">().notNull(),
  purpose: text("purpose").notNull(),
  terms: text("terms").notNull(),
  createdBy: text("created_by")
    .notNull()
    .references(() => user.id),
  createdAt: at("created_at"),
  decidedAt: timestamp("decided_at", { withTimezone: true, mode: "date" }),
});

export const agreementDataset = pgTable("agreement_dataset", {
  id: text("id").primaryKey(),
  agreementId: text("agreement_id")
    .notNull()
    .references(() => agreement.id, { onDelete: "cascade" }),
  organizationId: text("organization_id")
    .notNull()
    .references(() => organization.id),
  formId: text("form_id")
    .notNull()
    .references(() => form.id),
});

export const agreementField = pgTable(
  "agreement_field",
  {
    datasetId: text("dataset_id")
      .notNull()
      .references(() => agreementDataset.id, { onDelete: "cascade" }),
    fieldId: text("field_id").notNull(),
  },
  (table) => [primaryKey({ columns: [table.datasetId, table.fieldId] })],
);

export const invite = pgTable(
  "invite",
  {
    token: text("token").primaryKey(),
    caseId: text("case_id")
      .notNull()
      .references(() => caseFile.id, { onDelete: "cascade" }),
    sectionId: text("section_id").notNull(),
    createdBy: text("created_by")
      .notNull()
      .references(() => user.id),
    createdAt: at("created_at"),
  },
  (table) => [uniqueIndex("invite_case_section").on(table.caseId, table.sectionId)],
);

export const accessEvent = pgTable("access_event", {
  id: text("id").primaryKey(),
  at: timestamp("at", { withTimezone: true, mode: "date" }).notNull(),
  actorId: text("actor_id")
    .notNull()
    .references(() => user.id),
  agreementId: text("agreement_id")
    .notNull()
    .references(() => agreement.id, { onDelete: "cascade" }),
  detail: text("detail").notNull(),
});
