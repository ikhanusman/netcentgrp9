import { NextResponse } from "next/server";
import { getCurrentUser, SESSION_COOKIE } from "@/lib/auth";
import { getUserById, listUsers } from "@/lib/db";

export async function GET() {
  const user = await getCurrentUser();
  const users = listUsers();
  return NextResponse.json({ user, users });
}

export async function POST(request: Request) {
  const body = (await request.json()) as { userId?: string; email?: string };
  const users = listUsers();
  let target = body.userId ? getUserById(body.userId) : undefined;
  if (!target && body.email) {
    target = users.find((u) => u.email.toLowerCase() === body.email?.toLowerCase());
  }
  if (!target) {
    return NextResponse.json({ error: "User account not found." }, { status: 404 });
  }

  const response = NextResponse.json({ user: target, users });
  response.cookies.set(SESSION_COOKIE, target.id, {
    path: "/",
    httpOnly: false,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 30,
  });
  return response;
}

