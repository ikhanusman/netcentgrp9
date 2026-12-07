"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Plus,
  Search,
  Wrench,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { SlideOver } from "@/components/SlideOver";
import { StatusPill } from "@/components/StatusPill";
import { useSpaceOps } from "@/components/SpaceOpsProvider";
import { formatTimeRange } from "@/lib/scheduler";
import type { Campus, Room, RoomIssue, RoomType } from "@/lib/types";

export default function RoomsDirectoryPage() {
  const { data, campusFilter, refresh, notify } = useSpaceOps();
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [equipmentFilter, setEquipmentFilter] = useState("All");
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // Maintenance note & Issue report state
  const [maintNote, setMaintNote] = useState("");
  const [issueCategory, setIssueCategory] =
    useState<RoomIssue["category"]>("Projector");
  const [issueSeverity, setIssueSeverity] =
    useState<RoomIssue["severity"]>("medium");
  const [issueDesc, setIssueDesc] = useState("");

  // Add new room form
  const [newCode, setNewCode] = useState("");
  const [newName, setNewName] = useState("");
  const [newCampus, setNewCampus] = useState<Campus>("Main Campus");
  const [newBuilding, setNewBuilding] = useState("Faculty of Science Complex");
  const [newFaculty, setNewFaculty] = useState("Faculty of Science");
  const [newFloor, setNewFloor] = useState("1st Floor");
  const [newCapacity, setNewCapacity] = useState(120);
  const [newType, setNewType] = useState<RoomType>("Lecture Room");

  const isAdmin = data?.user.role === "admin";
  const canReportIssue =
    data?.user.role === "admin" || data?.user.role === "lecturer";

  const filteredRooms = useMemo(() => {
    if (!data) return [];
    return data.rooms.filter((r) => {
      if (campusFilter !== "All" && r.campus !== campusFilter) return false;
      if (typeFilter !== "All" && r.roomType !== typeFilter) return false;
      if (
        equipmentFilter !== "All" &&
        !r.equipment.some((eq) =>
          eq.toLowerCase().includes(equipmentFilter.toLowerCase())
        )
      ) {
        return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${r.code} ${r.name} ${r.building} ${r.faculty} ${r.equipment.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [data, campusFilter, typeFilter, equipmentFilter, search]);

  const handleToggleMaintenance = async (room: Room) => {
    setSaving(true);
    try {
      const nextStatus =
        room.status === "operational" ? "maintenance" : "operational";
      const res = await fetch(`/api/rooms/${room.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: nextStatus,
          maintenanceNote:
            nextStatus === "maintenance"
              ? maintNote.trim() || "Scheduled facility maintenance."
              : null,
        }),
      });
      if (!res.ok) {
        notify("Failed to update room status", "error");
        return;
      }
      await refresh();
      setSelectedRoom(null);
      setMaintNote("");
      notify(
        nextStatus === "maintenance"
          ? `${room.code} marked under maintenance`
          : `${room.code} restored to operational status`,
        "info"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleReportIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRoom || !issueDesc.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/issues", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomId: selectedRoom.id,
          category: issueCategory,
          severity: issueSeverity,
          description: issueDesc,
        }),
      });
      if (!res.ok) {
        notify("Failed to submit facility issue", "error");
        return;
      }
      await refresh();
      setIssueDesc("");
      notify(`Facility issue logged for ${selectedRoom.code}`, "success");
    } finally {
      setSaving(false);
    }
  };

  const handleResolveIssue = async (issueId: string) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/issues/${issueId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "resolved" }),
      });
      if (res.ok) {
        await refresh();
        notify("Facility issue marked resolved", "success");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: newCode,
          name: newName,
          campus: newCampus,
          building: newBuilding,
          faculty: newFaculty,
          floor: newFloor,
          capacity: newCapacity,
          roomType: newType,
          equipment: ["Projector", "Whiteboard", "Air Conditioning"],
        }),
      });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        notify(err.error ?? "Failed to register room", "error");
        return;
      }
      await refresh();
      setCreateOpen(false);
      setNewCode("");
      setNewName("");
      notify("New room registered in NWU Kano inventory", "success");
    } finally {
      setSaving(false);
    }
  };

  const roomAllocations = useMemo(() => {
    if (!data || !selectedRoom) return [];
    return data.allocations.filter((a) => a.roomId === selectedRoom.id);
  }, [data, selectedRoom]);

  const roomIssues = useMemo(() => {
    if (!data || !selectedRoom) return [];
    return data.issues.filter((i) => i.roomId === selectedRoom.id);
  }, [data, selectedRoom]);

  return (
    <AppShell
      title="Rooms & Halls"
      subtitle="Physical inventory, seating capacity, equipment, and maintenance across Main and City Campuses"
      actions={
        isAdmin ? (
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12.5px] font-medium"
            style={{
              backgroundColor: "var(--accent-primary)",
              color: "var(--accent-on-primary)",
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Register Room</span>
          </button>
        ) : undefined
      }
    >
      {/* Toolbar */}
      <div className="mb-4 flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2"
            style={{ color: "var(--text-muted)" }}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by code, hall name, building, equipment..."
            className="w-full rounded-md border pl-8 pr-3 py-1.5 text-[13px]"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
              color: "var(--text-primary)",
            }}
          />
        </div>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          aria-label="Filter by room type"
          className="rounded-md border px-2.5 py-1.5 text-[12.5px]"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-subtle)",
            color: "var(--text-primary)",
          }}
        >
          <option value="All">All Room Types</option>
          <option value="Lecture Theatre">Lecture Theatre</option>
          <option value="Lecture Room">Lecture Room</option>
          <option value="Laboratory">Laboratory</option>
          <option value="Seminar Room">Seminar Room</option>
          <option value="Moot Court">Moot Court</option>
          <option value="Auditorium">Auditorium</option>
        </select>

        <select
          value={equipmentFilter}
          onChange={(e) => setEquipmentFilter(e.target.value)}
          aria-label="Filter by equipment"
          className="rounded-md border px-2.5 py-1.5 text-[12.5px]"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-subtle)",
            color: "var(--text-primary)",
          }}
        >
          <option value="All">All Equipment</option>
          <option value="Projector">Projector</option>
          <option value="Air Conditioning">Air Conditioning</option>
          <option value="Generator Backup">Generator Backup</option>
          <option value="PA System">PA System</option>
          <option value="Workstations">Computer Workstations</option>
        </select>
      </div>

      {/* High-Density Operational Table */}
      <div
        className="overflow-x-auto rounded-lg border"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-subtle)",
        }}
      >
        <table className="w-full border-collapse text-left text-[13px]">
          <thead>
            <tr
              className="border-b text-[11.5px] font-medium uppercase tracking-[0.03em]"
              style={{
                backgroundColor: "var(--bg-sidebar)",
                borderColor: "var(--border-subtle)",
                color: "var(--text-muted)",
              }}
            >
              <th className="px-4 py-2.5">Code</th>
              <th className="px-4 py-2.5">Hall & Building</th>
              <th className="px-4 py-2.5">Campus</th>
              <th className="px-4 py-2.5">Type</th>
              <th className="px-4 py-2.5 text-right">Seats</th>
              <th className="px-4 py-2.5">Weekly Load</th>
              <th className="px-4 py-2.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y" style={{ borderColor: "var(--border-subtle)" }}>
            {filteredRooms.map((room) => {
              const util = data?.analytics.roomUtilization.find(
                (u) => u.roomId === room.id
              );
              const openIssues =
                data?.issues.filter(
                  (i) => i.roomId === room.id && i.status === "open"
                ).length ?? 0;

              return (
                <tr
                  key={room.id}
                  onClick={() => setSelectedRoom(room)}
                  className="cursor-pointer transition-colors duration-150 hover:bg-[var(--bg-subtle)]"
                >
                  <td className="px-4 py-3 font-mono text-[12.5px] font-semibold whitespace-nowrap">
                    {room.code}
                  </td>
                  <td className="px-4 py-3">
                    <div
                      className="font-medium"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {room.name}
                    </div>
                    <div
                      className="text-[11.5px]"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      {room.building} · {room.floor}
                    </div>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {room.equipment.slice(0, 3).map((eq) => (
                        <span
                          key={eq}
                          className="rounded px-1.5 py-0.5 text-[10.5px]"
                          style={{
                            backgroundColor: "var(--bg-canvas)",
                            color: "var(--text-muted)",
                          }}
                        >
                          {eq}
                        </span>
                      ))}
                      {room.equipment.length > 3 && (
                        <span
                          className="text-[10.5px] px-1 py-0.5"
                          style={{ color: "var(--text-muted)" }}
                        >
                          +{room.equipment.length - 3}
                        </span>
                      )}
                    </div>
                  </td>
                  <td
                    className="px-4 py-3 whitespace-nowrap text-[12.5px]"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {room.campus}
                  </td>
                  <td
                    className="px-4 py-3 whitespace-nowrap text-[12.5px]"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {room.roomType}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums font-medium">
                    {room.capacity}
                  </td>
                  <td className="px-4 py-3 min-w-[130px]">
                    <div className="flex items-center gap-2">
                      <div
                        className="h-1.5 flex-1 overflow-hidden rounded-full"
                        style={{ backgroundColor: "var(--bg-subtle)" }}
                      >
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.max(4, util?.utilizationPct ?? 0)}%`,
                            backgroundColor: "var(--accent-primary)",
                          }}
                        />
                      </div>
                      <span
                        className="font-mono text-[11.5px] tabular-nums w-9 text-right"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        {util?.bookedHours ?? 0}h
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="flex items-center gap-1.5">
                      <StatusPill
                        tone={room.status === "operational" ? "success" : "danger"}
                        label={
                          room.status === "operational"
                            ? "Operational"
                            : "Maintenance"
                        }
                        compact
                      />
                      {openIssues > 0 && (
                        <span
                          className="inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-mono text-[10.5px] font-medium"
                          style={{
                            backgroundColor: "var(--status-warning-bg)",
                            color: "var(--status-warning)",
                          }}
                        >
                          <Wrench className="h-2.5 w-2.5" />
                          {openIssues}
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Room Detail Slide-Over */}
      <SlideOver
        open={Boolean(selectedRoom)}
        onClose={() => setSelectedRoom(null)}
        title={selectedRoom ? `${selectedRoom.code} · ${selectedRoom.name}` : ""}
        subtitle={
          selectedRoom
            ? `${selectedRoom.campus} · ${selectedRoom.building} · ${selectedRoom.capacity} seats`
            : undefined
        }
      >
        {selectedRoom && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <StatusPill
                tone={selectedRoom.status === "operational" ? "success" : "danger"}
                label={
                  selectedRoom.status === "operational"
                    ? "Operational"
                    : "Under Maintenance"
                }
              />
              <span
                className="text-[12px]"
                style={{ color: "var(--text-secondary)" }}
              >
                {selectedRoom.roomType} · {selectedRoom.floor}
              </span>
            </div>

            {selectedRoom.maintenanceNote && (
              <div
                className="rounded-md border p-3 text-[12.5px]"
                style={{
                  backgroundColor: "var(--status-danger-bg)",
                  borderColor: "var(--status-danger-border)",
                  color: "var(--text-primary)",
                }}
              >
                <div
                  className="font-semibold text-[12px]"
                  style={{ color: "var(--status-danger)" }}
                >
                  Maintenance Notice
                </div>
                <p className="mt-0.5">{selectedRoom.maintenanceNote}</p>
              </div>
            )}

            {/* Equipment */}
            <div>
              <h3 className="text-[12.5px] font-semibold mb-2">
                Installed Equipment
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {selectedRoom.equipment.map((eq) => (
                  <span
                    key={eq}
                    className="rounded-md border px-2 py-1 text-[11.5px]"
                    style={{
                      backgroundColor: "var(--bg-canvas)",
                      borderColor: "var(--border-subtle)",
                      color: "var(--text-secondary)",
                    }}
                  >
                    {eq}
                  </span>
                ))}
              </div>
            </div>

            {/* Weekly Schedule */}
            <div>
              <h3 className="text-[12.5px] font-semibold mb-2">
                Weekly Allocated Sessions ({roomAllocations.length})
              </h3>
              {roomAllocations.length === 0 ? (
                <p
                  className="text-[12.5px]"
                  style={{ color: "var(--text-secondary)" }}
                >
                  No recurring lectures currently assigned to this hall.
                </p>
              ) : (
                <div
                  className="divide-y rounded-md border"
                  style={{
                    backgroundColor: "var(--bg-canvas)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  {roomAllocations.map((a) => (
                    <div
                      key={a.id}
                      className="flex items-center justify-between px-3 py-2 text-[12.5px]"
                    >
                      <div>
                        <span className="font-mono font-semibold">
                          {a.course.code}
                        </span>{" "}
                        <span style={{ color: "var(--text-secondary)" }}>
                          · {a.course.lecturerName}
                        </span>
                      </div>
                      <span
                        className="font-mono text-[11.5px] tabular-nums"
                        style={{ color: "var(--text-muted)" }}
                      >
                        {a.dayOfWeek} {formatTimeRange(a.startHour, a.endHour)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Admin Maintenance Control */}
            {isAdmin && (
              <div
                className="border-t pt-4 space-y-2.5"
                style={{ borderColor: "var(--border-subtle)" }}
              >
                <h3 className="text-[12.5px] font-semibold">
                  Operational Status Control
                </h3>
                {selectedRoom.status === "operational" && (
                  <input
                    type="text"
                    value={maintNote}
                    onChange={(e) => setMaintNote(e.target.value)}
                    placeholder="Reason for taking room offline (optional)..."
                    className="w-full rounded-md border px-3 py-1.5 text-[12.5px]"
                    style={{
                      backgroundColor: "var(--bg-canvas)",
                      borderColor: "var(--border-strong)",
                      color: "var(--text-primary)",
                    }}
                  />
                )}
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleToggleMaintenance(selectedRoom)}
                  className="w-full rounded-md border px-3 py-2 text-[12.5px] font-medium transition-colors duration-150"
                  style={{
                    backgroundColor:
                      selectedRoom.status === "operational"
                        ? "var(--status-danger-bg)"
                        : "var(--status-success-bg)",
                    borderColor:
                      selectedRoom.status === "operational"
                        ? "var(--status-danger-border)"
                        : "var(--status-success-border)",
                    color:
                      selectedRoom.status === "operational"
                        ? "var(--status-danger)"
                        : "var(--status-success)",
                  }}
                >
                  {selectedRoom.status === "operational"
                    ? "Mark Room Under Maintenance"
                    : "Restore Room to Operational"}
                </button>
              </div>
            )}

            {/* Facility Issues & Report Form */}
            <div
              className="border-t pt-4 space-y-3"
              style={{ borderColor: "var(--border-subtle)" }}
            >
              <h3 className="text-[12.5px] font-semibold">
                Facility Issues ({roomIssues.length})
              </h3>
              {roomIssues.map((iss) => (
                <div
                  key={iss.id}
                  className="rounded-md border p-2.5 text-[12px]"
                  style={{
                    backgroundColor: "var(--bg-canvas)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">
                      {iss.category} ({iss.severity})
                    </span>
                    <StatusPill
                      tone={iss.status === "open" ? "warning" : "success"}
                      label={iss.status === "open" ? "Open" : "Resolved"}
                      compact
                    />
                  </div>
                  <p
                    className="mt-1"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {iss.description}
                  </p>
                  <div className="mt-1.5 flex items-center justify-between text-[11px]">
                    <span style={{ color: "var(--text-muted)" }}>
                      Reported by {iss.reportedBy}
                    </span>
                    {isAdmin && iss.status === "open" && (
                      <button
                        type="button"
                        onClick={() => void handleResolveIssue(iss.id)}
                        className="font-medium underline"
                        style={{ color: "var(--accent-primary)" }}
                      >
                        Mark resolved
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {canReportIssue && (
                <form onSubmit={handleReportIssue} className="space-y-2 pt-1">
                  <div className="text-[12px] font-medium">
                    Log a Facility Issue
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={issueCategory}
                      onChange={(e) =>
                        setIssueCategory(e.target.value as RoomIssue["category"])
                      }
                      className="rounded-md border px-2 py-1.5 text-[12.5px]"
                      style={{
                        backgroundColor: "var(--bg-canvas)",
                        borderColor: "var(--border-strong)",
                        color: "var(--text-primary)",
                      }}
                    >
                      <option value="Projector">Projector</option>
                      <option value="Air Conditioning">Air Conditioning</option>
                      <option value="Power / Generator">Power / Generator</option>
                      <option value="Audio / PA">Audio / PA</option>
                      <option value="Seating">Seating</option>
                    </select>
                    <select
                      value={issueSeverity}
                      onChange={(e) =>
                        setIssueSeverity(e.target.value as RoomIssue["severity"])
                      }
                      className="rounded-md border px-2 py-1.5 text-[12.5px]"
                      style={{
                        backgroundColor: "var(--bg-canvas)",
                        borderColor: "var(--border-strong)",
                        color: "var(--text-primary)",
                      }}
                    >
                      <option value="low">Low severity</option>
                      <option value="medium">Medium severity</option>
                      <option value="high">High severity</option>
                    </select>
                  </div>
                  <textarea
                    rows={2}
                    value={issueDesc}
                    onChange={(e) => setIssueDesc(e.target.value)}
                    placeholder="Describe the faulty projector, AC, seating, or power issue..."
                    className="w-full rounded-md border px-2.5 py-1.5 text-[12.5px]"
                    style={{
                      backgroundColor: "var(--bg-canvas)",
                      borderColor: "var(--border-strong)",
                      color: "var(--text-primary)",
                    }}
                  />
                  <button
                    type="submit"
                    disabled={saving || !issueDesc.trim()}
                    className="rounded-md border px-3 py-1.5 text-[12.5px] font-medium disabled:opacity-50"
                    style={{
                      borderColor: "var(--border-strong)",
                      color: "var(--text-primary)",
                    }}
                  >
                    Submit Issue Report
                  </button>
                </form>
              )}
            </div>
          </div>
        )}
      </SlideOver>

      {/* Register Room Slide-Over */}
      <SlideOver
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Register New Hall or Classroom"
        subtitle="Add a physical teaching space to Northwest University, Kano inventory"
      >
        <form onSubmit={handleCreateRoom} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[12px] font-medium mb-1">
                Room Code
              </label>
              <input
                required
                value={newCode}
                onChange={(e) => setNewCode(e.target.value)}
                placeholder="e.g. SCI-LR4"
                className="w-full rounded-md border px-2.5 py-1.5 text-[13px] font-mono"
                style={{
                  backgroundColor: "var(--bg-canvas)",
                  borderColor: "var(--border-strong)",
                }}
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium mb-1">
                Seating Capacity
              </label>
              <input
                required
                type="number"
                min={10}
                max={1000}
                value={newCapacity}
                onChange={(e) => setNewCapacity(Number(e.target.value))}
                className="w-full rounded-md border px-2.5 py-1.5 text-[13px] font-mono"
                style={{
                  backgroundColor: "var(--bg-canvas)",
                  borderColor: "var(--border-strong)",
                }}
              />
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-medium mb-1">
              Hall Name
            </label>
            <input
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Science Annex Lecture Room 4"
              className="w-full rounded-md border px-2.5 py-1.5 text-[13px]"
              style={{
                backgroundColor: "var(--bg-canvas)",
                borderColor: "var(--border-strong)",
              }}
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[12px] font-medium mb-1">
                Campus
              </label>
              <select
                value={newCampus}
                onChange={(e) => setNewCampus(e.target.value as Campus)}
                className="w-full rounded-md border px-2.5 py-1.5 text-[13px]"
                style={{
                  backgroundColor: "var(--bg-canvas)",
                  borderColor: "var(--border-strong)",
                }}
              >
                <option value="Main Campus">Main Campus</option>
                <option value="City Campus">City Campus</option>
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium mb-1">
                Room Type
              </label>
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value as RoomType)}
                className="w-full rounded-md border px-2.5 py-1.5 text-[13px]"
                style={{
                  backgroundColor: "var(--bg-canvas)",
                  borderColor: "var(--border-strong)",
                }}
              >
                <option value="Lecture Room">Lecture Room</option>
                <option value="Lecture Theatre">Lecture Theatre</option>
                <option value="Laboratory">Laboratory</option>
                <option value="Seminar Room">Seminar Room</option>
                <option value="Auditorium">Auditorium</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-medium mb-1">
              Building
            </label>
            <input
              required
              value={newBuilding}
              onChange={(e) => setNewBuilding(e.target.value)}
              className="w-full rounded-md border px-2.5 py-1.5 text-[13px]"
              style={{
                backgroundColor: "var(--bg-canvas)",
                borderColor: "var(--border-strong)",
              }}
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[12px] font-medium mb-1">
                Faculty
              </label>
              <input
                required
                value={newFaculty}
                onChange={(e) => setNewFaculty(e.target.value)}
                className="w-full rounded-md border px-2.5 py-1.5 text-[13px]"
                style={{
                  backgroundColor: "var(--bg-canvas)",
                  borderColor: "var(--border-strong)",
                }}
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium mb-1">
                Floor
              </label>
              <input
                value={newFloor}
                onChange={(e) => setNewFloor(e.target.value)}
                className="w-full rounded-md border px-2.5 py-1.5 text-[13px]"
                style={{
                  backgroundColor: "var(--bg-canvas)",
                  borderColor: "var(--border-strong)",
                }}
              />
            </div>
          </div>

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
              className="rounded-md px-4 py-2 text-[13px] font-medium"
              style={{
                backgroundColor: "var(--accent-primary)",
                color: "var(--accent-on-primary)",
              }}
            >
              {saving ? "Registering..." : "Register Room"}
            </button>
          </div>
        </form>
      </SlideOver>
    </AppShell>
  );
}

