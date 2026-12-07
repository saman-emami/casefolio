import { hashCase, hashPassword, sealCode } from "./crypto";
import type {
  Approval,
  AuditEvent,
  CaseFile,
  CaseStatus,
  DB,
  FormTemplate,
  SectionResponse,
} from "./types";

/*
  Demo story: two organizations anyone can picture.

  Northfield Bank lends money. Summit Logistics is an employer. To approve a
  loan the bank needs proof of employment, and the employer already knows it.
  The employee number is the fact both offices hold, so it is what lets their
  sealed records be joined once they sign an agreement.

  Everything is placed at a different stage of the workflow so a presenter can
  walk the real order (design, open, fill, invite, approve, seal, verify, agree,
  join) without typing much.
*/

function response(
  sectionId: string,
  userId: string,
  completedAt: string,
  values: Record<string, string>,
): SectionResponse {
  return { sectionId, userId, completedAt, values };
}

function approval(stepId: string, userId: string, signedAt: string, comment: string): Approval {
  return { stepId, userId, decision: "signed", comment, signedAt };
}

type Event = [at: string, actorId: string, action: string, detail: string];

function makeCase(input: {
  id: string;
  orgId: string;
  formId: string;
  title: string;
  status: CaseStatus;
  createdBy: string;
  createdAt: string;
  responses: SectionResponse[];
  approvals: Approval[];
  events: Event[];
}): CaseFile {
  const audit: AuditEvent[] = input.events.map(([at, actorId, action, detail], index) => ({
    id: `${input.id}_a${index + 1}`,
    at,
    actorId,
    action,
    detail,
  }));
  const last = input.events[input.events.length - 1][0];
  const file: CaseFile = {
    id: input.id,
    orgId: input.orgId,
    formId: input.formId,
    title: input.title,
    status: input.status,
    responses: input.responses,
    approvals: input.approvals,
    audit,
    createdBy: input.createdBy,
    createdAt: input.createdAt,
    updatedAt: last,
  };
  if (input.status === "sealed") {
    const hash = hashCase(file);
    file.seal = {
      code: sealCode(hash),
      hash,
      sealedAt: last,
      sealedBy: input.approvals[input.approvals.length - 1].userId,
    };
  }
  return file;
}

