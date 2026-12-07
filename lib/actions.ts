"use server";

import { isAPIError } from "better-auth/api";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";
import {
  addColleague,
  createInviteRecord,
  createOfficeForUser,
  createRole,
  decideAgreementRecord,
  deleteRole,
  insertForm,
  noteAccess,
  openCaseRecord,
  proposeAgreementRecord,
  readDb,
  replaceForm,
  requestApprovalRecord,
  returnCaseRecord,
  roleNameInUse,
  saveSectionResponse,
  setColleague,
  signCase,
} from "./db";
import { getSession, safeNext } from "./session";
import type { DatasetShare, FormTemplate, Section, ShareDirection } from "./types";

function bounce(path: string, message: string): never {
  redirect(`${path}?error=${encodeURIComponent(message)}`);
}

function refresh(paths: string[]) {
  for (const path of paths) revalidatePath(path);
}

export async function login(
  _prev: { error: string } | null,
  formData: FormData,
): Promise<{ error: string }> {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  try {
    await auth.api.signInEmail({ body: { email, password }, headers: await headers() });
  } catch (error) {
    if (isAPIError(error) || error instanceof Error) {
      return { error: "That email and password do not match." };
    }
    throw error;
  }
  redirect(safeNext(formData.get("next")));
}

export async function signup(
  _prev: { error: string } | null,
  formData: FormData,
): Promise<{ error: string }> {
  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const title = String(formData.get("title") || "").trim();
  const nationalId = String(formData.get("nationalId") || "").trim();
  const orgName = String(formData.get("orgName") || "").trim();
  const sector = String(formData.get("sector") || "").trim();
  const city = String(formData.get("city") || "").trim();
  if (!name || !email || !orgName || !sector || !city || !title) {
    return { error: "Fill in every field except the ID number, which can wait." };
  }
  if (password.length < 6) {
    return { error: "Use a password of at least 6 characters." };
  }
  try {
    const result = await auth.api.signUpEmail({
      body: { name, email, password, title, nationalId, phone: "" },
      headers: await headers(),
    });
    await createOfficeForUser({
      userId: result.user.id,
      orgName,
      sector,
      city,
      title,
    });
  } catch (error) {
    if (isAPIError(error)) {
      const taken = /exist/i.test(error.message) || error.body?.code === "USER_ALREADY_EXISTS";
      return {
        error: taken
          ? "An account with that email already exists."
          : "Could not create the office. Check the fields and try again.",
      };
    }
    throw error;
  }
  redirect("/dashboard");
}

export async function logout() {
  await auth.api.signOut({ headers: await headers() });
  redirect("/");
}

export async function createForm() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.user.role !== "admin") bounce("/forms", "Only an administrator can design forms.");
  const db = await readDb();
  const roles = db.roles.filter((role) => role.orgId === session.org.id);
  const held = roles.find((role) => session.user.roleIds.includes(role.id));
  const role = held ?? roles[0];
  if (!role) bounce("/people", "Add a role before designing a form.");
  const id = await insertForm({ orgId: session.org.id, userId: session.user.id, roleId: role.id });
  redirect(`/forms/${id}`);
}

