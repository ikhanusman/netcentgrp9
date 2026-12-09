import fs from "node:fs";
import path from "node:path";
import { createSeedData, type SpaceOpsStore } from "./seed";
import type {
  Allocation,
  BookingRequest,
  Course,
  Room,
  RoomIssue,
  User,
} from "./types";

// Serverless hosts (Vercel) only allow writes under /tmp. Locally, persist in ./data.
const DATA_DIR = process.env.VERCEL
  ? path.join("/tmp", "nwu-spaceops")
  : path.join(process.cwd(), "data");
const STORE_PATH = path.join(DATA_DIR, "nwu-spaceops.json");

function readStore(): SpaceOpsStore {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(STORE_PATH)) {
    const seeded = createSeedData();
    writeStore(seeded);
    return seeded;
  }
  const raw = fs.readFileSync(STORE_PATH, "utf8");
  return JSON.parse(raw) as SpaceOpsStore;
}

function writeStore(store: SpaceOpsStore): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), "utf8");
  fs.renameSync(tmpPath, STORE_PATH);
}

export function listUsers(): User[] {
  return readStore().users;
}

export function getUserById(id: string): User | undefined {
  return readStore().users.find((u) => u.id === id);
}

export function listRooms(): Room[] {
  return readStore().rooms.sort((a, b) =>
    `${a.campus}-${a.code}`.localeCompare(`${b.campus}-${b.code}`)
  );
}

export function createRoom(room: Room): { ok: boolean; error?: string } {
  const store = readStore();
  if (store.rooms.some((r) => r.code.toUpperCase() === room.code.toUpperCase())) {
    return { ok: false, error: "A room with that code already exists." };
  }
  store.rooms.push(room);
  writeStore(store);
  return { ok: true };
}

export function updateRoom(
  id: string,
  patch: Partial<Pick<Room, "status" | "maintenanceNote" | "capacity">>
): boolean {
  const store = readStore();
  const room = store.rooms.find((r) => r.id === id);
  if (!room) return false;
  if (patch.status !== undefined) room.status = patch.status;
  if (patch.status === "operational") {
    room.maintenanceNote = null;
  } else if (patch.maintenanceNote !== undefined) {
    room.maintenanceNote = patch.maintenanceNote;
  }
  if (patch.capacity !== undefined) room.capacity = patch.capacity;
  writeStore(store);
  return true;
}

export function listCourses(): Course[] {
  return readStore().courses.sort((a, b) => a.code.localeCompare(b.code));
}

export function listAllocations(): Allocation[] {
  return readStore().allocations;
}

export function createAllocation(allocation: Allocation): void {
  const store = readStore();
  store.allocations.push(allocation);
  writeStore(store);
}

export function updateAllocation(
  id: string,
  patch: Partial<
    Pick<Allocation, "roomId" | "dayOfWeek" | "startHour" | "endHour" | "sessionType">
  >
): { ok: boolean; error?: string } {
  const store = readStore();
  const alloc = store.allocations.find((a) => a.id === id);
  if (!alloc) return { ok: false, error: "Allocation not found." };
  const nextStart = patch.startHour ?? alloc.startHour;
  const nextEnd = patch.endHour ?? alloc.endHour;
  if (nextStart >= nextEnd) {
    return { ok: false, error: "End hour must be later than start hour." };
  }
  Object.assign(alloc, patch);
  writeStore(store);
  return { ok: true };
}

export function deleteAllocation(id: string): boolean {
  const store = readStore();
  const idx = store.allocations.findIndex((a) => a.id === id);
  if (idx === -1) return false;
  store.allocations.splice(idx, 1);
  writeStore(store);
  return true;
}

export function listBookingRequests(): BookingRequest[] {
  const store = readStore();
  const roomsById = new Map(store.rooms.map((r) => [r.id, r]));
  const statusOrder = { pending: 0, approved: 1, rejected: 2 };
  return store.bookingRequests
    .map((req) => {
      const room = roomsById.get(req.roomId);
      return {
        ...req,
        roomCode: room?.code,
        roomName: room?.name,
        roomCampus: room?.campus,
        roomCapacity: room?.capacity,
      };
    })
    .sort((a, b) => {
      const diff = statusOrder[a.status] - statusOrder[b.status];
      return diff !== 0 ? diff : b.createdAt.localeCompare(a.createdAt);
    });
}

export function createBookingRequest(req: BookingRequest): void {
  const store = readStore();
  store.bookingRequests.unshift(req);
  writeStore(store);
}

export function updateBookingRequest(
  id: string,
  patch: Partial<Pick<BookingRequest, "status" | "reviewerNote" | "roomId">>
): boolean {
  const store = readStore();
  const req = store.bookingRequests.find((r) => r.id === id);
  if (!req) return false;
  Object.assign(req, patch);
  writeStore(store);
  return true;
}

export function listRoomIssues(): RoomIssue[] {
  const store = readStore();
  const roomsById = new Map(store.rooms.map((r) => [r.id, r]));
  return store.roomIssues
    .map((iss) => {
      const room = roomsById.get(iss.roomId);
      return {
        ...iss,
        roomCode: room?.code,
        roomName: room?.name,
      };
    })
    .sort((a, b) => {
      if (a.status !== b.status) return a.status === "open" ? -1 : 1;
      return b.createdAt.localeCompare(a.createdAt);
    });
}

export function createRoomIssue(issue: RoomIssue): void {
  const store = readStore();
  store.roomIssues.unshift(issue);
  writeStore(store);
}

export function updateRoomIssue(
  id: string,
  status: "open" | "resolved"
): boolean {
  const store = readStore();
  const iss = store.roomIssues.find((i) => i.id === id);
  if (!iss) return false;
  iss.status = status;
  writeStore(store);
  return true;
}
