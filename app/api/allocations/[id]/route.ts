import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { deleteAllocation, updateAllocation } from "@/lib/db";
import type { DayOfWeek, SessionType } from "@/lib/types";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (user.role !== "admin") {
    return NextResponse.json(
      { error: "Only Timetable Officers can modify allocations." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  const body = (await request.json()) as {
    roomId?: string;
    dayOfWeek?: DayOfWeek;
    startHour?: number;
    endHour?: number;
    sessionType?: SessionType;
  };

  const result = updateAllocation(id, body);
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error },
      { status: result.error === "Allocation not found." ? 404 : 400 }
    );
  }

  return NextResponse.json({ ok: true, id });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (user.role !== "admin") {
    return NextResponse.json(
      { error: "Only Timetable Officers can remove allocations." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  const deleted = deleteAllocation(id);
  if (!deleted) {
    return NextResponse.json({ error: "Allocation not found." }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