export async function saveForm(input: {
  id: string;
  title: string;
  description: string;
  status: "draft" | "published";
  sections: Section[];
  approvers: { id: string; roleId: string }[];
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Sign in again." };
  if (session.user.role !== "admin") {
    return { ok: false, error: "Only an administrator can change a form." };
  }
  const title = input.title.trim();
  if (!title) return { ok: false, error: "Give the form a title." };
  if (input.sections.length === 0) {
    return { ok: false, error: "A form needs at least one section." };
  }
  for (const section of input.sections) {
    if (!section.title.trim() || !section.roleId) {
      return { ok: false, error: "Every section needs a title and a role." };
    }
    if (section.fields.length === 0) {
      return { ok: false, error: `“${section.title}” needs at least one field.` };
    }
    for (const field of section.fields) {
      if (!field.label.trim()) return { ok: false, error: "Every field needs a label." };
      if (field.type === "select" && !(field.options || []).filter(Boolean).length) {
        return { ok: false, error: `“${field.label}” needs choices, separated by commas.` };
      }
    }
  }
  if (input.approvers.length === 0 || input.approvers.some((step) => !step.roleId)) {
    return { ok: false, error: "Add at least one approver, and choose their role." };
  }
  const result = await replaceForm({
    id: input.id,
    orgId: session.org.id,
    title,
    description: input.description.trim(),
    status: input.status,
    sections: input.sections.map((section) => ({
      ...section,
      title: section.title.trim(),
      description: section.description.trim(),
      fields: section.fields.map((field) => ({
        ...field,
        label: field.label.trim(),
        options:
          field.type === "select"
            ? (field.options || []).map((option) => option.trim()).filter(Boolean)
            : undefined,
      })),
    })),
    approvers: input.approvers,
  });
  if (result === "missing") return { ok: false, error: "That form is not in your office." };
  if (result === "role") return { ok: false, error: "Choose a role from this office." };
  refresh([`/forms/${input.id}`, "/forms"]);
  return { ok: true };
}

export async function openCase(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/login");
  const formId = String(formData.get("formId") || "");
  const db = await readDb();
  const form = db.forms.find((item) => item.id === formId && item.orgId === session.org.id);
  if (!form || form.status !== "published") {
    bounce("/forms", "Publish the form before opening a case.");
  }
  const id = await openCaseRecord({
    orgId: session.org.id,
    userId: session.user.id,
    formId,
    title: form.title,
  });
  redirect(`/cases/${id}`);
}

export async function saveSection(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/login");
  const caseId = String(formData.get("caseId") || "");
  const sectionId = String(formData.get("sectionId") || "");
  const token = String(formData.get("token") || "");
  const back = token ? `/fill/${token}` : `/cases/${caseId}`;
  const db = await readDb();
  const file = db.cases.find((item) => item.id === caseId);
  const form = file ? db.forms.find((item) => item.id === file.formId) : undefined;
  const section = form?.sections.find((item) => item.id === sectionId);
  if (!file || !form || !section) bounce(back, "That section is no longer on the form.");
  const values: Record<string, string> = {};
  for (const field of section.fields) {
    const value = String(formData.get(`f_${field.id}`) ?? "").trim();
    if (field.required && !value) bounce(back, `“${field.label}” is required.`);
    values[field.id] = value;
  }
  const sameOffice = file.orgId === session.org.id;
  const result = await saveSectionResponse({
    caseId,
    sectionId,
    userId: session.user.id,
    orgId: session.org.id,
    roleIds: session.user.roleIds,
    token,
    values,
    action: `Completed ${section.title}`,
    detail: sameOffice ? "Completed inside the office." : "Filled from an invite link.",
  });
  if (result === "locked") bounce(back, "This file is locked while it is in approval or already sealed.");
  if (result === "forbidden") {
    bounce(back, `Only someone who holds ${section.filledBy} can fill this part.`);
  }
  if (result === "missing") bounce(back, "That section is no longer on the form.");
  refresh([`/cases/${caseId}`, back, "/cases", "/dashboard"]);
  redirect(sameOffice ? `/cases/${caseId}` : `${back}?done=1`);
}

export async function requestApproval(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/login");
  const caseId = String(formData.get("caseId") || "");
  const result = await requestApprovalRecord({
    caseId,
    orgId: session.org.id,
    userId: session.user.id,
  });
  if (result === "missing") bounce("/cases", "That case is not in your office.");
  if (result === "locked") bounce(`/cases/${caseId}`, "This case is not waiting to be sent.");
  if (result === "incomplete") {
    const db = await readDb();
    const file = db.cases.find((item) => item.id === caseId);
    const form = file ? db.forms.find((item) => item.id === file.formId) : undefined;
    const missing = form?.sections.filter(
      (section) => !file?.responses.some((response) => response.sectionId === section.id),
    );
    bounce(
      `/cases/${caseId}`,
      missing?.length
        ? `Still waiting on ${missing.map((section) => section.title).join(", ")}.`
        : "Every part has to be filled first.",
    );
  }
  refresh([`/cases/${caseId}`, "/cases", "/dashboard"]);
  redirect(`/cases/${caseId}`);
}

export async function signStep(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/login");
  const caseId = String(formData.get("caseId") || "");
  const stepId = String(formData.get("stepId") || "");
  const comment = String(formData.get("comment") || "").trim();
  const result = await signCase({
    caseId,
    orgId: session.org.id,
    userId: session.user.id,
    roleIds: session.user.roleIds,
    stepId,
    comment,
  });
  if (result === "missing") bounce("/cases", "That case is not in your office.");
  if (result === "locked") bounce(`/cases/${caseId}`, "This case is not ready for a signature.");
  if (result === "order") bounce(`/cases/${caseId}`, "Someone else must sign before this step.");
  if (result === "role") bounce(`/cases/${caseId}`, "You do not hold the role this step asks for.");
  refresh([`/cases/${caseId}`, "/cases", "/records", "/dashboard", "/network"]);
  redirect(`/cases/${caseId}`);
}

export async function returnCase(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/login");
  const caseId = String(formData.get("caseId") || "");
  const comment = String(formData.get("comment") || "").trim();
  if (!comment) bounce(`/cases/${caseId}`, "Say what needs to change before you return the file.");
  const result = await returnCaseRecord({
    caseId,
    orgId: session.org.id,
    userId: session.user.id,
    roleIds: session.user.roleIds,
    admin: session.user.role === "admin",
    comment,
  });
  if (result === "missing") bounce("/cases", "That case is not in your office.");
  if (result === "locked") bounce(`/cases/${caseId}`, "Only a file in approval can be returned.");
  if (result === "forbidden") {
    bounce(`/cases/${caseId}`, "Only an administrator, or the person holding this step, can return the file.");
  }
  refresh([`/cases/${caseId}`, "/cases", "/dashboard"]);
  redirect(`/cases/${caseId}`);
}

export async function createInvite(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/login");
  const caseId = String(formData.get("caseId") || "");
  const sectionId = String(formData.get("sectionId") || "");
  const result = await createInviteRecord({
    caseId,
    orgId: session.org.id,
    sectionId,
    userId: session.user.id,
  });
  if (result === "missing") bounce("/cases", "That section is not in your office.");
  if (result === "sealed") bounce(`/cases/${caseId}`, "A sealed file does not take new links.");
  refresh([`/cases/${caseId}`]);
  redirect(`/cases/${caseId}`);
}

export async function proposeAgreement(
  input: {
    partnerOrgId: string;
    direction: ShareDirection;
    purpose: string;
    terms: string;
    ours?: { formId: string; fieldIds: string[] };
    theirs?: { formId: string; fieldIds: string[] };
  },
): Promise<{ ok: true } | { ok: false; error: string }> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Sign in again." };
  if (session.user.role !== "admin") {
    return { ok: false, error: "Only an administrator can propose an agreement." };
  }
  const purpose = input.purpose.trim();
  const terms = input.terms.trim();
  if (!purpose) return { ok: false, error: "Say what the shared database is for." };
  if (input.partnerOrgId === session.org.id) {
    return { ok: false, error: "Pick another office." };
  }
  const db = await readDb();
  const partner = db.orgs.find((org) => org.id === input.partnerOrgId);
  if (!partner) return { ok: false, error: "That office is not on this pilot." };
  const datasets: DatasetShare[] = [];
  const needOurs = input.direction === "mutual" || input.direction === "proposer_shares";
  const needTheirs = input.direction === "mutual" || input.direction === "partner_shares";
  if (needOurs) {
    if (!input.ours?.fieldIds.length) {
      return { ok: false, error: "Choose at least one of your fields to share." };
    }
    const form = db.forms.find(
      (item) =>
        item.id === input.ours?.formId &&
        item.orgId === session.org.id &&
        item.status === "published",
    );
    if (!form) return { ok: false, error: "Publish a form before offering its fields." };
    datasets.push({
      orgId: session.org.id,
      formId: form.id,
      fieldIds: knownFields(form, input.ours.fieldIds),
    });
  }
  if (needTheirs) {
    if (!input.theirs?.fieldIds.length) {
      return { ok: false, error: "Choose at least one of their fields to read." };
    }
    const form = db.forms.find(
      (item) =>
        item.id === input.theirs?.formId &&
        item.orgId === partner.id &&
        item.status === "published",
    );
    if (!form) return { ok: false, error: "That form is not published." };
    datasets.push({
      orgId: partner.id,
      formId: form.id,
      fieldIds: knownFields(form, input.theirs.fieldIds),
    });
  }
  if (datasets.some((dataset) => dataset.fieldIds.length === 0)) {
    return { ok: false, error: "One of the chosen fields is not on that form." };
  }
  await proposeAgreementRecord({
    orgId: session.org.id,
    userId: session.user.id,
    partnerOrgId: partner.id,
    direction: input.direction,
    purpose,
    terms,
    datasets,
  });
  refresh(["/agreements", "/dashboard"]);
  return { ok: true };
}

