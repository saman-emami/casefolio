# Casefolio: demo walkthrough

A step-by-step script for showing Casefolio while sharing your screen. It follows the real order of using the app, from designing a form to joining two offices' data, in about 12 minutes. The demo data is already placed at every stage, so you only click and type a few words.

## The story

Two small offices anyone can picture:

- **Northfield Bank** lends money.
- **Summit Logistics** is an employer.

To approve a loan, the bank must be sure the applicant really works at the company, and the company already knows that. Both offices hold the same fact about a person: the **employee number**. That shared fact is what lets their records be joined once they agree to share.

One-sentence pitch:

> Several people fill out one case, approvers sign in order, the case is sealed with a code anyone can check, and two offices can agree to read each other's sealed records.

## Before you present

1. Run `npm run reset-demo`, then `npm run dev`, and open <http://localhost:3000>. Reset again before every run, because the demo changes the data. The command reseeds Postgres from `lib/seed.ts`.
2. Open two browser windows, one normal and one Private. That way two people can be signed in at once.
3. Zoom the browser to 150%, go fullscreen with `F11`, and turn off notifications.

### Accounts (password for all: `demo`)

| Person | Office | Access | Roles they hold | Email |
| --- | --- | --- | --- | --- |
| Maya Patel | Northfield Bank | **Administrator** | Applicant, Credit analyst, Loan officer, Credit committee, Branch manager | `maya@northfield.example` |
| Ben Carter | Northfield Bank | Member | Clerk | `ben@northfield.example` |
| Daniel Kim | Summit Logistics | **Administrator** | HR manager, Finance director | `daniel@summit.example` |
| Lee Wong | Summit Logistics | Member | HR assistant | `lee@summit.example` |

Administrators design forms, manage people and roles, return cases, and make agreements. Filling a part or signing a step requires that role. Maya holds both Loan officer and Credit committee, so she can still sign both steps. Ben is only a clerk, so the app refuses if he tries to sign.

### What is already prepared

| Where | What is waiting | Used in |
| --- | --- | --- |
| Bank, **Forms** | "Loan application" form, published | Steps 1 and 2 |
| Bank, **Forms** | "Account closure request", a draft | Step 1 |
| Bank, **Cases** | "Loan: Sam Okafor": applicant and credit review filled, employer part empty, invite link ready (`/fill/employer-demo`) | Steps 3 and 4 |
| Bank, **Cases** | "Loan: Jordan Ellis": one of two signatures done | Step 5 |
| Bank, **Cases** | "Loan: Taylor Reed" and "Loan: Riley Chen": sealed | Step 6 |
| Employer | "Employment certificate" form and three sealed certificates (Taylor, Riley, Sam) | Steps 7 and 8 |
| Employer, **Agreements** | A proposal to the bank, waiting to be accepted | Step 7 |

## Steps, in the order the app is used

### Step 1: Design a form (2 minutes)

Log in as **Maya** (`maya@northfield.example`) in the main window.

1. Open **Forms**. Show "Loan application" and open it.
   - It has three sections, and each section says who fills it: the applicant, a credit analyst at the bank, and the employer.
   - At the bottom is the signing order: Loan officer, then Credit committee.
2. Go back and open the draft **"Account closure request"**. It has one section and one signer.
3. Click **Publish**. Say: "This is all it takes to create a form: sections, who fills them, who signs."
4. Optional: click **New form** to show how an empty form starts. Do not build it out.

### Step 2: Open a case from the form (30 seconds)

On **Forms**, click **Open a case** on "Loan application". A new, empty case appears. Say: "A form is a template. A case is one real loan." Do not fill it in.

### Step 3: Fill in the parts (1 minute)

Open **"Loan: Sam Okafor"** in **Cases**.

- The **Applicant** and **Credit review** sections are already filled in. Point out "Completed by Maya Patel" under each.
- The **Employment** section is empty. It is filled by the employer, who is not part of the bank.
- Optional: change one answer in Credit review and submit again to show that a part can be replaced while the case is open.

### Step 4: Invite an outsider (2 minutes)

The bank does not create an account for the employer's people. It sends a link.

