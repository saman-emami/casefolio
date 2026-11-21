"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { hashCase, hashPassword, newId, sealCode, verifyPassword } from "./crypto";
import { audit, readDb, updateDb } from "./db";
import { nextApproval } from "./queries";
import { clearSession, getSession, safeNext, setSession } from "./session";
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
  const db = readDb();
  const user = db.users.find((item) => item.email === email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return { error: "That email and password do not match." };
  }
  await setSession(user.id);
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
    return { error: "Fill in every field except national ID, which can wait." };
  }
  if (password.length < 6) {
    return { error: "Use a password of at least 6 characters." };
  }
  const existing = readDb().users.some((user) => user.email === email);
  if (existing) return { error: "An account with that email already exists." };
  const orgId = newId("org");
  const userId = newId("user");
  updateDb((db) => {
    db.orgs.push({ id: orgId, name: orgName, sector, city });
    db.users.push({
      id: userId,
      name,
      email,
      passwordHash: hashPassword(password),
      nationalId,
      phone: "",
      orgId,
      role: "admin",
      title,
    });
  });
  await setSession(userId);
  redirect("/dashboard");
}

export async function logout() {
  await clearSession();
  redirect("/");
}

export async function createForm() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.user.role !== "admin") bounce("/forms", "Only an administrator can design forms.");
  const now = new Date().toISOString();
  const id = newId("form");
  updateDb((db) => {
    db.forms.push({
      id,
      orgId: session.org.id,
      title: "Untitled form",
      description: "",
      status: "draft",
      createdAt: now,
      updatedAt: now,
      sections: [
        {
          id: newId("sec"),
          title: "Applicant",
          description: "",
          filledBy: "Applicant",
          fields: [
            { id: newId("fld"), label: "Full name", type: "text", required: true },
          ],
        },
      ],
      approvers: [{ id: newId("step"), role: "Registrar", order: 1 }],
    });
  });
  redirect(`/forms/${id}`);
}

