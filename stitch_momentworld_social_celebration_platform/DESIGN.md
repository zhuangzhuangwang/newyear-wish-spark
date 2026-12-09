---
name: MomentWorld
description: A midnight celebration world where wishes arrive as small, luminous rituals.
colors:
  midnight: "#10152f"
  midnight-raised: "#211b42"
  surface: "#2a2252"
  surface-high: "#342b63"
  lavender: "#b9a6ed"
  lavender-dim: "#8475b3"
  gold: "#e8bf73"
  gold-light: "#f7dfa8"
  gold-dark: "#b68c41"
  burgundy: "#792b38"
  burgundy-dark: "#541b25"
  parchment: "#fff1d8"
  ink: "#2a1e24"
  outline: "#514477"
  success: "#9ee6c7"
  danger: "#ffb4ab"
typography:
  display:
    fontFamily: "Playfair Display, Georgia, serif"
    fontSize: "clamp(38px, 6vw, 66px)"
    fontWeight: 600
    lineHeight: 1.12
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Playfair Display, Georgia, serif"
    fontSize: "clamp(24px, 5vw, 30px)"
    fontWeight: 600
    lineHeight: 1.2
  body:
    fontFamily: "Inter, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Inter, sans-serif"
    fontSize: "11px"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "0.24em"
rounded:
  control: "999px"
  field: "12px"
  card: "20px"
  modal: "22px"
spacing:
  compact: "8px"
  control: "12px"
  standard: "16px"
  spacious: "24px"
components:
  button-gold:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.midnight}"
    rounded: "{rounded.control}"
    padding: "0 23px"
    height: "48px"
  button-outline:
    backgroundColor: "{colors.midnight-raised}"
    textColor: "{colors.parchment}"
    rounded: "{rounded.control}"
    padding: "0 23px"
    height: "48px"
  input:
    backgroundColor: "#1c1939"
    textColor: "{colors.parchment}"
    rounded: "{rounded.field}"
    padding: "12px 14px"
    height: "48px"
---

# Design System: MomentWorld

## Overview

**Creative North Star: "Magical Midnight"**

MomentWorld treats a celebration calendar as a quiet night ritual. Midnight blue and deep purple create the dark sky; a burgundy door, champagne-gold hardware, and warm light make each reveal feel discovered rather than announced. Playfair Display gives wishes a keepsake quality, while Inter keeps controls and supporting details clear.

The visual world stays consistent from the twelve-door calendar into the owner’s wish reveal. The modal frames one door and its separate envelope above an ivory note. The reveal sequence makes the wish legible in a human order: door, glow, envelope and broken seal, unfolding note, sender, then message. On reduced-motion systems, the completed wish is shown directly.

**Key Characteristics:**
- Night-sky blue and purple surfaces with restrained star-like glints.
- Redwood-burgundy doors and champagne-gold light and hardware.
- Warm ivory/parchment paper against a dark modal.
- Storybook display type paired with practical sans-serif controls.

## Colors

A cool, layered night palette carries the interface; warm gold, burgundy, and parchment reserve attention for doors and wishes.

