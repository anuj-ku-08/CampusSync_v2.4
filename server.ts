import express, { Request, Response, NextFunction } from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

app.use(express.json());

// In-Memory Database with Seed Data
interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: 'STUDENT' | 'FACULTY' | 'WARDEN' | 'ADMIN' | string;
  semester?: number;
  rollNumber?: string;
  roomNumber?: string;
  department?: string;
  hostelBlock?: string;
  isDemo?: boolean;
  createdAt: string;
}

interface TimetableSlot {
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

interface Venue {
  id: string;
  name: string;
  building: string;
  latitude: number;
  longitude: number;
  radiusMeters: number; // default 50
}

interface AcademicAttendance {
  id: string;
  studentId: string;
  studentName: string;
  studentRoll: string;
  courseId: string;
  courseName: string;
  date: string; // YYYY-MM-DD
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

interface HostelLog {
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

interface AutomatedAlert {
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

interface ActiveSession {
  sessionId: string;
  courseId: string;
  courseName: string;
  venueId: string;
  facultyId: string;
  startTime: number;
  latitude: number;
  longitude: number;
  secret: string;
  isActive: boolean;
}

// Initial Seed Data
const defaultPasswordHash = bcrypt.hashSync('password123', 10);

const users: User[] = [
  {
    id: 'usr_student_1',
    name: 'Aarav Sharma',
    email: 'aarav@college.edu',
    passwordHash: defaultPasswordHash,
    role: 'STUDENT',
    semester: 5,
    rollNumber: 'CS22B104',
    department: 'Computer Science & Engineering',
    roomNumber: 'B-304',
    hostelBlock: 'Ramanujan Hostel Block B',
    createdAt: new Date('2026-08-01').toISOString(),
  },
  {
    id: 'usr_student_2',
    name: 'Priya Patel',
    email: 'priya@college.edu',
    passwordHash: defaultPasswordHash,
    role: 'STUDENT',
    semester: 5,
    rollNumber: 'CS22B118',
    department: 'Computer Science & Engineering',
    roomNumber: 'A-210',
    hostelBlock: 'Kalpana Chawla Hall A',
    createdAt: new Date('2026-08-01').toISOString(),
  },
  {
    id: 'usr_student_3',
    name: 'Rohan Deshmukh',
    email: 'rohan@college.edu',
    passwordHash: defaultPasswordHash,
    role: 'STUDENT',
    semester: 5,
    rollNumber: 'CS22B142',
    department: 'Computer Science & Engineering',
    roomNumber: 'B-306',
    hostelBlock: 'Ramanujan Hostel Block B',
    createdAt: new Date('2026-08-01').toISOString(),
  },
  {
    id: 'usr_faculty_1',
    name: 'Prof. S. Gupta',
    email: 'gupta@college.edu',
    passwordHash: defaultPasswordHash,
    role: 'FACULTY',
    department: 'Computer Science & Engineering',
    createdAt: new Date('2026-07-15').toISOString(),
  },
  {
    id: 'usr_warden_1',
    name: 'R. K. Verma',
    email: 'warden@hostel.edu',
    passwordHash: defaultPasswordHash,
    role: 'WARDEN',
    hostelBlock: 'Ramanujan Hostel Block B',
    createdAt: new Date('2026-07-10').toISOString(),
  },
  {
    id: 'usr_admin_1',
    name: 'Dr. M. K. Rao (Dean)',
    email: 'admin@college.edu',
    passwordHash: defaultPasswordHash,
    role: 'ADMIN',
    department: 'Office of Academic Affairs',
    createdAt: new Date('2026-06-01').toISOString(),
  },
];

const venues: Venue[] = [
  {
    id: 'ven_1',
    name: 'CS Lab 302',
    building: 'Academic Block A, 3rd Floor',
    latitude: 26.4499,
    longitude: 80.3319,
    radiusMeters: 50,
  },
  {
    id: 'ven_2',
    name: 'Lecture Hall 101 (Audi)',
    building: 'Main Academic Quadrangle',
    latitude: 26.4505,
    longitude: 80.3325,
    radiusMeters: 60,
  },
  {
    id: 'ven_3',
    name: 'Electronics Workshop Lab',
    building: 'Department of Electrical Eng',
    latitude: 26.4488,
    longitude: 80.3312,
    radiusMeters: 45,
  },
  {
    id: 'ven_4',
    name: 'Seminar Hall 2',
    building: 'PG Research Complex',
    latitude: 26.4512,
    longitude: 80.334,
    radiusMeters: 50,
  },
];

// Seed Courses
const courses = [
  { id: 'CS-501', name: 'Advanced Algorithms & Complexity', facultyId: 'usr_faculty_1', totalLectures: 30 },
  { id: 'CS-503', name: 'Distributed Systems & Cloud Computing', facultyId: 'usr_faculty_1', totalLectures: 28 },
  { id: 'CS-505', name: 'Database Engineering & Indexing', facultyId: 'usr_faculty_1', totalLectures: 26 },
  { id: 'MA-502', name: 'Applied Linear Algebra & Optimization', facultyId: 'usr_faculty_1', totalLectures: 32 },
];

// Seed Timetable Slots for Students and Faculty
const timetableSlots: TimetableSlot[] = [
  {
    id: 'tt_demo_1',
    type: 'BOTH',
    courseId: 'CS-501',
    courseName: 'Advanced Algorithms & Complexity',
    facultyId: 'usr_faculty_1',
    facultyName: 'Prof. S. Gupta',
    venueId: 'ven_1',
    venueName: 'CS Lab 302',
    venueBuilding: 'Academic Block A, 3rd Floor',
    dayOfWeek: 'Monday',
    startTime: '09:00 AM',
    endTime: '10:30 AM',
    semester: 5,
    section: 'A',
    isDemo: true,
    notes: 'Lecture + Live 15s Dynamic QR attendance check',
    createdAt: new Date('2026-08-01').toISOString(),
  },
  {
    id: 'tt_demo_2',
    type: 'BOTH',
    courseId: 'CS-503',
    courseName: 'Distributed Systems & Cloud Computing',
    facultyId: 'usr_faculty_1',
    facultyName: 'Prof. S. Gupta',
    venueId: 'ven_2',
    venueName: 'Lecture Hall 101 (Audi)',
    venueBuilding: 'Main Academic Quadrangle',
    dayOfWeek: 'Monday',
    startTime: '11:00 AM',
    endTime: '12:30 PM',
    semester: 5,
    section: 'A',
    isDemo: true,
    notes: 'Consensus protocols & Raft simulation',
    createdAt: new Date('2026-08-01').toISOString(),
  },
  {
    id: 'tt_demo_3',
    type: 'BOTH',
    courseId: 'CS-505',
    courseName: 'Database Engineering & Indexing',
    facultyId: 'usr_faculty_1',
    facultyName: 'Prof. S. Gupta',
    venueId: 'ven_1',
    venueName: 'CS Lab 302',
    venueBuilding: 'Academic Block A, 3rd Floor',
    dayOfWeek: 'Tuesday',
    startTime: '10:00 AM',
    endTime: '11:30 AM',
    semester: 5,
    section: 'A',
    isDemo: true,
    notes: 'B-Tree & LSM Storage engine benchmarks',
    createdAt: new Date('2026-08-01').toISOString(),
  },
  {
    id: 'tt_demo_4',
    type: 'BOTH',
    courseId: 'CS-501',
    courseName: 'Advanced Algorithms & Complexity',
    facultyId: 'usr_faculty_1',
    facultyName: 'Prof. S. Gupta',
    venueId: 'ven_1',
    venueName: 'CS Lab 302',
    venueBuilding: 'Academic Block A, 3rd Floor',
    dayOfWeek: 'Wednesday',
    startTime: '09:00 AM',
    endTime: '10:30 AM',
    semester: 5,
    section: 'A',
    isDemo: true,
    notes: 'NP-Completeness reductions tutorial',
    createdAt: new Date('2026-08-01').toISOString(),
  },
  {
    id: 'tt_demo_5',
    type: 'BOTH',
    courseId: 'MA-502',
    courseName: 'Applied Linear Algebra & Optimization',
    facultyId: 'usr_faculty_1',
    facultyName: 'Prof. S. Gupta',
    venueId: 'ven_4',
    venueName: 'Seminar Hall 2',
    venueBuilding: 'PG Research Complex',
    dayOfWeek: 'Thursday',
    startTime: '02:00 PM',
    endTime: '03:30 PM',
    semester: 5,
    section: 'A',
    isDemo: true,
    notes: 'Convex optimization & gradient descent lab',
    createdAt: new Date('2026-08-01').toISOString(),
  },
  {
    id: 'tt_demo_6',
    type: 'BOTH',
    courseId: 'CS-503',
    courseName: 'Distributed Systems & Cloud Computing',
    facultyId: 'usr_faculty_1',
    facultyName: 'Prof. S. Gupta',
    venueId: 'ven_2',
    venueName: 'Lecture Hall 101 (Audi)',
    venueBuilding: 'Main Academic Quadrangle',
    dayOfWeek: 'Friday',
    startTime: '10:00 AM',
    endTime: '11:30 AM',
    semester: 5,
    section: 'A',
    isDemo: true,
    notes: 'Weekly review & problem set solving',
    createdAt: new Date('2026-08-01').toISOString(),
  },
];

// Seed Historical Academic Attendance for Students
const academicAttendances: AcademicAttendance[] = [];

// Seed 25 past lectures for CS-501, CS-503, CS-505
const pastDates = [
  '2026-10-12', '2026-10-14', '2026-10-16', '2026-10-19', '2026-10-21',
  '2026-10-23', '2026-10-26', '2026-10-28', '2026-10-30', '2026-11-02',
  '2026-11-04', '2026-11-06'
];

// Aarav Sharma attendance (~ 72% in CS-501 to test <75% warning trigger, and 88% in others)
pastDates.forEach((d, idx) => {
  // CS-501: Aarav missed a few to trigger low attendance alert
  academicAttendances.push({
    id: `att_a1_${idx}`,
    studentId: 'usr_student_1',
    studentName: 'Aarav Sharma',
    studentRoll: 'CS22B104',
    courseId: 'CS-501',
    courseName: 'Advanced Algorithms & Complexity',
    date: d,
    time: '10:00 AM',
    status: idx === 1 || idx === 4 || idx === 8 || idx === 10 ? 'ABSENT' : 'PRESENT',
    verificationMethod: idx === 3 ? 'MANUAL_FALLBACK' : 'QR_SCAN',
    overrideReason: idx === 3 ? 'Device battery discharged during tutorial session' : undefined,
    locationCoordinates: { latitude: 26.4499, longitude: 80.3319, distanceMeters: 12 },
  });

  // CS-503
  academicAttendances.push({
    id: `att_a2_${idx}`,
    studentId: 'usr_student_1',
    studentName: 'Aarav Sharma',
    studentRoll: 'CS22B104',
    courseId: 'CS-503',
    courseName: 'Distributed Systems & Cloud Computing',
    date: d,
    time: '02:00 PM',
    status: idx === 2 ? 'ABSENT' : 'PRESENT',
    verificationMethod: 'QR_SCAN',
    locationCoordinates: { latitude: 26.4499, longitude: 80.3319, distanceMeters: 8 },
  });
});

// Seed Hostel Curfew Logs
const hostelLogs: HostelLog[] = [
  {
    id: 'hst_1',
    studentId: 'usr_student_1',
    studentName: 'Aarav Sharma',
    roomNumber: 'B-304',
    hostelBlock: 'Ramanujan Hostel Block B',
    date: '2026-11-08',
    curfewTime: '22:00',
    status: 'INSIDE',
    wardenId: 'usr_warden_1',
    wardenName: 'R. K. Verma',
    entryTime: '21:38',
    remarks: 'Checked in before 22:00 curfew cutoff.',
    loggedAt: '2026-11-08T22:05:00.000Z',
  },
  {
    id: 'hst_2',
    studentId: 'usr_student_1',
    studentName: 'Aarav Sharma',
    roomNumber: 'B-304',
    hostelBlock: 'Ramanujan Hostel Block B',
    date: '2026-11-07',
    curfewTime: '22:00',
    status: 'LATE',
    wardenId: 'usr_warden_1',
    wardenName: 'R. K. Verma',
    entryTime: '22:24',
    remarks: 'Returned 24 mins past curfew. Late library return slip provided.',
    loggedAt: '2026-11-07T22:30:00.000Z',
  },
  {
    id: 'hst_3',
    studentId: 'usr_student_3',
    studentName: 'Rohan Deshmukh',
    roomNumber: 'B-306',
    hostelBlock: 'Ramanujan Hostel Block B',
    date: '2026-11-08',
    curfewTime: '22:00',
    status: 'ABSENT_VIOLATION',
    wardenId: 'usr_warden_1',
    wardenName: 'R. K. Verma',
    remarks: 'Unreported absence at 22:00 roll-call. No gate pass registered.',
    loggedAt: '2026-11-08T22:15:00.000Z',
  },
];

// Automated Alerts
const automatedAlerts: AutomatedAlert[] = [
  {
    id: 'alt_1',
    type: 'LOW_ATTENDANCE',
    studentId: 'usr_student_1',
    studentName: 'Aarav Sharma',
    studentEmail: 'aarav@college.edu',
    message: 'Attendance Drop Alert: CS-501 below 75% limit',
    details: 'Current attendance is 66.7% (8/12 classes attended). Minimum required academic eligibility threshold is 75.0%. Automated warning sent to student and academic advisor.',
    date: '2026-11-06',
    timestamp: '2026-11-06T11:05:00.000Z',
    severity: 'WARNING',
    read: false,
  },
  {
    id: 'alt_2',
    type: 'CURFEW_VIOLATION',
    studentId: 'usr_student_3',
    studentName: 'Rohan Deshmukh',
    studentEmail: 'rohan@college.edu',
    message: 'Curfew Violation Logged: Unreported Absence',
    details: 'Warden logged an unreported absence past 10:00 P.M. curfew at Ramanujan Hostel Block B on 2026-11-08. Incident report dispatched to Chief Warden and Proctorial Board.',
    date: '2026-11-08',
    timestamp: '2026-11-08T22:15:00.000Z',
    severity: 'DANGER',
    read: false,
  },
];

// Active QR Session State
let currentSession: ActiveSession | null = {
  sessionId: 'sess_live_demo',
  courseId: 'CS-501',
  courseName: 'Advanced Algorithms & Complexity',
  venueId: 'ven_1',
  facultyId: 'usr_faculty_1',
  startTime: Date.now(),
  latitude: 26.4499,
  longitude: 80.3319,
  secret: 'campus_sync_secret_salt_2026',
  isActive: true,
};

// Helper: Haversine distance in meters
function calculateDistanceMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371e3; // meters
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

// Helper: Generate rotating QR token sequence
// Token rotates strictly every 15 seconds: Math.floor(now / 15000)
function getRotatingQRToken(session: ActiveSession, offsetWindows = 0): { token: string; windowIndex: number; remainingSeconds: number } {
  const now = Date.now();
  const windowSize = 15000; // 15 seconds
  const windowIndex = Math.floor(now / windowSize) + offsetWindows;
  const remainingSeconds = 15 - Math.floor((now % windowSize) / 1000);

  const hash = crypto
    .createHmac('sha256', session.secret)
    .update(`${session.sessionId}:${session.courseId}:${windowIndex}`)
    .digest('hex')
    .slice(0, 16);

  return {
    token: `SYNC-${session.courseId}-${windowIndex}-${hash}`,
    windowIndex,
    remainingSeconds,
  };
}

// Simple JWT generation / validation for mock token simulation
function generateToken(user: User): string {
  const payload = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    exp: Date.now() + 24 * 60 * 60 * 1000,
  };
  return Buffer.from(JSON.stringify(payload)).toString('base64');
}

function verifyToken(authHeader?: string): { id: string; role: string; name: string; email: string } | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  try {
    const raw = authHeader.slice(7);
    const parsed = JSON.parse(Buffer.from(raw, 'base64').toString('utf8'));
    if (parsed.exp && parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

// Auth Middleware
function requireAuth(req: Request, res: Response, next: NextFunction) {
  const decoded = verifyToken(req.headers.authorization);
  if (!decoded) {
    return res.status(401).json({ error: 'Unauthorized: Valid Bearer token required' });
  }
  (req as any).user = decoded;
  next();
}

function requireRole(allowedRoles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = (req as any).user;
    if (!user || (!allowedRoles.includes(user.role) && user.role !== 'ADMIN')) {
      return res.status(403).json({ error: `Forbidden: Requires one of roles [${allowedRoles.join(', ')}]` });
    }
    next();
  };
}

// -------------------------------------------------------------
// REST API ROUTES
// -------------------------------------------------------------

// GET /api/health (Render healthcheck)
app.get('/api/health', (_req: Request, res: Response) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

// POST /api/auth/login
app.post('/api/auth/login', (req: Request, res: Response) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const user = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (!user || !bcrypt.compareSync(password, user.passwordHash)) {
    return res.status(401).json({ error: 'Invalid credentials. For demo, use password123' });
  }

  const token = generateToken(user);
  res.json({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      semester: user.semester,
      rollNumber: user.rollNumber,
      department: user.department,
      roomNumber: user.roomNumber,
      hostelBlock: user.hostelBlock,
    },
  });
});

// GET /api/auth/me
app.get('/api/auth/me', requireAuth, (req: Request, res: Response) => {
  const user = users.find((u) => u.id === (req as any).user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    semester: user.semester,
    rollNumber: user.rollNumber,
    department: user.department,
    roomNumber: user.roomNumber,
    hostelBlock: user.hostelBlock,
  });
});

// GET /api/users
app.get('/api/users', requireAuth, (req: Request, res: Response) => {
  const safeUsers = users.map(({ passwordHash, ...rest }) => rest);
  res.json(safeUsers);
});

// POST /api/users (Admin adds new user with custom or standard role)
app.post('/api/users', requireAuth, requireRole(['ADMIN']), (req: Request, res: Response) => {
  const { name, email, password, role, semester, rollNumber, department, roomNumber, hostelBlock } = req.body;
  if (!name || !email || !role) {
    return res.status(400).json({ error: 'Name, email, and role are required' });
  }

  const existing = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (existing) {
    return res.status(400).json({ error: 'A user with this institutional email already exists' });
  }

  const newUser: User = {
    id: `usr_${Date.now()}`,
    name,
    email: email.toLowerCase(),
    passwordHash: bcrypt.hashSync(password || 'password123', 10),
    role: role.toUpperCase(),
    semester: semester ? parseInt(semester) : undefined,
    rollNumber: rollNumber || undefined,
    department: department || 'Academic Operations',
    roomNumber: roomNumber || undefined,
    hostelBlock: hostelBlock || undefined,
    isDemo: false,
    createdAt: new Date().toISOString(),
  };

  users.push(newUser);
  const { passwordHash, ...safeUser } = newUser;
  res.status(201).json(safeUser);
});

// PUT /api/users/:id/role (Admin updates role)
app.put('/api/users/:id/role', requireAuth, requireRole(['ADMIN']), (req: Request, res: Response) => {
  const { role } = req.body;
  if (!role) return res.status(400).json({ error: 'New role is required' });

  const target = users.find((u) => u.id === req.params.id);
  if (!target) return res.status(404).json({ error: 'User not found' });

  target.role = role.toUpperCase();
  const { passwordHash, ...safeUser } = target;
  res.json({ success: true, message: `Role updated to ${target.role}`, user: safeUser });
});

// DELETE /api/users/:id (Admin deletes user)
app.delete('/api/users/:id', requireAuth, requireRole(['ADMIN']), (req: Request, res: Response) => {
  const adminId = (req as any).user.id;
  if (req.params.id === adminId) {
    return res.status(400).json({ error: 'Cannot delete current active administrator' });
  }

  const idx = users.findIndex((u) => u.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'User not found' });

  users.splice(idx, 1);
  res.json({ success: true, message: 'User account removed' });
});

// -------------------------------------------------------------
// TIMETABLE ENDPOINTS (Student & Faculty Schedules)
// -------------------------------------------------------------

// GET /api/timetable/student
app.get('/api/timetable/student', requireAuth, (req: Request, res: Response) => {
  const semester = req.query.semester ? parseInt(req.query.semester as string) : undefined;
  let filtered = timetableSlots.filter((slot) => slot.type === 'STUDENT' || slot.type === 'BOTH');
  if (semester) {
    filtered = filtered.filter((s) => s.semester === semester);
  }
  res.json(filtered);
});

// GET /api/timetable/faculty
app.get('/api/timetable/faculty', requireAuth, (req: Request, res: Response) => {
  const facultyId = (req.query.facultyId as string) || (req as any).user.id;
  const filtered = timetableSlots.filter(
    (slot) => slot.type === 'FACULTY' || slot.type === 'BOTH' || slot.facultyId === facultyId
  );
  res.json(filtered);
});

// GET /api/timetable/all (Admin gets both student and faculty timetables, showing demo + live updated data together)
app.get('/api/timetable/all', requireAuth, requireRole(['ADMIN']), (req: Request, res: Response) => {
  const studentSlots = timetableSlots.filter((s) => s.type === 'STUDENT' || s.type === 'BOTH');
  const facultySlots = timetableSlots.filter((s) => s.type === 'FACULTY' || s.type === 'BOTH');
  
  res.json({
    totalSlots: timetableSlots.length,
    studentSlots,
    facultySlots,
    allSlots: timetableSlots,
  });
});

// POST /api/timetable/slot (Admin adds new timetable slot)
app.post('/api/timetable/slot', requireAuth, requireRole(['ADMIN']), (req: Request, res: Response) => {
  const {
    type,
    courseId,
    facultyId,
    venueId,
    dayOfWeek,
    startTime,
    endTime,
    semester,
    section,
    notes,
  } = req.body;

  if (!courseId || !facultyId || !venueId || !dayOfWeek || !startTime || !endTime) {
    return res.status(400).json({ error: 'courseId, facultyId, venueId, dayOfWeek, startTime, and endTime are required' });
  }

  const course = courses.find((c) => c.id === courseId);
  const faculty = users.find((u) => u.id === facultyId);
  const venue = venues.find((v) => v.id === venueId);

  const newSlot: TimetableSlot = {
    id: `tt_${Date.now()}`,
    type: type || 'BOTH',
    courseId,
    courseName: course ? course.name : courseId,
    facultyId,
    facultyName: faculty ? faculty.name : 'Assigned Faculty',
    venueId,
    venueName: venue ? venue.name : 'Main Hall',
    venueBuilding: venue ? venue.building : undefined,
    dayOfWeek,
    startTime,
    endTime,
    semester: semester ? parseInt(semester) : 5,
    section: section || 'A',
    isDemo: false, // Live updated data
    notes: notes || undefined,
    createdAt: new Date().toISOString(),
  };

  timetableSlots.unshift(newSlot);
  res.status(201).json({
    success: true,
    message: 'Timetable class slot scheduled successfully (Live Updated)',
    slot: newSlot,
  });
});

// PUT /api/timetable/slot/:id (Admin updates slot)
app.put('/api/timetable/slot/:id', requireAuth, requireRole(['ADMIN']), (req: Request, res: Response) => {
  const slot = timetableSlots.find((s) => s.id === req.params.id);
  if (!slot) return res.status(404).json({ error: 'Timetable slot not found' });

  const { type, courseId, facultyId, venueId, dayOfWeek, startTime, endTime, semester, section, notes } = req.body;

  if (courseId) {
    slot.courseId = courseId;
    const c = courses.find((x) => x.id === courseId);
    if (c) slot.courseName = c.name;
  }
  if (facultyId) {
    slot.facultyId = facultyId;
    const f = users.find((x) => x.id === facultyId);
    if (f) slot.facultyName = f.name;
  }
  if (venueId) {
    slot.venueId = venueId;
    const v = venues.find((x) => x.id === venueId);
    if (v) {
      slot.venueName = v.name;
      slot.venueBuilding = v.building;
    }
  }
  if (type) slot.type = type;
  if (dayOfWeek) slot.dayOfWeek = dayOfWeek;
  if (startTime) slot.startTime = startTime;
  if (endTime) slot.endTime = endTime;
  if (semester) slot.semester = parseInt(semester);
  if (section) slot.section = section;
  if (notes !== undefined) slot.notes = notes;

  res.json({ success: true, message: 'Timetable slot updated', slot });
});

// DELETE /api/timetable/slot/:id (Admin deletes slot)
app.delete('/api/timetable/slot/:id', requireAuth, requireRole(['ADMIN']), (req: Request, res: Response) => {
  const idx = timetableSlots.findIndex((s) => s.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Timetable slot not found' });

  timetableSlots.splice(idx, 1);
  res.json({ success: true, message: 'Timetable slot removed' });
});

// GET /api/venues
app.get('/api/venues', (req: Request, res: Response) => {
  res.json(venues);
});

// POST /api/venues (Admin only)
app.post('/api/venues', requireAuth, requireRole(['ADMIN']), (req: Request, res: Response) => {
  const { name, building, latitude, longitude, radiusMeters } = req.body;
  if (!name || !building || latitude === undefined || longitude === undefined) {
    return res.status(400).json({ error: 'name, building, latitude, and longitude are required' });
  }

  const newVenue: Venue = {
    id: `ven_${Date.now()}`,
    name,
    building,
    latitude: parseFloat(latitude),
    longitude: parseFloat(longitude),
    radiusMeters: radiusMeters ? parseFloat(radiusMeters) : 50,
  };

  venues.push(newVenue);
  res.status(201).json(newVenue);
});

// DELETE /api/venues/:id (Admin only)
app.delete('/api/venues/:id', requireAuth, requireRole(['ADMIN']), (req: Request, res: Response) => {
  const idx = venues.findIndex((v) => v.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Venue not found' });
  venues.splice(idx, 1);
  res.json({ success: true, message: 'Venue deleted' });
});

// GET /api/courses
app.get('/api/courses', (req: Request, res: Response) => {
  res.json(courses);
});

// POST /api/attendance/session (Faculty initiates rotating QR session)
app.post('/api/attendance/session', requireAuth, requireRole(['FACULTY', 'ADMIN']), (req: Request, res: Response) => {
  const { courseId, venueId, latitude, longitude } = req.body;
  const course = courses.find((c) => c.id === courseId);
  const venue = venues.find((v) => v.id === venueId);

  if (!course || !venue) {
    return res.status(400).json({ error: 'Valid courseId and venueId are required' });
  }

  currentSession = {
    sessionId: `sess_${Date.now()}`,
    courseId: course.id,
    courseName: course.name,
    venueId: venue.id,
    facultyId: (req as any).user.id,
    startTime: Date.now(),
    latitude: latitude || venue.latitude,
    longitude: longitude || venue.longitude,
    secret: crypto.randomBytes(16).toString('hex'),
    isActive: true,
  };

  const { token, remainingSeconds } = getRotatingQRToken(currentSession);

  res.json({
    message: 'Attendance session initiated with 15-second rotating anti-proxy QR sequence',
    session: currentSession,
    venue,
    qrToken: token,
    remainingSeconds,
  });
});

// GET /api/attendance/session/active
app.get('/api/attendance/session/active', (req: Request, res: Response) => {
  if (!currentSession || !currentSession.isActive) {
    return res.json({ isActive: false, session: null });
  }

  const venue = venues.find((v) => v.id === currentSession?.venueId);
  const { token, remainingSeconds, windowIndex } = getRotatingQRToken(currentSession);

  // Return active session info, rotating token, and remaining seconds for 15s sequence
  res.json({
    isActive: true,
    session: currentSession,
    venue,
    qrToken: token,
    remainingSeconds,
    rotationIntervalSeconds: 15,
    windowIndex,
  });
});

// POST /api/attendance/session/stop (Faculty stops session)
app.post('/api/attendance/session/stop', requireAuth, requireRole(['FACULTY', 'ADMIN']), (req: Request, res: Response) => {
  if (currentSession) {
    currentSession.isActive = false;
  }
  res.json({ message: 'Attendance session ended', session: currentSession });
});

// POST /api/attendance/scan (Student scans rotating QR code within geofence)
app.post('/api/attendance/scan', requireAuth, requireRole(['STUDENT']), (req: Request, res: Response) => {
  const { courseId, qrToken, latitude, longitude, clientMode } = req.body;

  // Anti-Proxy Rule 1: Static image uploads strictly blocked
  if (clientMode === 'IMAGE_UPLOAD' || req.body.isImageUpload) {
    return res.status(403).json({
      error: 'Proxy Scan Detected: Static image uploads are strictly blocked. Live camera scanning is mandatory.',
      code: 'IMAGE_UPLOAD_BLOCKED',
    });
  }

  if (!currentSession || !currentSession.isActive) {
    return res.status(400).json({ error: 'No active attendance session in progress.' });
  }

  if (currentSession.courseId !== courseId) {
    return res.status(400).json({ error: `Active session is for ${currentSession.courseId}, not ${courseId}.` });
  }

  // Anti-Proxy Rule 2: Dynamic 15-second rotating QR sequence check
  const currentTokenData = getRotatingQRToken(currentSession, 0);
  const previousTokenData = getRotatingQRToken(currentSession, -1); // 5-second network grace for immediate prior window

  const isValidToken = qrToken === currentTokenData.token || qrToken === previousTokenData.token;
  if (!isValidToken) {
    return res.status(400).json({
      error: 'QR Code Expired or Invalid: QR codes rotate every 15 seconds. Please scan the currently active QR display.',
      code: 'QR_EXPIRED',
    });
  }

  // Anti-Proxy Rule 3: Geofencing validation against designated venue coordinates
  const venue = venues.find((v) => v.id === currentSession?.venueId);
  if (!venue) {
    return res.status(500).json({ error: 'Session venue coordinates not found.' });
  }

  if (latitude === undefined || longitude === undefined) {
    return res.status(400).json({
      error: 'Geolocation coordinates missing. Browser GPS permission required.',
      code: 'GEOLOCATION_REQUIRED',
    });
  }

  const distanceMeters = calculateDistanceMeters(latitude, longitude, venue.latitude, venue.longitude);
  const allowedRadius = venue.radiusMeters || 50;

  if (distanceMeters > allowedRadius) {
    return res.status(403).json({
      error: `Geofence Violation: You are ${distanceMeters}m away from ${venue.name}. Scans are strictly restricted to within ${allowedRadius}m.`,
      code: 'GEOFENCE_OUT_OF_BOUNDS',
      distanceMeters,
      allowedRadius,
    });
  }

  const studentUser = users.find((u) => u.id === (req as any).user.id);
  const today = new Date().toISOString().split('T')[0];

  // Prevent duplicate scan for the same student on the same course today
  const existing = academicAttendances.find(
    (a) => a.studentId === studentUser?.id && a.courseId === courseId && a.date === today && a.status === 'PRESENT'
  );

  if (existing) {
    return res.status(400).json({
      error: 'Attendance already recorded for today in this course.',
      code: 'ALREADY_RECORDED',
      attendance: existing,
    });
  }

  const newRecord: AcademicAttendance = {
    id: `att_${Date.now()}`,
    studentId: studentUser?.id || (req as any).user.id,
    studentName: studentUser?.name || (req as any).user.name,
    studentRoll: studentUser?.rollNumber || 'CS22B104',
    courseId: currentSession.courseId,
    courseName: currentSession.courseName,
    date: today,
    time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
    status: 'PRESENT',
    verificationMethod: 'QR_SCAN',
    locationCoordinates: {
      latitude,
      longitude,
      distanceMeters,
    },
  };

  academicAttendances.push(newRecord);

  // Recalculate student attendance percentage and check for < 75% threshold
  checkAndTriggerLowAttendanceAlert(studentUser?.id || (req as any).user.id, courseId);

  res.status(201).json({
    success: true,
    message: `Attendance marked successfully for ${currentSession.courseName}! Geofence verified (${distanceMeters}m from venue center).`,
    attendance: newRecord,
  });
});

// POST /api/attendance/manual (Faculty manual override fallback)
app.post('/api/attendance/manual', requireAuth, requireRole(['FACULTY', 'ADMIN']), (req: Request, res: Response) => {
  const { studentId, courseId, date, reason } = req.body;
  if (!studentId || !courseId || !reason) {
    return res.status(400).json({ error: 'studentId, courseId, and reason are required' });
  }

  const student = users.find((u) => u.id === studentId);
  const course = courses.find((c) => c.id === courseId);

  if (!student || !course) {
    return res.status(404).json({ error: 'Student or Course not found' });
  }

  const targetDate = date || new Date().toISOString().split('T')[0];

  const record: AcademicAttendance = {
    id: `att_man_${Date.now()}`,
    studentId: student.id,
    studentName: student.name,
    studentRoll: student.rollNumber || 'N/A',
    courseId: course.id,
    courseName: course.name,
    date: targetDate,
    time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
    status: 'MANUAL_OVERRIDE',
    verificationMethod: 'MANUAL_FALLBACK',
    overrideReason: reason,
    verifiedByFacultyId: (req as any).user.id,
  };

  academicAttendances.push(record);
  checkAndTriggerLowAttendanceAlert(student.id, courseId);

  res.status(201).json({
    success: true,
    message: `Manual attendance recorded for ${student.name} (${reason})`,
    attendance: record,
  });
});

// Helper: Check 75% threshold and trigger alert
function checkAndTriggerLowAttendanceAlert(studentId: string, courseId: string) {
  const records = academicAttendances.filter((a) => a.studentId === studentId && a.courseId === courseId);
  if (records.length === 0) return;

  const presents = records.filter((a) => a.status === 'PRESENT' || a.status === 'MANUAL_OVERRIDE').length;
  const percentage = Math.round((presents / records.length) * 100);

  if (percentage < 75) {
    const student = users.find((u) => u.id === studentId);
    const course = courses.find((c) => c.id === courseId);
    if (!student || !course) return;

    // Check if recent alert already exists today
    const today = new Date().toISOString().split('T')[0];
    const exists = automatedAlerts.find(
      (alt) => alt.studentId === studentId && alt.type === 'LOW_ATTENDANCE' && alt.date === today
    );

    if (!exists) {
      automatedAlerts.unshift({
        id: `alt_${Date.now()}`,
        type: 'LOW_ATTENDANCE',
        studentId: student.id,
        studentName: student.name,
        studentEmail: student.email,
        message: `Low Attendance Warning: ${course.id} below 75% limit`,
        details: `Attendance in ${course.name} is currently ${percentage}% (${presents}/${records.length} sessions). Academic regulations require minimum 75% for exam eligibility.`,
        date: today,
        timestamp: new Date().toISOString(),
        severity: 'WARNING',
        read: false,
      });
    }
  }
}

// GET /api/attendance/student/:studentId
app.get('/api/attendance/student/:studentId', requireAuth, (req: Request, res: Response) => {
  const studentId = req.params.studentId;
  const student = users.find((u) => u.id === studentId);
  if (!student) return res.status(404).json({ error: 'Student not found' });

  const records = academicAttendances.filter((a) => a.studentId === studentId);

  // Compute course-wise summaries with 75% threshold indicator
  const summaryByCourse = courses.map((course) => {
    const courseRecords = records.filter((r) => r.courseId === course.id);
    const totalHeld = courseRecords.length || 10; // baseline past classes
    const presentCount = courseRecords.filter((r) => r.status === 'PRESENT' || r.status === 'MANUAL_OVERRIDE').length;
    const percentage = totalHeld > 0 ? Math.round((presentCount / totalHeld) * 100) : 100;
    const isBelowThreshold = percentage < 75;

    return {
      courseId: course.id,
      courseName: course.name,
      totalHeld,
      presentCount,
      absentCount: totalHeld - presentCount,
      percentage,
      isBelowThreshold,
      statusBadge: isBelowThreshold ? 'CRITICAL_DEFICIT' : percentage < 80 ? 'WARNING_MARGINAL' : 'COMPLIANT',
    };
  });

  const overallPresent = summaryByCourse.reduce((acc, curr) => acc + curr.presentCount, 0);
  const overallTotal = summaryByCourse.reduce((acc, curr) => acc + curr.totalHeld, 0);
  const overallPercentage = overallTotal > 0 ? Math.round((overallPresent / overallTotal) * 100) : 100;

  res.json({
    student,
    overallPercentage,
    summaryByCourse,
    history: records.sort((a, b) => b.date.localeCompare(a.date)),
    todayAttendance: records.filter((r) => r.date === new Date().toISOString().split('T')[0]),
  });
});

// GET /api/attendance/course/:courseId
app.get('/api/attendance/course/:courseId', requireAuth, (req: Request, res: Response) => {
  const { courseId } = req.params;
  const records = academicAttendances.filter((a) => a.courseId === courseId);
  const students = users.filter((u) => u.role === 'STUDENT');

  const studentBreakdown = students.map((std) => {
    const stdRecords = records.filter((r) => r.studentId === std.id);
    const presents = stdRecords.filter((r) => r.status === 'PRESENT' || r.status === 'MANUAL_OVERRIDE').length;
    const total = stdRecords.length || 1;
    const percentage = Math.round((presents / total) * 100);

    return {
      student: { id: std.id, name: std.name, rollNumber: std.rollNumber, email: std.email },
      presents,
      total,
      percentage,
      isBelowThreshold: percentage < 75,
      records: stdRecords,
    };
  });

  res.json({
    courseId,
    studentBreakdown,
    totalRecords: records.length,
  });
});

// -------------------------------------------------------------
// HOSTEL CURFEW ENDPOINTS (10:00 P.M. Curfew Cutoff)
// -------------------------------------------------------------

// GET /api/hostel/daily (Roll call for tonight)
app.get('/api/hostel/daily', requireAuth, (req: Request, res: Response) => {
  const today = new Date().toISOString().split('T')[0];
  const students = users.filter((u) => u.role === 'STUDENT');

  const rollCallList = students.map((std) => {
    const existingLog = hostelLogs.find((l) => l.studentId === std.id && l.date === today);
    return {
      student: {
        id: std.id,
        name: std.name,
        rollNumber: std.rollNumber,
        roomNumber: std.roomNumber,
        hostelBlock: std.hostelBlock,
      },
      log: existingLog || null,
      status: existingLog ? existingLog.status : 'PENDING_CHECK',
    };
  });

  res.json({
    date: today,
    curfewCutoff: '22:00 (10:00 P.M.)',
    rollCallList,
    stats: {
      totalResidents: students.length,
      insideCount: rollCallList.filter((r) => r.status === 'INSIDE').length,
      lateCount: rollCallList.filter((r) => r.status === 'LATE').length,
      violationCount: rollCallList.filter((r) => r.status === 'ABSENT_VIOLATION').length,
      pendingCount: rollCallList.filter((r) => r.status === 'PENDING_CHECK').length,
    },
  });
});

// POST /api/hostel/rollcall (Warden records nightly roll-call entry)
app.post('/api/hostel/rollcall', requireAuth, requireRole(['WARDEN', 'ADMIN']), (req: Request, res: Response) => {
  const { studentId, status, remarks, entryTime } = req.body;
  if (!studentId || !status) {
    return res.status(400).json({ error: 'studentId and status are required' });
  }

  const student = users.find((u) => u.id === studentId);
  if (!student) return res.status(404).json({ error: 'Student not found' });

  const warden = users.find((u) => u.id === (req as any).user.id) || users.find((u) => u.role === 'WARDEN')!;
  const today = new Date().toISOString().split('T')[0];

  // Remove existing log for today if updating
  const existingIdx = hostelLogs.findIndex((l) => l.studentId === studentId && l.date === today);
  if (existingIdx !== -1) {
    hostelLogs.splice(existingIdx, 1);
  }

  const newLog: HostelLog = {
    id: `hst_${Date.now()}`,
    studentId: student.id,
    studentName: student.name,
    roomNumber: student.roomNumber || 'N/A',
    hostelBlock: student.hostelBlock || 'Ramanujan Hostel Block B',
    date: today,
    curfewTime: '22:00',
    status, // INSIDE | LATE | ABSENT_VIOLATION
    wardenId: warden.id,
    wardenName: warden.name,
    entryTime: entryTime || (status === 'INSIDE' ? '21:45' : status === 'LATE' ? '22:30' : undefined),
    remarks: remarks || (status === 'ABSENT_VIOLATION' ? 'Curfew breach: Missing past 10:00 PM without gate pass' : ''),
    loggedAt: new Date().toISOString(),
  };

  hostelLogs.unshift(newLog);

  // Trigger Curfew Alert if violation or late
  if (status === 'ABSENT_VIOLATION' || status === 'LATE') {
    automatedAlerts.unshift({
      id: `alt_curfew_${Date.now()}`,
      type: 'CURFEW_VIOLATION',
      studentId: student.id,
      studentName: student.name,
      studentEmail: student.email,
      message: `Curfew Notice: ${student.name} marked ${status} at 10:00 PM cutoff`,
      details: `${status === 'ABSENT_VIOLATION' ? 'Unreported absence past 10:00 P.M. curfew limit' : 'Returned late after 10:00 P.M. curfew'}. Remarks: ${newLog.remarks}`,
      date: today,
      timestamp: new Date().toISOString(),
      severity: status === 'ABSENT_VIOLATION' ? 'DANGER' : 'WARNING',
      read: false,
    });
  }

  res.status(201).json({
    success: true,
    message: `Curfew status updated for ${student.name} as ${status}`,
    log: newLog,
  });
});

// GET /api/hostel/history/:studentId
app.get('/api/hostel/history/:studentId', requireAuth, (req: Request, res: Response) => {
  const { studentId } = req.params;
  const history = hostelLogs.filter((l) => l.studentId === studentId);
  res.json(history);
});

// -------------------------------------------------------------
// REPORTING & ALERTS ENDPOINTS
// -------------------------------------------------------------

// GET /api/reports/attendance (Admin export/print)
app.get('/api/reports/attendance', requireAuth, requireRole(['ADMIN', 'FACULTY']), (req: Request, res: Response) => {
  const { date, courseId } = req.query as { date?: string; courseId?: string };

  let filtered = [...academicAttendances];
  if (date) {
    filtered = filtered.filter((a) => a.date === date);
  }
  if (courseId) {
    filtered = filtered.filter((a) => a.courseId === courseId);
  }

  const students = users.filter((u) => u.role === 'STUDENT');

  const report = {
    generatedAt: new Date().toISOString(),
    filterDate: date || 'ALL_DATES',
    filterCourse: courseId || 'ALL_COURSES',
    totalRecords: filtered.length,
    presentCount: filtered.filter((a) => a.status === 'PRESENT' || a.status === 'MANUAL_OVERRIDE').length,
    absentCount: filtered.filter((a) => a.status === 'ABSENT').length,
    manualOverrideCount: filtered.filter((a) => a.status === 'MANUAL_OVERRIDE').length,
    records: filtered.sort((a, b) => b.date.localeCompare(a.date)),
    summaryByStudent: students.map((std) => {
      const stdRecords = filtered.filter((a) => a.studentId === std.id);
      const presents = stdRecords.filter((a) => a.status === 'PRESENT' || a.status === 'MANUAL_OVERRIDE').length;
      const total = stdRecords.length;
      const pct = total > 0 ? Math.round((presents / total) * 100) : 100;
      return {
        id: std.id,
        name: std.name,
        rollNumber: std.rollNumber,
        department: std.department,
        totalClasses: total,
        presents,
        absents: total - presents,
        percentage: pct,
        isBelow75: pct < 75,
      };
    }),
  };

  res.json(report);
});

// GET /api/alerts
app.get('/api/alerts', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user;
  if (user.role === 'STUDENT') {
    return res.json(automatedAlerts.filter((a) => a.studentId === user.id));
  }
  // Admin, Faculty, Warden see all relevant alerts
  res.json(automatedAlerts);
});

// POST /api/alerts/mark-read
app.post('/api/alerts/mark-read', requireAuth, (req: Request, res: Response) => {
  const { alertId } = req.body;
  if (alertId) {
    const alert = automatedAlerts.find((a) => a.id === alertId);
    if (alert) alert.read = true;
  } else {
    automatedAlerts.forEach((a) => (a.read = true));
  }
  res.json({ success: true });
});

// -------------------------------------------------------------
// VITE SETUP & STATIC SERVING
// -------------------------------------------------------------
async function startServer() {
  const isDev = process.env.NODE_ENV !== 'production';

  if (isDev) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CampusSync backend and frontend listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
});
