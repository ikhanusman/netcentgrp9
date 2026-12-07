import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { getCurrentUser } from "@/lib/auth";
import { createRoom, listRooms } from "@/lib/db";
import type { Campus, RoomType } from "@/lib/types";

export async function GET() {
  return NextResponse.json({ rooms: listRooms() });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (user.role !== "admin") {
    return NextResponse.json(
      { error: "Only Timetable Officers can register new rooms." },
      { status: 403 }
    );
  }

  const body = (await request.json()) as {
    code: string;
    name: string;
    campus: Campus;
    building: string;
    faculty: string;
    floor: string;
    capacity: number;
    roomType: RoomType;
    equipment: string[];
  };

  if (!body.code || !body.name || !body.capacity || body.capacity < 10) {
    return NextResponse.json(
      { error: "Room code, name, and valid capacity (10+) are required." },
      { status: 400 }
    );
  }

  const id = `rm-${crypto.randomUUID().slice(0, 8)}`;
  const res = createRoom({
    id,
    code: body.code.trim().toUpperCase(),
    name: body.name.trim(),
    campus: body.campus,
    building: body.building.trim(),
    faculty: body.faculty.trim(),
    floor: body.floor.trim() || "Ground Floor",
    capacity: Number(body.capacity),
    roomType: body.roomType,
    equipment: body.equipment ?? [],
    status: "operational",
    maintenanceNote: null,
  });

  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: 409 });
  }

  return NextResponse.json({ id }, { status: 201 });
}
