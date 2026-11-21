import { cookies } from "next/headers";
import { readSignedUserId, signUserId } from "./crypto";
import { readDb } from "./db";
import type { Org, PublicUser } from "./types";

const COOKIE = "cf_session";

export type Session = {
  user: PublicUser;
  org: Org;
};

export async function setSession(userId: string) {
  const jar = await cookies();
  jar.set(COOKIE, signUserId(userId), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function clearSession() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export async function getSession(): Promise<Session | null> {
  const jar = await cookies();
  const userId = readSignedUserId(jar.get(COOKIE)?.value);
  if (!userId) return null;
  const db = readDb();
  const user = db.users.find((item) => item.id === userId);
  const org = user ? db.orgs.find((item) => item.id === user.orgId) : null;
  if (!user || !org) return null;
  const { passwordHash, ...publicUser } = user;
  void passwordHash;
  return { user: publicUser, org };
}

export function safeNext(value: FormDataEntryValue | null) {
  const next = String(value || "");
  if (!next.startsWith("/") || next.startsWith("//")) return "/dashboard";
  return next;
}
