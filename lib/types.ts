export type FieldType =
  | "text"
  | "textarea"
  | "email"
  | "phone"
  | "number"
  | "date"
  | "select";

export type Field = {
  id: string;
  label: string;
  type: FieldType;
  required: boolean;
  placeholder?: string;
  options?: string[];
};

export type OfficeRole = {
  id: string;
  orgId: string;
  name: string;
  description: string;
};

export type RoleAssignment = {
  userId: string;
  roleId: string;
};

export type Section = {
  id: string;
  title: string;
  description: string;
  roleId: string;
  filledBy: string;
  fields: Field[];
};

export type ApproverStep = {
  id: string;
  roleId: string;
  role: string;
  order: number;
};

export type FormTemplate = {
  id: string;
  orgId: string;
  title: string;
  description: string;
  status: "draft" | "published";
  sections: Section[];
  approvers: ApproverStep[];
  createdAt: string;
  updatedAt: string;
};

export type User = {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  nationalId: string;
  phone: string;
  orgId: string;
  role: "admin" | "member";
  title: string;
};

export type PublicUser = Omit<User, "passwordHash">;

export type Org = {
  id: string;
  name: string;
  sector: string;
  city: string;
};

export type SectionResponse = {
  sectionId: string;
  userId: string;
  values: Record<string, string>;
  completedAt: string;
};

export type Approval = {
  stepId: string;
  userId: string;
  decision: "signed";
  comment: string;
  signedAt: string;
};

export type AuditEvent = {
  id: string;
  at: string;
  actorId: string;
  action: string;
  detail: string;
};

export type Seal = {
  code: string;
  hash: string;
  sealedAt: string;
  sealedBy: string;
};

export type CaseStatus = "open" | "approving" | "sealed" | "returned";

export type CaseFile = {
  id: string;
  orgId: string;
  formId: string;
  title: string;
  status: CaseStatus;
  responses: SectionResponse[];
  approvals: Approval[];
  audit: AuditEvent[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  seal?: Seal;
};

export type ShareDirection = "mutual" | "proposer_shares" | "partner_shares";

export type DatasetShare = {
  orgId: string;
  formId: string;
  fieldIds: string[];
};

export type Agreement = {
  id: string;
  proposerOrgId: string;
  partnerOrgId: string;
  status: "proposed" | "active" | "declined" | "revoked";
  direction: ShareDirection;
  datasets: DatasetShare[];
  purpose: string;
  terms: string;
  createdBy: string;
  createdAt: string;
  decidedAt?: string;
};

export type Invite = {
  token: string;
  caseId: string;
  sectionId: string;
  createdBy: string;
  createdAt: string;
};

export type AccessEvent = {
  id: string;
  at: string;
  actorId: string;
  agreementId: string;
  detail: string;
};

export type DB = {
  users: User[];
  orgs: Org[];
  roles: OfficeRole[];
  assignments: RoleAssignment[];
  forms: FormTemplate[];
  cases: CaseFile[];
  agreements: Agreement[];
  invites: Invite[];
  accessLog: AccessEvent[];
};
