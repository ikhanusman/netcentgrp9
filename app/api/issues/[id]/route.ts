import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { updateRoomIssue } from "@/lib/db";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (user.role !== "admin") {
    return NextResponse.json(
      { error: "Only Timetable Officers can update issue status." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  const body = (await request.json()) as { status: "open" | "resolved" };
  const ok = updateRoomIssue(id, body.status);
  if (!ok) {
    return NextResponse.json({ error: "Issue not found." }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