### Primary
- **Midnight Blue** (#10152f): Main page canvas and the deepest framing color.
- **Deep Purple Surface** (#2a2252): Raised panels and modal interior.
- **Champagne Gold** (#e8bf73): Primary action, progress, hardware, and reveal light.
- **Redwood Burgundy** (#792b38): Door faces, wax, and celebratory accents.

### Secondary
- **Soft Lavender** (#b9a6ed): Quiet navigation, secondary emphasis, and secondary controls.

### Neutral
- **Warm Parchment** (#fff1d8): Wish paper and high-contrast text on dark surfaces.
- **Dark Plum Ink** (#2a1e24): Text printed on the wish card.
- **Purple Outline** (#514477): Subtle borders that separate dark layers.

**The Warmth Is the Signal Rule.** Keep gold and parchment concentrated around meaningful actions, door hardware, and the wish itself so they remain luminous against the night palette.

## Typography

**Display Font:** Playfair Display (with Georgia, serif fallback)
**Body Font:** Inter (with sans-serif fallback)
**Label/Mono Font:** Inter (no separate mono face)

**Character:** Playfair Display gives titles and wish text a personal, keepsake voice. Inter carries navigation, labels, metadata, and controls without competing with the message.

### Hierarchy
- **Display** (600, clamp(38px, 6vw, 66px), 1.12): Landing and major page titles.
- **Headline** (600, clamp(34px, 5vw, 52px), 1.13): Owner calendar title.
- **Title** (600, clamp(24px, 5vw, 30px), 1.2): Modal and card headings.
- **Body** (400, 14px, 1.6): Instructions and supporting copy; longer text stays readable through wrapping.
- **Label** (600, 11px, 1.3, 0.24em tracking, uppercase): Small gold section eyebrows.

**The Keepsake Type Rule.** Use Playfair Display for titles and wish copy; reserve Inter for interface information and controls.

## Layout

The application uses a centered content column up to 1200px (1280px in compact owner views), with 34px desktop side padding and 21px on narrow screens. Calendar doors use a three-column grid below 700px and four columns at and above 700px. Mobile layouts reduce gutters, stack door-card footer actions, and move owner actions into a safe-area-aware bottom bar.

The reveal modal is centered, capped at 520px wide and 820px high, with its own scroll area. Its scene, envelope, and wish card remain inside the modal at 390px viewport width; the mobile scene contracts and the envelope shifts inward to protect the card. The card allows long sender names and messages to wrap rather than clip.

**The Viewport Keepsake Rule.** Keep both the separate envelope and the full wish card within the mobile viewport; long wish copy may grow and scroll within the modal, but must remain readable.

## Elevation & Depth

Depth is layered rather than flat: tonal purple surfaces distinguish panels, while ambient shadows, inset borders, and localized gold glows make doors and paper feel tangible. The scrim dims and blurs the calendar behind the modal so the wish becomes the sole focus. Shadows reinforce material edges and focus, not generic floating cards.

### Shadow Vocabulary
- **Door depth:** Inset wood shading with a low dark cast shadow; a ready door gains a restrained gold halo.
- **Wish paper:** A faint inset gold line and soft wax-seal shadow distinguish the card from the modal.
- **Modal:** Broad dark shadow and a faint gold edge glow separate the dialog from its blurred scrim.

## Shapes

Controls are pill-shaped (999px), fields and calendar doors use gently rounded corners (12px), wish paper has a larger rounded rectangle (20px), and the modal uses a soft 22px radius. Door silhouettes are tall and narrow, with inset plank lines, a framed leaf, visible gold hinges, and a small round knob. Keep outlines fine and warm; avoid heavy card borders.

## Components

### Buttons
Buttons are compact, clear actions with a warm primary and quiet outlined alternative. They are at least 48px tall, pill-shaped, and lift slightly on hover. Gold buttons use midnight text; outlined buttons sit on translucent raised purple with parchment text. Keyboard focus receives a 3px champagne-light outline with a 3px offset.

### Cards / Containers
The wish card is warm parchment on the purple modal, edged in gold and inset with a subtle inner line. Its wax seal sits above the sender line; the sticker is separate, followed by the message in Playfair Display and a quiet opened date. Preserve generous inner padding and allow message text to wrap.

### Inputs / Fields
Fields use a dark-purple fill, fine purple border, parchment text, and 12px corners. Inputs are at least 48px tall. Gold-light focus outlines remain visible against the dark canvas.

### Navigation
The header is a low-profile row with a Playfair Display wordmark and restrained lavender supporting text. On mobile the owner share control reduces to an icon-sized target while retaining a 44px hit area.

### Magical Wish Reveal
The reveal is a staged illustration, not a generic loading animation: a single burgundy door opens on a CSS hinge, gold light blooms behind it, and a separate envelope rises aside. Its wax seal cracks before the parchment card unfolds; sender appears before message. The status line remains readable, the action can skip the sequence, and reduced motion resolves directly to the complete wish. At narrow widths, compact the scene and reposition the envelope so the paper remains within the modal.

## Do's and Don'ts

### Do:
- **Do** preserve the midnight blue, deep purple, burgundy, champagne-gold, and warm parchment identity.
- **Do** keep the door, envelope, wax seal, and wish card visually distinct in the reveal.
- **Do** show the sender before the message and expose the final wish for reduced-motion preferences.
- **Do** retain visible keyboard focus and touch targets of at least 44px.
- **Do** let long wishes wrap inside the parchment card on mobile.

### Don't:
- **Don't** replace the established palette or Playfair Display and Inter pairing with a generic light theme.
- **Don't** combine the envelope and wish card into one object or reveal the message before the sender.
- **Don't** use motion as the only way to access the wish; reduced-motion users must reach the same final content.
