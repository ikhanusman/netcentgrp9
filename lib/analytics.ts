import {
  DAYS_OF_WEEK,
  HOURS_RANGE,
  type AnalyticsData,
  type BookingRequest,
  type ConflictItem,
  type EnrichedAllocation,
  type Room,
  type RoomIssue,
} from "./types";
import { hoursOverlap } from "./scheduler";

// Available teaching hours per week per room: 6 days * 10 hours (08:00 - 18:00) = 60 hours
const WEEKLY_AVAILABLE_HOURS = DAYS_OF_WEEK.length * HOURS_RANGE.length;

export function computeAnalytics(params: {
  rooms: Room[];
  enrichedAllocations: EnrichedAllocation[];
  conflicts: ConflictItem[];
  requests: BookingRequest[];
  issues: RoomIssue[];
}): AnalyticsData {
  const { rooms, enrichedAllocations, conflicts, requests, issues } = params;

  const operationalRooms = rooms.filter((r) => r.status === "operational");
  const maintenanceRooms = rooms.filter((r) => r.status === "maintenance");
  const totalCapacity = rooms.reduce((sum, r) => sum + r.capacity, 0);

  const heatmap: AnalyticsData["heatmap"] = [];
  for (const day of DAYS_OF_WEEK) {
    for (const hour of HOURS_RANGE) {
      const occupiedRoomIds = new Set(
        enrichedAllocations
          .filter((a) => a.dayOfWeek === day && hoursOverlap(a.startHour, a.endHour, hour, hour + 1))
          .map((a) => a.roomId)
      );
      const total = Math.max(1, operationalRooms.length);
      heatmap.push({
        day,
        hour,
        occupiedRooms: occupiedRoomIds.size,
        totalRooms: operationalRooms.length,
        pct: Math.round((occupiedRoomIds.size / total) * 100),
      });
    }
  }

  const roomUtilization = rooms.map((room) => {
    const roomAllocs = enrichedAllocations.filter((a) => a.roomId === room.id);
    const bookedHours = roomAllocs.reduce((sum, a) => sum + Math.max(0, a.endHour - a.startHour), 0);
    const utilizationPct = Math.min(100, Math.round((bookedHours / WEEKLY_AVAILABLE_HOURS) * 100));
    const avgFillPct =
      roomAllocs.length > 0
        ? Math.round(
            (roomAllocs.reduce((sum, a) => sum + a.course.enrolledStudents / room.capacity, 0) /
              roomAllocs.length) *
              100
          )
        : 0;
    return {
      roomId: room.id,
      code: room.code,
      name: room.name,
      campus: room.campus,
      capacity: room.capacity,
      bookedHours,
      utilizationPct,
      avgFillPct,
      status: room.status,
    };
  });

  const calcCampusUtil = (campus: "Main Campus" | "City Campus") => {
    const campusRooms = roomUtilization.filter((r) => r.campus === campus && r.status === "operational");
    if (campusRooms.length === 0) return 0;
    const totalBooked = campusRooms.reduce((sum, r) => sum + r.bookedHours, 0);
    return Math.round((totalBooked / (campusRooms.length * WEEKLY_AVAILABLE_HOURS)) * 100);
  };

  const totalBookedHours = roomUtilization.reduce((sum, r) => sum + r.bookedHours, 0);
  const overallUtilizationPct =
    operationalRooms.length > 0
      ? Math.round((totalBookedHours / (operationalRooms.length * WEEKLY_AVAILABLE_HOURS)) * 100)
      : 0;

  const facultyMap = new Map<
    string,
    { faculty: string; campus: "Main Campus" | "City Campus"; courseIds: Set<string>; allocatedHours: number; totalStudents: number }
  >();

  for (const alloc of enrichedAllocations) {
    const key = alloc.course.faculty;
    const existing = facultyMap.get(key) ?? {
      faculty: key,
      campus: alloc.course.campusPreference,
      courseIds: new Set<string>(),
      allocatedHours: 0,
      totalStudents: 0,
    };
    if (!existing.courseIds.has(alloc.courseId)) {
      existing.courseIds.add(alloc.courseId);
      existing.totalStudents += alloc.course.enrolledStudents;
    }
    existing.allocatedHours += Math.max(0, alloc.endHour - alloc.startHour);
    facultyMap.set(key, existing);
  }

  const facultyLoad = Array.from(facultyMap.values())
    .map((f) => ({
      faculty: f.faculty,
      campus: f.campus,
      courses: f.courseIds.size,
      allocatedHours: f.allocatedHours,
      totalStudents: f.totalStudents,
    }))
    .sort((a, b) => b.totalStudents - a.totalStudents);

  return {
    summary: {
      totalRooms: rooms.length,
      operationalRooms: operationalRooms.length,
      maintenanceRooms: maintenanceRooms.length,
      totalCapacity,
      totalAllocations: enrichedAllocations.length,
      criticalConflicts: conflicts.filter((c) => c.severity === "critical").length,
      warnings: conflicts.filter((c) => c.severity === "warning").length,
      pendingRequests: requests.filter((r) => r.status === "pending").length,
      openIssues: issues.filter((i) => i.status === "open").length,
      overallUtilizationPct,
      mainCampusUtilizationPct: calcCampusUtil("Main Campus"),
      cityCampusUtilizationPct: calcCampusUtil("City Campus"),
    },
    heatmap,
    roomUtilization: roomUtilization.sort((a, b) => b.bookedHours - a.bookedHours),
    facultyLoad,
  };
}

