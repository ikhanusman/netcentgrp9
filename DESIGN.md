# Design System: NWU SpaceOps

## Theme & Scene Sentence

**Scene**: An Academic Planning Officer at Northwest University, Kano sits in a sunlit administrative office on Main Campus at 9:30 AM during week one of the Harmattan semester, resolving three overlapping 100-level lecture allocations between Main Campus and City Campus while fielding a lecturer's urgent hall request; later at 8:00 PM, a Departmental Coordinator reviews next week's lab schedule from home in a dimly lit room.

**Decision**: **Adaptive Light & Dark Operations**. Default to **Warm Daylight Stone** (light mode) for glare-free daytime office legibility, with a first-class **Deep Kano Slate** dark theme toggle persisted in `localStorage` and synchronized with CSS variables.

## Color Strategy: Restrained

Tinted neutrals carry 90%+ of the interface. NWU Kano's institutional botanical green serves as the single primary accent for primary actions, active navigation, and selected slots. Semantic colors are reserved strictly for operational states (available, pending, clash/overflow, maintenance, exam/special).

All tokens are defined in **OKLCH**. Pure `#000000` and `#ffffff` are banned; neutrals are subtly tinted toward warm limestone/emerald (`hue ~145-155` or `~85` warm stone, chroma `0.004-0.01`).

### Light Theme Tokens (Warm Daylight Stone)
- `--bg-canvas`: `oklch(0.978 0.005 95)` (warm paper-stone main canvas)
- `--bg-sidebar`: `oklch(0.955 0.007 105)` (subtle secondary neutral layer for nav/toolbars)
- `--bg-surface`: `oklch(0.992 0.003 95)` (elevated panels, drawers, table headers)
- `--bg-subtle`: `oklch(0.942 0.008 100)` (hover states, input fills, timetable grid breaks)
- `--border-subtle`: `oklch(0.895 0.008 100)` (hairline structural dividers)
- `--border-strong`: `oklch(0.815 0.010 105)` (active inputs, table rules)
- `--text-primary`: `oklch(0.205 0.012 150)` (deep ink-charcoal with slight green-slate tint)
- `--text-secondary`: `oklch(0.445 0.012 145)` (labels, metadata, table subtext)
- `--text-muted`: `oklch(0.585 0.010 140)` (placeholders, grid hour labels)
- `--accent-primary`: `oklch(0.415 0.105 155)` (NWU Kano Deep Botanical Green)
- `--accent-primary-hover`: `oklch(0.365 0.105 155)`
- `--accent-primary-soft`: `oklch(0.935 0.032 155)` (selected nav item, subtle highlight)
- `--accent-on-primary`: `oklch(0.985 0.004 155)`

### Dark Theme Tokens (Deep Kano Slate)
- `--bg-canvas`: `oklch(0.155 0.010 165)`
- `--bg-sidebar`: `oklch(0.135 0.010 165)`
- `--bg-surface`: `oklch(0.188 0.011 165)`
- `--bg-subtle`: `oklch(0.225 0.012 165)`
- `--border-subtle`: `oklch(0.270 0.012 165)`
- `--border-strong`: `oklch(0.355 0.014 165)`
- `--text-primary`: `oklch(0.935 0.008 110)`
- `--text-secondary`: `oklch(0.715 0.010 130)`
- `--text-muted`: `oklch(0.545 0.010 140)`
- `--accent-primary`: `oklch(0.665 0.125 155)`
- `--accent-primary-hover`: `oklch(0.720 0.125 155)`
- `--accent-primary-soft`: `oklch(0.245 0.042 155)`
- `--accent-on-primary`: `oklch(0.140 0.015 155)`

### Semantic Status Tokens (Light / Dark)
- **Available / Approved**: `oklch(0.46 0.12 155)` / `oklch(0.70 0.13 155)` (soft bg: `oklch(0.94 0.03 155)` / `oklch(0.23 0.04 155)`)
- **Pending / Warning**: `oklch(0.56 0.14 72)` / `oklch(0.76 0.13 78)` (soft bg: `oklch(0.95 0.04 82)` / `oklch(0.26 0.05 72)`)
- **Clash / Error / Maintenance**: `oklch(0.50 0.17 25)` / `oklch(0.68 0.16 25)` (soft bg: `oklch(0.95 0.04 25)` / `oklch(0.25 0.06 25)`)
- **Exam / Special Event**: `oklch(0.48 0.11 250)` / `oklch(0.70 0.12 250)` (soft bg: `oklch(0.94 0.03 250)` / `oklch(0.24 0.04 250)`)

## Typography

- **Primary UI Font**: `Geist` (`--font-geist-sans`), clean neo-grotesque for all headings, nav, tables, forms, and buttons.
- **Technical / Data Font**: `Geist Mono` (`--font-geist-mono`) with `font-variant-numeric: tabular-nums` for hall codes (`COMP-LT1`), course codes (`CSC 301`), seat capacities (`145 / 180`), and time intervals (`08:00 - 10:00`).
- **Fixed rem scale** (1.15 to 1.2 ratio, no fluid clamp headings):
  - Page Title (`h1`): `1.375rem` (22px), weight 600, tracking `-0.02em`, line-height `1.3`
  - Section Title (`h2`): `1rem` (16px), weight 600, tracking `-0.015em`, line-height `1.35`
  - Subheading / Panel Title (`h3`): `0.875rem` (14px), weight 600, line-height `1.4`
  - Body / Table Cell: `0.875rem` (14px), weight 400, line-height `1.5`, max-width `70ch` for prose
  - Secondary / Control Label: `0.8125rem` (13px), weight 500, line-height `1.4`
  - Micro / Metadata / Badge: `0.75rem` (12px), weight 500, tracking `0.01em`

## Layout & Spatial Architecture

- **Persistent App Shell**:
  - Left navigation rail (`240px` fixed on desktop, collapsible drawer on mobile) on `--bg-sidebar` with hairline right border.
  - Top contextual header (`56px`) with view title, active campus filter pill (`All Campuses` / `Main Campus` / `City Campus`), academic session selector (`2025/2026 Harmattan`), quick search/command trigger, theme toggle, and role switcher badge.
  - Main workspace (`flex-1`) with breathing room (`24px` to `32px` outer padding) and hairline dividers rather than boxed cards everywhere.
  - Right-hand **Slide-Over Drawer** (`420px` to `480px`) for inspecting a timetable allocation, resolving a conflict, booking a room, or reviewing an approval request without losing visual context of the grid.

## Component Vocabulary & Bans

- **Radii**: `6px` for inputs, buttons, and timetable blocks; `8px` for panels and drawers; `9999px` only for compact status pills and avatars.
- **Borders & Elevation**: Hairline `1px solid var(--border-subtle)` defines structure. Reserve subtle shadows strictly for floating popovers, dropdowns, and slide-over drawers. Never nest cards inside cards.
- **Timetable Allocation Blocks**: Full `1px` border + subtle tinted surface fill + crisp top metadata row (`course code` + `time`) + hall/lecturer subtitle. **Never** use thick colored left borders (`border-left > 1px`).
- **Metrics Strip**: Use a clean horizontal hairline-divided operational ledger bar (inline figures with muted labels and direct action links) instead of the cliché 4-box SaaS hero-metric card grid.
- **Motion**: `150ms` to `200ms` `cubic-bezier(0.22, 1, 0.36, 1)` for drawer slides, tab indicators, and hover states. Zero bounce, zero decorative page-load choreography.

