import fs from "node:fs";
import path from "node:path";
import { hashCase, hashPassword, newId, sealCode } from "./crypto";
import type {
  CaseFile,
  DB,
  FormTemplate,
  SectionResponse,
} from "./types";

const file = path.join(process.cwd(), "data", "db.json");

function response(
  sectionId: string,
  userId: string,
  completedAt: string,
  values: Record<string, string>,
): SectionResponse {
  return { sectionId, userId, completedAt, values };
}

function seal(fileCase: CaseFile, sealedAt: string, sealedBy: string) {
  const hash = hashCase(fileCase);
  fileCase.status = "sealed";
  fileCase.updatedAt = sealedAt;
  fileCase.seal = { code: sealCode(hash), hash, sealedAt, sealedBy };
}

function buildSeed(): DB {
  const passwordHash = hashPassword("bridge");
  const enroll: FormTemplate = {
    id: "form_enroll",
    orgId: "org_northbridge",
    title: "Enrollment guarantee",
    description:
      "A graduate place is confirmed only after the applicant, a guarantor, and an employer have each written their part, and three officers have signed in order.",
    status: "published",
    createdAt: "2026-09-12T08:00:00.000Z",
    updatedAt: "2026-09-12T08:00:00.000Z",
    sections: [
      {
        id: "sec_applicant",
        title: "Applicant",
        description: "The person asking for the place.",
        filledBy: "Applicant",
        fields: [
          { id: "f_app_name", label: "Full name", type: "text", required: true },
          { id: "f_app_nid", label: "National ID", type: "text", required: true },
          { id: "f_app_program", label: "Program", type: "text", required: true },
          { id: "f_app_start", label: "Start date", type: "date", required: true },
          { id: "f_app_email", label: "Email", type: "email", required: true },
        ],
      },
      {
        id: "sec_guarantor",
        title: "Guarantor",
        description: "Someone who stands behind the applicant.",
        filledBy: "Guarantor",
        fields: [
          { id: "f_gua_name", label: "Full name", type: "text", required: true },
          { id: "f_gua_rel", label: "Relationship", type: "text", required: true },
          { id: "f_gua_phone", label: "Phone", type: "phone", required: true },
          { id: "f_gua_nid", label: "National ID", type: "text", required: true },
        ],
      },
      {
        id: "sec_employer",
        title: "Employer",
        description: "Supporting facts from the workplace.",
        filledBy: "Employer",
        fields: [
          { id: "f_emp_name", label: "Employer", type: "text", required: true },
          { id: "f_emp_title", label: "Job title", type: "text", required: true },
          { id: "f_emp_income", label: "Monthly income", type: "number", required: true },
        ],
      },
    ],
    approvers: [
      { id: "step_supervisor", role: "Supervisor", order: 1 },
      { id: "step_head", role: "Department head", order: 2 },
      { id: "step_registrar", role: "Registrar", order: 3 },
    ],
  };

  const residence: FormTemplate = {
    id: "form_residence",
    orgId: "org_harbor",
    title: "Residence certificate",
    description:
      "A resident and a landlord confirm an address. The district clerk signs, then the registrar seals it.",
    status: "published",
    createdAt: "2026-09-20T08:00:00.000Z",
    updatedAt: "2026-09-20T08:00:00.000Z",
    sections: [
      {
        id: "sec_resident",
        title: "Resident",
        description: "The person who lives at the address.",
        filledBy: "Resident",
        fields: [
          { id: "f_res_name", label: "Full name", type: "text", required: true },
          { id: "f_res_nid", label: "National ID", type: "text", required: true },
          {
            id: "f_res_district",
            label: "District",
            type: "select",
            required: true,
            options: ["Old Town", "Harbor East", "North Quay"],
          },
          { id: "f_res_address", label: "Address", type: "textarea", required: true },
          { id: "f_res_purpose", label: "Purpose", type: "text", required: true },
        ],
      },
      {
        id: "sec_landlord",
        title: "Landlord",
        description: "Confirmation from the person who holds the property.",
        filledBy: "Landlord",
        fields: [
          { id: "f_lan_name", label: "Full name", type: "text", required: true },
          { id: "f_lan_property", label: "Property ID", type: "text", required: true },
          { id: "f_lan_since", label: "Tenancy started", type: "date", required: true },
          {
            id: "f_lan_confirm",
            label: "Occupancy",
            type: "select",
            required: true,
            options: ["I confirm they live here", "I cannot confirm"],
          },
        ],
      },
    ],
    approvers: [
      { id: "step_clerk", role: "District clerk", order: 1 },
      { id: "step_harb_reg", role: "Registrar", order: 2 },
    ],
  };

  const referral: FormTemplate = {
    id: "form_referral",
    orgId: "org_linden",
    title: "Student health clearance",
    description:
      "A clinic records a clearance. The attending physician signs, then the records office seals it.",
    status: "published",
    createdAt: "2026-10-01T08:00:00.000Z",
    updatedAt: "2026-10-01T08:00:00.000Z",
    sections: [
      {
        id: "sec_patient",
        title: "Patient",
        description: "Identity as given to the clinic.",
        filledBy: "Patient",
        fields: [
          { id: "f_pat_name", label: "Full name", type: "text", required: true },
          { id: "f_pat_nid", label: "National ID", type: "text", required: true },
          { id: "f_pat_dob", label: "Date of birth", type: "date", required: true },
          { id: "f_pat_school", label: "University", type: "text", required: true },
        ],
      },
      {
        id: "sec_clinic",
        title: "Referring clinic",
        description: "The clinical note that travels with the clearance.",
        filledBy: "Clinic",
        fields: [
          { id: "f_cli_name", label: "Clinic", type: "text", required: true },
          { id: "f_cli_who", label: "Clinician", type: "text", required: true },
          { id: "f_cli_reason", label: "Clearance", type: "textarea", required: true },
          { id: "f_cli_date", label: "Visit date", type: "date", required: true },
        ],
      },
    ],
    approvers: [
      { id: "step_physician", role: "Attending physician", order: 1 },
      { id: "step_records", role: "Records office", order: 2 },
    ],
  };

  const leila: CaseFile = {
    id: "case_leila_enroll",
    orgId: "org_northbridge",
    formId: "form_enroll",
    title: "Leila Karimi — graduate enrollment",
    status: "approving",
    responses: [
      response("sec_applicant", "user_leila", "2026-10-02T09:24:00.000Z", {
        f_app_name: "Leila Karimi",
        f_app_nid: "049-221-1183",
        f_app_program: "MSc Architecture",
        f_app_start: "2026-09-01",
        f_app_email: "leila@northbridge.edu",
      }),
      response("sec_guarantor", "user_reza", "2026-10-03T14:05:00.000Z", {
        f_gua_name: "Reza Naderi",
        f_gua_rel: "Brother",
        f_gua_phone: "+98 21 555 0142",
        f_gua_nid: "112-908-3341",
      }),
      response("sec_employer", "user_nima", "2026-10-04T08:40:00.000Z", {
        f_emp_name: "Kish Engineering",
        f_emp_title: "Junior designer",
        f_emp_income: "42000000",
      }),
    ],
    approvals: [
      {
        stepId: "step_supervisor",
        userId: "user_amira",
        decision: "signed",
        comment: "Program and start date match the faculty list.",
        signedAt: "2026-10-06T10:12:00.000Z",
      },
      {
        stepId: "step_head",
        userId: "user_amira",
        decision: "signed",
        comment: "Guarantor and employer sections are complete.",
        signedAt: "2026-10-07T11:02:00.000Z",
      },
      {
        stepId: "step_registrar",
        userId: "user_amira",
        decision: "signed",
        comment: "Sealing the enrollment file.",
        signedAt: "2026-10-07T11:06:00.000Z",
      },
    ],
    audit: [
      {
        id: "aud_1",
        at: "2026-10-02T09:10:00.000Z",
        actorId: "user_amira",
        action: "Opened",
        detail: "Case opened from Enrollment guarantee.",
      },
      {
        id: "aud_2",
        at: "2026-10-02T09:24:00.000Z",
        actorId: "user_leila",
        action: "Completed Applicant",
        detail: "The applicant wrote their own section.",
      },
      {
        id: "aud_3",
        at: "2026-10-03T14:05:00.000Z",
        actorId: "user_reza",
        action: "Completed Guarantor",
        detail: "Filled from an invite link.",
      },
      {
        id: "aud_4",
        at: "2026-10-04T08:40:00.000Z",
        actorId: "user_nima",
        action: "Completed Employer",
        detail: "Filled from an invite link.",
      },
      {
        id: "aud_5",
        at: "2026-10-06T10:12:00.000Z",
        actorId: "user_amira",
        action: "Signed as Supervisor",
        detail: "Program and start date match the faculty list.",
      },
      {
        id: "aud_6",
        at: "2026-10-07T11:02:00.000Z",
        actorId: "user_amira",
        action: "Signed as Department head",
        detail: "Guarantor and employer sections are complete.",
      },
      {
        id: "aud_7",
        at: "2026-10-07T11:06:00.000Z",
        actorId: "user_amira",
        action: "Sealed",
        detail: "The record was sealed and given a verification code.",
      },
    ],
    createdBy: "user_amira",
    createdAt: "2026-10-02T09:10:00.000Z",
    updatedAt: "2026-10-07T11:06:00.000Z",
  };
  seal(leila, "2026-10-07T11:06:00.000Z", "user_amira");

  const scholar: CaseFile = {
    id: "case_scholar",
    orgId: "org_northbridge",
    formId: "form_enroll",
    title: "Visitor scholar — Dr. Homa Azimi",
    status: "approving",
    responses: [
      response("sec_applicant", "user_amira", "2026-11-18T09:00:00.000Z", {
        f_app_name: "Homa Azimi",
        f_app_nid: "880-112-0045",
        f_app_program: "Visiting research, architecture",
        f_app_start: "2027-01-15",
        f_app_email: "homa.azimi@example.com",
      }),
      response("sec_guarantor", "user_amira", "2026-11-18T09:12:00.000Z", {
        f_gua_name: "Faculty of Architecture",
        f_gua_rel: "Host faculty",
        f_gua_phone: "+98 31 555 0100",
        f_gua_nid: "ORG-NORTHBRIDGE",
      }),
      response("sec_employer", "user_amira", "2026-11-18T09:16:00.000Z", {
        f_emp_name: "Shiraz School of Art",
        f_emp_title: "Associate professor",
        f_emp_income: "0",
      }),
    ],
    approvals: [
      {
        stepId: "step_supervisor",
        userId: "user_amira",
        decision: "signed",
        comment: "Host faculty confirmed the visit.",
        signedAt: "2026-11-19T08:30:00.000Z",
      },
    ],
    audit: [
      {
        id: "aud_s1",
        at: "2026-11-18T08:50:00.000Z",
        actorId: "user_amira",
        action: "Opened",
        detail: "Case opened from Enrollment guarantee.",
      },
      {
        id: "aud_s2",
        at: "2026-11-18T09:16:00.000Z",
        actorId: "user_amira",
        action: "Sections completed",
        detail: "Entered at the desk while the visitor was present.",
      },
      {
        id: "aud_s3",
        at: "2026-11-18T09:20:00.000Z",
        actorId: "user_amira",
        action: "Sent for approval",
        detail: "Every section is complete.",
      },
      {
        id: "aud_s4",
        at: "2026-11-19T08:30:00.000Z",
        actorId: "user_amira",
        action: "Signed as Supervisor",
        detail: "Host faculty confirmed the visit.",
      },
    ],
    createdBy: "user_amira",
    createdAt: "2026-11-18T08:50:00.000Z",
    updatedAt: "2026-11-19T08:30:00.000Z",
  };

  const residenceCase: CaseFile = {
    id: "case_leila_residence",
    orgId: "org_harbor",
    formId: "form_residence",
    title: "Residence certificate — Leila Karimi",
    status: "approving",
    responses: [
      response("sec_resident", "user_leila", "2026-10-18T10:00:00.000Z", {
        f_res_name: "Leila Karimi",
        f_res_nid: "049-221-1183",
        f_res_district: "Old Town",
        f_res_address: "14 Laleh Lane, third floor",
        f_res_purpose: "University enrollment",
      }),
      response("sec_landlord", "user_hassan", "2026-10-18T10:20:00.000Z", {
        f_lan_name: "Hassan Nouri",
        f_lan_property: "HT-441",
        f_lan_since: "2024-02-01",
        f_lan_confirm: "I confirm they live here",
      }),
    ],
    approvals: [
      {
        stepId: "step_clerk",
        userId: "user_hassan",
        decision: "signed",
        comment: "Address matches the property register.",
        signedAt: "2026-10-20T09:00:00.000Z",
      },
      {
        stepId: "step_harb_reg",
        userId: "user_hassan",
        decision: "signed",
        comment: "Sealing the residence certificate.",
        signedAt: "2026-10-20T09:04:00.000Z",
      },
    ],
    audit: [
      {
        id: "aud_r1",
        at: "2026-10-18T09:40:00.000Z",
        actorId: "user_hassan",
        action: "Opened",
        detail: "Case opened from Residence certificate.",
      },
      {
        id: "aud_r2",
        at: "2026-10-20T09:04:00.000Z",
        actorId: "user_hassan",
        action: "Sealed",
        detail: "The record was sealed and given a verification code.",
      },
    ],
    createdBy: "user_hassan",
    createdAt: "2026-10-18T09:40:00.000Z",
    updatedAt: "2026-10-20T09:04:00.000Z",
  };
  seal(residenceCase, "2026-10-20T09:04:00.000Z", "user_hassan");

  const openResidence: CaseFile = {
    id: "case_residence_open",
    orgId: "org_harbor",
    formId: "form_residence",
    title: "Residence certificate — Kian Rahimi",
    status: "open",
    responses: [
      response("sec_resident", "user_hassan", "2026-11-18T13:10:00.000Z", {
        f_res_name: "Kian Rahimi",
        f_res_nid: "220-198-7761",
        f_res_district: "Harbor East",
        f_res_address: "8 Quay Road",
        f_res_purpose: "School transfer",
      }),
    ],
    approvals: [],
    audit: [
      {
        id: "aud_o1",
        at: "2026-11-18T13:00:00.000Z",
        actorId: "user_hassan",
        action: "Opened",
        detail: "Case opened from Residence certificate.",
      },
      {
        id: "aud_o2",
        at: "2026-11-18T13:10:00.000Z",
        actorId: "user_hassan",
        action: "Completed Resident",
        detail: "Entered at the counter.",
      },
    ],
    createdBy: "user_hassan",
    createdAt: "2026-11-18T13:00:00.000Z",
    updatedAt: "2026-11-18T13:10:00.000Z",
  };

  const clearance: CaseFile = {
    id: "case_leila_referral",
    orgId: "org_linden",
    formId: "form_referral",
    title: "Health clearance — Leila Karimi",
    status: "approving",
    responses: [
      response("sec_patient", "user_sara", "2026-11-12T08:20:00.000Z", {
        f_pat_name: "Leila Karimi",
        f_pat_nid: "049-221-1183",
        f_pat_dob: "2001-04-19",
        f_pat_school: "Northbridge University",
      }),
      response("sec_clinic", "user_sara", "2026-11-12T08:28:00.000Z", {
        f_cli_name: "St. Linden student clinic",
        f_cli_who: "Dr. Sara Lind",
        f_cli_reason: "Fit for enrollment. No restrictions.",
        f_cli_date: "2026-11-12",
      }),
    ],
    approvals: [
      {
        stepId: "step_physician",
        userId: "user_sara",
        decision: "signed",
        comment: "Examined in clinic this morning.",
        signedAt: "2026-11-12T08:40:00.000Z",
      },
      {
        stepId: "step_records",
        userId: "user_sara",
        decision: "signed",
        comment: "Sealing the clearance.",
        signedAt: "2026-11-12T08:44:00.000Z",
      },
    ],
    audit: [
      {
        id: "aud_c1",
        at: "2026-11-12T08:10:00.000Z",
        actorId: "user_sara",
        action: "Opened",
        detail: "Case opened from Student health clearance.",
      },
      {
        id: "aud_c2",
        at: "2026-11-12T08:44:00.000Z",
        actorId: "user_sara",
        action: "Sealed",
        detail: "The record was sealed and given a verification code.",
      },
    ],
    createdBy: "user_sara",
    createdAt: "2026-11-12T08:10:00.000Z",
    updatedAt: "2026-11-12T08:44:00.000Z",
  };
  seal(clearance, "2026-11-12T08:44:00.000Z", "user_sara");

  return {
    orgs: [
      {
        id: "org_northbridge",
        name: "Northbridge University",
        sector: "University",
        city: "Isfahan",
      },
      {
        id: "org_harbor",
        name: "Harbor Municipal Registry",
        sector: "Municipality",
        city: "Bandar Abbas",
      },
      {
        id: "org_linden",
        name: "St. Linden Hospital",
        sector: "Hospital",
        city: "Shiraz",
      },
      {
        id: "org_kish",
        name: "Kish Engineering",
        sector: "Company",
        city: "Kish",
      },
    ],
    users: [
      {
        id: "user_amira",
        name: "Amira Rahimi",
        email: "amira@northbridge.edu",
        passwordHash,
        nationalId: "001-884-2201",
        phone: "+98 31 555 0101",
        orgId: "org_northbridge",
        role: "admin",
        title: "Registrar",
      },
      {
        id: "user_leila",
        name: "Leila Karimi",
        email: "leila@northbridge.edu",
        passwordHash,
        nationalId: "049-221-1183",
        phone: "+98 21 555 0190",
        orgId: "org_northbridge",
        role: "member",
        title: "Applicant",
      },
      {
        id: "user_hassan",
        name: "Hassan Nouri",
        email: "hassan@harbor.gov",
        passwordHash,
        nationalId: "330-100-8821",
        phone: "+98 76 555 0133",
        orgId: "org_harbor",
        role: "admin",
        title: "District clerk",
      },
      {
        id: "user_reza",
        name: "Reza Naderi",
        email: "reza@harbor.gov",
        passwordHash,
        nationalId: "112-908-3341",
        phone: "+98 21 555 0142",
        orgId: "org_harbor",
        role: "member",
        title: "Resident",
      },
      {
        id: "user_sara",
        name: "Sara Lind",
        email: "sara@stlinden.org",
        passwordHash,
        nationalId: "774-220-0199",
        phone: "+98 71 555 0177",
        orgId: "org_linden",
        role: "admin",
        title: "Records officer",
      },
      {
        id: "user_nima",
        name: "Nima Soltani",
        email: "nima@kish.example",
        passwordHash,
        nationalId: "615-003-7782",
        phone: "+98 76 555 0160",
        orgId: "org_kish",
        role: "admin",
        title: "HR officer",
      },
    ],
    forms: [enroll, residence, referral],
    cases: [leila, scholar, residenceCase, openResidence, clearance],
    agreements: [
      {
        id: "agr_residence",
        proposerOrgId: "org_northbridge",
        partnerOrgId: "org_harbor",
        status: "active",
        direction: "mutual",
        datasets: [
          {
            orgId: "org_northbridge",
            formId: "form_enroll",
            fieldIds: ["f_app_name", "f_app_nid", "f_app_program"],
          },
          {
            orgId: "org_harbor",
            formId: "form_residence",
            fieldIds: ["f_res_name", "f_res_nid", "f_res_district", "f_res_purpose"],
          },
        ],
        purpose:
          "Check a student's sealed residence certificate against enrollment without sending them back for a paper copy.",
        terms:
          "Only sealed records. Only the fields listed. Either office may revoke this at any time. Values stay in the office that collected them; the other office reads a copy under this agreement.",
        createdBy: "user_amira",
        createdAt: "2026-10-21T09:00:00.000Z",
        decidedAt: "2026-10-22T11:30:00.000Z",
      },
      {
        id: "agr_health",
        proposerOrgId: "org_linden",
        partnerOrgId: "org_northbridge",
        status: "proposed",
        direction: "mutual",
        datasets: [
          {
            orgId: "org_linden",
            formId: "form_referral",
            fieldIds: ["f_pat_name", "f_pat_nid", "f_pat_school"],
          },
          {
            orgId: "org_northbridge",
            formId: "form_enroll",
            fieldIds: ["f_app_name", "f_app_nid", "f_app_program"],
          },
        ],
        purpose:
          "Match a sealed health clearance to a sealed enrollment, so neither office retypes the other's record.",
        terms:
          "Identity fields only. Clinical notes stay at the hospital. Either side may decline or later revoke.",
        createdBy: "user_sara",
        createdAt: "2026-11-19T15:00:00.000Z",
      },
    ],
    invites: [
      {
        token: "landlord-demo",
        caseId: "case_residence_open",
        sectionId: "sec_landlord",
        createdBy: "user_hassan",
        createdAt: "2026-11-18T13:12:00.000Z",
      },
    ],
    accessLog: [
      {
        id: "acc_1",
        at: "2026-11-20T08:15:00.000Z",
        actorId: "user_amira",
        agreementId: "agr_residence",
        detail: "Opened Harbor Municipal Registry records under the residence agreement.",
      },
    ],
  };
}

export function readDb(): DB {
  if (!fs.existsSync(file)) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const seeded = buildSeed();
    fs.writeFileSync(file, JSON.stringify(seeded, null, 2));
    return seeded;
  }
  return JSON.parse(fs.readFileSync(file, "utf8")) as DB;
}

export function updateDb<T>(mutate: (db: DB) => T): T {
  const db = readDb();
  const result = mutate(db);
  fs.writeFileSync(file, JSON.stringify(db, null, 2));
  return result;
}

export function audit(
  db: DB,
  partial: { actorId: string; action: string; detail: string },
) {
  return {
    id: newId("aud"),
    at: new Date().toISOString(),
    ...partial,
  };
}