function knownFields(form: FormTemplate, fieldIds: string[]) {
  const known = new Set(form.sections.flatMap((section) => section.fields.map((field) => field.id)));
  return fieldIds.filter((id) => known.has(id));
}

export async function decideAgreement(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.user.role !== "admin") bounce("/agreements", "Only an administrator can decide.");
  const result = await decideAgreementRecord({
    id: String(formData.get("id") || ""),
    orgId: session.org.id,
    decision: String(formData.get("decision") || ""),
  });
  if (result !== "ok") bounce("/agreements", "That agreement can no longer be changed.");
  refresh(["/agreements", "/network", "/dashboard"]);
  redirect("/agreements");
}

export async function noteNetworkView() {
  const session = await getSession();
  if (!session) return;
  await noteAccess({ userId: session.user.id, orgId: session.org.id });
}

export async function addPerson(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.user.role !== "admin") bounce("/people", "Only an administrator can add someone.");
  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const title = String(formData.get("title") || "").trim();
  const access = String(formData.get("access") || "member");
  const roleIds = formData.getAll("roleId").map(String);
  if (!name || !email || !title) bounce("/people", "A person needs a name, an email, and a job title.");
  if (password.length < 6) bounce("/people", "Use a password of at least 6 characters.");
  if (access !== "admin" && access !== "member") bounce("/people", "Choose member or administrator.");
  const result = await addColleague({
    orgId: session.org.id,
    name,
    email,
    password,
    title,
    access,
    roleIds,
  });
  if (result === "email") bounce("/people", "An account with that email already exists.");
  if (result === "role") bounce("/people", "Choose roles from this office.");
  refresh(["/people"]);
  redirect("/people");
}

