"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CalendarRange,
  CheckCircle2,
  Download,
  LayoutGrid,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { SlideOver } from "@/components/SlideOver";
import { StatusPill } from "@/components/StatusPill";
import { useSpaceOps } from "@/components/SpaceOpsProvider";
import { formatHour, formatTimeRange, hoursOverlap } from "@/lib/scheduler";
import {
  DAYS_OF_WEEK,
  HOURS_RANGE,
  type DayOfWeek,
  type EnrichedAllocation,
  type RoomSuggestion,
  type SessionType,
} from "@/lib/types";

export default function MasterTimetablePage() {
  const { data, campusFilter, refresh, notify } = useSpaceOps();

  const [search, setSearch] = useState("");
  const [facultyFilter, setFacultyFilter] = useState("All");
  const [levelFilter, setLevelFilter] = useState("All");
  const [viewMode, setViewMode] = useState<"weekly" | "matrix">("weekly");
  const [matrixDay, setMatrixDay] = useState<DayOfWeek>("Mon");
  const [selectedAllocation, setSelectedAllocation] =
    useState<EnrichedAllocation | null>(null);
  const [suggestions, setSuggestions] = useState<RoomSuggestion[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [saving, setSaving] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [newCourseId, setNewCourseId] = useState("");
  const [newRoomId, setNewRoomId] = useState("");
  const [newDay, setNewDay] = useState<DayOfWeek>("Mon");
  const [newStart, setNewStart] = useState(12);
  const [newEnd, setNewEnd] = useState(14);
  const [newType, setNewType] = useState<SessionType>("Lecture");

  const [editRoomId, setEditRoomId] = useState("");
  const [editDay, setEditDay] = useState<DayOfWeek>("Mon");
  const [editStart, setEditStart] = useState(8);
  const [editEnd, setEditEnd] = useState(10);

  const isAdmin = data?.user.role === "admin";

  const faculties = useMemo(() => {
    if (!data) return [];
    return Array.from(new Set(data.courses.map((c) => c.faculty))).sort();
  }, [data]);

  const filteredAllocations = useMemo(() => {
    if (!data) return [];
    return data.allocations.filter((a) => {
      if (campusFilter !== "All" && a.room.campus !== campusFilter) return false;
      if (facultyFilter !== "All" && a.course.faculty !== facultyFilter)
        return false;
      if (levelFilter !== "All" && String(a.course.level) !== levelFilter)
        return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${a.course.code} ${a.course.title} ${a.course.lecturerName} ${a.room.code} ${a.room.name}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [data, campusFilter, facultyFilter, levelFilter, search]);

  useEffect(() => {
    if (!selectedAllocation) {
      setSuggestions([]);
      return;
    }
    setEditRoomId(selectedAllocation.roomId);
    setEditDay(selectedAllocation.dayOfWeek);
    setEditStart(selectedAllocation.startHour);
    setEditEnd(selectedAllocation.endHour);

    const fetchSuggestions = async () => {
      setLoadingSuggestions(true);
      try {
        const qs = new URLSearchParams({
          day: selectedAllocation.dayOfWeek,
          startHour: String(selectedAllocation.startHour),
          endHour: String(selectedAllocation.endHour),
          minCapacity: String(selectedAllocation.course.enrolledStudents),
          campus: selectedAllocation.course.campusPreference,
          excludeAllocationId: selectedAllocation.id,
          excludeRoomId: selectedAllocation.roomId,
        });
        const res = await fetch(`/api/allocations/suggestions?${qs.toString()}`);
        if (res.ok) {
          const json = (await res.json()) as { suggestions: RoomSuggestion[] };
          setSuggestions(json.suggestions);
        }
      } finally {
        setLoadingSuggestions(false);
      }
    };
    void fetchSuggestions();
  }, [selectedAllocation]);

  const openCreateDrawer = (presetDay?: DayOfWeek, presetHour?: number) => {
    if (!data || !isAdmin) return;
    setNewCourseId(data.courses[0]?.id ?? "");
    const availableRooms = data.rooms.filter((r) => r.status === "operational");
    setNewRoomId(availableRooms[0]?.id ?? "");
    setNewDay(presetDay ?? "Mon");
    setNewStart(presetHour ?? 12);
    setNewEnd(Math.min(18, (presetHour ?? 12) + 2));
    setNewType("Lecture");
    setCreateOpen(true);
  };

  const handleQuickReassign = async (
    allocationId: string,
    roomId: string,
    roomCode: string
  ) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/allocations/${allocationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roomId }),
      });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        notify(err.error ?? "Failed to reassign room", "error");
        return;
      }
      await refresh();
      setSelectedAllocation(null);
      notify(`Reassigned allocation to ${roomCode}`, "success");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEdit = async () => {
    if (!selectedAllocation) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/allocations/${selectedAllocation.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomId: editRoomId,
          dayOfWeek: editDay,
          startHour: editStart,
          endHour: editEnd,
        }),
      });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        notify(err.error ?? "Could not update allocation", "error");
        return;
      }
      await refresh();
      setSelectedAllocation(null);
      notify(`Updated ${selectedAllocation.course.code} schedule`, "success");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAllocation = async (id: string, code: string) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/allocations/${id}`, { method: "DELETE" });
      if (!res.ok) {
        notify("Could not remove allocation", "error");
        return;
      }
      await refresh();
      setSelectedAllocation(null);
      notify(`Removed ${code} from master timetable`, "info");
    } finally {
      setSaving(false);
    }
  };

  const handleCreateAllocation = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/allocations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId: newCourseId,
          roomId: newRoomId,
          dayOfWeek: newDay,
          startHour: newStart,
          endHour: newEnd,
          sessionType: newType,
        }),
      });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        notify(err.error ?? "Could not allocate slot", "error");
        return;
      }
      await refresh();
      setCreateOpen(false);
      notify("New classroom allocation published to timetable", "success");
    } finally {
      setSaving(false);
    }
  };

  const createPreviewIssues = useMemo(() => {
    if (!data || !newCourseId || !newRoomId) return [];
    const issues: string[] = [];
    const course = data.courses.find((c) => c.id === newCourseId);
    const room = data.rooms.find((r) => r.id === newRoomId);
    if (!course || !room) return [];

    if (room.status === "maintenance") {
      issues.push(`${room.code} is currently under maintenance.`);
    }
    if (course.enrolledStudents > room.capacity) {
      issues.push(
        `Capacity overflow: ${course.enrolledStudents} enrolled exceeds ${room.capacity} seats.`
      );
    }
    const overlap = data.allocations.find(
      (a) =>
        a.roomId === newRoomId &&
        a.dayOfWeek === newDay &&
        hoursOverlap(a.startHour, a.endHour, newStart, newEnd)
    );
    if (overlap) {
      issues.push(
        `Room overlap with ${overlap.course.code} (${formatTimeRange(overlap.startHour, overlap.endHour)}).`
      );
    }
    return issues;
  }, [data, newCourseId, newRoomId, newDay, newStart, newEnd]);

  const summary = data?.analytics.summary;

  const matrixRooms = useMemo(() => {
    if (!data) return [];
    return data.rooms.filter(
      (r) => campusFilter === "All" || r.campus === campusFilter
    );
  }, [data, campusFilter]);

  const handleExportCsv = () => {
    const header = [
      "Day",
      "Start",
      "End",
      "Course Code",
      "Course Title",
      "Level",
      "Lecturer",
      "Room Code",
      "Campus",
      "Enrolled",
      "Capacity",
      "Type",
      "Conflicts",
    ];
    const rows = filteredAllocations.map((a) => [
      a.dayOfWeek,
      formatHour(a.startHour),
      formatHour(a.endHour),
      a.course.code,
      `"${a.course.title.replace(/"/g, '""')}"`,
      a.course.level,
      `"${a.course.lecturerName}"`,
      a.room.code,
      a.room.campus,
      a.course.enrolledStudents,
      a.room.capacity,
      a.sessionType,
      a.conflicts.length,
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `nwu-kano-timetable-${campusFilter.toLowerCase().replace(/\s+/g, "-")}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    notify(`Exported ${filteredAllocations.length} timetable rows to CSV`, "info");
  };

  return (
    <AppShell
      title="Master Timetable"
      subtitle="Northwest University, Kano · Live weekly hall allocation grid"
      actions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-[12.5px] font-medium transition-colors duration-150 hover:bg-[var(--bg-subtle)]"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
              color: "var(--text-secondary)",
            }}
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>
          {isAdmin ? (
            <button
              type="button"
              onClick={() => openCreateDrawer()}
              className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12.5px] font-semibold transition-colors duration-150"
              style={{
                backgroundColor: "var(--accent-primary)",
                color: "var(--accent-on-primary)",
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Allocate Slot</span>
              <span className="sm:hidden">Allocate</span>
            </button>
          ) : (
            <Link
              href="/requests"
              className="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-[12.5px] font-medium transition-colors duration-150 hover:bg-[var(--bg-subtle)]"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-strong)",
                color: "var(--text-primary)",
              }}
            >
              <span>Request Hall</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      }
    >
      {/* Operational Ledger Bar */}
      {summary && (
        <section
          aria-label="Operational summary"
          className="mb-5 grid grid-cols-2 lg:grid-cols-4 gap-px overflow-hidden rounded-lg border"
          style={{
            backgroundColor: "var(--border-subtle)",
            borderColor: "var(--border-subtle)",
          }}
        >
          <div className="px-4 py-3" style={{ backgroundColor: "var(--bg-surface)" }}>
            <div
              className="text-[11.5px] font-medium"
              style={{ color: "var(--text-secondary)" }}
            >
              Allocated Slots
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-mono text-[20px] font-semibold tabular-nums">
                {filteredAllocations.length}
              </span>
              <span
                className="text-[11.5px] font-mono tabular-nums"
                style={{ color: "var(--text-muted)" }}
              >
                of {summary.totalAllocations} total
              </span>
            </div>
          </div>

          <Link
            href="/conflicts"
            className="px-4 py-3 transition-colors duration-150 hover:bg-[var(--bg-subtle)]"
            style={{ backgroundColor: "var(--bg-surface)" }}
          >
            <div
              className="flex items-center justify-between text-[11.5px] font-medium"
              style={{ color: "var(--text-secondary)" }}
            >
              <span>Unresolved Conflicts</span>
              <ArrowRight className="h-3 w-3 shrink-0" style={{ color: "var(--text-muted)" }} />
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span
                className="font-mono text-[20px] font-semibold tabular-nums"
                style={{
                  color:
                    summary.criticalConflicts > 0
                      ? "var(--status-danger)"
                      : "var(--status-success)",
                }}
              >
                {summary.criticalConflicts + summary.warnings}
              </span>
              <span
                className="text-[11.5px] truncate"
                style={{ color: "var(--text-muted)" }}
              >
                {summary.criticalConflicts} critical · {summary.warnings} transit
              </span>
            </div>
          </Link>

          <Link
            href="/requests"
            className="px-4 py-3 transition-colors duration-150 hover:bg-[var(--bg-subtle)]"
            style={{ backgroundColor: "var(--bg-surface)" }}
          >
            <div
              className="flex items-center justify-between text-[11.5px] font-medium"
              style={{ color: "var(--text-secondary)" }}
            >
              <span>Pending Hall Requests</span>
              <ArrowRight className="h-3 w-3 shrink-0" style={{ color: "var(--text-muted)" }} />
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span
                className="font-mono text-[20px] font-semibold tabular-nums"
                style={{
                  color:
                    summary.pendingRequests > 0
                      ? "var(--status-warning)"
                      : "var(--text-primary)",
                }}
              >
                {summary.pendingRequests}
              </span>
              <span className="text-[11.5px] truncate" style={{ color: "var(--text-muted)" }}>
                awaiting review
              </span>
            </div>
          </Link>

          <Link
            href="/analytics"
            className="px-4 py-3 transition-colors duration-150 hover:bg-[var(--bg-subtle)]"
            style={{ backgroundColor: "var(--bg-surface)" }}
          >
            <div
              className="flex items-center justify-between text-[11.5px] font-medium"
              style={{ color: "var(--text-secondary)" }}
            >
              <span>Campus Load (Main / City)</span>
              <ArrowRight className="h-3 w-3 shrink-0" style={{ color: "var(--text-muted)" }} />
            </div>
            <div className="mt-1 flex items-baseline gap-2 font-mono text-[20px] font-semibold tabular-nums">
              <span>{summary.mainCampusUtilizationPct}%</span>
              <span className="text-[14px]" style={{ color: "var(--text-muted)" }}>
                /
              </span>
              <span>{summary.cityCampusUtilizationPct}%</span>
            </div>
          </Link>
        </section>
      )}

      {/* Filter Toolbar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2"
              style={{ color: "var(--text-muted)" }}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search course, hall, lecturer..."
              aria-label="Search timetable"
              className="w-full rounded-md border pl-8 pr-3 py-1.5 text-[13px]"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
                color: "var(--text-primary)",
              }}
            />
          </div>

          <select
            value={facultyFilter}
            onChange={(e) => setFacultyFilter(e.target.value)}
            aria-label="Filter by faculty"
            className="rounded-md border px-2.5 py-1.5 text-[12.5px]"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
              color: "var(--text-primary)",
            }}
          >
            <option value="All">All Faculties</option>
            {faculties.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>

          <select
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
            aria-label="Filter by level"
            className="rounded-md border px-2.5 py-1.5 text-[12.5px]"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
              color: "var(--text-primary)",
            }}
          >
            <option value="All">All Levels</option>
            {[100, 200, 300, 400].map((lvl) => (
              <option key={lvl} value={String(lvl)}>
                {lvl} Level
              </option>
            ))}
          </select>

          <div
            className="inline-flex items-center rounded-md border p-0.5"
            style={{
              backgroundColor: "var(--bg-sidebar)",
              borderColor: "var(--border-subtle)",
            }}
            role="group"
            aria-label="Timetable view mode"
          >
            <button
              type="button"
              onClick={() => setViewMode("weekly")}
              className="inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-[12px] font-medium transition-colors duration-150"
              style={{
                backgroundColor:
                  viewMode === "weekly" ? "var(--bg-surface)" : "transparent",
                color:
                  viewMode === "weekly"
                    ? "var(--text-primary)"
                    : "var(--text-secondary)",
              }}
            >
              <CalendarRange className="h-3.5 w-3.5" />
              <span>Weekly Grid</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("matrix")}
              className="inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-[12px] font-medium transition-colors duration-150"
              style={{
                backgroundColor:
                  viewMode === "matrix" ? "var(--bg-surface)" : "transparent",
                color:
                  viewMode === "matrix"
                    ? "var(--text-primary)"
                    : "var(--text-secondary)",
              }}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>Room Matrix</span>
            </button>
          </div>

          {viewMode === "matrix" && (
            <div
              className="inline-flex items-center rounded-md border p-0.5"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
              }}
              role="group"
              aria-label="Select day for Room Matrix"
            >
              {DAYS_OF_WEEK.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setMatrixDay(d)}
                  className="rounded px-2 py-1 font-mono text-[11.5px] font-medium transition-colors duration-150"
                  style={{
                    backgroundColor:
                      matrixDay === d
                        ? "var(--accent-primary-soft)"
                        : "transparent",
                    color:
                      matrixDay === d
                        ? "var(--accent-primary)"
                        : "var(--text-secondary)",
                  }}
                >
                  {d}
                </button>
              ))}
            </div>
          )}
        </div>

        <div
          className="hidden xl:flex items-center gap-3 text-[11.5px]"
          style={{ color: "var(--text-secondary)" }}
        >
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: "var(--accent-primary)" }}
            />
            Confirmed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: "var(--status-danger)" }}
            />
            Critical Clash
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: "var(--status-warning)" }}
            />
            Transit Warning
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: "var(--status-info)" }}
            />
            Examination
          </span>
        </div>
      </div>

      {/* Weekly Timetable Matrix or Per-Room Horizontal Timeline */}
      {viewMode === "matrix" ? (
        <div
          className="overflow-x-auto rounded-lg border"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-subtle)",
          }}
        >
          <div className="min-w-[980px]">
            <div
              className="grid grid-cols-[190px_repeat(10,minmax(0,1fr))] border-b"
              style={{
                backgroundColor: "var(--bg-sidebar)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <div
                className="px-3.5 py-2.5 font-mono text-[11px] font-medium uppercase"
                style={{ color: "var(--text-muted)" }}
              >
                Hall ({matrixDay})
              </div>
              {HOURS_RANGE.map((h) => (
                <div
                  key={h}
                  className="border-l px-2 py-2.5 text-center font-mono text-[11px] tabular-nums"
                  style={{
                    borderColor: "var(--border-subtle)",
                    color: "var(--text-muted)",
                  }}
                >
                  {formatHour(h)}
                </div>
              ))}
            </div>

            {matrixRooms.map((room) => {
              const roomDayAllocs = filteredAllocations.filter(
                (a) => a.roomId === room.id && a.dayOfWeek === matrixDay
              );
              return (
                <div
                  key={room.id}
                  className="grid grid-cols-[190px_repeat(10,minmax(0,1fr))] border-b last:border-b-0"
                  style={{ borderColor: "var(--border-subtle)" }}
                >
                  <div className="px-3.5 py-2.5 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-mono text-[12px] font-semibold truncate">
                        {room.code}
                      </span>
                      <span
                        className="font-mono text-[10.5px] tabular-nums"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {room.capacity}
                      </span>
                    </div>
                    <div
                      className="text-[11px] truncate"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      {room.campus === "Main Campus" ? "Main" : "City"} ·{" "}
                      {room.status === "maintenance" ? "Offline" : room.roomType}
                    </div>
                  </div>

                  {HOURS_RANGE.map((hour) => {
                    const isJumuah =
                      matrixDay === "Fri" && (hour === 12 || hour === 13);
                    const slotAllocs = roomDayAllocs.filter((a) =>
                      hoursOverlap(a.startHour, a.endHour, hour, hour + 1)
                    );
                    const primary = slotAllocs[0];
                    const isStart = primary && primary.startHour === hour;
                    const hasClash = slotAllocs.some((a) =>
                      a.conflicts.some((c) => c.severity === "critical")
                    );
                    const hasWarn =
                      !hasClash &&
                      slotAllocs.some((a) =>
                        a.conflicts.some((c) => c.severity === "warning")
                      );

                    return (
                      <div
                        key={`${room.id}-${hour}`}
                        className="border-l p-1 min-h-[54px] flex items-center"
                        style={{
                          borderColor: "var(--border-subtle)",
                          backgroundColor:
                            room.status === "maintenance"
                              ? "var(--status-danger-bg)"
                              : isJumuah
                                ? "var(--bg-subtle)"
                                : "transparent",
                        }}
                      >
                        {primary ? (
                          <button
                            type="button"
                            onClick={() => setSelectedAllocation(primary)}
                            className="w-full h-full rounded px-1.5 py-1 text-left border overflow-hidden transition-opacity duration-150 hover:opacity-90"
                            style={{
                              backgroundColor: hasClash
                                ? "var(--status-danger-bg)"
                                : hasWarn
                                  ? "var(--status-warning-bg)"
                                  : "var(--accent-primary-soft)",
                              borderColor: hasClash
                                ? "var(--status-danger-border)"
                                : hasWarn
                                  ? "var(--status-warning-border)"
                                  : "var(--accent-primary-border)",
                            }}
                          >
                            <div
                              className="font-mono text-[10.5px] font-semibold truncate"
                              style={{
                                color: hasClash
                                  ? "var(--status-danger)"
                                  : hasWarn
                                    ? "var(--status-warning)"
                                    : "var(--accent-primary)",
                              }}
                            >
                              {isStart
                                ? slotAllocs.length > 1
                                  ? `${slotAllocs.length} CLASH`
                                  : primary.course.code
                                : "···"}
                            </div>
                            {isStart && (
                              <div
                                className="text-[10px] truncate"
                                style={{ color: "var(--text-secondary)" }}
                              >
                                {primary.course.enrolledStudents} std
                              </div>
                            )}
                          </button>
                        ) : (
                          !isJumuah &&
                          room.status === "operational" &&
                          isAdmin && (
                            <button
                              type="button"
                              onClick={() => {
                                openCreateDrawer(matrixDay, hour);
                                setNewRoomId(room.id);
                              }}
                              aria-label={`Book ${room.code} on ${matrixDay} at ${formatHour(hour)}`}
                              className="h-full w-full rounded opacity-0 hover:opacity-100 focus-visible:opacity-100 flex items-center justify-center transition-opacity duration-150"
                              style={{
                                backgroundColor: "var(--bg-subtle)",
                                color: "var(--text-muted)",
                              }}
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          )
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div
          className="overflow-x-auto rounded-lg border"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-subtle)",
          }}
        >
        <div className="min-w-[920px]">
          <div
            className="grid grid-cols-[72px_repeat(6,minmax(0,1fr))] border-b"
            style={{
              backgroundColor: "var(--bg-sidebar)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <div
              className="px-3 py-2.5 font-mono text-[11px] font-medium uppercase"
              style={{ color: "var(--text-muted)" }}
            >
              Time
            </div>
            {DAYS_OF_WEEK.map((day) => {
              const dayCount = filteredAllocations.filter(
                (a) => a.dayOfWeek === day
              ).length;
              return (
                <div
                  key={day}
                  className="flex items-center justify-between border-l px-3 py-2.5"
                  style={{ borderColor: "var(--border-subtle)" }}
                >
                  <span
                    className="font-display text-[13px] font-semibold"
                    style={{ color: "var(--text-primary)" }}
                  >
                    {day}
                  </span>
                  <span
                    className="font-mono text-[11px] tabular-nums"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {dayCount}
                  </span>
                </div>
              );
            })}
          </div>

          {HOURS_RANGE.map((hour) => (
            <div
              key={hour}
              className="grid grid-cols-[72px_repeat(6,minmax(0,1fr))] border-b last:border-b-0"
              style={{ borderColor: "var(--border-subtle)" }}
            >
              <div
                className="px-3 py-2.5 font-mono text-[11.5px] tabular-nums"
                style={{ color: "var(--text-muted)" }}
              >
                {formatHour(hour)}
              </div>
              {DAYS_OF_WEEK.map((day) => {
                const isJumuah = day === "Fri" && (hour === 12 || hour === 13);
                const cellAllocs = filteredAllocations.filter(
                  (a) => a.dayOfWeek === day && a.startHour === hour
                );

                return (
                  <div
                    key={`${day}-${hour}`}
                    className="relative min-h-[82px] border-l p-1.5 space-y-1.5 transition-colors duration-150"
                    style={{
                      borderColor: "var(--border-subtle)",
                      backgroundColor: isJumuah
                        ? "var(--bg-subtle)"
                        : "transparent",
                    }}
                  >
                    {isJumuah && cellAllocs.length === 0 && (
                      <div
                        className="flex h-full items-center justify-center text-[11px] font-medium"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {hour === 12 ? "Jumu'ah Prayer Break" : ""}
                      </div>
                    )}

                    {cellAllocs.map((alloc) => {
                      const hasCritical = alloc.conflicts.some(
                        (c) => c.severity === "critical"
                      );
                      const hasWarning =
                        !hasCritical &&
                        alloc.conflicts.some((c) => c.severity === "warning");
                      const isExam = alloc.sessionType === "Examination";
                      const fillPct = Math.min(
                        100,
                        Math.round(
                          (alloc.course.enrolledStudents / alloc.room.capacity) *
                            100
                        )
                      );
                      const isOverflow =
                        alloc.course.enrolledStudents > alloc.room.capacity;

                      const bg = hasCritical
                        ? "var(--status-danger-bg)"
                        : hasWarning
                          ? "var(--status-warning-bg)"
                          : isExam
                            ? "var(--status-info-bg)"
                            : "var(--bg-canvas)";
                      const border = hasCritical
                        ? "var(--status-danger-border)"
                        : hasWarning
                          ? "var(--status-warning-border)"
                          : isExam
                            ? "var(--status-info-border)"
                            : "var(--border-strong)";

                      return (
                        <button
                          key={alloc.id}
                          type="button"
                          onClick={() => setSelectedAllocation(alloc)}
                          className="w-full overflow-hidden rounded-md border p-2 text-left transition-all duration-150 hover:brightness-[0.98]"
                          style={{ backgroundColor: bg, borderColor: border }}
                        >
                          <div className="flex items-center justify-between gap-1 min-w-0">
                            <span
                              className="font-mono text-[11.5px] font-semibold tabular-nums whitespace-nowrap"
                              style={{
                                color: hasCritical
                                  ? "var(--status-danger)"
                                  : hasWarning
                                    ? "var(--status-warning)"
                                    : isExam
                                      ? "var(--status-info)"
                                      : "var(--accent-primary)",
                              }}
                            >
                              {alloc.course.code}
                            </span>
                            <span
                              className="font-mono text-[10px] tabular-nums whitespace-nowrap shrink-0"
                              style={{ color: "var(--text-muted)" }}
                            >
                              {formatHour(alloc.startHour)}-{formatHour(alloc.endHour)}
                            </span>
                          </div>

                          <div
                            className="mt-0.5 text-[12px] font-semibold leading-snug truncate"
                            style={{ color: "var(--text-primary)" }}
                          >
                            {alloc.room.code}
                          </div>

                          <div
                            className="mt-0.5 flex items-center justify-between gap-1 min-w-0 text-[11px]"
                            style={{ color: "var(--text-secondary)" }}
                          >
                            <span className="truncate">
                              {alloc.course.lecturerName}
                            </span>
                            <span className="font-mono tabular-nums shrink-0">
                              {alloc.course.enrolledStudents}/{alloc.room.capacity}
                            </span>
                          </div>

                          {/* Micro seat-fill meter */}
                          <div
                            className="mt-1.5 h-[3px] w-full overflow-hidden rounded-full"
                            style={{ backgroundColor: "var(--border-subtle)" }}
                          >
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${fillPct}%`,
                                backgroundColor: isOverflow
                                  ? "var(--status-danger)"
                                  : hasWarning
                                    ? "var(--status-warning)"
                                    : isExam
                                      ? "var(--status-info)"
                                      : "var(--accent-primary)",
                              }}
                            />
                          </div>

                          {(hasCritical || hasWarning) && (
                            <div
                              className="mt-1.5 flex w-full min-w-0 items-center gap-1 overflow-hidden text-[10.5px] font-medium"
                              style={{
                                color: hasCritical
                                  ? "var(--status-danger)"
                                  : "var(--status-warning)",
                              }}
                            >
                              <AlertTriangle className="h-3 w-3 shrink-0" />
                              <span className="truncate">
                                {alloc.conflicts[0]?.title}
                              </span>
                            </div>
                          )}
                        </button>
                      );
                    })}

                    {cellAllocs.length === 0 && !isJumuah && isAdmin && (
                      <button
                        type="button"
                        onClick={() => openCreateDrawer(day, hour)}
                        className="group flex h-full w-full items-center justify-center rounded opacity-0 transition-opacity duration-150 hover:opacity-100 focus-visible:opacity-100"
                        style={{
                          backgroundColor: "var(--bg-subtle)",
                          color: "var(--text-muted)",
                        }}
                        aria-label={`Allocate ${day} at ${formatHour(hour)}`}
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      )}

      {/* Allocation Inspection & Reassignment Slide-Over */}
      <SlideOver
        open={Boolean(selectedAllocation)}
        onClose={() => setSelectedAllocation(null)}
        title={
          selectedAllocation
            ? `${selectedAllocation.course.code} · ${selectedAllocation.course.title}`
            : ""
        }
        subtitle={
          selectedAllocation
            ? `${selectedAllocation.course.faculty} · ${selectedAllocation.course.level} Level`
            : undefined
        }
        footer={
          selectedAllocation && isAdmin ? (
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() =>
                  void handleDeleteAllocation(
                    selectedAllocation.id,
                    selectedAllocation.course.code
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-[12.5px] font-medium transition-colors duration-150 hover:bg-[var(--status-danger-bg)]"
                style={{
                  borderColor: "var(--status-danger-border)",
                  color: "var(--status-danger)",
                }}
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Remove</span>
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveEdit()}
                className="rounded-md px-3.5 py-1.5 text-[12.5px] font-semibold disabled:opacity-60"
                style={{
                  backgroundColor: "var(--accent-primary)",
                  color: "var(--accent-on-primary)",
                }}
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          ) : undefined
        }
      >
        {selectedAllocation && (
          <div className="space-y-5">
            {selectedAllocation.conflicts.length > 0 ? (
              <div className="space-y-2">
                {selectedAllocation.conflicts.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-md border p-3"
                    style={{
                      backgroundColor:
                        c.severity === "critical"
                          ? "var(--status-danger-bg)"
                          : "var(--status-warning-bg)",
                      borderColor:
                        c.severity === "critical"
                          ? "var(--status-danger-border)"
                          : "var(--status-warning-border)",
                    }}
                  >
                    <div className="flex items-center gap-2">
                      <StatusPill
                        tone={c.severity === "critical" ? "danger" : "warning"}
                        label={
                          c.severity === "critical"
                            ? "Critical Clash"
                            : "Transit Warning"
                        }
                        compact
                      />
                      <span
                        className="text-[12.5px] font-semibold"
                        style={{ color: "var(--text-primary)" }}
                      >
                        {c.title}
                      </span>
                    </div>
                    <p
                      className="mt-1.5 text-[12.5px] leading-relaxed"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      {c.description}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <StatusPill tone="success" label="Conflict-free slot" />
                <StatusPill tone="info" label={selectedAllocation.sessionType} />
              </div>
            )}

            {/* Key Facts + Capacity Bar */}
            <div
              className="rounded-md border p-3.5 space-y-3"
              style={{
                backgroundColor: "var(--bg-canvas)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <dl className="grid grid-cols-2 gap-3 text-[12.5px]">
                <div>
                  <dt style={{ color: "var(--text-muted)" }}>Assigned Room</dt>
                  <dd className="mt-0.5 font-mono font-semibold">
                    {selectedAllocation.room.code}
                  </dd>
                  <dd
                    className="text-[11.5px]"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {selectedAllocation.room.name}
                  </dd>
                </div>
                <div>
                  <dt style={{ color: "var(--text-muted)" }}>Campus & Building</dt>
                  <dd className="mt-0.5 font-medium">
                    {selectedAllocation.room.campus}
                  </dd>
                  <dd
                    className="text-[11.5px]"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {selectedAllocation.room.building}
                  </dd>
                </div>
                <div>
                  <dt style={{ color: "var(--text-muted)" }}>Lecturer</dt>
                  <dd className="mt-0.5 font-medium">
                    {selectedAllocation.course.lecturerName}
                  </dd>
                </div>
                <div>
                  <dt style={{ color: "var(--text-muted)" }}>Seat Fill</dt>
                  <dd className="mt-0.5 font-mono font-semibold tabular-nums">
                    {selectedAllocation.course.enrolledStudents} /{" "}
                    {selectedAllocation.room.capacity} seats (
                    {Math.round(
                      (selectedAllocation.course.enrolledStudents /
                        selectedAllocation.room.capacity) *
                        100
                    )}
                    %)
                  </dd>
                </div>
              </dl>

              <div
                className="h-1.5 w-full overflow-hidden rounded-full"
                style={{ backgroundColor: "var(--bg-subtle)" }}
              >
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round(
                        (selectedAllocation.course.enrolledStudents /
                          selectedAllocation.room.capacity) *
                          100
                      )
                    )}%`,
                    backgroundColor:
                      selectedAllocation.course.enrolledStudents >
                      selectedAllocation.room.capacity
                        ? "var(--status-danger)"
                        : "var(--accent-primary)",
                  }}
                />
              </div>
            </div>

            {isAdmin && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3
                    className="flex items-center gap-1.5 text-[13px] font-semibold"
                    style={{ color: "var(--text-primary)" }}
                  >
                    <Sparkles
                      className="h-3.5 w-3.5"
                      style={{ color: "var(--accent-primary)" }}
                    />
                    <span>Smart Alternative Rooms</span>
                  </h3>
                  <span
                    className="font-mono text-[11px]"
                    style={{ color: "var(--text-muted)" }}
                  >
                    Free {selectedAllocation.dayOfWeek}{" "}
                    {formatTimeRange(
                      selectedAllocation.startHour,
                      selectedAllocation.endHour
                    )}
                  </span>
                </div>

                {loadingSuggestions ? (
                  <div
                    className="h-20 rounded-md animate-pulse"
                    style={{ backgroundColor: "var(--bg-subtle)" }}
                  />
                ) : suggestions.length === 0 ? (
                  <p
                    className="rounded-md border p-3 text-[12.5px]"
                    style={{
                      borderColor: "var(--border-subtle)",
                      color: "var(--text-secondary)",
                    }}
                  >
                    No alternative rooms with {selectedAllocation.course.enrolledStudents}+ seats are free in this window. Adjust the time slot below.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {suggestions.slice(0, 3).map((sug, idx) => (
                      <div
                        key={sug.room.id}
                        className="flex items-center justify-between gap-3 rounded-md border p-2.5"
                        style={{
                          backgroundColor: "var(--bg-canvas)",
                          borderColor:
                            idx === 0
                              ? "var(--accent-primary-border)"
                              : "var(--border-subtle)",
                        }}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[12.5px] font-semibold">
                              {sug.room.code}
                            </span>
                            <span
                              className="text-[11px] font-medium"
                              style={{ color: "var(--accent-primary)" }}
                            >
                              {idx === 0 ? `Best · ${sug.fitLabel}` : sug.fitLabel}
                            </span>
                          </div>
                          <div
                            className="text-[11.5px] truncate"
                            style={{ color: "var(--text-secondary)" }}
                          >
                            {sug.room.campus} · {sug.room.capacity} seats (+
                            {sug.seatMargin} spare)
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() =>
                            void handleQuickReassign(
                              selectedAllocation.id,
                              sug.room.id,
                              sug.room.code
                            )
                          }
                          className="shrink-0 rounded-md border px-2.5 py-1 text-[12px] font-semibold transition-colors duration-150"
                          style={
                            idx === 0
                              ? {
                                  backgroundColor: "var(--accent-primary)",
                                  borderColor: "var(--accent-primary)",
                                  color: "var(--accent-on-primary)",
                                }
                              : {
                                  borderColor: "var(--accent-primary-border)",
                                  color: "var(--accent-primary)",
                                }
                          }
                        >
                          Reassign
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {isAdmin && data && (
              <div
                className="space-y-3 border-t pt-4"
                style={{ borderColor: "var(--border-subtle)" }}
              >
                <h3
                  className="text-[13px] font-semibold"
                  style={{ color: "var(--text-primary)" }}
                >
                  Manual Schedule Adjustment
                </h3>

                <div>
                  <label
                    className="block text-[12px] font-medium mb-1"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Room
                  </label>
                  <select
                    value={editRoomId}
                    onChange={(e) => setEditRoomId(e.target.value)}
                    className="w-full rounded-md border px-2.5 py-1.5 text-[13px]"
                    style={{
                      backgroundColor: "var(--bg-canvas)",
                      borderColor: "var(--border-strong)",
                      color: "var(--text-primary)",
                    }}
                  >
                    {data.rooms.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.code} · {r.name} ({r.capacity} seats, {r.campus})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label
                      className="block text-[12px] font-medium mb-1"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      Day
                    </label>
                    <select
                      value={editDay}
                      onChange={(e) => setEditDay(e.target.value as DayOfWeek)}
                      className="w-full rounded-md border px-2 py-1.5 text-[13px]"
                      style={{
                        backgroundColor: "var(--bg-canvas)",
                        borderColor: "var(--border-strong)",
                        color: "var(--text-primary)",
                      }}
                    >
                      {DAYS_OF_WEEK.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      className="block text-[12px] font-medium mb-1"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      Start
                    </label>
                    <select
                      value={editStart}
                      onChange={(e) => setEditStart(Number(e.target.value))}
                      className="w-full rounded-md border px-2 py-1.5 text-[13px] font-mono"
                      style={{
                        backgroundColor: "var(--bg-canvas)",
                        borderColor: "var(--border-strong)",
                        color: "var(--text-primary)",
                      }}
                    >
                      {HOURS_RANGE.map((h) => (
                        <option key={h} value={h}>
                          {formatHour(h)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      className="block text-[12px] font-medium mb-1"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      End
                    </label>
                    <select
                      value={editEnd}
                      onChange={(e) => setEditEnd(Number(e.target.value))}
                      className="w-full rounded-md border px-2 py-1.5 text-[13px] font-mono"
                      style={{
                        backgroundColor: "var(--bg-canvas)",
                        borderColor: "var(--border-strong)",
                        color: "var(--text-primary)",
                      }}
                    >
                      {[9, 10, 11, 12, 13, 14, 15, 16, 17, 18].map((h) => (
                        <option key={h} value={h}>
                          {formatHour(h)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </SlideOver>

      {/* Create New Allocation Slide-Over */}
      <SlideOver
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Allocate Classroom Slot"
        subtitle="Publish a new lecture, lab, or examination slot to the NWU master timetable"
      >
        {data && (
          <form onSubmit={handleCreateAllocation} className="space-y-4">
            <div>
              <label
                className="block text-[12.5px] font-medium mb-1"
                style={{ color: "var(--text-secondary)" }}
              >
                Course
              </label>
              <select
                value={newCourseId}
                onChange={(e) => setNewCourseId(e.target.value)}
                className="w-full rounded-md border px-3 py-2 text-[13px]"
                style={{
                  backgroundColor: "var(--bg-canvas)",
                  borderColor: "var(--border-strong)",
                  color: "var(--text-primary)",
                }}
              >
                {data.courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} · {c.title} ({c.enrolledStudents} students)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                className="block text-[12.5px] font-medium mb-1"
                style={{ color: "var(--text-secondary)" }}
              >
                Classroom / Hall
              </label>
              <select
                value={newRoomId}
                onChange={(e) => setNewRoomId(e.target.value)}
                className="w-full rounded-md border px-3 py-2 text-[13px]"
                style={{
                  backgroundColor: "var(--bg-canvas)",
                  borderColor: "var(--border-strong)",
                  color: "var(--text-primary)",
                }}
              >
                {data.rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.code} · {r.name} ({r.capacity} seats, {r.campus})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label
                  className="block text-[12.5px] font-medium mb-1"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Day
                </label>
                <select
                  value={newDay}
                  onChange={(e) => setNewDay(e.target.value as DayOfWeek)}
                  className="w-full rounded-md border px-2.5 py-2 text-[13px]"
                  style={{
                    backgroundColor: "var(--bg-canvas)",
                    borderColor: "var(--border-strong)",
                    color: "var(--text-primary)",
                  }}
                >
                  {DAYS_OF_WEEK.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  className="block text-[12.5px] font-medium mb-1"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Start
                </label>
                <select
                  value={newStart}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setNewStart(val);
                    if (newEnd <= val) setNewEnd(Math.min(18, val + 2));
                  }}
                  className="w-full rounded-md border px-2.5 py-2 text-[13px] font-mono"
                  style={{
                    backgroundColor: "var(--bg-canvas)",
                    borderColor: "var(--border-strong)",
                    color: "var(--text-primary)",
                  }}
                >
                  {HOURS_RANGE.map((h) => (
                    <option key={h} value={h}>
                      {formatHour(h)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  className="block text-[12.5px] font-medium mb-1"
                  style={{ color: "var(--text-secondary)" }}
                >
                  End
                </label>
                <select
                  value={newEnd}
                  onChange={(e) => setNewEnd(Number(e.target.value))}
                  className="w-full rounded-md border px-2.5 py-2 text-[13px] font-mono"
                  style={{
                    backgroundColor: "var(--bg-canvas)",
                    borderColor: "var(--border-strong)",
                    color: "var(--text-primary)",
                  }}
                >
                  {[9, 10, 11, 12, 13, 14, 15, 16, 17, 18].map((h) => (
                    <option key={h} value={h}>
                      {formatHour(h)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                className="block text-[12.5px] font-medium mb-1"
                style={{ color: "var(--text-secondary)" }}
              >
                Session Type
              </label>
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value as SessionType)}
                className="w-full rounded-md border px-3 py-2 text-[13px]"
                style={{
                  backgroundColor: "var(--bg-canvas)",
                  borderColor: "var(--border-strong)",
                  color: "var(--text-primary)",
                }}
              >
                <option value="Lecture">Lecture</option>
                <option value="Lab Practical">Lab Practical</option>
                <option value="Tutorial">Tutorial</option>
                <option value="Examination">Examination</option>
              </select>
            </div>

            {createPreviewIssues.length > 0 ? (
              <div
                className="rounded-md border p-3 space-y-1"
                style={{
                  backgroundColor: "var(--status-danger-bg)",
                  borderColor: "var(--status-danger-border)",
                }}
              >
                <div
                  className="flex items-center gap-1.5 text-[12.5px] font-semibold"
                  style={{ color: "var(--status-danger)" }}
                >
                  <AlertTriangle className="h-3.5 w-3.5" />
                  <span>Pre-flight Conflict Detected</span>
                </div>
                {createPreviewIssues.map((msg) => (
                  <p
                    key={msg}
                    className="text-[12px]"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {msg}
                  </p>
                ))}
              </div>
            ) : (
              <div
                className="flex items-center gap-2 rounded-md border px-3 py-2 text-[12.5px]"
                style={{
                  backgroundColor: "var(--status-success-bg)",
                  borderColor: "var(--status-success-border)",
                  color: "var(--status-success)",
                }}
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>Room is free and meets capacity requirements.</span>
              </div>
            )}

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-md border px-3.5 py-2 text-[13px] font-medium"
                style={{
                  borderColor: "var(--border-strong)",
                  color: "var(--text-secondary)",
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-md px-4 py-2 text-[13px] font-semibold disabled:opacity-60"
                style={{
                  backgroundColor: "var(--accent-primary)",
                  color: "var(--accent-on-primary)",
                }}
              >
                {saving ? "Publishing..." : "Publish Allocation"}
              </button>
            </div>
          </form>
        )}
      </SlideOver>
    </AppShell>
  );
}

