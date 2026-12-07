# Casefolio

Multi-person forms for offices that still need a seal. Several people fill a case, approvers sign in order, and the sealed record can be checked later. Offices can agree, field by field, to read each other's sealed rows.

## Run

```bash
npm install
cp .env.example .env
npm run reset-demo
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

`npm run reset-demo` starts the local Postgres container, applies migrations, and loads the demo. Set `DATABASE_URL` to any Postgres, including Neon, and the same app uses that database instead. Every demo password is `demo`. Run `npm run reset-demo` again whenever the demo data needs to be put back.

| Person | Office | Access | Roles | Email |
| --- | --- | --- | --- | --- |
| Maya Patel | Northfield Bank | Administrator | Applicant, Credit analyst, Loan officer, Credit committee, Branch manager | maya@northfield.example |
| Ben Carter | Northfield Bank | Member | Clerk | ben@northfield.example |
| Daniel Kim | Summit Logistics | Administrator | HR manager, Finance director | daniel@summit.example |
| Lee Wong | Summit Logistics | Member | HR assistant | lee@summit.example |

The data is placed at every stage of the workflow, so a live demo needs only a few clicks. See `WALKTHROUGH.md` for the script.
