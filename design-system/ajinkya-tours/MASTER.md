# Ajinkya Tour & Travels — Design System Master (`MASTER.md`)

Concept: **Timetable meets Temple** — railway-timetable precision (tabular numerals, aligned columns, departure -> route -> fare hierarchy) paired with restrained warm-ivory paper, ink typography, saffron fill CTA, and thin gold hairlines.

## 1. Color Tokens (WCAG AA Verified)

| Token | Light (Default) | Dark | Usage |
|---|---|---|---|
| `--background` | `#FBF7EE` | `#090D16` | Page canvas |
| `--surface` | `#FFFFFF` | `#111827` | Cards, panels, tables |
| `--surface-raised` | `#F4EDE0` | `#192234` | Table headers, secondary panels |
| `--foreground` | `#1C1917` | `#F5F2EB` | Primary body & headings |
| `--muted-foreground` | `#57534E` | `#B4B0A8` | Secondary labels, captions |
| `--border` | `#E7E0D2` | `#263147` | 1px card & divider borders |
| `--primary` | `#FF9933` | `#FF9933` | Primary CTA fill & selected seat ONLY |
| `--primary-foreground` | `#1C1917` | `#1C1917` | Dark ink on `#FF9933` fill (8.3:1) |
| `--primary-text` | `#9A4A00` | `#FFB061` | Saffron-toned text & links (AA >= 6.1:1) |
| `--accent-gold` | `#D4AF37` | `#D4AF37` | Logo mark & hairline rules ONLY |
| `--success` | `#166534` | `#4ADE80` | Confirmed / available status text |
| `--warning` | `#92400E` | `#FBBF24` | Held / last-minute timer warning |
| `--danger` | `#991B1B` | `#F87171` | Validation errors, cancellation |
| `--info` | `#1E40AF` | `#60A5FA` | Informational notices |
| `--ring` | `#9A4A00` | `#FF9933` | Focus-visible ring |

### Seat State Tokens (Never Color-Only)
- **Available**: `--seat-available-bg` + ink border (`--seat-available-border`)
- **Selected**: `--seat-selected-bg` (`#FF9933`) + `--seat-selected-fg` (`#1C1917`) + check icon
- **Booked**: `--seat-booked-bg` + SVG diagonal hatch pattern + `disabled` (not focusable)
- **Held by another traveller**: `--seat-held-bg` + dashed stroke (`--seat-held-border`) + clock icon
- **Ladies-only**: `--seat-ladies-bg` + `--seat-ladies-border` + distinct ladies emblem + legend label

## 2. Typography & Scale

- **UI / Latin**: `Plus Jakarta Sans` (`--font-jakarta`)
- **Marathi / Devanagari**: `Noto Sans Devanagari` (`--font-devanagari`, `devanagari` subset via `next/font/local`)
- **Temple & Route Display**: `Fraunces` (`--font-fraunces`), **only at `20px` (`text-xl`) and above** for temple and route names. Never hairline-thin at small sizes.
- **Scale**: `12px`, `14px`, `16px` (min body), `18px`, `20px`, `24px`, `32px`, `44px`.
- **Numerals**: `font-variant-numeric: tabular-nums` (`tabular-nums`) on all departure/arrival times, durations, fares, seat numbers, countdowns, and PNRs.

## 3. Spacing, Radii, Elevation & Layout

- **Base spacing unit**: `4px`
- **Radii (strictly two)**: `6px` for controls (`--radius-control`), `12px` for cards & sheets (`--radius-card`)
- **Elevation**: `1px solid var(--border)` on all cards; single soft shadow (`--shadow-popover`) reserved strictly for popovers, dropdowns, and drawers. Zero glassmorphism, zero glow blobs, zero gradient text.
- **Grid**: `max-width: 1200px`, 12-column responsive grid, `44px` minimum touch target on all interactive elements.

## 4. Motion Rules (Motion / framer-motion only)

- Page / section transitions: `150–200ms` fade with `8px` Y translate
- Drawers & bottom sheets: `250ms` `ease-out`
- Seat select: short spring (`stiffness: 500`, `damping: 30`)
- List entrances: `30ms` stagger on first 8 items only
- Success checkmark: drawn SVG path `~600ms` (no confetti)
- `prefers-reduced-motion`: opacity changes only (`MotionConfig reducedMotion="user"` + `useReducedMotion`)

