# Product

## Register

product

## Users

1. **Academic Planning & Timetable Officers (Admin)**: Work at Northwest University, Kano's Academic Planning Unit across Main Campus (Gwarzo/Kabuga Road) and City Campus (Kofar Nassarawa). During semester setup and exam weeks, they allocate hundreds of lecture slots across 20+ halls, resolve double-bookings and capacity overflows, approve ad-hoc hall requests, and track campus utilization. They work under time pressure on bright office monitors and need zero-ambiguity conflict visibility.
2. **Lecturers & Departmental Coordinators**: Faculty members across Computing, Science, Humanities, Social & Management Sciences, Education, Law, and Health Sciences. They check their assigned weekly teaching slots, request ad-hoc rooms for makeup lectures, seminars, or departmental defenses, and report room equipment or facility issues (projector, AC, power).
3. **Students & Campus Visitors (Public Read-Only)**: Undergraduates and postgraduates checking live course timetables by department, level, or campus, and finding currently unoccupied classrooms for study groups.

## Product Purpose

**NWU SpaceOps** is the central Classroom Booking and Allocation System for Northwest University, Kano. It replaces fragmented departmental spreadsheets and manual paper room ledgers with a single conflict-aware scheduling engine covering both Main Campus and City Campus.

Success looks like:
- Zero unresolved room, lecturer, or capacity clashes across an entire semester timetable.
- Under 30 seconds to find an available, properly sized, equipment-matched room and complete a booking or reassignment.
- Clear visibility into room utilization across Main Campus and City Campus so large theatres (like Muhammadu Sanusi Theatre and Prof. Hafiz Abubakar Auditorium) are neither double-booked nor wasted on 30-student seminars.

## Brand Personality

- **Three words**: Authoritative, calm, precise.
- **Voice & tone**: Direct, institutional, and scannable. Labels name exact academic entities (course code, hall code, campus, seat count). Never chatty, never theatrical, never vague.
- **Anchor references**:
  - **Linear**: Keyboard-fast operational clarity, crisp typographic hierarchy, understated borders, instant slide-over inspection panels.
  - **Stripe Dashboard**: High-trust administrative tables, tabular numbers, clear semantic status pills, restrained color usage.
  - **Cron / Notion Calendar**: Legible multi-column time-grid layout where overlapping slots, free gaps, and room constraints read at a glance.

## Anti-references

- Generic SaaS admin templates with four identical gradient hero-metric cards stacked at the top of every screen.
- Heavy drop-shadow card grids wrapped inside other cards.
- Colored left-border stripes (`border-left: 4px solid ...`) on list items, alerts, or timetable blocks.
- Decorative glassmorphism, neon glows, or gradient text.
- Cluttered legacy university portals with tiny unlabeled icons, nested dropdown mazes, and dead-end error pages.
- Modals as the default for every action when an inline editor or right-hand detail drawer keeps spatial context intact.

## Design Principles

1. **Spatial context over modal interruption**: Keep the timetable grid or room directory visible while inspecting a slot, resolving a clash, or creating a booking via a docked slide-over panel.
2. **Conflict prevention by default**: Surface room overlaps, lecturer double-bookings, campus travel conflicts (Main vs. City Campus back-to-back), and capacity overflows immediately with one-click alternative room suggestions.
3. **Institutional realism**: Ground every screen in Northwest University, Kano's real multi-campus structure, faculties, halls, course codes, and academic sessions.
4. **Earned density**: Academic officers scan dozens of courses and rooms at once. Use compact tabular alignment, clear row rhythm, and restrained color so status signals pop without visual fatigue.
5. **Complete states everywhere**: Every view handles loading skeletons, instructive empty states, validation errors, and role-appropriate permissions cleanly.

## Accessibility & Inclusion

- Target **WCAG 2.1 AA** contrast ratios across both Light (Warm Daylight Stone) and Dark (Deep Slate-Obsidian) themes.
- Never convey clash, availability, or approval status by color alone; always pair semantic color with explicit text labels and distinct icons.
- Full keyboard navigation across sidebar, filters, timetable slots, and slide-over drawers with clear `:focus-visible` rings.
- Respect `prefers-reduced-motion` and keep transitions strictly functional (150 to 200ms).
- Keep UI copy clean and direct; avoid em dashes in interface text.

