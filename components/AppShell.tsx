"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangle,
  BarChart3,
  Building2,
  CalendarRange,
  ChevronDown,
  ClipboardCheck,
  Compass,
  LogIn,
  Menu,
  Moon,
  Sun,
  X,
} from "lucide-react";
import { useSpaceOps } from "./SpaceOpsProvider";
import type { Campus, UserRole } from "@/lib/types";

interface AppShellProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

const ROLE_LABELS: Record<UserRole, string> = {
  admin: "Timetable Officer",
  lecturer: "Lecturer / Coordinator",
  student: "Student / Public",
};

export function AppShell({ title, subtitle, actions, children }: AppShellProps) {
  const pathname = usePathname();
  const {
    data,
    loading,
    campusFilter,
    setCampusFilter,
    theme,
    toggleTheme,
    switchUser,
  } = useSpaceOps();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);

  const conflictCount =
    (data?.analytics.summary.criticalConflicts ?? 0) +
    (data?.analytics.summary.warnings ?? 0);
  const pendingCount = data?.analytics.summary.pendingRequests ?? 0;

  const navItems = [
    {
      href: "/timetable",
      label: "Master Timetable",
      icon: CalendarRange,
      badge: null as number | null,
      badgeTone: "neutral" as const,
    },
    {
      href: "/conflicts",
      label: "Conflict Triage",
      icon: AlertTriangle,
      badge: conflictCount > 0 ? conflictCount : null,
      badgeTone: "danger" as const,
    },
    {
      href: "/rooms",
      label: "Rooms & Halls",
      icon: Building2,
      badge: data?.rooms.length ?? null,
      badgeTone: "neutral" as const,
    },
    {
      href: "/requests",
      label: "Booking Requests",
      icon: ClipboardCheck,
      badge: pendingCount > 0 ? pendingCount : null,
      badgeTone: "warning" as const,
    },
    {
      href: "/analytics",
      label: "Utilization",
      icon: BarChart3,
      badge: null,
      badgeTone: "neutral" as const,
    },
    {
      href: "/student",
      label: "Free Room Finder",
      icon: Compass,
      badge: null,
      badgeTone: "neutral" as const,
    },
  ];

  const campuses: ("All" | Campus)[] = ["All", "Main Campus", "City Campus"];

  const sidebarContent = (
    <div className="flex h-full flex-col">
      {/* Institutional Brand Header */}
      <div
        className="flex h-14 items-center justify-between border-b px-4"
        style={{ borderColor: "var(--border-subtle)" }}
      >
        <Link href="/" className="flex items-center gap-2.5 min-w-0 group">
          <div
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md font-display text-[12px] font-bold tracking-tight transition-transform duration-150 group-hover:scale-[1.03]"
            style={{
              backgroundColor: "var(--accent-primary)",
              color: "var(--accent-on-primary)",
            }}
          >
            NW
          </div>
          <div className="min-w-0">
            <div
              className="font-display text-[14px] font-semibold tracking-[-0.02em] leading-tight truncate"
              style={{ color: "var(--text-primary)" }}
            >
              NWU SpaceOps
            </div>
            <div
              className="text-[11px] leading-tight truncate"
              style={{ color: "var(--text-muted)" }}
            >
              Northwest University, Kano
            </div>
          </div>
        </Link>
        <button
          type="button"
          className="lg:hidden rounded-md p-1.5 hover:bg-[var(--bg-hover)]"
          onClick={() => setMobileNavOpen(false)}
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" style={{ color: "var(--text-secondary)" }} />
        </button>
      </div>

      {/* Session Context */}
      <div className="px-3 pt-3 pb-2">
        <div
          className="rounded-md border px-2.5 py-2 text-[11.5px]"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-subtle)",
          }}
        >
          <div
            className="font-medium uppercase tracking-[0.04em] text-[10px]"
            style={{ color: "var(--text-muted)" }}
          >
            Active Academic Session
          </div>
          <div
            className="mt-0.5 font-mono text-[12px] font-medium tabular-nums"
            style={{ color: "var(--text-primary)" }}
          >
            2025/2026 · Harmattan
          </div>
        </div>
      </div>

      {/* Primary Navigation */}
      <nav className="flex-1 space-y-0.5 px-2.5 py-2" aria-label="Primary">
        {navItems.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileNavOpen(false)}
              className="flex items-center justify-between gap-2 rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors duration-150"
              style={{
                backgroundColor: active
                  ? "var(--accent-primary-soft)"
                  : "transparent",
                color: active
                  ? "var(--accent-primary)"
                  : "var(--text-secondary)",
              }}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge !== null && (
                <span
                  className="rounded-full px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums"
                  style={{
                    backgroundColor:
                      item.badgeTone === "danger"
                        ? "var(--status-danger-bg)"
                        : item.badgeTone === "warning"
                          ? "var(--status-warning-bg)"
                          : "var(--bg-subtle)",
                    color:
                      item.badgeTone === "danger"
                        ? "var(--status-danger)"
                        : item.badgeTone === "warning"
                          ? "var(--status-warning)"
                          : "var(--text-muted)",
                  }}
                >
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Active User & Role Switcher */}
      <div
        className="border-t p-3"
        style={{ borderColor: "var(--border-subtle)" }}
      >
        <div className="relative">
          <button
            type="button"
            onClick={() => setRoleMenuOpen((v) => !v)}
            className="flex w-full items-center justify-between gap-2.5 rounded-md border px-2.5 py-2 text-left transition-colors duration-150 hover:bg-[var(--bg-hover)]"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-semibold"
                style={{
                  backgroundColor: "var(--accent-primary-soft)",
                  color: "var(--accent-primary)",
                }}
              >
                {data?.user.name
                  ? data.user.name
                      .replace(/^(Dr\.|Prof\.|Mal\.|Barr\.)\s+/i, "")
                      .split(" ")
                      .map((p) => p[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase()
                  : "NW"}
              </div>
              <div className="min-w-0">
                <div
                  className="text-[12.5px] font-semibold truncate"
                  style={{ color: "var(--text-primary)" }}
                >
                  {data?.user.name ?? "Loading session..."}
                </div>
                <div
                  className="text-[11px] truncate"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {data ? ROLE_LABELS[data.user.role] : "Academic Planning"}
                </div>
              </div>
            </div>
            <ChevronDown
              className="h-3.5 w-3.5 shrink-0"
              style={{ color: "var(--text-muted)" }}
            />
          </button>

          {roleMenuOpen && data && (
            <div
              className="absolute bottom-full left-0 right-0 mb-1.5 rounded-md border p-1 z-30"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-strong)",
                boxShadow: "var(--shadow-popover)",
              }}
            >
              <div
                className="px-2 py-1 text-[10.5px] font-medium uppercase tracking-[0.04em]"
                style={{ color: "var(--text-muted)" }}
              >
                Quick Switch Role
              </div>
              {data.users
                .filter((u) =>
                  ["usr-admin", "usr-lect-1", "usr-student"].includes(u.id)
                )
                .map((u) => {
                  const isCurrent = u.id === data.user.id;
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => {
                        setRoleMenuOpen(false);
                        void switchUser(u.id);
                      }}
                      className="flex w-full flex-col rounded px-2 py-1.5 text-left transition-colors duration-150 hover:bg-[var(--bg-subtle)]"
                      style={{
                        backgroundColor: isCurrent
                          ? "var(--accent-primary-soft)"
                          : undefined,
                      }}
                    >
                      <span
                        className="text-[12.5px] font-medium"
                        style={{
                          color: isCurrent
                            ? "var(--accent-primary)"
                            : "var(--text-primary)",
                        }}
                      >
                        {u.name}
                      </span>
                      <span
                        className="text-[11px]"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        {ROLE_LABELS[u.role]} · {u.department}
                      </span>
                    </button>
                  );
                })}
              <div
                className="my-1 border-t"
                style={{ borderColor: "var(--border-subtle)" }}
              />
              <Link
                href="/login"
                onClick={() => setRoleMenuOpen(false)}
                className="flex items-center gap-2 rounded px-2 py-1.5 text-[12px] font-medium hover:bg-[var(--bg-subtle)]"
                style={{ color: "var(--text-secondary)" }}
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Sign-in screen</span>
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div
      className="flex min-h-screen w-full"
      style={{ backgroundColor: "var(--bg-canvas)" }}
    >
      {/* Desktop Sidebar */}
      <aside
        className="hidden lg:block w-[240px] shrink-0 border-r sticky top-0 h-screen"
        style={{
          backgroundColor: "var(--bg-sidebar)",
          borderColor: "var(--border-subtle)",
        }}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0"
            style={{ backgroundColor: "oklch(0.12 0.01 160 / 0.35)" }}
            onClick={() => setMobileNavOpen(false)}
          />
          <aside
            className="relative z-10 w-[260px] h-full border-r"
            style={{
              backgroundColor: "var(--bg-sidebar)",
              borderColor: "var(--border-subtle)",
            }}
          >
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header
          className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b px-4 lg:px-7"
          style={{
            backgroundColor: "var(--bg-canvas)",
            borderColor: "var(--border-subtle)",
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden rounded-md border p-1.5"
              style={{
                borderColor: "var(--border-subtle)",
                color: "var(--text-secondary)",
              }}
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1
                className="font-display text-[17px] lg:text-[19px] font-semibold tracking-[-0.025em] truncate"
                style={{ color: "var(--text-primary)" }}
              >
                {title}
              </h1>
              {subtitle && (
                <p
                  className="hidden sm:block text-[12px] truncate"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Campus Segmented Filter */}
            <div
              className="hidden md:inline-flex items-center rounded-md border p-0.5"
              style={{
                backgroundColor: "var(--bg-sidebar)",
                borderColor: "var(--border-subtle)",
              }}
              role="group"
              aria-label="Filter by campus"
            >
              {campuses.map((c) => {
                const selected = campusFilter === c;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCampusFilter(c)}
                    className="rounded px-2.5 py-1 text-[12px] font-medium transition-colors duration-150"
                    style={{
                      backgroundColor: selected
                        ? "var(--bg-surface)"
                        : "transparent",
                      color: selected
                        ? "var(--text-primary)"
                        : "var(--text-secondary)",
                      boxShadow: selected
                        ? "0 1px 2px oklch(0.2 0.01 150 / 0.06)"
                        : "none",
                    }}
                  >
                    {c === "All" ? "All Campuses" : c}
                  </button>
                );
              })}
            </div>

            {actions}

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                theme === "light"
                  ? "Switch to dark theme"
                  : "Switch to light theme"
              }
              title={
                theme === "light"
                  ? "Switch to Deep Kano Slate (Dark)"
                  : "Switch to Warm Daylight Stone (Light)"
              }
              className="flex h-8 w-8 items-center justify-center rounded-md border transition-colors duration-150 hover:bg-[var(--bg-subtle)]"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
                color: "var(--text-secondary)",
              }}
            >
              {theme === "light" ? (
                <Moon className="h-4 w-4" />
              ) : (
                <Sun className="h-4 w-4" />
              )}
            </button>
          </div>
        </header>

        {/* Mobile Campus Bar */}
        <div
          className="flex md:hidden items-center gap-1.5 border-b px-4 py-2 overflow-x-auto"
          style={{
            backgroundColor: "var(--bg-sidebar)",
            borderColor: "var(--border-subtle)",
          }}
        >
          {campuses.map((c) => {
            const selected = campusFilter === c;
            return (
              <button
                key={c}
                type="button"
                onClick={() => setCampusFilter(c)}
                className="rounded-md border px-2.5 py-1 text-[12px] font-medium whitespace-nowrap"
                style={{
                  backgroundColor: selected
                    ? "var(--accent-primary-soft)"
                    : "var(--bg-surface)",
                  borderColor: selected
                    ? "var(--accent-primary-border)"
                    : "var(--border-subtle)",
                  color: selected
                    ? "var(--accent-primary)"
                    : "var(--text-secondary)",
                }}
              >
                {c === "All" ? "All Campuses" : c}
              </button>
            );
          })}
        </div>

        {/* Workspace Body */}
        <main className="flex-1 px-4 py-5 lg:px-7 lg:py-6">
          {loading ? (
            <div className="space-y-4">
              <div
                className="h-14 w-full rounded-md animate-pulse"
                style={{ backgroundColor: "var(--bg-subtle)" }}
              />
              <div
                className="h-[440px] w-full rounded-md animate-pulse"
                style={{ backgroundColor: "var(--bg-subtle)" }}
              />
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}

