import { cookies } from "next/headers";
import { getUserById, listUsers } from "./db";
import type { User } from "./types";

export const SESSION_COOKIE = "nwu_spaceops_user";

export async function getCurrentUser(): Promise<User> {
  const cookieStore = await cookies();
  const userId = cookieStore.get(SESSION_COOKIE)?.value;
  if (userId) {
    const found = getUserById(userId);
    if (found) return found;
  }
  const users = listUsers();
  return users.find((u) => u.role === "admin") ?? users[0];
}

