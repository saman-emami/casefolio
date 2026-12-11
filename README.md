# Casefolio

Paperwork several people fill, several people sign, and anyone can check later.

A form is a template: sections, the role that fills each one, and the roles that sign afterwards, in order. A case is one real file opened from that form. People outside the office fill their part through a link and see nothing else. The last signature seals the case. The seal is a code and a hash of the answers and signatures. Open `/verify/<code>` — or scan the QR — and the page says whether the record is still the one that was sealed. It does not show the answers.

Nothing leaves an office until both sides accept an agreement that names the fields. Every look at those rows is written to an access log. Either office can revoke the agreement.

The demo is two fictional offices, Northfield Bank and Summit Logistics, with cases already sitting at every stage. `WALKTHROUGH.md` is the screen-share script.

## Desk

| Page | What it is |
| --- | --- |
| Forms | Draft and publish a form. Open a case from a published one. |
| Cases | Fill a section, send a case for approval, sign the next step, or return it with a note. |
| Records | Sealed cases and their codes. |
| People | Members, administrators, and the roles an office uses. |
| Agreements | Propose, accept, decline, or revoke a field-by-field share. |
| Network | Read the other office's sealed rows, limited to the agreed fields, and see who looked. |
| `/fill/<token>` | The outsider's view of one section. |
| `/verify/<code>` | Public check. No account required. |

Signing and filling require the role named on that step. Administrator is a separate access level: form design, people, returns, and agreements.

## Run

Node 20 or newer, and Docker if you want the local database.

```bash
npm install
cp .env.example .env
npm run reset-demo
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and sign in. Every demo password is `demo`.

`npm run reset-demo` applies migrations and reloads the demo. When `DATABASE_URL` points at `localhost`, it also starts the Postgres container from `docker-compose.yml`. Point `DATABASE_URL` at any other Postgres, including Neon, and the same app uses that database instead. Run `npm run reset-demo` again whenever the demo data needs to be put back. It truncates the tables first.

| Person | Office | Access | Roles | Email |
| --- | --- | --- | --- | --- |
| Maya Patel | Northfield Bank | Administrator | Applicant, Credit analyst, Loan officer, Credit committee, Branch manager | maya@northfield.example |
| Ben Carter | Northfield Bank | Member | Clerk | ben@northfield.example |
| Daniel Kim | Summit Logistics | Administrator | HR manager, Finance director | daniel@summit.example |
| Lee Wong | Summit Logistics | Member | HR assistant | lee@summit.example |

Use two browser windows, one private, when you want two people signed in at once. An invite only stays on the fill page for someone from the other office.

## Environment

Copy `.env.example`. The three values the app reads:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Postgres connection string. |
| `BETTER_AUTH_SECRET` | Signs session cookies. Use a long random value outside local development. |
| `BETTER_AUTH_URL` | Public origin, `http://localhost:3000` locally. |

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Next.js dev server. |
| `npm run build` / `npm start` | Production build and server. |
| `npm run lint` | ESLint. |
| `npm run db:up` | Start local Postgres and wait until it is ready. |
| `npm run db:generate` | Write a Drizzle migration from `lib/schema.ts`. |
| `npm run db:migrate` | Apply migrations. |
| `npm run reset-demo` | Migrate, wipe, and seed. |

## Layout

```
app/            routes: marketing, auth, desk, fill, verify
components/     desk UI and the form builder
lib/schema.ts   Postgres tables
lib/actions.ts  mutations
lib/queries.ts  reads
lib/seed.ts     demo offices, forms, and cases
drizzle/        migrations
scripts/        reset-demo
```

Stack: Next.js, React, Postgres, Drizzle, Better Auth, Tailwind.
