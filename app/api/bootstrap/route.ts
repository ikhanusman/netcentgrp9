import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  listAllocations,
  listBookingRequests,
  listCourses,
  listRoomIssues,
  listRooms,
  listUsers,
} from "@/lib/db";
import { detectConflicts, hoursOverlap } from "@/lib/scheduler";
import { computeAnalytics } from "@/lib/analytics";

export async function GET() {
  const user = await getCurrentUser();
  const users = listUsers();
  const rooms = listRooms();
  const courses = listCourses();
  const allocations = listAllocations();
  const rawRequests = listBookingRequests();
  const issues = listRoomIssues();

  const roomsById = new Map(rooms.map((r) => [r.id, r]));
  const coursesById = new Map(courses.map((c) => [c.id, c]));

  const { enriched, conflicts } = detectConflicts(allocations, roomsById, coursesById);

  // Annotate pending booking requests with live room conflict checks
  const requests = rawRequests.map((req) => {
    const overlapping = enriched.find(
      (a) =>
        a.roomId === req.roomId &&
        a.dayOfWeek === req.dayOfWeek &&
        hoursOverlap(a.startHour, a.endHour, req.startHour, req.endHour)
    );
    const room = roomsById.get(req.roomId);
    const overflow = room && req.expectedAttendees > room.capacity;
    const maintenance = room && room.status === "maintenance";

    let conflictSummary: string | null = null;
    if (overlapping) {
      conflictSummary = `Overlaps with ${overlapping.course.code} (${overlapping.startHour}:00 - ${overlapping.endHour}:00)`;
    } else if (maintenance) {
      conflictSummary = `${room.code} is currently under maintenance`;
    } else if (overflow) {
      conflictSummary = `Exceeds room capacity by ${req.expectedAttendees - room.capacity} seats`;
    }

    return {
      ...req,
      hasConflict: Boolean(conflictSummary),
      conflictSummary,
    };
  });

  const analytics = computeAnalytics({
    rooms,
    enrichedAllocations: enriched,
    conflicts,
    requests,
    issues,
  });

  return NextResponse.json({
    user,
    users,
    rooms,
    courses,
    allocations: enriched,
    conflicts,
    requests,
    issues,
    analytics,
  });
}

