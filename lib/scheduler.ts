import type {
  Allocation,
  Campus,
  ConflictItem,
  Course,
  DayOfWeek,
  EnrichedAllocation,
  Room,
  RoomSuggestion,
} from "./types";

export function hoursOverlap(
  startA: number,
  endA: number,
  startB: number,
  endB: number
): boolean {
  return startA < endB && startB < endA;
}

export function formatHour(hour: number): string {
  return `${String(hour).padStart(2, "0")}:00`;
}

export function formatTimeRange(startHour: number, endHour: number): string {
  return `${formatHour(startHour)} - ${formatHour(endHour)}`;
}

export function detectConflicts(
  allocations: Allocation[],
  roomsById: Map<string, Room>,
  coursesById: Map<string, Course>
): {
  enriched: EnrichedAllocation[];
  conflicts: ConflictItem[];
} {
  const conflicts: ConflictItem[] = [];
  const conflictsByAllocation = new Map<string, ConflictItem[]>();

  const pushConflict = (allocationId: string, item: ConflictItem) => {
    const existing = conflictsByAllocation.get(allocationId) ?? [];
    existing.push(item);
    conflictsByAllocation.set(allocationId, existing);
  };

  // Single-allocation checks: capacity overflow and maintenance status
  for (const alloc of allocations) {
    const room = roomsById.get(alloc.roomId);
    const course = coursesById.get(alloc.courseId);
    if (!room || !course) continue;

    if (room.status === "maintenance") {
      const cleanNote = room.maintenanceNote?.replace(/\.+$/, "");
      const item: ConflictItem = {
        id: `maint-${alloc.id}`,
        type: "maintenance_conflict",
        severity: "critical",
        allocationId: alloc.id,
        title: `${room.code} is under maintenance`,
        description: `${course.code} (${course.enrolledStudents} students) is scheduled in ${room.name}, which is currently offline${cleanNote ? `: ${cleanNote}` : ""}.`,
        dayOfWeek: alloc.dayOfWeek,
        startHour: alloc.startHour,
        endHour: alloc.endHour,
        campus: room.campus,
      };
      conflicts.push(item);
      pushConflict(alloc.id, item);
    }

    if (course.enrolledStudents > room.capacity) {
      const deficit = course.enrolledStudents - room.capacity;
      const item: ConflictItem = {
        id: `cap-${alloc.id}`,
        type: "capacity_overflow",
        severity: "critical",
        allocationId: alloc.id,
        title: `Capacity overflow in ${room.code} (+${deficit} seats)`,
        description: `${course.code} has ${course.enrolledStudents} enrolled students, exceeding ${room.name}'s ${room.capacity}-seat capacity.`,
        dayOfWeek: alloc.dayOfWeek,
        startHour: alloc.startHour,
        endHour: alloc.endHour,
        campus: room.campus,
      };
      conflicts.push(item);
      pushConflict(alloc.id, item);
    }
  }

  // Pairwise checks: room overlap, lecturer overlap, cross-campus transit
  for (let i = 0; i < allocations.length; i++) {
    const a = allocations[i];
    const roomA = roomsById.get(a.roomId);
    const courseA = coursesById.get(a.courseId);
    if (!roomA || !courseA) continue;

    for (let j = i + 1; j < allocations.length; j++) {
      const b = allocations[j];
      if (a.dayOfWeek !== b.dayOfWeek) continue;

      const roomB = roomsById.get(b.roomId);
      const courseB = coursesById.get(b.courseId);
      if (!roomB || !courseB) continue;

      const overlaps = hoursOverlap(a.startHour, a.endHour, b.startHour, b.endHour);

      if (overlaps && a.roomId === b.roomId) {
        const item: ConflictItem = {
          id: `room-${a.id}-${b.id}`,
          type: "room_overlap",
          severity: "critical",
          allocationId: a.id,
          relatedAllocationId: b.id,
          title: `Double booking in ${roomA.code}`,
          description: `${courseA.code} and ${courseB.code} overlap in ${roomA.name} on ${a.dayOfWeek} (${formatTimeRange(Math.min(a.startHour, b.startHour), Math.max(a.endHour, b.endHour))}).`,
          dayOfWeek: a.dayOfWeek,
          startHour: Math.min(a.startHour, b.startHour),
          endHour: Math.max(a.endHour, b.endHour),
          campus: roomA.campus,
        };
        conflicts.push(item);
        pushConflict(a.id, item);
        pushConflict(b.id, item);
      }

      if (overlaps && courseA.lecturerId === courseB.lecturerId) {
        const item: ConflictItem = {
          id: `lect-${a.id}-${b.id}`,
          type: "lecturer_overlap",
          severity: "critical",
          allocationId: a.id,
          relatedAllocationId: b.id,
          title: `Lecturer clash for ${courseA.lecturerName}`,
          description: `${courseA.lecturerName} is assigned to both ${courseA.code} (${roomA.code}) and ${courseB.code} (${roomB.code}) simultaneously on ${a.dayOfWeek}.`,
          dayOfWeek: a.dayOfWeek,
          startHour: Math.min(a.startHour, b.startHour),
          endHour: Math.max(a.endHour, b.endHour),
          campus: roomA.campus,
        };
        conflicts.push(item);
        pushConflict(a.id, item);
        pushConflict(b.id, item);
      }

      // Cross-campus back-to-back transit warning (Main Campus <-> City Campus)
      const isBackToBack = a.endHour === b.startHour || b.endHour === a.startHour;
      if (
        !overlaps &&
        isBackToBack &&
        courseA.lecturerId === courseB.lecturerId &&
        roomA.campus !== roomB.campus
      ) {
        const first = a.endHour === b.startHour ? { alloc: a, course: courseA, room: roomA } : { alloc: b, course: courseB, room: roomB };
        const second = a.endHour === b.startHour ? { alloc: b, course: courseB, room: roomB } : { alloc: a, course: courseA, room: roomA };
        const item: ConflictItem = {
          id: `transit-${first.alloc.id}-${second.alloc.id}`,
          type: "campus_transit",
          severity: "warning",
          allocationId: second.alloc.id,
          relatedAllocationId: first.alloc.id,
          title: `Zero transit buffer between campuses`,
          description: `${first.course.lecturerName} finishes ${first.course.code} at ${first.room.campus} (${formatHour(first.alloc.endHour)}) and starts ${second.course.code} at ${second.room.campus} immediately.`,
          dayOfWeek: a.dayOfWeek,
          startHour: second.alloc.startHour,
          endHour: second.alloc.endHour,
          campus: second.room.campus,
        };
        conflicts.push(item);
        pushConflict(first.alloc.id, item);
        pushConflict(second.alloc.id, item);
      }
    }
  }

  const enriched: EnrichedAllocation[] = allocations
    .map((alloc) => {
      const room = roomsById.get(alloc.roomId);
      const course = coursesById.get(alloc.courseId);
      if (!room || !course) return null;
      return {
        ...alloc,
        room,
        course,
        conflicts: conflictsByAllocation.get(alloc.id) ?? [],
      };
    })
    .filter((item): item is EnrichedAllocation => item !== null);

  return { enriched, conflicts };
}

