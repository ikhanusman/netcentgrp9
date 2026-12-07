import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { updateBookingRequest } from "@/lib/db";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (user.role !== "admin") {
    return NextResponse.json(
      { error: "Only Timetable Officers can approve or reject booking requests." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  const body = (await request.json()) as {
    status: "approved" | "rejected";
    reviewerNote?: string;
    roomId?: string;
  };

  if (body.status !== "approved" && body.status !== "rejected") {
    return NextResponse.json({ error: "Invalid status." }, { status: 400 });
  }

  const ok = updateBookingRequest(id, {
    status: body.status,
    reviewerNote: body.reviewerNote?.trim() || null,
    ...(body.roomId ? { roomId: body.roomId } : {}),
  });

  if (!ok) {
    return NextResponse.json({ error: "Request not found." }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
