import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { getCurrentUser } from "@/lib/auth";
import { createBookingRequest, listBookingRequests } from "@/lib/db";
import type { BookingPurpose, DayOfWeek } from "@/lib/types";

export async function GET() {
  return NextResponse.json({ requests: listBookingRequests() });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (user.role === "student") {
    return NextResponse.json(
      { error: "Students cannot submit room booking requests directly. Please contact your Departmental Coordinator." },
      { status: 403 }
    );
  }

  const body = (await request.json()) as {
    roomId: string;
    title: string;
    purpose: BookingPurpose;
    dayOfWeek: DayOfWeek;
    dateLabel: string;
    startHour: number;
    endHour: number;
    expectedAttendees: number;
  };

  if (!body.roomId || !body.title?.trim() || body.startHour >= body.endHour) {
    return NextResponse.json(
      { error: "Please provide a room, title, and valid time range." },
      { status: 400 }
    );
  }

  const id = `req-${crypto.randomUUID().slice(0, 8)}`;
  createBookingRequest({
    id,
    requesterId: user.id,
    requesterName: user.name,
    department: user.department,
    roomId: body.roomId,
    title: body.title.trim(),
    purpose: body.purpose || "Makeup Lecture",
    dayOfWeek: body.dayOfWeek,
    dateLabel: body.dateLabel || `${body.dayOfWeek}, Upcoming`,
    startHour: body.startHour,
    endHour: body.endHour,
    expectedAttendees: Number(body.expectedAttendees) || 40,
    status: "pending",
    reviewerNote: null,
    createdAt: new Date().toISOString(),
  });

  return NextResponse.json({ id }, { status: 201 });
}
