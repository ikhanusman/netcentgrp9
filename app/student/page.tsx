"use client";

import React, { useMemo, useState } from "react";
import { Building2, Clock, Compass, Users } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StatusPill } from "@/components/StatusPill";
import { useSpaceOps } from "@/components/SpaceOpsProvider";
import { formatHour, formatTimeRange, hoursOverlap } from "@/lib/scheduler";
import { DAYS_OF_WEEK, HOURS_RANGE, type DayOfWeek } from "@/lib/types";

export default function StudentFinderPage() {
  const { data, campusFilter } = useSpaceOps();

  const [selectedDay, setSelectedDay] = useState<DayOfWeek>("Mon");
  const [selectedHour, setSelectedHour] = useState<number>(10);
  const [minSeats, setMinSeats] = useState<number>(40);
  const [departmentFilter, setDepartmentFilter] = useState("All");
  const [levelFilter, setLevelFilter] = useState("All");

  const departments = useMemo(() => {
    if (!data) return [];
    return Array.from(new Set(data.courses.map((c) => c.department))).sort();
  }, [data]);

  const freeRooms = useMemo(() => {
    if (!data) return [];
    const occupiedIds = new Set(
      data.allocations
        .filter(
          (a) =>
            a.dayOfWeek === selectedDay &&
            hoursOverlap(a.startHour, a.endHour, selectedHour, selectedHour + 1)
        )
        .map((a) => a.roomId)
    );

    return data.rooms.filter((r) => {
      if (r.status !== "operational") return false;
      if (occupiedIds.has(r.id)) return false;
      if (campusFilter !== "All" && r.campus !== campusFilter) return false;
      if (r.capacity < minSeats) return false;
      return true;
    });
  }, [data, selectedDay, selectedHour, campusFilter, minSeats]);

  const studentSchedule = useMemo(() => {
    if (!data) return [];
    return data.allocations.filter((a) => {
      if (campusFilter !== "All" && a.room.campus !== campusFilter) return false;
      if (
        departmentFilter !== "All" &&
        a.course.department !== departmentFilter
      )
        return false;
      if (levelFilter !== "All" && String(a.course.level) !== levelFilter)
        return false;
      return true;
    });
  }, [data, campusFilter, departmentFilter, levelFilter]);

  return (
    <AppShell
      title="Free Room Finder & Student Timetable"
      subtitle="Locate unoccupied study halls across Main and City Campuses or check department lecture schedules"
    >
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Instant Free Room Finder */}
        <section className="lg:col-span-6 space-y-4">
          <div
            className="rounded-lg border p-4"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <div className="flex items-center gap-2 mb-3">
              <Compass
                className="h-4 w-4"
                style={{ color: "var(--accent-primary)" }}
              />
              <h2 className="text-[14.5px] font-semibold">
                Find Unoccupied Classrooms
              </h2>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label
                  className="block text-[11.5px] font-medium mb-1"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Day
                </label>
                <select
                  value={selectedDay}
                  onChange={(e) => setSelectedDay(e.target.value as DayOfWeek)}
                  className="w-full rounded-md border px-2.5 py-1.5 text-[13px]"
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
                <label
                  className="block text-[11.5px] font-medium mb-1"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Time Slot
                </label>
                <select
                  value={selectedHour}
                  onChange={(e) => setSelectedHour(Number(e.target.value))}
                  className="w-full rounded-md border px-2.5 py-1.5 text-[13px] font-mono"
                  style={{
                    backgroundColor: "var(--bg-canvas)",
                    borderColor: "var(--border-strong)",
                  }}
                >
                  {HOURS_RANGE.map((h) => (
                    <option key={h} value={h}>
                      {formatHour(h)} - {formatHour(h + 1)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  className="block text-[11.5px] font-medium mb-1"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Min Seats
                </label>
                <select
                  value={minSeats}
                  onChange={(e) => setMinSeats(Number(e.target.value))}
                  className="w-full rounded-md border px-2.5 py-1.5 text-[13px] font-mono"
                  style={{
                    backgroundColor: "var(--bg-canvas)",
                    borderColor: "var(--border-strong)",
                  }}
                >
                  <option value={20}>20+ seats</option>
                  <option value={40}>40+ seats</option>
                  <option value={80}>80+ seats</option>
                  <option value={150}>150+ seats</option>
                  <option value={250}>250+ seats</option>
                </select>
              </div>
            </div>
          </div>

          <div
            className="divide-y rounded-lg border"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <div
              className="flex items-center justify-between px-4 py-2.5 text-[12px]"
              style={{
                backgroundColor: "var(--bg-sidebar)",
                color: "var(--text-secondary)",
              }}
            >
              <span>
                Available on {selectedDay} ({formatHour(selectedHour)} -{" "}
                {formatHour(selectedHour + 1)})
              </span>
              <span className="font-mono font-semibold tabular-nums">
                {freeRooms.length} halls free
              </span>
            </div>

            {freeRooms.length === 0 ? (
              <div
                className="px-4 py-10 text-center text-[13px]"
                style={{ color: "var(--text-secondary)" }}
              >
                No operational rooms match your minimum seat filter for this hour. Try lowering the seat requirement or switching campus.
              </div>
            ) : (
              freeRooms.map((room) => (
                <div
                  key={room.id}
                  className="flex items-start justify-between gap-3 px-4 py-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[13px] font-semibold">
                        {room.code}
                      </span>
                      <StatusPill tone="success" label="Free" compact />
                    </div>
                    <div className="mt-0.5 text-[13px] font-medium">
                      {room.name}
                    </div>
                    <div
                      className="mt-0.5 flex flex-wrap items-center gap-2 text-[11.5px]"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      <span className="inline-flex items-center gap-1">
                        <Building2 className="h-3 w-3" />
                        {room.campus} · {room.building}
                      </span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="inline-flex items-center gap-1 font-mono text-[12.5px] font-semibold tabular-nums">
                      <Users
                        className="h-3.5 w-3.5"
                        style={{ color: "var(--text-muted)" }}
                      />
                      {room.capacity}
                    </div>
                    <div
                      className="text-[11px]"
                      style={{ color: "var(--text-muted)" }}
                    >
                      {room.roomType}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Right: Department & Level Timetable Lookup */}
        <section className="lg:col-span-6 space-y-4">
          <div
            className="rounded-lg border p-4"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <div className="flex items-center gap-2 mb-3">
              <Clock
                className="h-4 w-4"
                style={{ color: "var(--accent-primary)" }}
              />
              <h2 className="text-[14.5px] font-semibold">
                Department Lecture Schedule
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label
                  className="block text-[11.5px] font-medium mb-1"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Department
                </label>
                <select
                  value={departmentFilter}
                  onChange={(e) => setDepartmentFilter(e.target.value)}
                  className="w-full rounded-md border px-2.5 py-1.5 text-[13px]"
                  style={{
                    backgroundColor: "var(--bg-canvas)",
                    borderColor: "var(--border-strong)",
                  }}
                >
                  <option value="All">All Departments</option>
                  {departments.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  className="block text-[11.5px] font-medium mb-1"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Level
                </label>
                <select
                  value={levelFilter}
                  onChange={(e) => setLevelFilter(e.target.value)}
                  className="w-full rounded-md border px-2.5 py-1.5 text-[13px]"
                  style={{
                    backgroundColor: "var(--bg-canvas)",
                    borderColor: "var(--border-strong)",
                  }}
                >
                  <option value="All">All Levels</option>
                  {[100, 200, 300, 400].map((lvl) => (
                    <option key={lvl} value={String(lvl)}>
                      {lvl} Level
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div
            className="divide-y rounded-lg border"
            style={{
              backgroundColor: "var(--bg-surface)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <div
              className="flex items-center justify-between px-4 py-2.5 text-[12px]"
              style={{
                backgroundColor: "var(--bg-sidebar)",
                color: "var(--text-secondary)",
              }}
            >
              <span>Published Weekly Lectures</span>
              <span className="font-mono font-semibold tabular-nums">
                {studentSchedule.length} sessions
              </span>
            </div>

            {studentSchedule.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between gap-3 px-4 py-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className="font-mono text-[12.5px] font-semibold"
                      style={{ color: "var(--accent-primary)" }}
                    >
                      {a.course.code}
                    </span>
                    <span className="text-[13px] font-medium truncate">
                      {a.course.title}
                    </span>
                  </div>
                  <div
                    className="mt-0.5 text-[12px]"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {a.room.code} ({a.room.campus}) · {a.course.lecturerName}
                  </div>
                </div>
                <div className="text-right font-mono text-[12px] tabular-nums shrink-0">
                  <div className="font-medium">{a.dayOfWeek}</div>
                  <div style={{ color: "var(--text-muted)" }}>
                    {formatTimeRange(a.startHour, a.endHour)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}

