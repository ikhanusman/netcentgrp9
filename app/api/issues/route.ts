import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { getCurrentUser } from "@/lib/auth";
import { createRoomIssue, listRoomIssues } from "@/lib/db";
import type { RoomIssue } from "@/lib/types";

export async function GET() {
  return NextResponse.json({ issues: listRoomIssues() });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  const body = (await request.json()) as {
    roomId: string;
    category: RoomIssue["category"];
    description: string;
    severity: RoomIssue["severity"];
  };

  if (!body.roomId || !body.description?.trim()) {
    return NextResponse.json(
      { error: "Room and issue description are required." },
      { status: 400 }
    );
  }

  const id = `iss-${crypto.randomUUID().slice(0, 8)}`;
  createRoomIssue({
    id,
    roomId: body.roomId,
    reportedBy: user.name,
    category: body.category || "Projector",
    description: body.description.trim(),
    severity: body.severity || "medium",
    status: "open",
    createdAt: new Date().toISOString(),
  });

  return NextResponse.json({ id }, { status: 201 });
}
