# Visual design, brand and neurodivergent UX

Read this before building or styling any component in `waybeacon-client/`.

## Brand identity

- **Name:** `WayBeacon` (PWA short name: `WayBeacon`; chosen for zero naming conflicts, high processing fluency, and quiet, agency-affirming navigation psychology—no stigmatizing labels like "homeless," "runaway," or "welfare").
- **Logo:** `assets/brand/waybeacon-logo.svg` and `assets/brand/waybeacon-logo.png` (7×7 Soft-Tipped Warm Terracotta stars + Warm Terracotta outer arcs on matte Deep Heritage Pine `#15352B`, with muted bronze concentric ring and low-glare Warm Sand / sage dial ticks; sized inside the `maskable` PWA icon safe zone).
- **PWA icons:** Generated from `assets/brand/waybeacon-logo.svg` into `waybeacon-client/public/icons/icon-192.png`, `icon-512.png`, and `favicon.svg`.

## Typography

- **Headings:** `Plus Jakarta Sans` (weights 600, 700), clean geometric warmth.
- **Body / UI:** `Atkinson Hyperlegible` with fallback to `Inter` and system sans-serif (distinguishes `1`, `l`, and `I` for low-vision and dyslexic readers). Self-host or bundle fonts cleanly so typography never degrades offline.
- **Icons:** `lucide-react` inline SVGs; every interactive icon must pair with a plain-text label (never icon-only mystery buttons).

## Color palettes & contrast (WCAG AAA / ≥ 7:1 where feasible, minimum AA)

### Standard Mode — "Warm Daylight"
- Primary Background: `#FAF8F5` (Soft Alabaster)
- Card & Module Background: `#FFFFFF` (Pure White)
- Primary Typography: `#1C2522` (Deep Forest Charcoal)
- Primary Brand / Safe Anchor: `#1B4D3E` (Heritage Pine Green)
- Warm Accent / Interactive Focus: `#C86D51` (Terracotta Earth)
- Subdued Structural Borders: `#E5E0D8` (Warm Stone)
- Logo / Dark Anchor Surface: `#15352B` (Deep Heritage Pine)

### Calm Mode — Sensory-Reduced
Designed for sensory overload, panic, migraines, or neurodivergent overwhelm:
- Muted Background: `#EEF2EF` (Quiet Sage Grey)
- Card Background: `#F7F9F7` (Pale Soft Ash)
- Contrast Typography: `#3A5A50` (Slate Spruce)
- Accent Muted: `#6C857B` (Muted Lichen)
- **Motion kill-switch:** Forces `* { animation: none !important; transition: none !important; scroll-behavior: auto !important; }` across all UI layers (and respects `prefers-reduced-motion`).

## Persistent Accessibility Toolbar

Mounted permanently at the top (`z-index: 100`) on every viewport without occluding content:
1. **Calm Mode Toggle:** Switches palette instantly and disables all animations/transitions.
2. **Text Size Stepper:** `A-` (90% / base floor), `100%` (Base), `A+` (up to 130%).
3. **Easy-Read Mode:** Replaces dense descriptions with short, bulleted, 5th-grade reading level summaries using simplified DOM structure.
4. **Read Page Aloud:** Uses browser-native `window.speechSynthesis` (play/pause/stop; graceful fallback if unsupported; zero paid voice APIs).
5. **Quick Exit / Clear My Info:** Instant 1-click wipe and `window.location.replace("https://weather.gov")`, styled neutrally (weather icon + clear label) per `docs/SAFETY-PRIVACY.md`.

## Cognitive load & plain-English rules

- **Max 3 choices per triage screen:** Guided triage screens present at most 3 large, tappable decision cards per step (minimum 44×44 px touch targets).
- **Zero bare acronyms:** Every bureaucratic or legal term includes a literal plain-English subtitle inline:
  - **HCBS Waiver:** *"State-funded home and community care program that pays for independent living support so you do not have to live in an institution or nursing home."*
  - **Chafee / ETV:** *"Federal funding for youth who were in foster care at age 14 or older to cover rent, groceries, books, and college or trade school costs."*
  - **FQHC (Community Clinic):** *"Community clinic that treats you for free or very low cost even if you have no health insurance, no job, or no ID."*
- **Plain print output:** The Transition Packet includes a single-click **Print / Save as PDF** view (`@media print`) that strips all navigation chrome, toolbars, and color fills into a clean, ink-friendly checklist.