export function suggestAlternativeRooms(params: {
  rooms: Room[];
  allocations: Allocation[];
  dayOfWeek: DayOfWeek;
  startHour: number;
  endHour: number;
  minCapacity: number;
  preferredCampus?: Campus;
  excludeAllocationId?: string;
  excludeRoomId?: string;
  requiredEquipment?: string[];
}): RoomSuggestion[] {
  const {
    rooms,
    allocations,
    dayOfWeek,
    startHour,
    endHour,
    minCapacity,
    preferredCampus,
    excludeAllocationId,
    excludeRoomId,
    requiredEquipment = [],
  } = params;

  const occupiedRoomIds = new Set(
    allocations
      .filter(
        (a) =>
          a.id !== excludeAllocationId &&
          a.dayOfWeek === dayOfWeek &&
          hoursOverlap(a.startHour, a.endHour, startHour, endHour)
      )
      .map((a) => a.roomId)
  );

  const suggestions: RoomSuggestion[] = [];

  for (const room of rooms) {
    if (room.status !== "operational") continue;
    if (excludeRoomId && room.id === excludeRoomId) continue;
    if (occupiedRoomIds.has(room.id)) continue;
    if (room.capacity < minCapacity) continue;

    const seatMargin = room.capacity - minCapacity;
    const utilizationRatio = minCapacity / room.capacity;
    const sameCampus = preferredCampus ? room.campus === preferredCampus : true;

    let score = 100;
    const reasons: string[] = [];

    if (sameCampus) {
      score += 25;
      reasons.push(`Located on ${room.campus}`);
    } else {
      score -= 15;
      reasons.push(`Alternate campus (${room.campus})`);
    }

    // Prefer tight, efficient capacity fit (65% - 100% fill)
    if (utilizationRatio >= 0.65) {
      score += 25;
      reasons.push(`High seat efficiency (${Math.round(utilizationRatio * 100)}% fill)`);
    } else if (utilizationRatio >= 0.4) {
      score += 10;
      reasons.push(`Comfortable buffer (+${seatMargin} seats)`);
    } else {
      score -= 10;
      reasons.push(`Large hall (+${seatMargin} spare seats)`);
    }

    if (requiredEquipment.length > 0) {
      const matched = requiredEquipment.filter((eq) =>
        room.equipment.some((rEq) => rEq.toLowerCase().includes(eq.toLowerCase()))
      );
      score += matched.length * 10;
      if (matched.length === requiredEquipment.length) {
        reasons.push("All required equipment available");
      }
    }

    const fitLabel: RoomSuggestion["fitLabel"] =
      utilizationRatio >= 0.65
        ? "Optimal fit"
        : utilizationRatio >= 0.4
          ? "Good fit"
          : "Oversized";

    suggestions.push({
      room,
      score,
      fitLabel,
      seatMargin,
      sameCampus,
      reasons,
    });
  }

  return suggestions.sort((a, b) => b.score - a.score).slice(0, 6);
}

