---
name: Casefolio
description: Sealed multi-person files for offices.
colors:
  background: "#000000"
  foreground: "#ededed"
  card: "#0a0a0a"
  muted: "#a1a1a1"
  border: "#2e2e2e"
  primary: "#ededed"
  primary-foreground: "#0a0a0a"
  success: "#3ecf8e"
  warning: "#f5a524"
  destructive: "#ff5c5c"
typography:
  display:
    fontFamily: "Geist, sans-serif"
    fontSize: "3.75rem"
    fontWeight: 500
    lineHeight: 1.02
    letterSpacing: "-0.04em"
  body:
    fontFamily: "Geist, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
  mono:
    fontFamily: "Geist Mono, ui-monospace, monospace"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: "0em"
rounded:
  control: "6px"
  card: "12px"
  pill: "999px"
spacing:
  page: "24px"
  section: "96px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.control}"
    padding: "0 12px"
    height: "32px"
  button-primary-hover:
    backgroundColor: "#ffffff"
    textColor: "{colors.primary-foreground}"
  button-hero:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.pill}"
    height: "40px"
    padding: "0 16px"
  card:
    backgroundColor: "{colors.card}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.card}"
    padding: "24px"
---

## Overview

Casefolio uses the same black, Geist, hairline system as Vercel's site. Marketing pages are a wide black canvas with a large headline, a glowing mark, and the product shown as a live file. The desk is a dark console: a 240px sidebar, sentence-case titles, and status pills. One mark, one button pair, one radius scale.

## Colors

The ground is `#000000`. Text is `#ededed`. Secondary text is `#a1a1a1`, which stays above 4.5:1 on black. Cards and inputs sit on `#0a0a0a` with a `#2e2e2e` hairline. The primary action is near-white on near-black. Success, warning, and destructive are used as text and as 15% fills on pills and banners, not as page color.

## Typography

Geist Sans for everything that is read. Geist Mono only for seal codes, emails, and hashes. Display headings are weight 500 with tracking of -0.04em. Body copy stays at 16px on the marketing page and 14px in the desk. Do not set a second display face.

## Layout

Marketing content sits in a 72rem column with 24px side padding. The first screen is the headline, the mark, two actions, and the pilot offices. Later sections are a product panel beside a list, then a close. The desk is a 240px sidebar and a content column capped near 64rem. On a phone the sidebar becomes a wrapping bar above the page.

## Elevation & Depth

Depth is a 1px border. Do not add a shadow under a bordered card. The only luminous surface is the hero mark: a radial white glow that breathes and drifts a short distance with the pointer. It is still, and fully visible, when reduced motion is on.

## Shapes

Controls are 6px. Cards and panels are 12px. Marketing calls to action are pills. Status is a full pill with a 6px dot.

## Components

The mark is a document with a seal, stroked in the current text color. Nav items pair a 16px line icon with a 14px label; the active item is a white 8% fill. Buttons brighten on hover and step down 1px on press. Inputs are 40px, card-colored, with a hairline and a quiet focus ring. Status pills: green for sealed, active, and published; amber for in approval and proposed; red for returned, declined, and revoked.

## Do's and Don'ts

Do show the file, the seal, and the agreement as the product. Do keep motion on the marketing first view and on hover or press feedback. Don't pulse status in the desk. Don't add eyebrows above headings, a second typeface, or a copy of Vercel's triangle.