1. On Sam's page, under Employment, point at the invite link `/fill/employer-demo` and the **Copy** button.
2. In the Private window, open `http://localhost:3000/fill/employer-demo` and sign in as **Daniel** (`daniel@summit.example`). Daniel must be from a different office, otherwise the app sends him to the case itself.
3. Show that Daniel sees **only** the Employment part, and nothing else in the loan.
4. Fill it in: employer `Summit Logistics`, job title `Fleet analyst`, monthly income `3000`. Submit.
5. Back in Maya's window, refresh Sam's case. All three parts are in.

### Step 5: Send for approval and sign (2 minutes)

1. On Sam's page, click **Send for approval**.
2. Sign as **Loan officer**, with a short comment. The next step, Credit committee, is now waiting.
   - Point out that signing is strictly in order.
3. Open **"Loan: Jordan Ellis"**. It already has the first signature. Sign as **Credit committee**.
4. Jordan's loan seals itself and gets a verification code. Say: "The last signature seals the record."

Extra points to make:

- An admin can **Return** a case, but must say what needs to change.
- Try signing as Ben (a clerk). The app refuses, because he does not hold Credit committee.

### Step 6: Check a seal, publicly (1 minute)

This is the best moment of the demo.

1. In **Records**, copy the seal code of "Loan: Taylor Reed" (it looks like `CF-XXXX-XXXX`).
2. In a window where nobody is signed in (a fresh Private window), open `http://localhost:3000/verify/<code>`.
3. The page says **Genuine**, shows who signed, a fingerprint, and a QR code, but not the answers.

Say: "Print this code on a paper approval and anyone can check it later."

Optional tamper demo, practice first:

1. With the database running, change one sealed answer:

```bash
docker compose exec postgres psql -U casefolio -d casefolio -c "UPDATE case_response SET values = jsonb_set(values, '{f_ap_amount}', '\"1\"') WHERE case_id = 'case_loan_taylor' AND section_id = 'sec_applicant';"
```

2. Reload the verify page. It now says **Altered since it was sealed**.
3. Run `npm run reset-demo` afterwards.

### Step 7: Agree to share (2 minutes)

Now the second office. In the Private window, sign in as **Daniel** and open **Agreements**.

1. Show the company's proposal to the bank. It names exact fields:
   - Company offers: name, employee number, employed since, contract type.
   - Monthly income is **not** shared. The bank offers nothing: it only reads.
2. In Maya's window, open **Agreements**, read the purpose and terms, and click **Accept**.
3. Mention that either side can **Revoke** later.

If you want to show proposing too, click **Propose an agreement** as Maya. Choose the company, pick fields, and send it. Do this only if you have time.

### Step 8: Join the data (2 minutes)

As Maya, open **Network**.

1. The bank now sees the company's sealed employment certificates, limited to the agreed fields.
2. Search for `E-1003`. That is Sam's employee number: the company's sealed certificate shows up with the same number that is on Sam's loan application. Say: "The employee number links the two offices' records. Nobody phoned HR, and nobody retyped Sam." Then search `E-1004` (Jordan) to show an applicant with no certificate yet: "No sealed rows match."
3. Scroll to **Who has looked**. Maya's visit was logged automatically.
4. As Daniel, open **Network**. The company reads nothing from the bank, but sees in the log that the bank looked.

Say: "The other office always knows who looked at its data."

### Step 9: Wrap up (30 seconds)

1. Everyone only sees their own part.
2. Every sealed case can be checked later, even from paper.
3. Nothing is shared until both offices agree, and every look is logged.

## Tips

- Say what you are about to click before you click it.
- Rehearse twice, and run `npm run reset-demo` after each rehearsal.
- Record a backup screen capture of one full run.
- All names, offices, emails, and employee numbers are made up.
- The interface is English only.

## If something goes wrong

| Problem | Fix |
| --- | --- |
| The data is messed up | `npm run reset-demo`, then refresh. |
| A page errors out | Refresh. If it persists, restart `npm run dev`. |
| After login you land on the case, not the invite form | That user is in the same office. Use someone from the other office. |
| The Network page is empty | The agreement is not accepted yet. Do Step 7 first. |
| Projector or laptop trouble | Play your backup recording. |

## Checklist

- [ ] `npm run reset-demo` done, server running
- [ ] Two browser windows ready, one Private
- [ ] Zoom 150%, fullscreen, notifications off
- [ ] Accounts table within reach
- [ ] Backup recording ready
