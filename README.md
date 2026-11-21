# Casefolio

Multi-person forms for offices that still need a seal. Several people fill a case, approvers sign in order, and the sealed record can be checked later. Offices can agree, field by field, to read each other's sealed rows.

## Run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

The first request creates `data/db.json` with a pilot: a university, a municipal registry, a hospital, and a company. Every demo password is `bridge`.

| Person | Office | Email |
| --- | --- | --- |
| Amira Rahimi | Northbridge University | amira@northbridge.edu |
| Hassan Nouri | Harbor Municipal Registry | hassan@harbor.gov |
| Sara Lind | St. Linden Hospital | sara@stlinden.org |
| Nima Soltani | Kish Engineering | nima@kish.example |
| Leila Karimi | Applicant at Northbridge | leila@northbridge.edu |
| Reza Naderi | Guarantor, Harbor member | reza@harbor.gov |

Amira has a case waiting on the department head, and an active agreement with Harbor. Sara has proposed a health-clearance agreement that Amira can accept. Hassan has an open residence case with an invite at `/fill/landlord-demo`.
