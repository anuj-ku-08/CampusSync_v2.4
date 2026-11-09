import {
  User,
  Venue,
  Course,
  StudentAttendanceData,
  HostelLog,
  AutomatedAlert,
  ActiveSessionResponse,
  AcademicAttendance,
  TimetableSlot,
} from '../types';

const TOKEN_KEY = 'campussync_token';

export const authStorage = {
  getToken: () => localStorage.getItem(TOKEN_KEY),
  setToken: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clearToken: () => localStorage.removeItem(TOKEN_KEY),
};

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = authStorage.getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(endpoint, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || `HTTP ${response.status}: Request failed`);
  }

  return data as T;
}

export const api = {
  // Auth
  login: (email: string, password: string) =>
    request<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  getMe: () => request<User>('/api/auth/me'),
  getUsers: () => request<User[]>('/api/users'),

  // Venues
  getVenues: () => request<Venue[]>('/api/venues'),
  createVenue: (venue: Omit<Venue, 'id'>) =>
    request<Venue>('/api/venues', {
      method: 'POST',
      body: JSON.stringify(venue),
    }),
  deleteVenue: (id: string) =>
    request<{ success: boolean; message: string }>(`/api/venues/${id}`, {
      method: 'DELETE',
    }),

  // Courses
  getCourses: () => request<Course[]>('/api/courses'),

  // Attendance & Dynamic QR Sessions
  getActiveSession: () => request<ActiveSessionResponse>('/api/attendance/session/active'),

  startSession: (data: { courseId: string; venueId: string; latitude?: number; longitude?: number }) =>
    request<{ message: string; session: any; venue: Venue; qrToken: string; remainingSeconds: number }>(
      '/api/attendance/session',
      {
        method: 'POST',
        body: JSON.stringify(data),
      }
    ),

  stopSession: () =>
    request<{ message: string }>('/api/attendance/session/stop', {
      method: 'POST',
    }),

  scanAttendance: (data: {
    courseId: string;
    qrToken: string;
    latitude: number;
    longitude: number;
    clientMode?: 'LIVE_CAMERA' | 'IMAGE_UPLOAD';
    isImageUpload?: boolean;
  }) =>
    request<{ success: boolean; message: string; attendance: AcademicAttendance }>('/api/attendance/scan', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  manualOverride: (data: { studentId: string; courseId: string; date?: string; reason: string }) =>
    request<{ success: boolean; message: string; attendance: AcademicAttendance }>('/api/attendance/manual', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getStudentAttendance: (studentId: string) =>
    request<StudentAttendanceData>(`/api/attendance/student/${studentId}`),

  getCourseAttendance: (courseId: string) =>
    request<{ courseId: string; studentBreakdown: any[]; totalRecords: number }>(`/api/attendance/course/${courseId}`),

  // Hostel Curfew Management
  getHostelDailySheet: () =>
    request<{
      date: string;
      curfewCutoff: string;
      rollCallList: Array<{
        student: { id: string; name: string; rollNumber?: string; roomNumber?: string; hostelBlock?: string };
        log: HostelLog | null;
        status: 'INSIDE' | 'LATE' | 'ABSENT_VIOLATION' | 'PENDING_CHECK';
      }>;
      stats: {
        totalResidents: number;
        insideCount: number;
        lateCount: number;
        violationCount: number;
        pendingCount: number;
      };
    }>('/api/hostel/daily'),

  submitHostelRollCall: (data: {
    studentId: string;
    status: 'INSIDE' | 'LATE' | 'ABSENT_VIOLATION';
    remarks?: string;
    entryTime?: string;
  }) =>
    request<{ success: boolean; message: string; log: HostelLog }>('/api/hostel/rollcall', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getHostelHistory: (studentId: string) => request<HostelLog[]>(`/api/hostel/history/${studentId}`),

  // Reports & Alerts
  getAlerts: () => request<AutomatedAlert[]>('/api/alerts'),
  markAlertsRead: (alertId?: string) =>
    request<{ success: boolean }>('/api/alerts/mark-read', {
      method: 'POST',
      body: JSON.stringify({ alertId }),
    }),

  getAttendanceReport: (params?: { date?: string; courseId?: string }) => {
    const query = new URLSearchParams();
    if (params?.date) query.append('date', params.date);
    if (params?.courseId) query.append('courseId', params.courseId);
    return request<any>(`/api/reports/attendance?${query.toString()}`);
  },

  // Timetable (Student, Faculty, and Admin Management)
  getStudentTimetable: (semester?: number) => {
    const q = semester ? `?semester=${semester}` : '';
    return request<TimetableSlot[]>(`/api/timetable/student${q}`);
  },

  getFacultyTimetable: (facultyId?: string) => {
    const q = facultyId ? `?facultyId=${facultyId}` : '';
    return request<TimetableSlot[]>(`/api/timetable/faculty${q}`);
  },

  getAllTimetable: () =>
    request<{
      totalSlots: number;
      studentSlots: TimetableSlot[];
      facultySlots: TimetableSlot[];
      allSlots: TimetableSlot[];
    }>('/api/timetable/all'),

  createTimetableSlot: (slot: Partial<TimetableSlot>) =>
    request<{ success: boolean; message: string; slot: TimetableSlot }>('/api/timetable/slot', {
      method: 'POST',
      body: JSON.stringify(slot),
    }),

  updateTimetableSlot: (id: string, slot: Partial<TimetableSlot>) =>
    request<{ success: boolean; message: string; slot: TimetableSlot }>(`/api/timetable/slot/${id}`, {
      method: 'PUT',
      body: JSON.stringify(slot),
    }),

  deleteTimetableSlot: (id: string) =>
    request<{ success: boolean; message: string }>(`/api/timetable/slot/${id}`, {
      method: 'DELETE',
    }),

  // User & Role Management (Admin)
  createUser: (userData: Partial<User> & { password?: string }) =>
    request<User>('/api/users', {
      method: 'POST',
      body: JSON.stringify(userData),
    }),

  updateUserRole: (id: string, role: string) =>
    request<{ success: boolean; message: string; user: User }>(`/api/users/${id}/role`, {
      method: 'PUT',
      body: JSON.stringify({ role }),
    }),

  deleteUser: (id: string) =>
    request<{ success: boolean; message: string }>(`/api/users/${id}`, {
      method: 'DELETE',
    }),
};
