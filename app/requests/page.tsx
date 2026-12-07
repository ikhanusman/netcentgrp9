"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Plus,
  XCircle,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { SlideOver } from "@/components/SlideOver";
import { StatusPill } from "@/components/StatusPill";
import { useSpaceOps } from "@/components/SpaceOpsProvider";
import { formatHour, formatTimeRange, hoursOverlap } from "@/lib/scheduler";
import {
  DAYS_OF_WEEK,
  HOURS_RANGE,
  type BookingPurpose,
  type BookingRequest,
  type DayOfWeek,
} from "@/lib/types";

export default function BookingRequestsPage() {
  const { data, campusFilter, refresh, notify } = useSpaceOps();
  const [statusFilter, setStatusFilter] = useState<
    "all" | "pending" | "approved" | "rejected"
  >("all");
  const [selectedRequest, setSelectedRequest] = useState<BookingRequest | null>(
    null
  );
  const [reviewerNote, setReviewerNote] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // New request form state
  const [reqTitle, setReqTitle] = useState("");
  const [reqPurpose, setReqPurpose] = useState<BookingPurpose>("Makeup Lecture");
  const [reqRoomId, setReqRoomId] = useState("");
  const [reqDay, setReqDay] = useState<DayOfWeek>("Wed");
  const [reqDateLabel, setReqDateLabel] = useState("Wed, Dec 2");
  const [reqStart, setReqStart] = useState(14);
  const [reqEnd, setReqEnd] = useState(16);
  const [reqAttendees, setReqAttendees] = useState(60);

  const isAdmin = data?.user.role === "admin";
  const canRequest = data?.user.role === "admin" || data?.user.role === "lecturer";

  const filteredRequests = useMemo(() => {
    if (!data) return [];
    return data.requests.filter((r) => {
      if (campusFilter !== "All" && r.roomCampus !== campusFilter) return false;
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      return true;
    });
  }, [data, campusFilter, statusFilter]);

  const openCreate = () => {
    if (!data) return;
    const opRoom = data.rooms.find((r) => r.status === "operational");
    setReqRoomId(opRoom?.id ?? "");
    setReqTitle("");
    setCreateOpen(true);
  };

  const liveCreateConflict = useMemo(() => {
    if (!data || !reqRoomId) return null;
    const room = data.rooms.find((r) => r.id === reqRoomId);
    if (!room) return null;
    if (room.status === "maintenance") {
      return `${room.code} is currently offline for maintenance.`;
    }
    if (reqAttendees > room.capacity) {
      return `Expected attendees (${reqAttendees}) exceed ${room.code} capacity (${room.capacity} seats).`;
    }
    const overlap = data.allocations.find(
      (a) =>
        a.roomId === reqRoomId &&
        a.dayOfWeek === reqDay &&
        hoursOverlap(a.startHour, a.endHour, reqStart, reqEnd)
    );
    if (overlap) {
      return `Clashes with recurring lecture ${overlap.course.code} (${formatTimeRange(overlap.startHour, overlap.endHour)}).`;
    }
    return null;
  }, [data, reqRoomId, reqDay, reqStart, reqEnd, reqAttendees]);

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomId: reqRoomId,
          title: reqTitle,
          purpose: reqPurpose,
          dayOfWeek: reqDay,
          dateLabel: reqDateLabel,
          startHour: reqStart,
          endHour: reqEnd,
          expectedAttendees: reqAttendees,
        }),
      });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        notify(err.error ?? "Failed to submit booking request", "error");
        return;
      }
      await refresh();
      setCreateOpen(false);
      notify("Hall booking request submitted for Academic Planning review", "success");
    } finally {
      setSaving(false);
    }
  };

  const handleReview = async (status: "approved" | "rejected") => {
    if (!selectedRequest) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/requests/${selectedRequest.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          reviewerNote:
            reviewerNote.trim() ||
            (status === "approved"
              ? "Approved by Academic Planning Unit."
              : "Slot unavailable. Please select an alternative time or room."),
        }),
      });
      if (!res.ok) {
        notify("Could not update request status", "error");
        return;
      }
      await refresh();
      setSelectedRequest(null);
      setReviewerNote("");
      notify(
        status === "approved"
          ? `Approved request: ${selectedRequest.title}`
          : `Declined request: ${selectedRequest.title}`,
        status === "approved" ? "success" : "info"
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell
      title="Booking Requests"
      subtitle="Ad-hoc hall bookings for makeup lectures, seminars, project defenses, and faculty events"
      actions={
        canRequest ? (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12.5px] font-medium"
            style={{
              backgroundColor: "var(--accent-primary)",
              color: "var(--accent-on-primary)",
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Request</span>
          </button>
        ) : undefined
      }
    >
      {/* Status Tabs */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-flex items-center rounded-md border p-0.5"
          style={{
            backgroundColor: "var(--bg-sidebar)",
            borderColor: "var(--border-subtle)",
          }}
        >
          {(["all", "pending", "approved", "rejected"] as const).map((st) => {
            const active = statusFilter === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className="rounded px-3 py-1 text-[12.5px] font-medium capitalize transition-colors duration-150"
                style={{
                  backgroundColor: active ? "var(--bg-surface)" : "transparent",
                  color: active ? "var(--text-primary)" : "var(--text-secondary)",
                }}
              >
                {st}
              </button>
            );
          })}
        </div>

        {!canRequest && (
          <p className="text-[12.5px]" style={{ color: "var(--text-secondary)" }}>
            Students have read-only access. Switch to Lecturer or Timetable Officer to submit or review requests.
          </p>
        )}
      </div>

      {/* Requests Table */}
      <div
        className="overflow-x-auto rounded-lg border"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-subtle)",
        }}
      >
        {filteredRequests.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 px-6 text-center">
            <ClipboardCheck
              className="h-8 w-8 mb-2"
              style={{ color: "var(--text-muted)" }}
            />
            <div className="text-[14px] font-semibold">
              No booking requests match this filter
            </div>
            <p
              className="mt-1 text-[12.5px]"
              style={{ color: "var(--text-secondary)" }}
            >
              Submit a new hall request for seminars, project defenses, or makeup lectures.
            </p>
          </div>
        ) : (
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
                <th className="px-4 py-2.5">Event & Purpose</th>
                <th className="px-4 py-2.5">Requester</th>
                <th className="px-4 py-2.5">Requested Hall</th>
                <th className="px-4 py-2.5">Slot</th>
                <th className="px-4 py-2.5 text-right">Attendees</th>
                <th className="px-4 py-2.5">Availability</th>
                <th className="px-4 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody
              className="divide-y"
              style={{ borderColor: "var(--border-subtle)" }}
            >
              {filteredRequests.map((req) => (
                <tr
                  key={req.id}
                  onClick={() => {
                    setSelectedRequest(req);
                    setReviewerNote(req.reviewerNote ?? "");
                  }}
                  className="cursor-pointer transition-colors duration-150 hover:bg-[var(--bg-subtle)]"
                >
                  <td className="px-4 py-3">
                    <div
                      className="font-medium"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {req.title}
                    </div>
                    <div
                      className="text-[11.5px]"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      {req.purpose}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-[12.5px] font-medium">
                      {req.requesterName}
                    </div>
                    <div
                      className="text-[11.5px]"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      {req.department}
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="font-mono text-[12.5px] font-semibold">
                      {req.roomCode}
                    </div>
                    <div
                      className="text-[11.5px]"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      {req.roomCampus}
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap font-mono text-[12px] tabular-nums">
                    <div>{req.dateLabel}</div>
                    <div style={{ color: "var(--text-secondary)" }}>
                      {formatTimeRange(req.startHour, req.endHour)}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-[12.5px] tabular-nums">
                    {req.expectedAttendees} / {req.roomCapacity}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {req.hasConflict ? (
                      <StatusPill tone="danger" label="Clash detected" compact />
                    ) : (
                      <StatusPill tone="success" label="Slot clear" compact />
                    )}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <StatusPill
                      tone={
                        req.status === "approved"
                          ? "success"
                          : req.status === "rejected"
                            ? "neutral"
                            : "warning"
                      }
                      label={
                        req.status === "approved"
                          ? "Approved"
                          : req.status === "rejected"
                            ? "Declined"
                            : "Pending"
                      }
                      compact
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Review Slide-Over */}
      <SlideOver
        open={Boolean(selectedRequest)}
        onClose={() => setSelectedRequest(null)}
        title={selectedRequest?.title ?? ""}
        subtitle={
          selectedRequest
            ? `${selectedRequest.purpose} · Requested by ${selectedRequest.requesterName}`
            : undefined
        }
        footer={
          selectedRequest && isAdmin && selectedRequest.status === "pending" ? (
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleReview("rejected")}
                className="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-[12.5px] font-medium hover:bg-[var(--status-danger-bg)]"
                style={{
                  borderColor: "var(--status-danger-border)",
                  color: "var(--status-danger)",
                }}
              >
                <XCircle className="h-3.5 w-3.5" />
                <span>Decline</span>
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleReview("approved")}
                className="inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-[12.5px] font-medium disabled:opacity-60"
                style={{
                  backgroundColor: "var(--accent-primary)",
                  color: "var(--accent-on-primary)",
                }}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Approve Hall</span>
              </button>
            </div>
          ) : undefined
        }
      >
        {selectedRequest && (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <StatusPill
                tone={
                  selectedRequest.status === "approved"
                    ? "success"
                    : selectedRequest.status === "rejected"
                      ? "neutral"
                      : "warning"
                }
                label={
                  selectedRequest.status === "approved"
                    ? "Approved"
                    : selectedRequest.status === "rejected"
                      ? "Declined"
                      : "Pending Review"
                }
              />
              {selectedRequest.hasConflict && (
                <StatusPill tone="danger" label="Schedule Clash" />
              )}
            </div>

            {selectedRequest.hasConflict && selectedRequest.conflictSummary && (
              <div
                className="rounded-md border p-3 text-[12.5px]"
                style={{
                  backgroundColor: "var(--status-danger-bg)",
                  borderColor: "var(--status-danger-border)",
                }}
              >
                <div
                  className="flex items-center gap-1.5 font-semibold"
                  style={{ color: "var(--status-danger)" }}
                >
                  <AlertTriangle className="h-3.5 w-3.5" />
                  <span>Master Timetable Conflict</span>
                </div>
                <p className="mt-1" style={{ color: "var(--text-secondary)" }}>
                  {selectedRequest.conflictSummary}. Declining or asking the requester to move to an alternate room is recommended.
                </p>
              </div>
            )}

            <dl
              className="grid grid-cols-2 gap-3 rounded-md border p-3.5 text-[12.5px]"
              style={{
                backgroundColor: "var(--bg-canvas)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <div>
                <dt style={{ color: "var(--text-muted)" }}>Hall</dt>
                <dd className="mt-0.5 font-mono font-semibold">
                  {selectedRequest.roomCode}
                </dd>
                <dd
                  className="text-[11.5px]"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {selectedRequest.roomName}
                </dd>
              </div>
              <div>
                <dt style={{ color: "var(--text-muted)" }}>Campus</dt>
                <dd className="mt-0.5 font-medium">
                  {selectedRequest.roomCampus}
                </dd>
              </div>
              <div>
                <dt style={{ color: "var(--text-muted)" }}>Date & Time</dt>
                <dd className="mt-0.5 font-mono tabular-nums">
                  {selectedRequest.dateLabel} ·{" "}
                  {formatTimeRange(
                    selectedRequest.startHour,
                    selectedRequest.endHour
                  )}
                </dd>
              </div>
              <div>
                <dt style={{ color: "var(--text-muted)" }}>Attendance</dt>
                <dd className="mt-0.5 font-mono tabular-nums">
                  {selectedRequest.expectedAttendees} /{" "}
                  {selectedRequest.roomCapacity} seats
                </dd>
              </div>
            </dl>

            {isAdmin && selectedRequest.status === "pending" ? (
              <div>
                <label className="block text-[12.5px] font-medium mb-1">
                  Academic Planning Officer Note
                </label>
                <textarea
                  rows={3}
                  value={reviewerNote}
                  onChange={(e) => setReviewerNote(e.target.value)}
                  placeholder="Add approval instructions, key pickup details, or reason for decline..."
                  className="w-full rounded-md border px-3 py-2 text-[13px]"
                  style={{
                    backgroundColor: "var(--bg-canvas)",
                    borderColor: "var(--border-strong)",
                    color: "var(--text-primary)",
                  }}
                />
              </div>
            ) : (
              selectedRequest.reviewerNote && (
                <div
                  className="rounded-md border p-3 text-[12.5px]"
                  style={{
                    backgroundColor: "var(--bg-canvas)",
                    borderColor: "var(--border-subtle)",
                  }}
                >
                  <div
                    className="text-[11.5px] font-medium mb-1"
                    style={{ color: "var(--text-muted)" }}
                  >
                    Reviewer Note
                  </div>
                  <p>{selectedRequest.reviewerNote}</p>
                </div>
              )
            )}
          </div>
        )}
      </SlideOver>

      {/* New Request Slide-Over */}
      <SlideOver
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Submit Hall Booking Request"
        subtitle="Request an auditorium, seminar room, or lab at Northwest University, Kano"
      >
        {data && (
          <form onSubmit={handleSubmitRequest} className="space-y-3.5">
            <div>
              <label className="block text-[12px] font-medium mb-1">
                Session / Event Title
              </label>
              <input
                required
                value={reqTitle}
                onChange={(e) => setReqTitle(e.target.value)}
                placeholder="e.g. CSC 405 Capstone Architecture Review"
                className="w-full rounded-md border px-3 py-2 text-[13px]"
                style={{
                  backgroundColor: "var(--bg-canvas)",
                  borderColor: "var(--border-strong)",
                }}
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[12px] font-medium mb-1">
                  Purpose
                </label>
                <select
                  value={reqPurpose}
                  onChange={(e) =>
                    setReqPurpose(e.target.value as BookingPurpose)
                  }
                  className="w-full rounded-md border px-2.5 py-2 text-[13px]"
                  style={{
                    backgroundColor: "var(--bg-canvas)",
                    borderColor: "var(--border-strong)",
                  }}
                >
                  <option value="Makeup Lecture">Makeup Lecture</option>
                  <option value="Seminar">Seminar</option>
                  <option value="Departmental Defense">
                    Departmental Defense
                  </option>
                  <option value="Examination">Examination</option>
                  <option value="Faculty Event">Faculty Event</option>
                </select>
              </div>
              <div>
                <label className="block text-[12px] font-medium mb-1">
                  Expected Attendees
                </label>
                <input
                  required
                  type="number"
                  min={5}
                  max={500}
                  value={reqAttendees}
                  onChange={(e) => setReqAttendees(Number(e.target.value))}
                  className="w-full rounded-md border px-2.5 py-2 text-[13px] font-mono"
                  style={{
                    backgroundColor: "var(--bg-canvas)",
                    borderColor: "var(--border-strong)",
                  }}
                />
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-medium mb-1">
                Preferred Hall / Room
              </label>
              <select
                value={reqRoomId}
                onChange={(e) => setReqRoomId(e.target.value)}
                className="w-full rounded-md border px-2.5 py-2 text-[13px]"
                style={{
                  backgroundColor: "var(--bg-canvas)",
                  borderColor: "var(--border-strong)",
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
                <label className="block text-[12px] font-medium mb-1">Day</label>
                <select
                  value={reqDay}
                  onChange={(e) => {
                    const d = e.target.value as DayOfWeek;
                    setReqDay(d);
                    setReqDateLabel(`${d}, Next Week`);
                  }}
                  className="w-full rounded-md border px-2 py-2 text-[13px]"
                  style={{
                    backgroundColor: "var(--bg-canvas)",
                    borderColor: "var(--border-strong)",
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
                <label className="block text-[12px] font-medium mb-1">
                  Start
                </label>
                <select
                  value={reqStart}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setReqStart(v);
                    if (reqEnd <= v) setReqEnd(Math.min(18, v + 2));
                  }}
                  className="w-full rounded-md border px-2 py-2 text-[13px] font-mono"
                  style={{
                    backgroundColor: "var(--bg-canvas)",
                    borderColor: "var(--border-strong)",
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
                <label className="block text-[12px] font-medium mb-1">End</label>
                <select
                  value={reqEnd}
                  onChange={(e) => setReqEnd(Number(e.target.value))}
                  className="w-full rounded-md border px-2 py-2 text-[13px] font-mono"
                  style={{
                    backgroundColor: "var(--bg-canvas)",
                    borderColor: "var(--border-strong)",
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

            {liveCreateConflict ? (
              <div
                className="flex items-start gap-2 rounded-md border p-3 text-[12.5px]"
                style={{
                  backgroundColor: "var(--status-danger-bg)",
                  borderColor: "var(--status-danger-border)",
                  color: "var(--status-danger)",
                }}
              >
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{liveCreateConflict}</span>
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
                <span>Hall is free and fits expected attendance.</span>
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
                className="rounded-md px-4 py-2 text-[13px] font-medium"
                style={{
                  backgroundColor: "var(--accent-primary)",
                  color: "var(--accent-on-primary)",
                }}
              >
                {saving ? "Submitting..." : "Submit Request"}
              </button>
            </div>
          </form>
        )}
      </SlideOver>
    </AppShell>
  );
}

