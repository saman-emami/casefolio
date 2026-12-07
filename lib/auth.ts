import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { getDb } from "./db";
import * as schema from "./schema";

export const auth = betterAuth({
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL,
  database: drizzleAdapter(getDb(), {
    provider: "pg",
    schema,
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 4,
  },
  user: {
    additionalFields: {
      title: { type: "string", required: false, defaultValue: "", input: true },
      nationalId: { type: "string", required: false, defaultValue: "", input: true },
      phone: { type: "string", required: false, defaultValue: "", input: true },
    },
  },
  plugins: [nextCookies()],
});
