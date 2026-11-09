export type UserRole = 'STUDENT' | 'FACULTY' | 'WARDEN' | 'ADMIN' | string;

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  semester?: number;
  rollNumber?: string;
  department?: string;
  roomNumber?: string;
  hostelBlock?: string;
  isDemo?: boolean;
  createdAt?: string;
}

export interface Venue {
  id: string;
  name: string;
  building: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
}

export interface Course {
  id: string;
  name: string;
  facultyId: string;
  totalLectures: number;
}

export interface TimetableSlot {
  id: string;
  type: 'STUDENT' | 'FACULTY' | 'BOTH';
  courseId: string;
  courseName: string;
  facultyId: string;
  facultyName: string;
  venueId: string;
  venueName: string;
  venueBuilding?: string;
  dayOfWeek: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday';
  startTime: string; // e.g. "09:00 AM"
  endTime: string;   // e.g. "10:30 AM"
  semester: number;
  section: string;
  isDemo?: boolean;
  notes?: string;
  createdAt: string;
}

export interface AcademicAttendance {
  id: string;
  studentId: string;
  studentName: string;
  studentRoll: string;
  courseId: string;
  courseName: string;
  date: string;
  time: string;
  status: 'PRESENT' | 'ABSENT' | 'MANUAL_OVERRIDE';
  verificationMethod: 'QR_SCAN' | 'MANUAL_FALLBACK';
  overrideReason?: string;
  locationCoordinates?: {
    latitude: number;
    longitude: number;
    distanceMeters: number;
  };
  verifiedByFacultyId?: string;
}

export interface CourseAttendanceSummary {
  courseId: string;
  courseName: string;
  totalHeld: number;
  presentCount: number;
  absentCount: number;
  percentage: number;
  isBelowThreshold: boolean;
  statusBadge: 'CRITICAL_DEFICIT' | 'WARNING_MARGINAL' | 'COMPLIANT';
}

export interface StudentAttendanceData {
  student: User;
  overallPercentage: number;
  summaryByCourse: CourseAttendanceSummary[];
  history: AcademicAttendance[];
  todayAttendance: AcademicAttendance[];
}

export interface HostelLog {
  id: string;
  studentId: string;
  studentName: string;
  roomNumber: string;
  hostelBlock: string;
  date: string;
  curfewTime: string; // "22:00"
  status: 'INSIDE' | 'LATE' | 'ABSENT_VIOLATION';
  wardenId: string;
  wardenName: string;
  entryTime?: string;
  remarks?: string;
  loggedAt: string;
}

export interface AutomatedAlert {
  id: string;
  type: 'LOW_ATTENDANCE' | 'CURFEW_VIOLATION' | 'PROXY_ATTEMPT_BLOCKED';
  studentId: string;
  studentName: string;
  studentEmail: string;
  message: string;
  details: string;
  date: string;
  timestamp: string;
  severity: 'WARNING' | 'DANGER' | 'INFO';
  read: boolean;
}

export interface ActiveSession {
  sessionId: string;
  courseId: string;
  courseName: string;
  venueId: string;
  facultyId: string;
  startTime: number;
  latitude: number;
  longitude: number;
  isActive: boolean;
}

export interface ActiveSessionResponse {
  isActive: boolean;
  session: ActiveSession | null;
  venue?: Venue;
  qrToken?: string;
  remainingSeconds?: number;
  rotationIntervalSeconds?: number;
  windowIndex?: number;
}
