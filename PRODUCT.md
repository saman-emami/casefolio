# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Office staff who still need a seal: loan officers, HR managers, clerks, and the people outside the office who fill one part of a file. The demo is staffed by Northfield Bank and Summit Logistics. These offices and people are fictional.

## Product Purpose

Several people fill one case, approvers sign in order, and the sealed record can be checked later, including from paper. Offices can agree, field by field, to read each other's sealed rows.

## Positioning

A sealed file is the record. Nothing is shared until both offices accept an agreement that names the fields, and every look at those rows is written to an access log.

## Operating Context

A desk with forms, cases, records, agreements, and a network view. Invites are links. The public check resolves a seal code without showing the answers. Demo password for every account is `demo`.

## Capabilities and Constraints

Forms are a sequence of parts, each filled by someone who holds that role, then a sequence of signatures. A case seals itself after the last signature. Either office can revoke an agreement. Local development uses Docker Postgres. Any `DATABASE_URL`, including Neon, runs the same schema. Do not invent customers, prices, or review quotes.

## Brand Commitments

The name is Casefolio. The interface follows the visual language of vercel.com: black ground, Geist, hairline borders, white primary actions, and a quiet product console. The mark is Casefolio's own sealed document, not Vercel's triangle.

## Evidence on Hand

Pilot people, offices, and cases live in the app and in `README.md`. There are no photographs, testimonials, or pricing.

## Product Principles

- The seal is checkable later, or it is not a record.
- Each person sees their own part.
- Shared fields are named, accepted by both sides, and logged.
- Paper still has to work: a code and a QR resolve the same check.
