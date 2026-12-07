"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Building2, CheckCircle2, Moon, ShieldCheck, Sun } from "lucide-react";
import { useSpaceOps } from "@/components/SpaceOpsProvider";
import type { UserRole } from "@/lib/types";

const ROLE_META: Record<
  UserRole,
  { title: string; summary: string; destination: string }
> = {
  admin: {
    title: "Timetable Officer (Admin)",
    summary:
      "Allocate master lecture slots, resolve room and capacity clashes, approve hall requests, and manage room maintenance.",
    destination: "/timetable",
  },
  lecturer: {
    title: "Lecturer / Departmental Coordinator",
    summary:
      "Review assigned teaching slots, submit ad-hoc booking requests for seminars or makeups, and report room equipment issues.",
    destination: "/requests",
  },
  student: {
    title: "Student / Public Portal",
    summary:
      "Browse live department timetables by level and find unoccupied classrooms across Main and City campuses.",
    destination: "/student",
  },
};

export default function LoginPage() {
  const router = useRouter();
  const { data, switchUser, theme, toggleTheme } = useSpaceOps();
  const [selectedUserId, setSelectedUserId] = useState("usr-admin");
  const [emailInput, setEmailInput] = useState("m.garba@nwu.edu.ng");
  const [submitting, setSubmitting] = useState(false);

  const demoUsers =
    data?.users.filter((u) =>
      ["usr-admin", "usr-lect-1", "usr-student"].includes(u.id)
    ) ?? [];

  const handleSignIn = async (userId: string, destination: string) => {
    setSubmitting(true);
    try {
      await switchUser(userId);
      router.push(destination);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="min-h-screen grid lg:grid-cols-12"
      style={{ backgroundColor: "var(--bg-canvas)" }}
    >
      {/* Left Institutional Panel */}
      <section
        className="lg:col-span-5 flex flex-col justify-between border-b lg:border-b-0 lg:border-r p-7 lg:p-10"
        style={{
          backgroundColor: "var(--bg-sidebar)",
          borderColor: "var(--border-subtle)",
        }}
      >
        <div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div
                className="flex h-8 w-8 items-center justify-center rounded-md text-[13px] font-bold"
                style={{
                  backgroundColor: "var(--accent-primary)",
                  color: "var(--accent-on-primary)",
                }}
              >
                NW
              </div>
              <div>
                <div
                  className="text-[14px] font-semibold tracking-[-0.015em]"
                  style={{ color: "var(--text-primary)" }}
                >
                  NWU SpaceOps
                </div>
                <div
                  className="text-[11.5px]"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Northwest University, Kano
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="flex h-8 w-8 items-center justify-center rounded-md border hover:bg-[var(--bg-hover)]"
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

          <div className="mt-10 max-w-md">
            <div
              className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11.5px] font-medium"
              style={{
                backgroundColor: "var(--accent-primary-soft)",
                borderColor: "var(--accent-primary-border)",
                color: "var(--accent-primary)",
              }}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>2025/2026 Harmattan Semester</span>
            </div>
            <h1
              className="mt-4 font-display text-[28px] font-semibold tracking-[-0.03em] leading-[1.18]"
              style={{ color: "var(--text-primary)" }}
            >
              Classroom booking and timetable allocation across both Kano campuses.
            </h1>
            <p
              className="mt-3 text-[14px] leading-relaxed"
              style={{ color: "var(--text-secondary)" }}
            >
              Conflict-aware room scheduling for Academic Planning Officers,
              Departmental Coordinators, and students across Main Campus
              (Gwarzo Road) and City Campus (Kofar Nassarawa).
            </p>
          </div>
        </div>

        {/* Institutional Infrastructure Roster */}
        <div
          className="mt-8 border-t pt-5 grid grid-cols-2 gap-4 text-[12.5px]"
          style={{ borderColor: "var(--border-subtle)" }}
        >
          <div>
            <div
              className="flex items-center gap-1.5 font-medium"
              style={{ color: "var(--text-primary)" }}
            >
              <Building2 className="h-3.5 w-3.5" style={{ color: "var(--accent-primary)" }} />
              <span>Main Campus</span>
            </div>
            <p className="mt-1 text-[12px]" style={{ color: "var(--text-secondary)" }}>
              Muhammadu Sanusi Theatre, Computing, Science, Education, Health Sciences
            </p>
          </div>
          <div>
            <div
              className="flex items-center gap-1.5 font-medium"
              style={{ color: "var(--text-primary)" }}
            >
              <Building2 className="h-3.5 w-3.5" style={{ color: "var(--accent-primary)" }} />
              <span>City Campus</span>
            </div>
            <p className="mt-1 text-[12px]" style={{ color: "var(--text-secondary)" }}>
              Prof. Hafiz Abubakar Auditorium, Humanities, Social Sciences, Law Moot Court
            </p>
          </div>
        </div>
      </section>

      {/* Right Sign-In & Role Selection */}
      <section className="lg:col-span-7 flex items-center justify-center p-7 lg:p-12">
        <div className="w-full max-w-[480px]">
          <h2
            className="text-[18px] font-semibold tracking-[-0.02em]"
            style={{ color: "var(--text-primary)" }}
          >
            Sign in to NWU SpaceOps
          </h2>
          <p className="mt-1 text-[13.5px]" style={{ color: "var(--text-secondary)" }}>
            Select a role profile below to launch the workspace with live Northwest University, Kano data.
          </p>

          <div className="mt-6 space-y-2.5">
            {demoUsers.map((u) => {
              const meta = ROLE_META[u.role];
              const selected = selectedUserId === u.id;
              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => {
                    setSelectedUserId(u.id);
                    setEmailInput(u.email);
                  }}
                  className="flex w-full items-start justify-between gap-3 rounded-lg border p-3.5 text-left transition-colors duration-150"
                  style={{
                    backgroundColor: selected
                      ? "var(--accent-primary-soft)"
                      : "var(--bg-surface)",
                    borderColor: selected
                      ? "var(--accent-primary)"
                      : "var(--border-subtle)",
                  }}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className="text-[13.5px] font-semibold"
                        style={{ color: "var(--text-primary)" }}
                      >
                        {meta.title}
                      </span>
                      <span
                        className="font-mono text-[11px] tabular-nums"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {u.identifier}
                      </span>
                    </div>
                    <div
                      className="mt-0.5 text-[12.5px] font-medium"
                      style={{ color: "var(--accent-primary)" }}
                    >
                      {u.name} · {u.department}
                    </div>
                    <p
                      className="mt-1 text-[12px] leading-relaxed"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      {meta.summary}
                    </p>
                  </div>
                  {selected && (
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 mt-0.5"
                      style={{ color: "var(--accent-primary)" }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          <form
            className="mt-6 space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              const chosen = demoUsers.find((u) => u.id === selectedUserId);
              const dest = chosen ? ROLE_META[chosen.role].destination : "/";
              void handleSignIn(selectedUserId, dest);
            }}
          >
            <div>
              <label
                htmlFor="nwu-email"
                className="block text-[12.5px] font-medium mb-1"
                style={{ color: "var(--text-secondary)" }}
              >
                University Email
              </label>
              <input
                id="nwu-email"
                type="email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                className="w-full rounded-md border px-3 py-2 text-[13.5px] font-mono"
                style={{
                  backgroundColor: "var(--bg-surface)",
                  borderColor: "var(--border-strong)",
                  color: "var(--text-primary)",
                }}
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-md px-4 py-2.5 text-[13.5px] font-medium transition-colors duration-150 disabled:opacity-60"
              style={{
                backgroundColor: "var(--accent-primary)",
                color: "var(--accent-on-primary)",
              }}
            >
              <span>{submitting ? "Opening workspace..." : "Enter Workspace"}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}

