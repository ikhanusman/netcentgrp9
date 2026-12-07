"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Building2,
  CalendarRange,
  CheckCircle2,
  Compass,
  Moon,
  Sun,
} from "lucide-react";
import { useSpaceOps } from "@/components/SpaceOpsProvider";
import { formatTimeRange } from "@/lib/scheduler";

const CAPABILITIES = [
  {
    num: "01",
    title: "Hard Clash Prevention",
    body: "Room double-bookings, simultaneous lecturer assignments, and maintenance locks are intercepted before a timetable slot can be published.",
  },
  {
    num: "02",
    title: "Seat-Fit Intelligence",
    body: "Flags capacity overflows immediately and ranks available halls by seat efficiency so 450-seat theatres are never wasted on small seminars.",
  },
  {
    num: "03",
    title: "Cross-Campus Transit Buffer",
    body: "Detects zero-buffer schedules when a lecturer finishes on Main Campus (Gwarzo Road) and starts immediately at City Campus (Kofar Nassarawa).",
  },
  {
    num: "04",
    title: "Kano Academic Calendar Rules",
    body: "Built around Northwest University's Harmattan and Rain sessions, including Friday Jumu'ah prayer intervals and departmental defense approvals.",
  },
];

export default function LandingPage() {
  const router = useRouter();
  const { data, theme, toggleTheme, switchUser } = useSpaceOps();

  const summary = data?.analytics.summary;
  const mainRooms = data?.rooms.filter((r) => r.campus === "Main Campus") ?? [];
  const cityRooms = data?.rooms.filter((r) => r.campus === "City Campus") ?? [];
  const livePreviewSlots = data?.allocations.slice(0, 5) ?? [];

  const enterAsRole = async (userId: string, href: string) => {
    await switchUser(userId);
    router.push(href);
  };

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ backgroundColor: "var(--bg-canvas)", color: "var(--text-primary)" }}
    >
      {/* Committed Deep Botanical Green Hero Band */}
      <div
        style={{
          backgroundColor: "var(--brand-hero-bg)",
          color: "var(--brand-hero-text)",
        }}
      >
        {/* Navigation */}
        <header
          className="mx-auto flex max-w-[1280px] items-center justify-between px-6 lg:px-10 py-5 border-b"
          style={{ borderColor: "var(--brand-hero-border)" }}
        >
          <Link href="/" className="flex items-center gap-3">
            <div
              className="flex h-8 w-8 items-center justify-center rounded-md font-display text-[13px] font-bold tracking-tight"
              style={{
                backgroundColor: "var(--brand-gold)",
                color: "oklch(0.18 0.03 155)",
              }}
            >
              NW
            </div>
            <div>
              <div className="font-display text-[15px] font-semibold tracking-[-0.02em] leading-none">
                NWU SpaceOps
              </div>
              <div
                className="mt-0.5 text-[11.5px]"
                style={{ color: "var(--brand-hero-muted)" }}
              >
                Northwest University, Kano
              </div>
            </div>
          </Link>

          <nav
            className="hidden md:flex items-center gap-7 text-[13.5px] font-medium"
            style={{ color: "var(--brand-hero-muted)" }}
          >
            <Link
              href="/timetable"
              className="transition-colors duration-150 hover:text-[var(--brand-hero-text)]"
            >
              Master Timetable
            </Link>
            <Link
              href="/rooms"
              className="transition-colors duration-150 hover:text-[var(--brand-hero-text)]"
            >
              Rooms & Halls
            </Link>
            <Link
              href="/conflicts"
              className="transition-colors duration-150 hover:text-[var(--brand-hero-text)]"
            >
              Conflict Triage
            </Link>
            <Link
              href="/student"
              className="transition-colors duration-150 hover:text-[var(--brand-hero-text)]"
            >
              Free Room Finder
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle light and dark theme"
              className="flex h-9 w-9 items-center justify-center rounded-md border transition-colors duration-150 hover:bg-[var(--brand-hero-surface)]"
              style={{
                borderColor: "var(--brand-hero-border)",
                color: "var(--brand-hero-text)",
              }}
            >
              {theme === "light" ? (
                <Moon className="h-4 w-4" />
              ) : (
                <Sun className="h-4 w-4" />
              )}
            </button>
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-[13px] font-semibold transition-opacity duration-150 hover:opacity-90"
              style={{
                backgroundColor: "var(--brand-gold)",
                color: "oklch(0.18 0.03 155)",
              }}
            >
              <span>Sign In</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </header>

        {/* Asymmetric 12-Column Hero */}
        <section className="mx-auto max-w-[1280px] px-6 lg:px-10 py-14 lg:py-20">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <div
                className="inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[11.5px]"
                style={{
                  borderColor: "var(--brand-hero-border)",
                  backgroundColor: "var(--brand-hero-surface)",
                  color: "var(--brand-gold)",
                }}
              >
                <span>ACADEMIC PLANNING UNIT · 2025/2026 HARMATTAN</span>
              </div>

              <h1
                className="mt-6 font-display font-semibold tracking-[-0.035em] leading-[1.06]"
                style={{ fontSize: "clamp(2.4rem, 5vw, 4.1rem)" }}
              >
                Every lecture hall in Kano, accounted for.
              </h1>

              <p
                className="mt-5 max-w-[58ch] text-[16px] leading-[1.6]"
                style={{ color: "var(--brand-hero-muted)" }}
              >
                Conflict-aware classroom booking and semester timetable allocation
                for Northwest University, Kano. Unifying Main Campus on Gwarzo
                Road and City Campus at Kofar Nassarawa into one live operational
                ledger.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/timetable"
                  className="inline-flex items-center gap-2 rounded-md px-5 py-3 text-[14px] font-semibold transition-opacity duration-150 hover:opacity-90"
                  style={{
                    backgroundColor: "var(--brand-gold)",
                    color: "oklch(0.18 0.03 155)",
                  }}
                >
                  <CalendarRange className="h-4 w-4" />
                  <span>Open Master Timetable</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/student"
                  className="inline-flex items-center gap-2 rounded-md border px-5 py-3 text-[14px] font-medium transition-colors duration-150 hover:bg-[var(--brand-hero-surface)]"
                  style={{
                    borderColor: "var(--brand-hero-border)",
                    color: "var(--brand-hero-text)",
                  }}
                >
                  <Compass className="h-4 w-4" />
                  <span>Find a Free Room</span>
                </Link>
              </div>

              {/* Live Institutional Telemetry Strip */}
              <dl
                className="mt-12 grid grid-cols-3 gap-6 border-t pt-6 max-w-lg"
                style={{ borderColor: "var(--brand-hero-border)" }}
              >
                <div>
                  <dt
                    className="text-[11.5px] font-medium"
                    style={{ color: "var(--brand-hero-muted)" }}
                  >
                    Active Halls
                  </dt>
                  <dd className="mt-1 font-mono text-[22px] font-semibold tabular-nums">
                    {summary?.totalRooms ?? 18}
                  </dd>
                </div>
                <div>
                  <dt
                    className="text-[11.5px] font-medium"
                    style={{ color: "var(--brand-hero-muted)" }}
                  >
                    Total Seating
                  </dt>
                  <dd className="mt-1 font-mono text-[22px] font-semibold tabular-nums">
                    {(summary?.totalCapacity ?? 2745).toLocaleString()}
                  </dd>
                </div>
                <div>
                  <dt
                    className="text-[11.5px] font-medium"
                    style={{ color: "var(--brand-hero-muted)" }}
                  >
                    Live Clashes Caught
                  </dt>
                  <dd
                    className="mt-1 font-mono text-[22px] font-semibold tabular-nums"
                    style={{ color: "var(--brand-gold)" }}
                  >
                    {(summary?.criticalConflicts ?? 3) + (summary?.warnings ?? 1)}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Right 5 cols: Live Operational Timetable Board */}
            <div className="lg:col-span-5">
              <div
                className="rounded-lg border overflow-hidden"
                style={{
                  backgroundColor: "var(--brand-hero-surface)",
                  borderColor: "var(--brand-hero-border)",
                }}
              >
                <div
                  className="flex items-center justify-between border-b px-4 py-3"
                  style={{ borderColor: "var(--brand-hero-border)" }}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: "var(--brand-gold)" }}
                    />
                    <span className="font-mono text-[11.5px] font-medium uppercase tracking-[0.04em]">
                      Live Hall Feed · NWU Kano
                    </span>
                  </div>
                  <Link
                    href="/timetable"
                    className="inline-flex items-center gap-1 text-[12px] font-medium hover:underline"
                    style={{ color: "var(--brand-gold)" }}
                  >
                    <span>Full grid</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                <div
                  className="divide-y"
                  style={{ borderColor: "var(--brand-hero-border)" }}
                >
                  {livePreviewSlots.map((slot) => {
                    const hasClash = slot.conflicts.length > 0;
                    return (
                      <Link
                        key={slot.id}
                        href="/timetable"
                        className="flex items-center justify-between gap-3 px-4 py-3 transition-colors duration-150 hover:bg-[oklch(1_0_0_/_0.04)]"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[12.5px] font-semibold">
                              {slot.course.code}
                            </span>
                            <span
                              className="font-mono text-[11.5px]"
                              style={{ color: "var(--brand-hero-muted)" }}
                            >
                              {slot.room.code}
                            </span>
                          </div>
                          <div
                            className="mt-0.5 text-[12px] truncate"
                            style={{ color: "var(--brand-hero-muted)" }}
                          >
                            {slot.course.title} · {slot.room.campus}
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="font-mono text-[11.5px] tabular-nums">
                            {slot.dayOfWeek} {formatTimeRange(slot.startHour, slot.endHour)}
                          </div>
                          <div className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium">
                            {hasClash ? (
                              <span style={{ color: "var(--brand-gold)" }} className="inline-flex items-center gap-1">
                                <AlertTriangle className="h-3 w-3" />
                                Clash flagged
                              </span>
                            ) : (
                              <span style={{ color: "oklch(0.80 0.10 155)" }} className="inline-flex items-center gap-1">
                                <CheckCircle2 className="h-3 w-3" />
                                {slot.course.enrolledStudents}/{slot.room.capacity} seats
                              </span>
                            )}
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Section 2: Dual-Campus Architectural Roster */}
      <section className="mx-auto w-full max-w-[1280px] px-6 lg:px-10 py-16">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <div
              className="font-mono text-[11.5px] font-medium uppercase tracking-[0.06em]"
              style={{ color: "var(--accent-primary)" }}
            >
              Multi-Campus Infrastructure
            </div>
            <h2
              className="mt-2 font-display font-semibold tracking-[-0.025em]"
              style={{ fontSize: "clamp(1.6rem, 3vw, 2.25rem)" }}
            >
              Built for Kano&apos;s two-campus reality.
            </h2>
          </div>
          <Link
            href="/rooms"
            className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold hover:underline"
            style={{ color: "var(--accent-primary)" }}
          >
            <span>Inspect all {summary?.totalRooms ?? 18} halls</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div
          className="grid md:grid-cols-2 gap-px overflow-hidden rounded-lg border"
          style={{
            backgroundColor: "var(--border-subtle)",
            borderColor: "var(--border-subtle)",
          }}
        >
          {/* Main Campus */}
          <div className="p-7 lg:p-8" style={{ backgroundColor: "var(--bg-surface)" }}>
            <div className="flex items-center justify-between gap-2">
              <span
                className="inline-flex items-center gap-1.5 font-mono text-[12px] font-semibold uppercase tracking-[0.04em]"
                style={{ color: "var(--accent-primary)" }}
              >
                <Building2 className="h-3.5 w-3.5" />
                Main Campus
              </span>
              <span
                className="font-mono text-[12px] tabular-nums"
                style={{ color: "var(--text-muted)" }}
              >
                {mainRooms.length || 11} halls ·{" "}
                {mainRooms.reduce((s, r) => s + r.capacity, 0).toLocaleString()} seats
              </span>
            </div>
            <h3 className="mt-3 font-display text-[22px] font-semibold tracking-[-0.02em]">
              General Muhammadu Buhari Way (Gwarzo / Kabuga Road)
            </h3>
            <p
              className="mt-2 text-[14px] leading-relaxed"
              style={{ color: "var(--text-secondary)" }}
            >
              Home to the 450-seat Muhammadu Sanusi Lecture Theatre, Faculty of
              Computing labs, Faculty of Science complex, Faculty of Education,
              and College of Health Sciences.
            </p>
            <div className="mt-5 flex flex-wrap gap-1.5">
              {["MS-THEATRE (450)", "SCI-LT1 (250)", "CHS-LT1 (200)", "COMP-LT1 (180)", "COMP-LAB1 (60)"].map(
                (tag) => (
                  <span
                    key={tag}
                    className="rounded border px-2 py-0.5 font-mono text-[11.5px]"
                    style={{
                      backgroundColor: "var(--bg-canvas)",
                      borderColor: "var(--border-subtle)",
                      color: "var(--text-secondary)",
                    }}
                  >
                    {tag}
                  </span>
                )
              )}
            </div>
          </div>

          {/* City Campus */}
          <div className="p-7 lg:p-8" style={{ backgroundColor: "var(--bg-surface)" }}>
            <div className="flex items-center justify-between gap-2">
              <span
                className="inline-flex items-center gap-1.5 font-mono text-[12px] font-semibold uppercase tracking-[0.04em]"
                style={{ color: "var(--accent-primary)" }}
              >
                <Building2 className="h-3.5 w-3.5" />
                City Campus
              </span>
              <span
                className="font-mono text-[12px] tabular-nums"
                style={{ color: "var(--text-muted)" }}
              >
                {cityRooms.length || 7} halls ·{" "}
                {cityRooms.reduce((s, r) => s + r.capacity, 0).toLocaleString()} seats
              </span>
            </div>
            <h3 className="mt-3 font-display text-[22px] font-semibold tracking-[-0.02em]">
              Kofar Nassarawa Pioneer Academic Complex
            </h3>
            <p
              className="mt-2 text-[14px] leading-relaxed"
              style={{ color: "var(--text-secondary)" }}
            >
              Houses the 350-seat Prof. Hafiz Abubakar Auditorium, Faculty of
              Humanities, Faculty of Social & Management Sciences, and the
              Faculty of Law Moot Court Hall.
            </p>
            <div className="mt-5 flex flex-wrap gap-1.5">
              {["HAFIZ-AUD (350)", "SMS-LT1 (220)", "LAW-MOOT (120)", "HUM-LR1 (110)", "SMS-LR2 (100)"].map(
                (tag) => (
                  <span
                    key={tag}
                    className="rounded border px-2 py-0.5 font-mono text-[11.5px]"
                    style={{
                      backgroundColor: "var(--bg-canvas)",
                      borderColor: "var(--border-subtle)",
                      color: "var(--text-secondary)",
                    }}
                  >
                    {tag}
                  </span>
                )
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Numbered Architectural Spec Grid */}
      <section
        className="border-y py-16"
        style={{
          backgroundColor: "var(--bg-sidebar)",
          borderColor: "var(--border-subtle)",
        }}
      >
        <div className="mx-auto max-w-[1280px] px-6 lg:px-10">
          <div className="max-w-xl mb-10">
            <div
              className="font-mono text-[11.5px] font-medium uppercase tracking-[0.06em]"
              style={{ color: "var(--accent-primary)" }}
            >
              Scheduling Engine
            </div>
            <h2
              className="mt-2 font-display font-semibold tracking-[-0.025em]"
              style={{ fontSize: "clamp(1.6rem, 3vw, 2.25rem)" }}
            >
              Designed to eliminate semester-start timetable chaos.
            </h2>
          </div>

          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {CAPABILITIES.map((cap) => (
              <div
                key={cap.num}
                className="border-t pt-4"
                style={{ borderColor: "var(--border-strong)" }}
              >
                <div
                  className="font-mono text-[12px] font-semibold"
                  style={{ color: "var(--accent-primary)" }}
                >
                  {cap.num}
                </div>
                <h3 className="mt-2 font-display text-[17px] font-semibold tracking-[-0.015em]">
                  {cap.title}
                </h3>
                <p
                  className="mt-2 text-[13.5px] leading-relaxed"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {cap.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 4: Role-Based Instant Entry */}
      <section className="mx-auto w-full max-w-[1280px] px-6 lg:px-10 py-16">
        <div className="mb-8">
          <div
            className="font-mono text-[11.5px] font-medium uppercase tracking-[0.06em]"
            style={{ color: "var(--accent-primary)" }}
          >
            Role Workspaces
          </div>
          <h2
            className="mt-2 font-display font-semibold tracking-[-0.025em]"
            style={{ fontSize: "clamp(1.6rem, 3vw, 2.25rem)" }}
          >
            Launch directly into your workspace.
          </h2>
        </div>

        <div
          className="divide-y rounded-lg border"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-subtle)",
          }}
        >
          {[
            {
              userId: "usr-admin",
              href: "/timetable",
              role: "Academic Planning & Timetable Officer",
              person: "Dr. Musa Garba · Academic Planning Unit",
              desc: "Publish master allocations, resolve active room/capacity clashes in one click, and approve hall requests.",
              cta: "Open Officer Console",
            },
            {
              userId: "usr-lect-1",
              href: "/requests",
              role: "Lecturer & Departmental Coordinator",
              person: "Prof. Aisha Sani · Faculty of Computing",
              desc: "Submit ad-hoc room requests for project defenses or makeup classes and log projector or AC issues.",
              cta: "Open Lecturer View",
            },
            {
              userId: "usr-student",
              href: "/student",
              role: "Student & Campus Visitor",
              person: "Zainab Abdullahi · B.Sc. Computer Science 300L",
              desc: "Check live lecture schedules by department and level, and locate unoccupied classrooms right now.",
              cta: "Find Free Rooms",
            },
          ].map((item) => (
            <div
              key={item.userId}
              className="flex flex-wrap items-center justify-between gap-4 p-5 lg:px-7 transition-colors duration-150 hover:bg-[var(--bg-subtle)]"
            >
              <div className="max-w-xl">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-[16px] font-semibold">
                    {item.role}
                  </h3>
                  <span
                    className="font-mono text-[11.5px]"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {item.person}
                  </span>
                </div>
                <p
                  className="mt-1 text-[13.5px]"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {item.desc}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void enterAsRole(item.userId, item.href)}
                className="inline-flex items-center gap-1.5 rounded-md border px-4 py-2 text-[13px] font-semibold transition-colors duration-150 hover:bg-[var(--accent-primary)] hover:text-[var(--accent-on-primary)] hover:border-[var(--accent-primary)]"
                style={{
                  borderColor: "var(--border-strong)",
                  color: "var(--text-primary)",
                }}
              >
                <span>{item.cta}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer
        className="mt-auto border-t py-6"
        style={{ borderColor: "var(--border-subtle)" }}
      >
        <div
          className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-3 px-6 lg:px-10 text-[12.5px]"
          style={{ color: "var(--text-muted)" }}
        >
          <span>
            NWU SpaceOps · Northwest University, Kano Classroom Booking & Allocation System
          </span>
          <span className="font-mono text-[11.5px]">
            Main Campus (Gwarzo Road) · City Campus (Kofar Nassarawa)
          </span>
        </div>
      </footer>
    </div>
  );
}
