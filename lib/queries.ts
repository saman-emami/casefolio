import type {
  Agreement,
  CaseFile,
  DB,
  FormTemplate,
  ShareDirection,
  User,
} from "./types";
import { hashCase } from "./crypto";

export function formFields(form: FormTemplate) {
  return form.sections.flatMap((section) =>
    section.fields.map((field) => ({
      ...field,
      sectionId: section.id,
      sectionTitle: section.title,
    })),
  );
}

export function valueFor(file: CaseFile, fieldId: string) {
  for (const response of file.responses) {
    if (fieldId in response.values) return response.values[fieldId];
  }
  return "";
}

export function sortedApprovers(form: FormTemplate) {
  return [...form.approvers].sort((a, b) => a.order - b.order);
}

export function nextApproval(form: FormTemplate, file: CaseFile) {
  return sortedApprovers(form).find(
    (step) => !file.approvals.some((approval) => approval.stepId === step.id),
  );
}

export function integrity(file: CaseFile) {
  if (!file.seal) return null;
  const hash = hashCase(file);
  return { hash, intact: hash === file.seal.hash };
}

export function personName(db: DB, userId: string) {
  return db.users.find((user) => user.id === userId)?.name ?? "Unknown person";
}

export function roleHolders(db: DB, roleId: string): User[] {
  const role = db.roles.find((item) => item.id === roleId);
  if (!role) return [];
  const ids = new Set(
    db.assignments.filter((item) => item.roleId === roleId).map((item) => item.userId),
  );
  return db.users.filter((user) => user.orgId === role.orgId && ids.has(user.id));
}

export function roleUsage(db: DB, roleId: string) {
  const lines: string[] = [];
  for (const form of db.forms) {
    for (const section of form.sections) {
      if (section.roleId === roleId) lines.push(`Fills ${section.title} on ${form.title}`);
    }
    for (const step of [...form.approvers].sort((a, b) => a.order - b.order)) {
      if (step.roleId === roleId) lines.push(`Signs step ${step.order} on ${form.title}`);
    }
  }
  return lines;
}

export function orgName(db: DB, orgId: string) {
  return db.orgs.find((org) => org.id === orgId)?.name ?? "Unknown office";
}

export function canReadDataset(
  agreement: Agreement,
  viewerOrgId: string,
  datasetOrgId: string,
) {
  if (datasetOrgId === viewerOrgId) return false;
  if (agreement.status !== "active") return false;
  if (agreement.direction === "mutual") return true;
  if (agreement.direction === "proposer_shares") {
    return (
      viewerOrgId === agreement.partnerOrgId &&
      datasetOrgId === agreement.proposerOrgId
    );
  }
  return (
    viewerOrgId === agreement.proposerOrgId &&
    datasetOrgId === agreement.partnerOrgId
  );
}

export function viewerShares(
  agreement: Agreement,
  viewerOrgId: string,
  datasetOrgId: string,
) {
  if (agreement.status !== "active") return false;
  if (datasetOrgId !== viewerOrgId) return false;
  if (agreement.direction === "mutual") return true;
  if (agreement.direction === "proposer_shares") {
    return viewerOrgId === agreement.proposerOrgId;
  }
  return viewerOrgId === agreement.partnerOrgId;
}

export type SharedRow = {
  caseId: string;
  title: string;
  code: string;
  sealedAt: string;
  values: { fieldId: string; label: string; value: string }[];
};

export type NetworkBlock = {
  agreement: Agreement;
  partnerName: string;
  purpose: string;
  direction: ShareDirection;
  outbound: { formTitle: string; labels: string[] }[];
  inbound: {
    sourceOrg: string;
    formTitle: string;
    rows: SharedRow[];
  }[];
};

export function networkFor(db: DB, orgId: string, query: string): NetworkBlock[] {
  const q = query.trim().toLowerCase();
  return db.agreements
    .filter(
      (agreement) =>
        agreement.status === "active" &&
        (agreement.proposerOrgId === orgId || agreement.partnerOrgId === orgId),
    )
    .map((agreement) => {
      const partnerId =
        agreement.proposerOrgId === orgId
          ? agreement.partnerOrgId
          : agreement.proposerOrgId;
      const outbound = agreement.datasets
        .filter((dataset) => viewerShares(agreement, orgId, dataset.orgId))
        .map((dataset) => {
          const form = db.forms.find((item) => item.id === dataset.formId);
          const labels = dataset.fieldIds.map((fieldId) => {
            const field = form ? formFields(form).find((item) => item.id === fieldId) : null;
            return field ? `${field.sectionTitle} · ${field.label}` : fieldId;
          });
          return { formTitle: form?.title ?? "Form", labels };
        });
      const inbound = agreement.datasets
        .filter((dataset) => canReadDataset(agreement, orgId, dataset.orgId))
        .map((dataset) => {
          const form = db.forms.find((item) => item.id === dataset.formId);
          const fields = form
            ? formFields(form).filter((field) => dataset.fieldIds.includes(field.id))
            : [];
          const rows = db.cases
            .filter(
              (file) =>
                file.orgId === dataset.orgId &&
                file.formId === dataset.formId &&
                file.status === "sealed" &&
                file.seal,
            )
            .map((file) => ({
              caseId: file.id,
              title: file.title,
              code: file.seal?.code ?? "",
              sealedAt: file.seal?.sealedAt ?? file.updatedAt,
              values: fields.map((field) => ({
                fieldId: field.id,
                label: field.label,
                value: valueFor(file, field.id),
              })),
            }))
            .filter((row) => {
              if (!q) return true;
              const hay = [row.title, row.code, ...row.values.map((item) => item.value)]
                .join(" ")
                .toLowerCase();
              return hay.includes(q);
            });
          return {
            sourceOrg: orgName(db, dataset.orgId),
            formTitle: form?.title ?? "Form",
            rows,
          };
        });
      return {
        agreement,
        partnerName: orgName(db, partnerId),
        purpose: agreement.purpose,
        direction: agreement.direction,
        outbound,
        inbound,
      };
    });
}
