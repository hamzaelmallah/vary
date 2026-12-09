# VAYRO — Brand Guide

VAYRO already has a strong visual language: the black, graphite and silver boards, the V chevron, and the curved silver piping on the garments. This guide doesn't replace it. It **writes the rules down and sharpens them**, so every page, post and email feels like the same brand.

All values live in one file: **`src/styles/tokens.css`**. Change a colour there and the whole site follows.

---

## 1. Personality

**Disciplined. Kinetic. Loyal.**

- **Disciplined:** we show up at 6 a.m. Clean lines, no clutter, no exaggeration. Every claim is true (real stock, real numbers, real dates).
- **Kinetic:** things move. Silver lines sweep, words reveal, countdowns tick. Energy, never chaos.
- **Loyal:** "Stronger Together" is the core idea. We talk to a crew, not to "customers". Members get in first.

## 2. Tone of voice

Short sentences. Gym-floor confident. Specific, never vague. Warm to the crew. In Arabic: modern standard Arabic that sounds natural to Egyptians. Short and direct, never stiff or literal.

| Do | Don't |
|---|---|
| "150 pieces. Numbered. Never restocked." | "Exclusive limited-edition luxury collection!!!" |
| "Pay cash when it arrives. Return it within 14 days." | "Hassle-free shopping experience." |
| "Your size, in 20 seconds." | "Use our innovative AI-powered sizing solution." |
| "You're #214 in line. Bring 3 friends, move up 30 spots." | "Join our amazing community today!" |
| "Built in Cairo. Worn wherever you train." | "Welcome to our website." |

**Example lines**
- Hero: "Train in pieces nobody else has."
- Drop: "Drop 02 — Storm. 150 numbered pieces. Members get 24 hours first."
- Sold out: "Gone. That's the point. Get in line for the next one."
- Error: "That didn't go through. Nothing was charged. Try again."
- 404: "Wrong turn, wrong set. Let's get you back to the floor."

## 3. Colour palette

All text pairs are checked for **WCAG AA contrast** on the background they're used on.

| Role | Name | Hex | Contrast on Ink | Use |
|---|---|---|---|---|
| Background | Ink | `#0A0A0B` | — | Page background |
| Surface | Charcoal | `#1A1A1D` | — | Cards, panels, drawers |
| Line | Graphite | `#2B2B30` | — | Borders, dividers |
| Text | Bone | `#EDEDED` | 16.9 : 1 | Body text, primary button fill |
| Primary | Silver | `#C9CBD1` | 12.2 : 1 | Headlines (as a brushed-metal gradient), logo, focus rings |
| Secondary text | Mute | `#A0A2A9` | 7.8 : 1 | Labels, captions |
| Accent | Electric | `#3D5AFE` (soft `#8A9DFF` for text, 7.9 : 1) | — | Future Motion line, links on hover, highlights |
| Live / success | Acid | `#9BC53D` | 9.9 : 1 | "Live now", success messages, Drop 01 |
| Drop 02 | Indigo | `#5B63B7` (soft `#9AA0E0` for text, 8.0 : 1) | — | Storm drop |
| Danger | Coral | `#FF8A80` | 8.7 : 1 | Errors, low stock |

**Rules**
- 90% of any screen is Ink, Charcoal and Bone. Colour comes from the **collection accent** only (Training = silver, Future Motion = electric, Drop 01 = acid/olive, Drop 02 = indigo).
- Accent colours in small text are always lightened with `accentText()` so they keep AA contrast.
- The primary button is **Bone on Ink** (16.9 : 1). It's the brightest thing on the page, so you always know where to tap.

## 4. Typography (free Google Fonts, self-hosted)

| Role | Font | Weights | Sizes (mobile → desktop) |
|---|---|---|---|
| Headings / display | **Michroma** | 400 | H1 40 → 96 px (clamp), H2 28 → 48 px, H3 18 → 24 px. Uppercase, letter-spacing 0.08em, line-height 1.05 |
| Body / UI | **Inter** (variable) | 400–600 | Body 16 px / 1.6, small 14 px, captions 12 px |
| Labels | Inter | 500 | 11 px, uppercase, letter-spacing 0.42em |
| Arabic (everything) | **IBM Plex Sans Arabic** | 400 / 500 / 700 | Same sizes. Never letter-spaced, because Arabic letters must join |

Font files are in `src/fonts/` and the two most important are preloaded.

## 5. Logo

- **Mark:** the V chevron, two blades plus an inner chevron, in a brushed-silver gradient. Files: `public/brand/logo-mark.svg`, `public/favicon.svg`.
- **Lockup:** mark + the VAYRO wordmark, drawn as geometric strokes so it never depends on a font. The A has no crossbar, echoing the V. File: `public/brand/logo.svg`.
- **App icons:** `public/apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`.
- **Clear space:** at least the height of the inner chevron on every side.
- **Minimum size:** mark 20 px wide, lockup 120 px wide.
- **Never:** recolour it in a flat colour other than silver, white or ink; stretch it; put it on a busy photo without a dark scrim.

## 6. Visual style

- **Shapes:** sharp corners (radius **0**, or 2 px on small inputs), angular chevrons, long curved hairlines that sweep across sections like the garment piping.
- **Motifs:**
  - the V chevron (as a watermark at 4% opacity)
  - the four-point star (bullet / eyebrow marker)
  - silver hairlines
  - film grain at 7%
- **Photography:** dark studio, single soft key light, product on a model or ghost-mannequin, cool grey background that fades to Ink at the edges. Close-ups of fabric for texture. No bright outdoor stock photos.
- **Icons:** 1.5 px stroke, square caps, 24 px grid, currentColor.
- **Spacing:** 4 px base scale. Sections breathe: 112–192 px vertical padding on desktop, 80–128 px on mobile.
- **Shadows:** almost none. Depth comes from **glow** (`--glow`: a soft silver light behind products) and surface colour, not drop shadows.
- **Motion:**
  - expo ease-out (`cubic-bezier(.16,1,.3,1)`), 600–900 ms for reveals, 200 ms for hovers
  - a light sweep on primary buttons
  - everything turns off with "reduce motion"

## 7. Tagline

**Primary:** **Stronger Together.** It's already on the garments and the boards, it's true to the crew idea, and it works in Arabic ("أقوى معاً").

**Alternatives**
1. "Numbered. Never repeated."
2. "Built in Cairo. Earned everywhere."
3. "Train in pieces nobody else has."

Use alternative 3 as the **hero headline** and keep "Stronger Together" as the sign-off on every page, email and package.
