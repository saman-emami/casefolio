"use client";

import { useActionState } from "react";
import { login, signup } from "@/lib/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ErrorNote } from "./error-note";

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(login, null);
  return (
    <form action={action} className="grid gap-3">
      <input type="hidden" name="next" value={next || ""} />
      <label className="grid gap-1.5 text-sm">
        Email
        <Input name="email" type="email" autoComplete="username" required />
      </label>
      <label className="grid gap-1.5 text-sm">
        Password
        <Input name="password" type="password" autoComplete="current-password" required />
      </label>
      <ErrorNote message={state?.error} />
      <Button className="mt-2 h-10" disabled={pending}>
        {pending ? "Checking…" : "Sign in"}
      </Button>
    </form>
  );
}

export function SignupForm() {
  const [state, action, pending] = useActionState(signup, null);
  return (
    <form action={action} className="grid gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1.5 text-sm">
          Your name
          <Input name="name" required />
        </label>
        <label className="grid gap-1.5 text-sm">
          Job title
          <Input name="title" placeholder="Registrar" required />
        </label>
      </div>
      <label className="grid gap-1.5 text-sm">
        Email
        <Input name="email" type="email" autoComplete="email" required />
      </label>
      <label className="grid gap-1.5 text-sm">
        Password
        <Input name="password" type="password" autoComplete="new-password" required minLength={6} />
      </label>
      <label className="grid gap-1.5 text-sm">
        National ID
        <Input name="nationalId" placeholder="Checked once, then kept on the account" />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1.5 text-sm">
          Organization
          <Input name="orgName" required />
        </label>
        <label className="grid gap-1.5 text-sm">
          City
          <Input name="city" required />
        </label>
      </div>
      <label className="grid gap-1.5 text-sm">
        Sector
        <select name="sector" className="h-10 rounded-lg border border-input bg-card px-2 text-sm" defaultValue="University">
          {["University", "Municipality", "Hospital", "Bank", "Company", "Other"].map((sector) => (
            <option key={sector}>{sector}</option>
          ))}
        </select>
      </label>
      <ErrorNote message={state?.error} />
      <Button className="mt-2 h-10" disabled={pending}>
        {pending ? "Creating the office…" : "Create the office"}
      </Button>
    </form>
  );
}
