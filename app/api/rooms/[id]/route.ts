import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { updateRoom } from "@/lib/db";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (user.role !== "admin") {
    return NextResponse.json(
      { error: "Only Timetable Officers can update room status." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  const body = (await request.json()) as {
    status?: "operational" | "maintenance";
    maintenanceNote?: string | null;
    capacity?: number;
  };

  const ok = updateRoom(id, body);
  if (!ok) {
    return NextResponse.json({ error: "Room not found." }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
