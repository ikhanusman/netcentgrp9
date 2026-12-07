import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { getCurrentUser } from "@/lib/auth";
import { createAllocation, listAllocations, listCourses, listRooms } from "@/lib/db";
import { detectConflicts } from "@/lib/scheduler";
import type { DayOfWeek, SessionType } from "@/lib/types";

export async function GET() {
  const rooms = listRooms();
  const courses = listCourses();
  const allocations = listAllocations();
  const { enriched, conflicts } = detectConflicts(
    allocations,
    new Map(rooms.map((r) => [r.id, r])),
    new Map(courses.map((c) => [c.id, c]))
  );
  return NextResponse.json({ allocations: enriched, conflicts });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (user.role !== "admin") {
    return NextResponse.json(
      { error: "Only Timetable Officers can create master allocations." },
      { status: 403 }
    );
  }

  const body = (await request.json()) as {
    courseId: string;
    roomId: string;
    dayOfWeek: DayOfWeek;
    startHour: number;
    endHour: number;
    sessionType: SessionType;
  };

  if (!body.courseId || !body.roomId || !body.dayOfWeek || body.startHour >= body.endHour) {
    return NextResponse.json(
      { error: "Invalid allocation parameters. Ensure end time is after start time." },
      { status: 400 }
    );
  }

  const id = `alc-${crypto.randomUUID().slice(0, 8)}`;
  createAllocation({
    id,
    courseId: body.courseId,
    roomId: body.roomId,
    dayOfWeek: body.dayOfWeek,
    startHour: body.startHour,
    endHour: body.endHour,
    sessionType: body.sessionType || "Lecture",
    semester: "2025/2026 Harmattan",
    createdBy: user.id,
  });

  return NextResponse.json({ id }, { status: 201 });
}
