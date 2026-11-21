import {
  createHash,
  createHmac,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import type { CaseFile } from "./types";

const SECRET = process.env.CASEFOLIO_SECRET || "casefolio-pilot-secret";

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 32).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const next = scryptSync(password, salt, 32);
  const prev = Buffer.from(hash, "hex");
  if (prev.length !== next.length) return false;
  return timingSafeEqual(prev, next);
}

export function signUserId(userId: string) {
  const mac = createHmac("sha256", SECRET).update(userId).digest("hex");
  return `${userId}.${mac}`;
}

export function readSignedUserId(value: string | undefined | null) {
  if (!value) return null;
  const dot = value.lastIndexOf(".");
  if (dot <= 0) return null;
  const userId = value.slice(0, dot);
  const mac = value.slice(dot + 1);
  const expected = createHmac("sha256", SECRET).update(userId).digest("hex");
  const a = Buffer.from(mac);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  return userId;
}

export function hashCase(
  file: Pick<CaseFile, "id" | "formId" | "responses" | "approvals">,
) {
  const body = {
    id: file.id,
    formId: file.formId,
    responses: [...file.responses]
      .map((response) => ({
        sectionId: response.sectionId,
        userId: response.userId,
        completedAt: response.completedAt,
        values: Object.fromEntries(
          Object.entries(response.values).sort(([a], [b]) => a.localeCompare(b)),
        ),
      }))
      .sort((a, b) => a.sectionId.localeCompare(b.sectionId)),
    approvals: [...file.approvals]
      .map((approval) => ({
        stepId: approval.stepId,
        userId: approval.userId,
        decision: approval.decision,
        comment: approval.comment,
        signedAt: approval.signedAt,
      }))
      .sort((a, b) => a.stepId.localeCompare(b.stepId)),
  };
  return createHash("sha256").update(JSON.stringify(body)).digest("hex");
}

export function sealCode(hash: string) {
  return `CF-${hash.slice(0, 4).toUpperCase()}-${hash.slice(4, 8).toUpperCase()}`;
}

export function newId(prefix: string) {
  return `${prefix}_${randomBytes(6).toString("hex")}`;
}
