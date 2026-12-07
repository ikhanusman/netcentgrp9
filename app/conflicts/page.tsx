"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Sparkles,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StatusPill } from "@/components/StatusPill";
import { useSpaceOps } from "@/components/SpaceOpsProvider";
import { formatTimeRange } from "@/lib/scheduler";
import type { ConflictItem, RoomSuggestion } from "@/lib/types";

export default function ConflictsPage() {
  const { data, campusFilter, refresh, notify } = useSpaceOps();
  const [severityFilter, setSeverityFilter] = useState<"all" | "critical" | "warning">("all");
  const [suggestionsByConflict, setSuggestionsByConflict] = useState<
    Record<string, RoomSuggestion[]>
  >({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const isAdmin = data?.user.role === "admin";

  const filteredConflicts = useMemo(() => {
    if (!data) return [];
    return data.conflicts.filter((c) => {
      if (campusFilter !== "All" && c.campus !== campusFilter) return false;
      if (severityFilter !== "all" && c.severity !== severityFilter) return false;
      return true;
    });
  }, [data, campusFilter, severityFilter]);

  useEffect(() => {
    if (!data || filteredConflicts.length === 0) return;

    const loadAll = async () => {
      const results: Record<string, RoomSuggestion[]> = {};
      await Promise.all(
        filteredConflicts.map(async (conflict) => {
          const alloc = data.allocations.find(
            (a) => a.id === conflict.allocationId
          );
          if (!alloc) return;
          const qs = new URLSearchParams({
            day: alloc.dayOfWeek,
            startHour: String(alloc.startHour),
            endHour: String(alloc.endHour),
            minCapacity: String(alloc.course.enrolledStudents),
            campus: alloc.course.campusPreference,
            excludeAllocationId: alloc.id,
            excludeRoomId: alloc.roomId,
          });
          const res = await fetch(`/api/allocations/suggestions?${qs.toString()}`);
          if (res.ok) {
            const json = (await res.json()) as { suggestions: RoomSuggestion[] };
            results[conflict.id] = json.suggestions;
          }
        })
      );
      setSuggestionsByConflict(results);
    };

    void loadAll();
  }, [data, filteredConflicts]);

  const handleResolveReassign = async (
    conflict: ConflictItem,
    roomId: string,
    roomCode: string
  ) => {
    setBusyId(conflict.id);
    try {
      const res = await fetch(`/api/allocations/${conflict.allocationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roomId }),
      });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        notify(err.error ?? "Failed to resolve conflict", "error");
        return;
      }
      await refresh();
      notify(`Conflict resolved: reassigned slot to ${roomCode}`, "success");
    } finally {
      setBusyId(null);
    }
  };

  const handleShiftOneHour = async (conflict: ConflictItem) => {
    const alloc = data?.allocations.find((a) => a.id === conflict.allocationId);
    if (!alloc) return;
    setBusyId(conflict.id);
    try {
      const res = await fetch(`/api/allocations/${alloc.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          startHour: Math.min(16, alloc.startHour + 1),
          endHour: Math.min(18, alloc.endHour + 1),
        }),
      });
      if (!res.ok) {
        notify("Failed to shift time slot", "error");
        return;
      }
      await refresh();
      notify(
        `Shifted ${alloc.course.code} by +1 hour to add cross-campus transit buffer`,
        "success"
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AppShell
      title="Conflict Triage"
      subtitle="Automated clash detection across room overlaps, seat capacity, maintenance, and campus transit"
    >
      {/* Filter Controls */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-flex items-center rounded-md border p-0.5"
          style={{
            backgroundColor: "var(--bg-sidebar)",
            borderColor: "var(--border-subtle)",
          }}
        >
          {(["all", "critical", "warning"] as const).map((sev) => {
            const active = severityFilter === sev;
            return (
              <button
                key={sev}
                type="button"
                onClick={() => setSeverityFilter(sev)}
                className="rounded px-3 py-1 text-[12.5px] font-medium capitalize transition-colors duration-150"
                style={{
                  backgroundColor: active ? "var(--bg-surface)" : "transparent",
                  color: active ? "var(--text-primary)" : "var(--text-secondary)",
                }}
              >
                {sev === "all"
                  ? `All (${data?.conflicts.length ?? 0})`
                  : sev === "critical"
                    ? `Critical (${data?.analytics.summary.criticalConflicts ?? 0})`
                    : `Transit Warnings (${data?.analytics.summary.warnings ?? 0})`}
              </button>
            );
          })}
        </div>

        {!isAdmin && (
          <p className="text-[12.5px]" style={{ color: "var(--text-secondary)" }}>
            Read-only view. Switch to Timetable Officer to apply one-click resolutions.
          </p>
        )}
      </div>

      {/* Conflict List or Clean Zero State */}
      {filteredConflicts.length === 0 ? (
        <div
          className="flex flex-col items-center justify-center rounded-lg border py-16 px-6 text-center"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-subtle)",
          }}
        >
          <div
            className="flex h-10 w-10 items-center justify-center rounded-full"
            style={{
              backgroundColor: "var(--status-success-bg)",
              color: "var(--status-success)",
            }}
          >
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <h2
            className="mt-3 text-[15px] font-semibold"
            style={{ color: "var(--text-primary)" }}
          >
            Zero active conflicts
          </h2>
          <p
            className="mt-1 max-w-md text-[13px]"
            style={{ color: "var(--text-secondary)" }}
          >
            All scheduled courses across Northwest University, Kano fit their assigned hall capacities without room overlaps or maintenance clashes.
          </p>
        </div>
      ) : (
        <div
          className="divide-y rounded-lg border"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-subtle)",
          }}
        >
          {filteredConflicts.map((conflict) => {
            const alloc = data?.allocations.find(
              (a) => a.id === conflict.allocationId
            );
            const suggestions = suggestionsByConflict[conflict.id] ?? [];
            const isTransit = conflict.type === "campus_transit";

            return (
              <div key={conflict.id} className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusPill
                        tone={conflict.severity === "critical" ? "danger" : "warning"}
                        label={
                          conflict.type === "room_overlap"
                            ? "Double Booking"
                            : conflict.type === "capacity_overflow"
                              ? "Capacity Overflow"
                              : conflict.type === "maintenance_conflict"
                                ? "Room Offline"
                                : conflict.type === "campus_transit"
                                  ? "Cross-Campus Buffer"
                                  : "Lecturer Clash"
                        }
                      />
                      <span
                        className="font-mono text-[12px] tabular-nums"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {conflict.dayOfWeek} ·{" "}
                        {formatTimeRange(conflict.startHour, conflict.endHour)} ·{" "}
                        {conflict.campus}
                      </span>
                    </div>

                    <h3
                      className="mt-2 text-[15px] font-semibold"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {conflict.title}
                    </h3>
                    <p
                      className="mt-1 text-[13.5px] leading-relaxed"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      {conflict.description}
                    </p>
                  </div>

                  {alloc && (
                    <div
                      className="rounded-md border px-3 py-2 text-right font-mono text-[12px] tabular-nums"
                      style={{
                        backgroundColor: "var(--bg-canvas)",
                        borderColor: "var(--border-subtle)",
                      }}
                    >
                      <div className="font-semibold">{alloc.course.code}</div>
                      <div style={{ color: "var(--text-secondary)" }}>
                        {alloc.course.enrolledStudents} students
                      </div>
                    </div>
                  )}
                </div>

                {/* Smart Resolution Actions */}
                <div
                  className="mt-4 rounded-md border p-3.5"
                  style={{
                    backgroundColor: "var(--bg-canvas)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  <div className="flex items-center gap-1.5 text-[12px] font-semibold mb-2.5">
                    <Sparkles
                      className="h-3.5 w-3.5"
                      style={{ color: "var(--accent-primary)" }}
                    />
                    <span>Recommended Resolutions</span>
                  </div>

                  {isTransit ? (
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2 text-[13px]">
                        <Clock
                          className="h-4 w-4"
                          style={{ color: "var(--status-warning)" }}
                        />
                        <span>
                          Shift {alloc?.course.code} forward by 1 hour to create a 60-minute Main-to-City Campus travel buffer.
                        </span>
                      </div>
                      {isAdmin && (
                        <button
                          type="button"
                          disabled={busyId === conflict.id}
                          onClick={() => void handleShiftOneHour(conflict)}
                          className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12.5px] font-medium disabled:opacity-60"
                          style={{
                            backgroundColor: "var(--accent-primary)",
                            color: "var(--accent-on-primary)",
                          }}
                        >
                          <span>
                            {busyId === conflict.id ? "Shifting..." : "Add 1h Buffer"}
                          </span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  ) : suggestions.length === 0 ? (
                    <div
                      className="flex items-center gap-2 text-[12.5px]"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      <AlertTriangle className="h-4 w-4" />
                      <span>
                        No free rooms of sufficient capacity in this slot. Open the Master Timetable to move this session to another hour.
                      </span>
                    </div>
                  ) : (
                    <div className="grid gap-2 sm:grid-cols-3">
                      {suggestions.slice(0, 3).map((sug, idx) => (
                        <div
                          key={sug.room.id}
                          className="flex flex-col justify-between rounded-md border p-2.5"
                          style={{
                            backgroundColor: "var(--bg-surface)",
                            borderColor:
                              idx === 0
                                ? "var(--accent-primary-border)"
                                : "var(--border-subtle)",
                          }}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-mono text-[12.5px] font-semibold">
                                {sug.room.code}
                              </span>
                              <span
                                className="text-[11px] font-medium"
                                style={{
                                  color:
                                    idx === 0
                                      ? "var(--accent-primary)"
                                      : "var(--text-muted)",
                                }}
                              >
                                {idx === 0 ? `Best · ${sug.fitLabel}` : sug.fitLabel}
                              </span>
                            </div>
                            <div
                              className="mt-0.5 text-[12px] truncate"
                              style={{ color: "var(--text-primary)" }}
                            >
                              {sug.room.name}
                            </div>
                            <div
                              className="mt-0.5 font-mono text-[11px] tabular-nums"
                              style={{ color: "var(--text-secondary)" }}
                            >
                              {sug.room.campus} · {sug.room.capacity} seats
                            </div>
                          </div>

                          {isAdmin && (
                            <button
                              type="button"
                              disabled={busyId === conflict.id}
                              onClick={() =>
                                void handleResolveReassign(
                                  conflict,
                                  sug.room.id,
                                  sug.room.code
                                )
                              }
                              className="mt-2.5 w-full rounded-md border px-2.5 py-1.5 text-[12px] font-medium transition-colors duration-150 disabled:opacity-60 hover:brightness-[0.97]"
                              style={
                                idx === 0
                                  ? {
                                      backgroundColor: "var(--accent-primary)",
                                      borderColor: "var(--accent-primary)",
                                      color: "var(--accent-on-primary)",
                                    }
                                  : {
                                      backgroundColor: "var(--bg-canvas)",
                                      borderColor: "var(--border-strong)",
                                      color: "var(--text-primary)",
                                    }
                              }
                            >
                              {busyId === conflict.id
                                ? "Reassigning..."
                                : `Move to ${sug.room.code}`}
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}