export async function saveForm(input: {
  id: string;
  title: string;
  description: string;
  status: "draft" | "published";
  sections: Section[];
  approvers: { id: string; role: string }[];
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
    if (!section.title.trim() || !section.filledBy.trim()) {
      return { ok: false, error: "Every section needs a title and the person who fills it." };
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
  if (input.approvers.length === 0 || input.approvers.some((step) => !step.role.trim())) {
    return { ok: false, error: "Add at least one approver, with a role." };
  }
  const found = updateDb((db) => {
    const form = db.forms.find((item) => item.id === input.id && item.orgId === session.org.id);
    if (!form) return false;
    form.title = title;
    form.description = input.description.trim();
    form.status = input.status;
    form.sections = input.sections.map((section) => ({
      ...section,
      title: section.title.trim(),
      description: section.description.trim(),
      filledBy: section.filledBy.trim(),
      fields: section.fields.map((field) => ({
        ...field,
        label: field.label.trim(),
        options:
          field.type === "select"
            ? (field.options || []).map((option) => option.trim()).filter(Boolean)
            : undefined,
      })),
    }));
    form.approvers = input.approvers.map((step, index) => ({
      id: step.id,
      role: step.role.trim(),
      order: index + 1,
    }));
    form.updatedAt = new Date().toISOString();
    return true;
  });
  if (!found) return { ok: false, error: "That form is not in your office." };
  refresh([`/forms/${input.id}`, "/forms"]);
  return { ok: true };
}

export async function openCase(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/login");
  const formId = String(formData.get("formId") || "");
  const db = readDb();
  const form = db.forms.find((item) => item.id === formId && item.orgId === session.org.id);
  if (!form || form.status !== "published") {
    bounce("/forms", "Publish the form before opening a case.");
  }
  const id = newId("case");
  const now = new Date().toISOString();
  updateDb((store) => {
    store.cases.push({
      id,
      orgId: session.org.id,
      formId,
      title: form.title,
      status: "open",
      responses: [],
      approvals: [],
      audit: [
        audit(store, {
          actorId: session.user.id,
          action: "Opened",
          detail: `Case opened from ${form.title}.`,
        }),
      ],
      createdBy: session.user.id,
      createdAt: now,
      updatedAt: now,
    });
  });
  redirect(`/cases/${id}`);
}

function ownedCase(caseId: string, orgId: string) {
  const db = readDb();
  const file = db.cases.find((item) => item.id === caseId && item.orgId === orgId);
  const form = file ? db.forms.find((item) => item.id === file.formId) : undefined;
  return { file, form };
}

export async function saveSection(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/login");
  const caseId = String(formData.get("caseId") || "");
  const sectionId = String(formData.get("sectionId") || "");
  const token = String(formData.get("token") || "");
  const back = token ? `/fill/${token}` : `/cases/${caseId}`;
  const db = readDb();
  const file = db.cases.find((item) => item.id === caseId);
  const form = file ? db.forms.find((item) => item.id === file.formId) : undefined;
  const section = form?.sections.find((item) => item.id === sectionId);
  if (!file || !form || !section) bounce(back, "That section is no longer on the form.");
  const sameOffice = file.orgId === session.org.id;
  const invited = token
    ? db.invites.some((invite) => invite.token === token && invite.caseId === caseId && invite.sectionId === sectionId)
    : false;
  if (!sameOffice && !invited) bounce("/dashboard", "You do not have this section.");
  if (file.status === "sealed" || file.status === "approving") {
    bounce(back, "This file is locked while it is in approval or already sealed.");
  }
  const values: Record<string, string> = {};
  for (const field of section.fields) {
    const value = String(formData.get(`f_${field.id}`) ?? "").trim();
    if (field.required && !value) bounce(back, `“${field.label}” is required.`);
    values[field.id] = value;
  }
  const now = new Date().toISOString();
  updateDb((store) => {
    const current = store.cases.find((item) => item.id === caseId);
    if (!current) return;
    const next = {
      sectionId,
      userId: session.user.id,
      values,
      completedAt: now,
    };
    const index = current.responses.findIndex((item) => item.sectionId === sectionId);
    if (index >= 0) current.responses[index] = next;
    else current.responses.push(next);
    current.updatedAt = now;
    current.audit.push(
      audit(store, {
        actorId: session.user.id,
        action: `Completed ${section.title}`,
        detail: sameOffice ? "Completed inside the office." : "Filled from an invite link.",
      }),
    );
  });
  refresh([`/cases/${caseId}`, back, "/cases", "/dashboard"]);
  redirect(sameOffice ? `/cases/${caseId}` : `${back}?done=1`);
}

export async function requestApproval(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/login");
  const caseId = String(formData.get("caseId") || "");
  const { file, form } = ownedCase(caseId, session.org.id);
  if (!file || !form) bounce("/cases", "That case is not in your office.");
  if (file.status !== "open" && file.status !== "returned") {
    bounce(`/cases/${caseId}`, "This case is not waiting to be sent.");
  }
  const missing = form.sections.filter(
    (section) => !file.responses.some((response) => response.sectionId === section.id),
  );
  if (missing.length) {
    bounce(`/cases/${caseId}`, `Still waiting on ${missing.map((section) => section.title).join(", ")}.`);
  }
  const now = new Date().toISOString();
  updateDb((store) => {
    const current = store.cases.find((item) => item.id === caseId);
    if (!current) return;
    current.status = "approving";
    current.approvals = [];
    current.updatedAt = now;
    current.audit.push(
      audit(store, {
        actorId: session.user.id,
        action: "Sent for approval",
        detail: "Every section is complete.",
      }),
    );
  });
  refresh([`/cases/${caseId}`, "/cases", "/dashboard"]);
  redirect(`/cases/${caseId}`);
}

export async function signStep(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/login");
  const caseId = String(formData.get("caseId") || "");
  const stepId = String(formData.get("stepId") || "");
  const comment = String(formData.get("comment") || "").trim();
  if (session.user.role !== "admin") {
    bounce(`/cases/${caseId}`, "Only an administrator of this office can sign.");
  }
  const { file, form } = ownedCase(caseId, session.org.id);
  if (!file || !form) bounce("/cases", "That case is not in your office.");
  if (file.status !== "approving") bounce(`/cases/${caseId}`, "This case is not ready for a signature.");
  const step = nextApproval(form, file);
  if (!step || step.id !== stepId) {
    bounce(`/cases/${caseId}`, "Someone else must sign before this step.");
  }
  const now = new Date().toISOString();
  updateDb((store) => {
    const current = store.cases.find((item) => item.id === caseId);
    const currentForm = current
      ? store.forms.find((item) => item.id === current.formId)
      : undefined;
    if (!current || !currentForm) return;
    current.approvals.push({
      stepId,
      userId: session.user.id,
      decision: "signed",
      comment,
      signedAt: now,
    });
    current.updatedAt = now;
    current.audit.push(
      audit(store, {
        actorId: session.user.id,
        action: `Signed as ${step.role}`,
        detail: comment || "Signed without a note.",
      }),
    );
    const following = nextApproval(currentForm, current);
    if (!following) {
      const hash = hashCase(current);
      current.status = "sealed";
      current.seal = {
        code: sealCode(hash),
        hash,
        sealedAt: now,
        sealedBy: session.user.id,
      };
      current.audit.push(
        audit(store, {
          actorId: session.user.id,
          action: "Sealed",
          detail: "The record was sealed and given a verification code.",
        }),
      );
    }
  });
  refresh([`/cases/${caseId}`, "/cases", "/records", "/dashboard", "/network"]);
  redirect(`/cases/${caseId}`);
}

export async function returnCase(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/login");
  const caseId = String(formData.get("caseId") || "");
  const comment = String(formData.get("comment") || "").trim();
  if (!comment) bounce(`/cases/${caseId}`, "Say what needs to change before you return the file.");
  if (session.user.role !== "admin") bounce(`/cases/${caseId}`, "Only an administrator can return a file.");
  const { file } = ownedCase(caseId, session.org.id);
  if (!file || file.status !== "approving") {
    bounce(`/cases/${caseId}`, "Only a file in approval can be returned.");
  }
  const now = new Date().toISOString();
  updateDb((store) => {
    const current = store.cases.find((item) => item.id === caseId);
    if (!current) return;
    current.status = "returned";
    current.approvals = [];
    current.updatedAt = now;
    current.audit.push(
      audit(store, {
        actorId: session.user.id,
        action: "Returned",
        detail: comment,
      }),
    );
  });
  refresh([`/cases/${caseId}`, "/cases", "/dashboard"]);
  redirect(`/cases/${caseId}`);
}

export async function createInvite(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/login");
  const caseId = String(formData.get("caseId") || "");
  const sectionId = String(formData.get("sectionId") || "");
  const { file, form } = ownedCase(caseId, session.org.id);
  const section = form?.sections.find((item) => item.id === sectionId);
  if (!file || !section) bounce("/cases", "That section is not in your office.");
  if (file.status === "sealed") bounce(`/cases/${caseId}`, "A sealed file does not take new links.");
  updateDb((store) => {
    const exists = store.invites.find(
      (invite) => invite.caseId === caseId && invite.sectionId === sectionId,
    );
    if (exists) return;
    store.invites.push({
      token: newId("inv"),
      caseId,
      sectionId,
      createdBy: session.user.id,
      createdAt: new Date().toISOString(),
    });
  });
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
  const db = readDb();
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
  updateDb((store) => {
    store.agreements.push({
      id: newId("agr"),
      proposerOrgId: session.org.id,
      partnerOrgId: partner.id,
      status: "proposed",
      direction: input.direction,
      datasets,
      purpose,
      terms,
      createdBy: session.user.id,
      createdAt: new Date().toISOString(),
    });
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
  const id = String(formData.get("id") || "");
  const decision = String(formData.get("decision") || "");
  if (session.user.role !== "admin") bounce("/agreements", "Only an administrator can decide.");
  const now = new Date().toISOString();
  const result = updateDb((db) => {
    const agreement = db.agreements.find((item) => item.id === id);
    if (!agreement) return "missing";
    if (decision === "revoke") {
      const party =
        agreement.proposerOrgId === session.org.id || agreement.partnerOrgId === session.org.id;
      if (!party || agreement.status !== "active") return "bad";
      agreement.status = "revoked";
      agreement.decidedAt = now;
      return "ok";
    }
    if (agreement.partnerOrgId !== session.org.id || agreement.status !== "proposed") return "bad";
    if (decision !== "active" && decision !== "declined") return "bad";
    agreement.status = decision;
    agreement.decidedAt = now;
    return "ok";
  });
  if (result !== "ok") bounce("/agreements", "That agreement can no longer be changed.");
  refresh(["/agreements", "/network", "/dashboard"]);
  redirect("/agreements");
}

export async function noteNetworkView() {
  const session = await getSession();
  if (!session) return;
  const now = Date.now();
  updateDb((db) => {
    const active = db.agreements.filter(
      (agreement) =>
        agreement.status === "active" &&
        (agreement.proposerOrgId === session.org.id ||
          agreement.partnerOrgId === session.org.id) &&
        agreement.datasets.some((dataset) => dataset.orgId !== session.org.id),
    );
    for (const agreement of active) {
      const recent = db.accessLog.find((event) => {
        if (event.actorId !== session.user.id || event.agreementId !== agreement.id) return false;
        return now - new Date(event.at).getTime() < 60_000;
      });
      if (recent) continue;
      const partnerId =
        agreement.proposerOrgId === session.org.id
          ? agreement.partnerOrgId
          : agreement.proposerOrgId;
      const partner = db.orgs.find((org) => org.id === partnerId);
      db.accessLog.push({
        id: newId("acc"),
        at: new Date().toISOString(),
        actorId: session.user.id,
        agreementId: agreement.id,
        detail: `Opened ${partner?.name ?? "a partner"} records under this agreement.`,
      });
    }
    if (db.accessLog.length > 300) db.accessLog.splice(0, db.accessLog.length - 300);
  });
}