export function buildSeed(): DB {
  const passwordHash = hashPassword("demo");

  // ---------------------------------------------------------------- forms

  // Bank form: three parts, two signatures. The employment part is written by
  // someone outside the bank, through an invite link.
  const loan: FormTemplate = {
    id: "form_loan",
    orgId: "org_bank",
    title: "Loan application",
    description:
      "Records one loan request. The applicant and the bank write their parts, the employer confirms employment, and two people at the bank sign.",
    status: "published",
    createdAt: "2026-11-02T09:00:00.000Z",
    updatedAt: "2026-11-02T09:00:00.000Z",
    sections: [
      {
        id: "sec_applicant",
        title: "Applicant",
        description: "The person asking for the loan.",
        roleId: "role_applicant",
        filledBy: "Applicant",
        fields: [
          { id: "f_ap_name", label: "Full name", type: "text", required: true },
          { id: "f_ap_email", label: "Email", type: "email", required: true },
          { id: "f_ap_number", label: "Employee number", type: "text", required: true },
          { id: "f_ap_amount", label: "Loan amount", type: "number", required: true },
        ],
      },
      {
        id: "sec_review",
        title: "Credit review",
        description: "The bank's own assessment.",
        roleId: "role_analyst",
        filledBy: "Credit analyst",
        fields: [
          { id: "f_cr_ratio", label: "Debt-to-income ratio (%)", type: "number", required: true },
          {
            id: "f_cr_risk",
            label: "Risk rating",
            type: "select",
            required: true,
            options: ["Low", "Medium", "High"],
          },
        ],
      },
      {
        id: "sec_employment",
        title: "Employment",
        description: "The employer confirms the applicant works there.",
        roleId: "role_employer",
        filledBy: "Employer",
        fields: [
          { id: "f_em_name", label: "Employer", type: "text", required: true },
          { id: "f_em_title", label: "Job title", type: "text", required: true },
          { id: "f_em_income", label: "Monthly income", type: "number", required: true },
        ],
      },
    ],
    approvers: [
      { id: "step_officer", roleId: "role_officer", role: "Loan officer", order: 1 },
      { id: "step_committee", roleId: "role_committee", role: "Credit committee", order: 2 },
    ],
  };

  // A half-built form waiting to be published during the demo.
  const closure: FormTemplate = {
    id: "form_closure",
    orgId: "org_bank",
    title: "Account closure request",
    description: "A customer asks to close an account.",
    status: "draft",
    createdAt: "2026-11-25T09:00:00.000Z",
    updatedAt: "2026-11-25T09:00:00.000Z",
    sections: [
      {
        id: "sec_customer",
        title: "Customer",
        description: "Who is closing the account.",
        roleId: "role_customer",
        filledBy: "Customer",
        fields: [
          { id: "f_cl_name", label: "Full name", type: "text", required: true },
          { id: "f_cl_email", label: "Email", type: "email", required: true },
        ],
      },
    ],
    approvers: [{ id: "step_branch", roleId: "role_branch", role: "Branch manager", order: 1 }],
  };

  // Employer form: the same person seen from the employer's side.
  const certificate: FormTemplate = {
    id: "form_certificate",
    orgId: "org_employer",
    title: "Employment certificate",
    description:
      "States that a person works here. HR writes the employee and the terms, and two people at the company sign.",
    status: "published",
    createdAt: "2026-11-03T09:00:00.000Z",
    updatedAt: "2026-11-03T09:00:00.000Z",
    sections: [
      {
        id: "sec_employee",
        title: "Employee",
        description: "Who the person is.",
        roleId: "role_assistant",
        filledBy: "HR assistant",
        fields: [
          { id: "f_ec_name", label: "Full name", type: "text", required: true },
          { id: "f_ec_number", label: "Employee number", type: "text", required: true },
          { id: "f_ec_title", label: "Job title", type: "text", required: true },
        ],
      },
      {
        id: "sec_terms",
        title: "Terms",
        description: "The contract and the pay.",
        roleId: "role_hr",
        filledBy: "HR manager",
        fields: [
          { id: "f_ec_since", label: "Employed since", type: "date", required: true },
          {
            id: "f_ec_contract",
            label: "Contract",
            type: "select",
            required: true,
            options: ["Permanent", "Fixed term"],
          },
          { id: "f_ec_income", label: "Monthly income", type: "number", required: true },
        ],
      },
    ],
    approvers: [
      { id: "step_hr", roleId: "role_hr", role: "HR manager", order: 1 },
      { id: "step_finance", roleId: "role_finance", role: "Finance director", order: 2 },
    ],
  };

  // ---------------------------------------------------------------- bank cases

  const loanResponses = (
    applicant: [string, string, string, string],
    review: [string, string],
    employment: [string, string, string] | null,
    day: string,
  ) => {
    const list = [
      response("sec_applicant", "user_maya", `${day}T10:00:00.000Z`, {
        f_ap_name: applicant[0],
        f_ap_email: applicant[1],
        f_ap_number: applicant[2],
        f_ap_amount: applicant[3],
      }),
      response("sec_review", "user_maya", `${day}T10:30:00.000Z`, {
        f_cr_ratio: review[0],
        f_cr_risk: review[1],
      }),
    ];
    if (employment) {
      list.push(
        response("sec_employment", "user_daniel", `${day}T14:00:00.000Z`, {
          f_em_name: "Summit Logistics",
          f_em_title: employment[0],
          f_em_income: employment[1],
        }),
      );
    }
    return list;
  };

  // Sealed. Used for the public check and for the joined rows.
  const taylor = makeCase({
    id: "case_loan_taylor",
    orgId: "org_bank",
    formId: "form_loan",
    title: "Loan: Taylor Reed",
    status: "sealed",
    createdBy: "user_maya",
    createdAt: "2026-11-09T09:50:00.000Z",
    responses: loanResponses(
      ["Taylor Reed", "taylor@example.com", "E-1001", "20000"],
      ["28", "Low"],
      ["Warehouse supervisor", "3200", ""],
      "2026-11-09",
    ),
    approvals: [
      approval("step_officer", "user_maya", "2026-11-10T09:00:00.000Z", "Documents are complete."),
      approval("step_committee", "user_maya", "2026-11-10T09:05:00.000Z", "Approved. Sealing."),
    ],
    events: [
      ["2026-11-09T09:50:00.000Z", "user_maya", "Opened", "Case opened from Loan application."],
      ["2026-11-09T10:00:00.000Z", "user_maya", "Completed Applicant", "Completed inside the bank."],
      ["2026-11-09T10:30:00.000Z", "user_maya", "Completed Credit review", "Completed inside the bank."],
      ["2026-11-09T14:00:00.000Z", "user_daniel", "Completed Employment", "Filled from an invite link."],
      ["2026-11-09T14:10:00.000Z", "user_maya", "Sent for approval", "Every section is complete."],
      ["2026-11-10T09:00:00.000Z", "user_maya", "Signed as Loan officer", "Documents are complete."],
      ["2026-11-10T09:05:00.000Z", "user_maya", "Signed as Credit committee", "Approved. Sealing."],
      ["2026-11-10T09:05:00.000Z", "user_maya", "Sealed", "The record was sealed and given a verification code."],
    ],
  });

  const riley = makeCase({
    id: "case_loan_riley",
    orgId: "org_bank",
    formId: "form_loan",
    title: "Loan: Riley Chen",
    status: "sealed",
    createdBy: "user_maya",
    createdAt: "2026-11-12T09:50:00.000Z",
    responses: loanResponses(
      ["Riley Chen", "riley@example.com", "E-1002", "8500"],
      ["35", "Medium"],
      ["Route planner", "2700", ""],
      "2026-11-12",
    ),
    approvals: [
      approval("step_officer", "user_maya", "2026-11-13T09:00:00.000Z", "Looks good."),
      approval("step_committee", "user_maya", "2026-11-13T09:04:00.000Z", "Approved. Sealing."),
    ],
    events: [
      ["2026-11-12T09:50:00.000Z", "user_maya", "Opened", "Case opened from Loan application."],
      ["2026-11-12T10:30:00.000Z", "user_maya", "Completed Credit review", "Completed inside the bank."],
      ["2026-11-12T14:00:00.000Z", "user_daniel", "Completed Employment", "Filled from an invite link."],
      ["2026-11-13T09:00:00.000Z", "user_maya", "Signed as Loan officer", "Looks good."],
      ["2026-11-13T09:04:00.000Z", "user_maya", "Signed as Credit committee", "Approved. Sealing."],
      ["2026-11-13T09:04:00.000Z", "user_maya", "Sealed", "The record was sealed and given a verification code."],
    ],
  });

  // Waiting on the second signature: the presenter signs and the case seals.
  const jordan = makeCase({
    id: "case_loan_jordan",
    orgId: "org_bank",
    formId: "form_loan",
    title: "Loan: Jordan Ellis",
    status: "approving",
    createdBy: "user_maya",
    createdAt: "2026-11-24T09:50:00.000Z",
    responses: loanResponses(
      ["Jordan Ellis", "jordan@example.com", "E-1004", "12000"],
      ["31", "Low"],
      ["Driver", "2400", ""],
      "2026-11-24",
    ),
    approvals: [
      approval("step_officer", "user_maya", "2026-11-25T09:00:00.000Z", "All three parts are in."),
    ],
    events: [
      ["2026-11-24T09:50:00.000Z", "user_maya", "Opened", "Case opened from Loan application."],
      ["2026-11-24T14:00:00.000Z", "user_daniel", "Completed Employment", "Filled from an invite link."],
      ["2026-11-24T14:10:00.000Z", "user_maya", "Sent for approval", "Every section is complete."],
      ["2026-11-25T09:00:00.000Z", "user_maya", "Signed as Loan officer", "All three parts are in."],
    ],
  });

  // Open. Applicant and review are written; the employer's part is empty and has an invite link.
  const sam = makeCase({
    id: "case_loan_sam",
    orgId: "org_bank",
    formId: "form_loan",
    title: "Loan: Sam Okafor",
    status: "open",
    createdBy: "user_maya",
    createdAt: "2026-11-27T09:00:00.000Z",
    responses: [
      response("sec_applicant", "user_maya", "2026-11-27T09:10:00.000Z", {
        f_ap_name: "Sam Okafor",
        f_ap_email: "sam@example.com",
        f_ap_number: "E-1003",
        f_ap_amount: "15000",
      }),
      response("sec_review", "user_maya", "2026-11-27T09:20:00.000Z", {
        f_cr_ratio: "26",
        f_cr_risk: "Low",
      }),
    ],
    approvals: [],
    events: [
      ["2026-11-27T09:00:00.000Z", "user_maya", "Opened", "Case opened from Loan application."],
      ["2026-11-27T09:10:00.000Z", "user_maya", "Completed Applicant", "Completed inside the bank."],
      ["2026-11-27T09:20:00.000Z", "user_maya", "Completed Credit review", "Completed inside the bank."],
    ],
  });

  // ---------------------------------------------------------------- employer cases

  const certified = (
    id: string,
    day: string,
    person: [name: string, number: string, title: string, since: string, contract: string, income: string],
  ) =>
    makeCase({
      id,
      orgId: "org_employer",
      formId: "form_certificate",
      title: `Certificate: ${person[0]}`,
      status: "sealed",
      createdBy: "user_daniel",
      createdAt: `${day}T08:30:00.000Z`,
      responses: [
        response("sec_employee", "user_lee", `${day}T08:40:00.000Z`, {
          f_ec_name: person[0],
          f_ec_number: person[1],
          f_ec_title: person[2],
        }),
        response("sec_terms", "user_daniel", `${day}T09:00:00.000Z`, {
          f_ec_since: person[3],
          f_ec_contract: person[4],
          f_ec_income: person[5],
        }),
      ],
      approvals: [
        approval("step_hr", "user_daniel", `${day}T09:10:00.000Z`, "Matches the personnel file."),
        approval("step_finance", "user_daniel", `${day}T09:15:00.000Z`, "Sealing the certificate."),
      ],
      events: [
        [`${day}T08:30:00.000Z`, "user_daniel", "Opened", "Case opened from Employment certificate."],
        [`${day}T08:40:00.000Z`, "user_lee", "Completed Employee", "Completed inside the company."],
        [`${day}T09:00:00.000Z`, "user_daniel", "Completed Terms", "Completed inside the company."],
        [`${day}T09:10:00.000Z`, "user_daniel", "Signed as HR manager", "Matches the personnel file."],
        [`${day}T09:15:00.000Z`, "user_daniel", "Signed as Finance director", "Sealing the certificate."],
        [`${day}T09:15:00.000Z`, "user_daniel", "Sealed", "The record was sealed and given a verification code."],
      ],
    });

  const certTaylor = certified("case_cert_taylor", "2026-10-20", [
    "Taylor Reed", "E-1001", "Warehouse supervisor", "2019-03-04", "Permanent", "3200",
  ]);
  const certRiley = certified("case_cert_riley", "2026-10-27", [
    "Riley Chen", "E-1002", "Route planner", "2021-08-16", "Permanent", "2700",
  ]);
  const certSam = certified("case_cert_sam", "2026-11-17", [
    "Sam Okafor", "E-1003", "Fleet analyst", "2022-01-10", "Permanent", "3000",
  ]);

  // ---------------------------------------------------------------- the rest

  return {
    orgs: [
      { id: "org_bank", name: "Northfield Bank", sector: "Bank", city: "Northfield" },
      { id: "org_employer", name: "Summit Logistics", sector: "Company", city: "Summit City" },
    ],
    users: [
      { id: "user_maya", name: "Maya Patel", email: "maya@northfield.example", passwordHash, nationalId: "", phone: "", orgId: "org_bank", role: "admin", title: "Loan officer" },
      { id: "user_ben", name: "Ben Carter", email: "ben@northfield.example", passwordHash, nationalId: "", phone: "", orgId: "org_bank", role: "member", title: "Clerk" },
      { id: "user_daniel", name: "Daniel Kim", email: "daniel@summit.example", passwordHash, nationalId: "", phone: "", orgId: "org_employer", role: "admin", title: "HR manager" },
      { id: "user_lee", name: "Lee Wong", email: "lee@summit.example", passwordHash, nationalId: "", phone: "", orgId: "org_employer", role: "member", title: "HR assistant" },
    ],
    forms: [loan, closure, certificate],
    cases: [taylor, riley, jordan, sam, certTaylor, certRiley, certSam],
    agreements: [
      {
        id: "agr_employment",
        proposerOrgId: "org_employer",
        partnerOrgId: "org_bank",
        status: "proposed",
        direction: "proposer_shares",
        datasets: [
          {
            orgId: "org_employer",
            formId: "form_certificate",
            fieldIds: ["f_ec_name", "f_ec_number", "f_ec_since", "f_ec_contract"],
          },
        ],
        purpose:
          "Let the bank confirm an employee's employment from a sealed certificate, matched by employee number, without calling HR each time.",
        terms:
          "Only sealed certificates. Only the fields listed. Pay stays at the company. Either office can revoke this at any time, and every look is logged.",
        createdBy: "user_daniel",
        createdAt: "2026-11-26T10:00:00.000Z",
      },
    ],
    invites: [
      {
        token: "employer-demo",
        caseId: "case_loan_sam",
        sectionId: "sec_employment",
        createdBy: "user_maya",
        createdAt: "2026-11-27T09:30:00.000Z",
      },
    ],
    accessLog: [],
    roles: [
      { id: "role_applicant", orgId: "org_bank", name: "Applicant", description: "Writes the applicant's part of a loan." },
      { id: "role_analyst", orgId: "org_bank", name: "Credit analyst", description: "Writes the bank's own assessment." },
      { id: "role_employer", orgId: "org_bank", name: "Employer", description: "Confirms employment. Usually someone at another office, using a link." },
      { id: "role_officer", orgId: "org_bank", name: "Loan officer", description: "Signs a loan first." },
      { id: "role_committee", orgId: "org_bank", name: "Credit committee", description: "Signs a loan second. That signature seals it." },
      { id: "role_customer", orgId: "org_bank", name: "Customer", description: "Writes an account closure. Often someone outside the office, using a link." },
      { id: "role_branch", orgId: "org_bank", name: "Branch manager", description: "Signs an account closure." },
      { id: "role_clerk", orgId: "org_bank", name: "Clerk", description: "Works the desk. This role is not on a form, so it cannot fill or sign." },
      { id: "role_assistant", orgId: "org_employer", name: "HR assistant", description: "Writes who the employee is." },
      { id: "role_hr", orgId: "org_employer", name: "HR manager", description: "Writes the terms and signs a certificate first." },
      { id: "role_finance", orgId: "org_employer", name: "Finance director", description: "Signs a certificate second. That signature seals it." },
    ],
    assignments: [
      { userId: "user_maya", roleId: "role_applicant" },
      { userId: "user_maya", roleId: "role_analyst" },
      { userId: "user_maya", roleId: "role_officer" },
      { userId: "user_maya", roleId: "role_committee" },
      { userId: "user_maya", roleId: "role_branch" },
      { userId: "user_ben", roleId: "role_clerk" },
      { userId: "user_lee", roleId: "role_assistant" },
      { userId: "user_daniel", roleId: "role_hr" },
      { userId: "user_daniel", roleId: "role_finance" },
    ],
  };
}