export async function savePerson(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.user.role !== "admin") bounce("/people", "Only an administrator can change access.");
  const userId = String(formData.get("userId") || "");
  const access = String(formData.get("access") || "");
  const roleIds = formData.getAll("roleId").map(String);
  if (access !== "admin" && access !== "member") bounce("/people", "Choose member or administrator.");
  const result = await setColleague({
    orgId: session.org.id,
    userId,
    access,
    roleIds,
  });
  if (result === "missing") bounce("/people", "That person is not in your office.");
  if (result === "last-admin") {
    bounce("/people", "The office needs an administrator. Give someone else the job first.");
  }
  if (result === "role") bounce("/people", "Choose roles from this office.");
  refresh(["/people", "/cases", "/forms"]);
  redirect("/people");
}

export async function addRole(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.user.role !== "admin") bounce("/people", "Only an administrator can add a role.");
  const name = String(formData.get("name") || "").trim();
  const description = String(formData.get("description") || "").trim();
  if (!name) bounce("/people", "Give the role a name.");
  if (await roleNameInUse(session.org.id, name)) bounce("/people", "This office already has that role.");
  await createRole({ orgId: session.org.id, name, description });
  refresh(["/people", "/forms"]);
  redirect("/people");
}

export async function removeRole(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.user.role !== "admin") bounce("/people", "Only an administrator can remove a role.");
  const error = await deleteRole(session.org.id, String(formData.get("roleId") || ""));
  if (error) bounce("/people", error);
  refresh(["/people", "/forms"]);
  redirect("/people");
}
