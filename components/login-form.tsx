"use client";

import { useState } from "react";
import Link from "next/link";
import { useActionState } from "react";
import { cn } from "cn";
import { login } from "@/lib/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldSeparator } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ErrorNote } from "./error-note";

const pilots = [
  ["Amira", "amira@northbridge.edu"],
  ["Hassan", "hassan@harbor.gov"],
  ["Sara", "sara@stlinden.org"],
  ["Nima", "nima@kish.example"],
] as const;

function FileThenSeal() {
  return (
    <div className="sign-story relative h-14 w-40" aria-hidden="true">
      <span className="sign-line top-1 w-full" data-beat="1" />
      <span className="sign-line top-6 w-4/5" data-beat="2" />
      <span className="sign-line top-11 w-[58%]" data-beat="3" />
      <svg className="sign-seal absolute top-7 right-0 size-7" viewBox="0 0 28 28">
        <circle cx="14" cy="14" r="10" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path
          d="M9.6 14.2 12.4 17 18.5 11"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

export function LoginForm({
  next,
  className,
  ...props
}: React.ComponentProps<"div"> & { next?: string }) {
  const [state, action, pending] = useActionState(login, null);
  const [email, setEmail] = useState("");

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card className="overflow-hidden p-0">
        <CardContent className="grid p-0 md:grid-cols-2">
          <form action={action} className="p-6 md:p-8">
            <input type="hidden" name="next" value={next || ""} />
            <FieldGroup>
              <div className="flex flex-col items-center gap-2 text-center">
                <h1 className="text-2xl font-medium tracking-tight">Sign in to an office</h1>
                <p className="text-balance text-sm text-muted-foreground">
                  The pilot is already staffed. Every password is{" "}
                  <span className="font-mono text-foreground">bridge</span>.
                </p>
              </div>
              <Field>
                <FieldLabel htmlFor="email">Email</FieldLabel>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  placeholder="amira@northbridge.edu"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="password">Password</FieldLabel>
                <Input id="password" name="password" type="password" autoComplete="current-password" required />
              </Field>
              <ErrorNote message={state?.error} />
              <Field>
                <Button type="submit" disabled={pending}>
                  {pending ? "Checking…" : "Sign in"}
                </Button>
              </Field>
              <FieldSeparator className="*:data-[slot=field-separator-content]:bg-card">
                Or open a pilot desk
              </FieldSeparator>
              <Field className="grid grid-cols-2 gap-3">
                {pilots.map(([name, address]) => (
                  <Button key={address} variant="outline" type="button" onClick={() => setEmail(address)}>
                    {name}
                  </Button>
                ))}
              </Field>
              <FieldDescription className="text-center">
                New office? <Link href="/signup">Create one</Link>
              </FieldDescription>
            </FieldGroup>
          </form>
          <div className="relative hidden flex-col items-center justify-center gap-8 bg-muted px-8 py-10 text-center md:flex">
            <FileThenSeal />
            <div className="max-w-[16rem]">
              <p className="text-lg font-medium tracking-tight">A file, then a seal.</p>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Several people fill one case. Approvers sign in order. The last signature seals the record.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
      <FieldDescription className="px-6 text-center">
        Also: leila@northbridge.edu filled the applicant part. reza@harbor.gov filled the guarantor part.
      </FieldDescription>
    </div>
  );
}
