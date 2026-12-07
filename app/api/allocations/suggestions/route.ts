import { NextResponse } from "next/server";
import { listAllocations, listRooms } from "@/lib/db";
import { suggestAlternativeRooms } from "@/lib/scheduler";
import type { Campus, DayOfWeek } from "@/lib/types";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const dayOfWeek = (searchParams.get("day") ?? "Mon") as DayOfWeek;
  const startHour = Number(searchParams.get("startHour") ?? 10);
  const endHour = Number(searchParams.get("endHour") ?? 12);
  const minCapacity = Number(searchParams.get("minCapacity") ?? 40);
  const preferredCampus = (searchParams.get("campus") || undefined) as Campus | undefined;
  const excludeAllocationId = searchParams.get("excludeAllocationId") || undefined;
  const excludeRoomId = searchParams.get("excludeRoomId") || undefined;

  const rooms = listRooms();
  const allocations = listAllocations();

  const suggestions = suggestAlternativeRooms({
    rooms,
    allocations,
    dayOfWeek,
    startHour,
    endHour,
    minCapacity,
    preferredCampus,
    excludeAllocationId,
    excludeRoomId,
  });

  return NextResponse.json({ suggestions });
}

