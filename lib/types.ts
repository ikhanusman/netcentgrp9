export type UserRole = "admin" | "lecturer" | "student";

export type Campus = "Main Campus" | "City Campus";

export type DayOfWeek = "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat";

export const DAYS_OF_WEEK: DayOfWeek[] = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export const HOURS_RANGE = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17] as const;

export type RoomType =
  | "Lecture Theatre"
  | "Lecture Room"
  | "Laboratory"
  | "Seminar Room"
  | "Moot Court"
  | "Auditorium";

export type SessionType = "Lecture" | "Lab Practical" | "Tutorial" | "Examination";

export type BookingPurpose =
  | "Makeup Lecture"
  | "Seminar"
  | "Departmental Defense"
  | "Examination"
  | "Faculty Event";

export type ConflictType =
  | "room_overlap"
  | "lecturer_overlap"
  | "capacity_overflow"
  | "maintenance_conflict"
  | "campus_transit";

export type ConflictSeverity = "critical" | "warning";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  faculty: string;
  department: string;
  identifier: string;
}

export interface Room {
  id: string;
  code: string;
  name: string;
  campus: Campus;
  building: string;
  faculty: string;
  floor: string;
  capacity: number;
  roomType: RoomType;
  equipment: string[];
  status: "operational" | "maintenance";
  maintenanceNote: string | null;
}

export interface Course {
  id: string;
  code: string;
  title: string;
  faculty: string;
  department: string;
  level: number;
  enrolledStudents: number;
  lecturerName: string;
  lecturerId: string;
  campusPreference: Campus;
}

export interface Allocation {
  id: string;
  courseId: string;
  roomId: string;
  dayOfWeek: DayOfWeek;
  startHour: number;
  endHour: number;
  sessionType: SessionType;
  semester: string;
  createdBy: string;
}

export interface ConflictItem {
  id: string;
  type: ConflictType;
  severity: ConflictSeverity;
  allocationId: string;
  relatedAllocationId?: string;
  title: string;
  description: string;
  dayOfWeek: DayOfWeek;
  startHour: number;
  endHour: number;
  campus: Campus;
}

export interface EnrichedAllocation extends Allocation {
  course: Course;
  room: Room;
  conflicts: ConflictItem[];
}

export interface RoomSuggestion {
  room: Room;
  score: number;
  fitLabel: "Optimal fit" | "Good fit" | "Oversized";
  seatMargin: number;
  sameCampus: boolean;
  reasons: string[];
}

export interface BookingRequest {
  id: string;
  requesterId: string;
  requesterName: string;
  department: string;
  roomId: string;
  roomCode?: string;
  roomName?: string;
  roomCampus?: Campus;
  roomCapacity?: number;
  title: string;
  purpose: BookingPurpose;
  dayOfWeek: DayOfWeek;
  dateLabel: string;
  startHour: number;
  endHour: number;
  expectedAttendees: number;
  status: "pending" | "approved" | "rejected";
  reviewerNote: string | null;
  createdAt: string;
  hasConflict?: boolean;
  conflictSummary?: string | null;
}

export interface RoomIssue {
  id: string;
  roomId: string;
  roomCode?: string;
  roomName?: string;
  reportedBy: string;
  category: "Projector" | "Air Conditioning" | "Power / Generator" | "Seating" | "Audio / PA";
  description: string;
  severity: "low" | "medium" | "high";
  status: "open" | "resolved";
  createdAt: string;
}

export interface AnalyticsData {
  summary: {
    totalRooms: number;
    operationalRooms: number;
    maintenanceRooms: number;
    totalCapacity: number;
    totalAllocations: number;
    criticalConflicts: number;
    warnings: number;
    pendingRequests: number;
    openIssues: number;
    overallUtilizationPct: number;
    mainCampusUtilizationPct: number;
    cityCampusUtilizationPct: number;
  };
  heatmap: {
    day: DayOfWeek;
    hour: number;
    occupiedRooms: number;
    totalRooms: number;
    pct: number;
  }[];
  roomUtilization: {
    roomId: string;
    code: string;
    name: string;
    campus: Campus;
    capacity: number;
    bookedHours: number;
    utilizationPct: number;
    avgFillPct: number;
    status: "operational" | "maintenance";
  }[];
  facultyLoad: {
    faculty: string;
    campus: Campus;
    courses: number;
    allocatedHours: number;
    totalStudents: number;
  }[];
}

