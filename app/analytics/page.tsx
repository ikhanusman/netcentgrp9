"use client";

import React, { useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { useSpaceOps } from "@/components/SpaceOpsProvider";
import { formatHour, formatTimeRange, hoursOverlap } from "@/lib/scheduler";
import { DAYS_OF_WEEK, HOURS_RANGE, type DayOfWeek } from "@/lib/types";

export default function AnalyticsPage() {
  const { data, campusFilter } = useSpaceOps();
  const [selectedCell, setSelectedCell] = useState<{
    day: DayOfWeek;
    hour: number;
  } | null>(null);

  const roomRows = useMemo(() => {
    if (!data) return [];
    return data.analytics.roomUtilization.filter(
      (r) => campusFilter === "All" || r.campus === campusFilter
    );
  }, [data, campusFilter]);

  const facultyRows = useMemo(() => {
    if (!data) return [];
    return data.analytics.facultyLoad.filter(
      (f) => campusFilter === "All" || f.campus === campusFilter
    );
  }, [data, campusFilter]);

  const liveHeatmap = useMemo(() => {
    if (!data) return new Map<string, number>();
    const map = new Map<string, number>();
    for (const day of DAYS_OF_WEEK) {
      for (const hour of HOURS_RANGE) {
        const roomIds = new Set(
          data.allocations
            .filter(
              (a) =>
                (campusFilter === "All" || a.room.campus === campusFilter) &&
                a.dayOfWeek === day &&
                hoursOverlap(a.startHour, a.endHour, hour, hour + 1)
            )
            .map((a) => a.roomId)
        );
        map.set(`${day}-${hour}`, roomIds.size);
      }
    }
    return map;
  }, [data, campusFilter]);

  const selectedCellAllocs = useMemo(() => {
    if (!data || !selectedCell) return [];
    return data.allocations.filter(
      (a) =>
        (campusFilter === "All" || a.room.campus === campusFilter) &&
        a.dayOfWeek === selectedCell.day &&
        hoursOverlap(
          a.startHour,
          a.endHour,
          selectedCell.hour,
          selectedCell.hour + 1
        )
    );
  }, [data, selectedCell, campusFilter]);

  const summary = data?.analytics.summary;

  return (
    <AppShell
      title="Utilization & Capacity"
      subtitle="Hourly occupancy heatmaps, hall seat efficiency, and faculty load across Main and City Campuses"
    >
      {summary && data && (
        <div className="space-y-6">
          {/* Operational Ledger */}
          <section
            className="grid grid-cols-2 lg:grid-cols-4 gap-px overflow-hidden rounded-lg border"
            style={{
              backgroundColor: "var(--border-subtle)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <div className="px-4 py-3.5" style={{ backgroundColor: "var(--bg-surface)" }}>
              <div
                className="text-[11.5px] font-medium"
                style={{ color: "var(--text-secondary)" }}
              >
                Total University Seating
              </div>
              <div className="mt-1 font-mono text-[20px] font-semibold tabular-nums">
                {summary.totalCapacity.toLocaleString()}
              </div>
              <div className="text-[11.5px]" style={{ color: "var(--text-muted)" }}>
                across {summary.operationalRooms} operational halls
              </div>
            </div>

            <div className="px-4 py-3.5" style={{ backgroundColor: "var(--bg-surface)" }}>
              <div
                className="text-[11.5px] font-medium"
                style={{ color: "var(--text-secondary)" }}
              >
                Main Campus Load
              </div>
              <div className="mt-1 font-mono text-[20px] font-semibold tabular-nums">
                {summary.mainCampusUtilizationPct}%
              </div>
              <div className="text-[11.5px]" style={{ color: "var(--text-muted)" }}>
                Gwarzo / Kabuga Road
              </div>
            </div>

            <div className="px-4 py-3.5" style={{ backgroundColor: "var(--bg-surface)" }}>
              <div
                className="text-[11.5px] font-medium"
                style={{ color: "var(--text-secondary)" }}
              >
                City Campus Load
              </div>
              <div className="mt-1 font-mono text-[20px] font-semibold tabular-nums">
                {summary.cityCampusUtilizationPct}%
              </div>
              <div className="text-[11.5px]" style={{ color: "var(--text-muted)" }}>
                Kofar Nassarawa
              </div>
            </div>

            <div className="px-4 py-3.5" style={{ backgroundColor: "var(--bg-surface)" }}>
              <div
                className="text-[11.5px] font-medium"
                style={{ color: "var(--text-secondary)" }}
              >
                Offline / Open Issues
              </div>
              <div className="mt-1 font-mono text-[20px] font-semibold tabular-nums">
                {summary.maintenanceRooms} / {summary.openIssues}
              </div>
              <div className="text-[11.5px]" style={{ color: "var(--text-muted)" }}>
                maintenance halls / active tickets
              </div>
            </div>
          </section>

          {/* Weekly Peak-Hours Heatmap */}
          <section
            className="rounded-lg border p-5"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-[15px] font-semibold">
                  Peak-Hour Occupancy Heatmap
                </h2>
                <p
                  className="text-[12.5px]"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Number of simultaneously occupied halls across teaching hours (08:00 to 18:00).
                </p>
              </div>
              <div
                className="flex items-center gap-2 text-[11.5px]"
                style={{ color: "var(--text-muted)" }}
              >
                <span>Idle</span>
                <span className="flex gap-1">
                  {[0.08, 0.25, 0.5, 0.8].map((op) => (
                    <span
                      key={op}
                      className="h-3 w-3 rounded-sm"
                      style={{
                        backgroundColor: `oklch(0.45 0.11 155 / ${op})`,
                      }}
                    />
                  ))}
                </span>
                <span>Peak</span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <div className="min-w-[640px]">
                <div className="grid grid-cols-[56px_repeat(10,minmax(0,1fr))] gap-1.5 mb-1.5">
                  <div />
                  {HOURS_RANGE.map((h) => (
                    <div
                      key={h}
                      className="text-center font-mono text-[11px] tabular-nums"
                      style={{ color: "var(--text-muted)" }}
                    >
                      {formatHour(h)}
                    </div>
                  ))}
                </div>

                <div className="space-y-1.5">
                  {DAYS_OF_WEEK.map((day) => (
                    <div
                      key={day}
                      className="grid grid-cols-[56px_repeat(10,minmax(0,1fr))] gap-1.5 items-center"
                    >
                      <div
                        className="text-[12px] font-medium"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        {day}
                      </div>
                      {HOURS_RANGE.map((hour) => {
                        const occ = liveHeatmap.get(`${day}-${hour}`) ?? 0;
                        const intensity = Math.min(1, occ / 4);
                        const isSelected =
                          selectedCell?.day === day &&
                          selectedCell?.hour === hour;
                        return (
                          <button
                            key={`${day}-${hour}`}
                            type="button"
                            onClick={() =>
                              setSelectedCell(
                                isSelected ? null : { day, hour }
                              )
                            }
                            title={`${day} ${formatHour(hour)}: ${occ} halls occupied`}
                            className="flex h-8 items-center justify-center rounded font-mono text-[11.5px] font-medium tabular-nums transition-all duration-150"
                            style={{
                              backgroundColor:
                                occ === 0
                                  ? "var(--bg-subtle)"
                                  : `oklch(0.45 0.115 155 / ${0.18 + intensity * 0.72})`,
                              color:
                                intensity > 0.55
                                  ? "var(--accent-on-primary)"
                                  : "var(--text-primary)",
                              outline: isSelected
                                ? "2px solid var(--accent-primary)"
                                : "none",
                              outlineOffset: "1px",
                            }}
                          >
                            {occ > 0 ? occ : ""}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {selectedCell && (
              <div
                className="mt-4 rounded-md border p-3.5"
                style={{
                  backgroundColor: "var(--bg-canvas)",
                  borderColor: "var(--border-subtle)",
                }}
              >
                <div className="flex items-center justify-between text-[12.5px] font-semibold mb-2">
                  <span>
                    Active Sessions · {selectedCell.day}{" "}
                    {formatHour(selectedCell.hour)} -{" "}
                    {formatHour(selectedCell.hour + 1)} ({campusFilter})
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedCell(null)}
                    className="text-[11.5px] font-medium underline"
                    style={{ color: "var(--text-muted)" }}
                  >
                    Clear
                  </button>
                </div>
                {selectedCellAllocs.length === 0 ? (
                  <p
                    className="text-[12.5px]"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    No halls occupied in this time window.
                  </p>
                ) : (
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {selectedCellAllocs.map((a) => (
                      <div
                        key={a.id}
                        className="rounded border px-3 py-2 text-[12px]"
                        style={{
                          backgroundColor: "var(--bg-surface)",
                          borderColor: "var(--border-subtle)",
                        }}
                      >
                        <div className="flex items-center justify-between font-mono font-semibold">
                          <span style={{ color: "var(--accent-primary)" }}>
                            {a.course.code}
                          </span>
                          <span>{a.room.code}</span>
                        </div>
                        <div
                          className="mt-0.5 truncate"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          {a.course.lecturerName} ·{" "}
                          {formatTimeRange(a.startHour, a.endHour)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Bottom Split: Hall Efficiency + Faculty Demand */}
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Hall Utilization & Seat Efficiency */}
            <section
              className="lg:col-span-7 rounded-lg border overflow-hidden"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <div
                className="border-b px-4 py-3"
                style={{ borderColor: "var(--border-subtle)" }}
              >
                <h2 className="text-[14.5px] font-semibold">
                  Hall Utilization & Seat Fill
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-[12.5px]">
                  <thead>
                    <tr
                      className="border-b text-[11px] uppercase tracking-[0.03em]"
                      style={{
                        backgroundColor: "var(--bg-sidebar)",
                        borderColor: "var(--border-subtle)",
                        color: "var(--text-muted)",
                      }}
                    >
                      <th className="px-4 py-2">Hall</th>
                      <th className="px-4 py-2 text-right">Booked</th>
                      <th className="px-4 py-2 text-right">Avg Fill</th>
                      <th className="px-4 py-2">Efficiency</th>
                    </tr>
                  </thead>
                  <tbody
                    className="divide-y"
                    style={{ borderColor: "var(--border-subtle)" }}
                  >
                    {roomRows.slice(0, 10).map((r) => (
                      <tr key={r.roomId}>
                        <td className="px-4 py-2.5">
                          <span className="font-mono font-semibold">
                            {r.code}
                          </span>
                          <span
                            className="ml-2 text-[11.5px]"
                            style={{ color: "var(--text-secondary)" }}
                          >
                            {r.campus}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                          {r.bookedHours}h
                        </td>
                        <td
                          className="px-4 py-2.5 text-right font-mono tabular-nums font-medium"
                          style={{
                            color:
                              r.avgFillPct > 100
                                ? "var(--status-danger)"
                                : "var(--text-primary)",
                          }}
                        >
                          {r.avgFillPct}%
                        </td>
                        <td className="px-4 py-2.5 w-36">
                          <div
                            className="h-1.5 w-full overflow-hidden rounded-full"
                            style={{ backgroundColor: "var(--bg-subtle)" }}
                          >
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${Math.min(100, Math.max(4, r.avgFillPct))}%`,
                                backgroundColor:
                                  r.avgFillPct > 100
                                    ? "var(--status-danger)"
                                    : "var(--accent-primary)",
                              }}
                            />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Faculty Teaching Load */}
            <section
              className="lg:col-span-5 rounded-lg border overflow-hidden"
              style={{
                backgroundColor: "var(--bg-surface)",
                borderColor: "var(--border-subtle)",
              }}
            >
              <div
                className="border-b px-4 py-3"
                style={{ borderColor: "var(--border-subtle)" }}
              >
                <h2 className="text-[14.5px] font-semibold">
                  Faculty Seat Demand
                </h2>
              </div>
              <div
                className="divide-y"
                style={{ borderColor: "var(--border-subtle)" }}
              >
                {facultyRows.map((f) => (
                  <div
                    key={f.faculty}
                    className="flex items-center justify-between gap-3 px-4 py-3 text-[12.5px]"
                  >
                    <div className="min-w-0">
                      <div className="font-medium truncate">{f.faculty}</div>
                      <div
                        className="text-[11.5px]"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        {f.campus} · {f.courses} courses · {f.allocatedHours}h/wk
                      </div>
                    </div>
                    <div className="font-mono font-semibold tabular-nums shrink-0">
                      {f.totalStudents}{" "}
                      <span
                        className="font-sans text-[11px] font-normal"
                        style={{ color: "var(--text-muted)" }}
                      >
                        seats
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}
    </AppShell>
  );
}

