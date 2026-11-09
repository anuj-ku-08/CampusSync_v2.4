import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { Venue, User, Course, TimetableSlot } from '../types';
import {
  ShieldCheck,
  MapPin,
  FileText,
  Printer,
  Download,
  Plus,
  Trash2,
  Users,
  Search,
  CheckCircle2,
  Calendar,
  Clock,
  BookOpen,
  Edit2,
  Check,
  X,
  Sparkles,
  AlertCircle,
  UserPlus,
  RefreshCw,
} from 'lucide-react';

export const AdminDashboard: React.FC = () => {
  const { user, refreshUserData } = useAuth();
  const [activeTab, setActiveTab] = useState<
    'student-timetable' | 'faculty-timetable' | 'roles-users' | 'venues' | 'reports'
  >('student-timetable');

  // Shared state
  const [venues, setVenues] = useState<Venue[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [usersList, setUsersList] = useState<User[]>([]);
  const [timetableData, setTimetableData] = useState<{
    studentSlots: TimetableSlot[];
    facultySlots: TimetableSlot[];
    allSlots: TimetableSlot[];
  }>({
    studentSlots: [],
    facultySlots: [],
    allSlots: [],
  });

  // Modals & Forms
  const [isAddingStudentSlot, setIsAddingStudentSlot] = useState(false);
  const [isAddingFacultySlot, setIsAddingFacultySlot] = useState(false);
  const [isAddingUser, setIsAddingUser] = useState(false);
  const [isAddingVenue, setIsAddingVenue] = useState(false);
  const [editingUserRole, setEditingUserRole] = useState<{ id: string; role: string } | null>(null);

  // Form states
  const [studentSlotForm, setStudentSlotForm] = useState({
    courseId: 'CS-501',
    facultyId: 'usr_faculty_1',
    venueId: 'ven_1',
    dayOfWeek: 'Monday' as any,
    startTime: '09:00 AM',
    endTime: '10:30 AM',
    semester: 5,
    section: 'A',
    notes: 'Lecture period',
  });

  const [facultySlotForm, setFacultySlotForm] = useState({
    courseId: 'CS-503',
    facultyId: 'usr_faculty_1',
    venueId: 'ven_2',
    dayOfWeek: 'Monday' as any,
    startTime: '11:00 AM',
    endTime: '12:30 PM',
    semester: 5,
    section: 'A',
    notes: 'Tutorial & Lab session',
  });

  const [newUserForm, setNewUserForm] = useState({
    name: '',
    email: '',
    password: 'password123',
    role: 'FACULTY',
    customRole: '',
    department: 'Computer Science & Engineering',
    semester: 5,
    rollNumber: '',
    roomNumber: '',
    hostelBlock: 'Ramanujan Hostel Block B',
  });

  const [venueForm, setVenueForm] = useState({
    name: '',
    building: '',
    latitude: 26.4499,
    longitude: 80.3319,
    radiusMeters: 50,
  });

  // Reports state
  const [reportDate, setReportDate] = useState<string>('');
  const [reportCourse, setReportCourse] = useState<string>('');
  const [reportData, setReportData] = useState<any>(null);
  const [isLoadingReport, setIsLoadingReport] = useState<boolean>(false);

  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showNotify = (message: string, type: 'success' | 'error' = 'success') => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 3000);
  };

  const loadInitialData = async () => {
    try {
      const [vns, usrs, crs, tt] = await Promise.all([
        api.getVenues(),
        api.getUsers(),
        api.getCourses(),
        api.getAllTimetable(),
      ]);
      setVenues(vns);
      setUsersList(usrs);
      setCourses(crs);
      setTimetableData(tt);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  // -------------------------------------------------------------
  // Timetable Handlers
  // -------------------------------------------------------------
  const handleCreateStudentSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.createTimetableSlot({
        ...studentSlotForm,
        type: 'STUDENT',
      });
      showNotify(`Scheduled new student class slot: ${res.slot.courseId} (${res.slot.dayOfWeek})`);
      setIsAddingStudentSlot(false);
      const tt = await api.getAllTimetable();
      setTimetableData(tt);
    } catch (err: any) {
      showNotify(err.message || 'Failed to create student timetable slot', 'error');
    }
  };

  const handleCreateFacultySlot = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.createTimetableSlot({
        ...facultySlotForm,
        type: 'FACULTY',
      });
      showNotify(`Assigned teaching lecture: ${res.slot.courseId} for ${res.slot.facultyName}`);
      setIsAddingFacultySlot(false);
      const tt = await api.getAllTimetable();
      setTimetableData(tt);
    } catch (err: any) {
      showNotify(err.message || 'Failed to assign faculty timetable slot', 'error');
    }
  };

  const handleDeleteSlot = async (id: string) => {
    if (!confirm('Are you sure you want to remove this timetable slot?')) return;
    try {
      await api.deleteTimetableSlot(id);
      showNotify('Timetable slot removed successfully');
      const tt = await api.getAllTimetable();
      setTimetableData(tt);
    } catch (err: any) {
      showNotify(err.message || 'Failed to delete slot', 'error');
    }
  };

  // -------------------------------------------------------------
  // User & Role Handlers
  // -------------------------------------------------------------
  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const finalRole = newUserForm.role === 'CUSTOM' ? newUserForm.customRole.trim().toUpperCase() : newUserForm.role;
      if (!finalRole) {
        showNotify('Please enter a role name', 'error');
        return;
      }

      const res = await api.createUser({
        name: newUserForm.name,
        email: newUserForm.email,
        password: newUserForm.password,
        role: finalRole,
        department: newUserForm.department,
        semester: finalRole === 'STUDENT' ? newUserForm.semester : undefined,
        rollNumber: newUserForm.rollNumber || undefined,
        roomNumber: newUserForm.roomNumber || undefined,
        hostelBlock: newUserForm.hostelBlock || undefined,
      });

      showNotify(`Account created for ${res.name} with role ${res.role} (Live Updated)`);
      setIsAddingUser(false);
      setNewUserForm({
        name: '',
        email: '',
        password: 'password123',
        role: 'FACULTY',
        customRole: '',
        department: 'Computer Science & Engineering',
        semester: 5,
        rollNumber: '',
        roomNumber: '',
        hostelBlock: 'Ramanujan Hostel Block B',
      });
      const updatedUsers = await api.getUsers();
      setUsersList(updatedUsers);
      await refreshUserData();
    } catch (err: any) {
      showNotify(err.message || 'Failed to create user', 'error');
    }
  };

  const handleUpdateRole = async (userId: string, newRole: string) => {
    try {
      const res = await api.updateUserRole(userId, newRole);
      showNotify(res.message);
      setEditingUserRole(null);
      const updatedUsers = await api.getUsers();
      setUsersList(updatedUsers);
    } catch (err: any) {
      showNotify(err.message || 'Failed to update user role', 'error');
    }
  };

  const handleDeleteUser = async (id: string) => {
    if (!confirm('Are you sure you want to remove this institutional user account?')) return;
    try {
      await api.deleteUser(id);
      showNotify('User account removed');
      const updatedUsers = await api.getUsers();
      setUsersList(updatedUsers);
    } catch (err: any) {
      showNotify(err.message || 'Failed to delete user', 'error');
    }
  };

  // -------------------------------------------------------------
  // Venue & Report Handlers
  // -------------------------------------------------------------
  const handleCreateVenue = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createVenue(venueForm);
      const updated = await api.getVenues();
      setVenues(updated);
      setIsAddingVenue(false);
      showNotify('Classroom geofenced venue registered successfully');
      setVenueForm({
        name: '',
        building: '',
        latitude: 26.4499,
        longitude: 80.3319,
        radiusMeters: 50,
      });
    } catch (err: any) {
      showNotify(err.message || 'Failed to create venue', 'error');
    }
  };

  const handleDeleteVenue = async (id: string) => {
    if (!confirm('Are you sure you want to remove this classroom geofence location?')) return;
    try {
      await api.deleteVenue(id);
      setVenues(venues.filter((v) => v.id !== id));
      showNotify('Venue removed');
    } catch (err: any) {
      showNotify(err.message || 'Failed to delete venue', 'error');
    }
  };

  const handleFetchReport = async () => {
    setIsLoadingReport(true);
    try {
      const res = await api.getAttendanceReport({
        date: reportDate || undefined,
        courseId: reportCourse || undefined,
      });
      setReportData(res);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoadingReport(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'reports') {
      handleFetchReport();
    }
  }, [activeTab]);

  const handlePrint = () => {
    window.print();
  };

  const handleExportCSV = () => {
    if (!reportData || !reportData.records) return;

    const headers = ['Record ID', 'Student Name', 'Roll Number', 'Course ID', 'Date', 'Time', 'Status', 'Method', 'Geofence Distance'];
    const rows = reportData.records.map((r: any) => [
      r.id,
      `"${r.studentName}"`,
      r.studentRoll,
      r.courseId,
      r.date,
      r.time,
      r.status,
      r.verificationMethod,
      r.locationCoordinates ? `${r.locationCoordinates.distanceMeters}m` : 'N/A',
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e: any[]) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `CampusSync_Attendance_Report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const facultyMembers = usersList.filter((u) => u.role === 'FACULTY' || u.role === 'ADMIN');

  return (
    <div className="space-y-6">
      {/* Header Banner - Ashworth & Vane Editorial Styling */}
      <div className="bg-[#111b1b] border border-[#1e2e2e] rounded-2xl p-6 shadow-xl no-print">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 rounded-full bg-[#df6448]/10 text-[#df6448] font-mono text-[10px] font-bold uppercase tracking-wider flex items-center">
                <ShieldCheck className="w-3.5 h-3.5 mr-1" />
                Dean of Academic Affairs Governance Portal
              </span>
              <span className="text-[#788984] text-xs font-mono">Master Administrator</span>
            </div>
            <h1 className="text-2xl font-serif font-bold text-[#f4f0ea] tracking-tight mt-1">{user?.name}</h1>
            <p className="text-xs text-[#9caaa5] mt-1 font-sans">
              Timetable Scheduling Panels, Role-Based Access Control & Institutional Compliance Audits
            </p>
          </div>
        </div>

        {/* Notification Toast */}
        {notification && (
          <div
            className={`mt-4 p-3 rounded-xl border text-xs flex items-center space-x-2 transition ${
              notification.type === 'success'
                ? 'bg-[#48b88d]/10 border-[#48b88d]/30 text-[#48b88d]'
                : 'bg-[#df6448]/15 border-[#df6448]/40 text-[#f6beb3]'
            }`}
          >
            {notification.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span className="font-mono">{notification.message}</span>
          </div>
        )}

        {/* Tab Navigation Bar - Separate Panels as mandated by prompt */}
        <div className="flex flex-wrap gap-2 mt-6 border-t border-[#1e2e2e] pt-4">
          <button
            onClick={() => setActiveTab('student-timetable')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-full text-xs font-medium transition ${
              activeTab === 'student-timetable'
                ? 'bg-[#df6448] text-white shadow-md shadow-[#df6448]/20'
                : 'text-[#9caaa5] hover:text-[#f4f0ea] hover:bg-[#0b1212]'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>Student Timetable Management</span>
            <span className="text-[10px] font-mono opacity-80">({timetableData.studentSlots.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('faculty-timetable')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-full text-xs font-medium transition ${
              activeTab === 'faculty-timetable'
                ? 'bg-[#df6448] text-white shadow-md shadow-[#df6448]/20'
                : 'text-[#9caaa5] hover:text-[#f4f0ea] hover:bg-[#0b1212]'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>Faculty Timetable Management</span>
            <span className="text-[10px] font-mono opacity-80">({timetableData.facultySlots.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('roles-users')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-full text-xs font-medium transition ${
              activeTab === 'roles-users'
                ? 'bg-[#df6448] text-white shadow-md shadow-[#df6448]/20'
                : 'text-[#9caaa5] hover:text-[#f4f0ea] hover:bg-[#0b1212]'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Roles & User Accounts Management</span>
            <span className="text-[10px] font-mono opacity-80">({usersList.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('venues')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-full text-xs font-medium transition ${
              activeTab === 'venues'
                ? 'bg-[#df6448] text-white shadow-md shadow-[#df6448]/20'
                : 'text-[#9caaa5] hover:text-[#f4f0ea] hover:bg-[#0b1212]'
            }`}
          >
            <MapPin className="w-4 h-4" />
            <span>Classroom Geofencing Venues</span>
          </button>

          <button
            onClick={() => setActiveTab('reports')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-full text-xs font-medium transition ${
              activeTab === 'reports'
                ? 'bg-[#df6448] text-white shadow-md shadow-[#df6448]/20'
                : 'text-[#9caaa5] hover:text-[#f4f0ea] hover:bg-[#0b1212]'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Formal Reports & Printing</span>
          </button>
        </div>
      </div>

      {/* PANEL 1: SEPARATE STUDENT TIMETABLE MANAGEMENT */}
      {activeTab === 'student-timetable' && (
        <div className="bg-[#111b1b] border border-[#1e2e2e] rounded-2xl p-6 shadow-xl no-print space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#1e2e2e]">
            <div>
              <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#df6448] flex items-center">
                <Calendar className="w-3.5 h-3.5 mr-1" />
                Administrative Panel: Student Class Timetable
              </span>
              <h3 className="text-xl font-serif font-bold text-[#f4f0ea] mt-0.5">
                Cohort & Semester Class Schedule
              </h3>
              <p className="text-xs text-[#8a9b96] mt-0.5 font-sans">
                Manage weekly lecture slots for student cohorts. Demo data and live updated data are shown together.
              </p>
            </div>

            <button
              onClick={() => setIsAddingStudentSlot(!isAddingStudentSlot)}
              className="flex items-center space-x-1.5 px-4 py-2 rounded-full bg-[#df6448] hover:bg-[#ce553a] text-white text-xs font-medium transition shadow-md shadow-[#df6448]/20"
            >
              <Plus className="w-4 h-4" />
              <span>{isAddingStudentSlot ? 'Close Drawer' : 'Schedule New Student Class'}</span>
            </button>
          </div>

          {/* Add Student Class Slot Drawer */}
          {isAddingStudentSlot && (
            <form
              onSubmit={handleCreateStudentSlot}
              className="p-5 rounded-xl bg-[#0b1212] border border-[#1e2e2e] space-y-4"
            >
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-mono font-bold text-[#df6448] uppercase tracking-wider">
                  Add Class Slot to Student Schedule (Live Updated)
                </h4>
                <span className="text-[10px] font-mono text-[#48b88d]">Live Synchronized with Student Portal</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div>
                  <label className="block text-[#9caaa5] mb-1 font-sans">Course</label>
                  <select
                    value={studentSlotForm.courseId}
                    onChange={(e) => setStudentSlotForm({ ...studentSlotForm, courseId: e.target.value })}
                    className="w-full bg-[#111b1b] border border-[#233535] rounded-lg px-3 py-2 text-[#f4f0ea] text-xs font-mono"
                  >
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.id} — {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[#9caaa5] mb-1 font-sans">Assigned Faculty</label>
                  <select
                    value={studentSlotForm.facultyId}
                    onChange={(e) => setStudentSlotForm({ ...studentSlotForm, facultyId: e.target.value })}
                    className="w-full bg-[#111b1b] border border-[#233535] rounded-lg px-3 py-2 text-[#f4f0ea] text-xs font-serif"
                  >
                    {facultyMembers.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name} ({f.email})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[#9caaa5] mb-1 font-sans">Classroom (Geofence Centroid)</label>
                  <select
                    value={studentSlotForm.venueId}
                    onChange={(e) => setStudentSlotForm({ ...studentSlotForm, venueId: e.target.value })}
                    className="w-full bg-[#111b1b] border border-[#233535] rounded-lg px-3 py-2 text-[#f4f0ea] text-xs font-mono"
                  >
                    {venues.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name} ({v.building})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[#9caaa5] mb-1 font-sans">Day of Week</label>
                  <select
                    value={studentSlotForm.dayOfWeek}
                    onChange={(e) => setStudentSlotForm({ ...studentSlotForm, dayOfWeek: e.target.value as any })}
                    className="w-full bg-[#111b1b] border border-[#233535] rounded-lg px-3 py-2 text-[#f4f0ea] text-xs font-mono"
                  >
                    {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[#9caaa5] mb-1 font-mono">Start Time</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 09:00 AM"
                    value={studentSlotForm.startTime}
                    onChange={(e) => setStudentSlotForm({ ...studentSlotForm, startTime: e.target.value })}
                    className="w-full bg-[#111b1b] border border-[#233535] rounded-lg px-3 py-2 text-[#f4f0ea] text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[#9caaa5] mb-1 font-mono">End Time</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 10:30 AM"
                    value={studentSlotForm.endTime}
                    onChange={(e) => setStudentSlotForm({ ...studentSlotForm, endTime: e.target.value })}
                    className="w-full bg-[#111b1b] border border-[#233535] rounded-lg px-3 py-2 text-[#f4f0ea] text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[#9caaa5] mb-1 font-sans">Target Semester</label>
                  <input
                    type="number"
                    required
                    value={studentSlotForm.semester}
                    onChange={(e) => setStudentSlotForm({ ...studentSlotForm, semester: parseInt(e.target.value) })}
                    className="w-full bg-[#111b1b] border border-[#233535] rounded-lg px-3 py-2 text-[#f4f0ea] text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[#9caaa5] mb-1 font-sans">Notes / Description</label>
                  <input
                    type="text"
                    placeholder="e.g. Tutorial & Theory"
                    value={studentSlotForm.notes}
                    onChange={(e) => setStudentSlotForm({ ...studentSlotForm, notes: e.target.value })}
                    className="w-full bg-[#111b1b] border border-[#233535] rounded-lg px-3 py-2 text-[#f4f0ea] text-xs font-sans"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddingStudentSlot(false)}
                  className="px-4 py-1.5 rounded-full text-[#788984] hover:text-[#f4f0ea] text-xs font-mono"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-1.5 rounded-full bg-[#df6448] hover:bg-[#ce553a] text-white text-xs font-medium shadow-md shadow-[#df6448]/20"
                >
                  Save & Publish Live
                </button>
              </div>
            </form>
          )}

          {/* Student Timetable Data Table: Demo data + Updated data together */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#1e2e2e] text-[#788984] uppercase text-[10px] font-mono tracking-wider">
                  <th className="py-2.5 px-3">Day</th>
                  <th className="py-2.5 px-3">Time Window</th>
                  <th className="py-2.5 px-3">Course</th>
                  <th className="py-2.5 px-3">Classroom Venue</th>
                  <th className="py-2.5 px-3">Faculty Instructor</th>
                  <th className="py-2.5 px-3">Semester</th>
                  <th className="py-2.5 px-3">Origin / Status</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1e2e2e]">
                {timetableData.studentSlots.map((slot) => (
                  <tr key={slot.id} className="hover:bg-[#142020] transition">
                    <td className="py-3 px-3 font-mono font-bold text-[#f4f0ea]">{slot.dayOfWeek}</td>
                    <td className="py-3 px-3 font-mono text-[#d99b43]">
                      {slot.startTime} – {slot.endTime}
                    </td>
                    <td className="py-3 px-3">
                      <span className="font-mono font-bold text-[#df6448]">{slot.courseId}</span>
                      <span className="text-[11px] text-[#9caaa5] block font-serif">{slot.courseName}</span>
                    </td>
                    <td className="py-3 px-3">
                      <span className="text-[#dcd7cb] font-serif font-medium">{slot.venueName}</span>
                      <span className="text-[10px] text-[#788984] block font-mono">
                        {slot.venueBuilding || 'Campus Quad'}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-serif text-[#dcd7cb]">{slot.facultyName}</td>
                    <td className="py-3 px-3 font-mono text-[#8fa7a1]">
                      Sem {slot.semester} (Sec {slot.section})
                    </td>
                    <td className="py-3 px-3">
                      {slot.isDemo ? (
                        <span className="px-2 py-0.5 rounded-full text-[9px] font-mono uppercase bg-[#131e1e] text-[#788984] border border-[#1e2e2e]">
                          Demo Pre-Seeded
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[9px] font-mono uppercase bg-[#48b88d]/15 text-[#48b88d] border border-[#48b88d]/30 font-bold">
                          Live Updated
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        onClick={() => handleDeleteSlot(slot.id)}
                        className="p-1.5 text-[#788984] hover:text-[#df6448] hover:bg-[#162323] rounded-full transition"
                        title="Delete class slot"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PANEL 2: SEPARATE FACULTY TIMETABLE MANAGEMENT */}
      {activeTab === 'faculty-timetable' && (
        <div className="bg-[#111b1b] border border-[#1e2e2e] rounded-2xl p-6 shadow-xl no-print space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#1e2e2e]">
            <div>
              <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#df6448] flex items-center">
                <Clock className="w-3.5 h-3.5 mr-1" />
                Administrative Panel: Faculty Teaching Schedule
              </span>
              <h3 className="text-xl font-serif font-bold text-[#f4f0ea] mt-0.5">
                Instructor Teaching Workload & Lecture Allocations
              </h3>
              <p className="text-xs text-[#8a9b96] mt-0.5 font-sans">
                Manage assigned classes for faculty professors. Demo allocations and live updated slots appear together.
              </p>
            </div>

            <button
              onClick={() => setIsAddingFacultySlot(!isAddingFacultySlot)}
              className="flex items-center space-x-1.5 px-4 py-2 rounded-full bg-[#df6448] hover:bg-[#ce553a] text-white text-xs font-medium transition shadow-md shadow-[#df6448]/20"
            >
              <Plus className="w-4 h-4" />
              <span>{isAddingFacultySlot ? 'Close Drawer' : 'Assign Faculty Teaching Slot'}</span>
            </button>
          </div>

          {/* Add Faculty Teaching Slot Drawer */}
          {isAddingFacultySlot && (
            <form
              onSubmit={handleCreateFacultySlot}
              className="p-5 rounded-xl bg-[#0b1212] border border-[#1e2e2e] space-y-4"
            >
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-mono font-bold text-[#df6448] uppercase tracking-wider">
                  Assign Teaching Period to Faculty (Live Updated)
                </h4>
                <span className="text-[10px] font-mono text-[#48b88d]">Live Synchronized with Faculty Portal</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div>
                  <label className="block text-[#9caaa5] mb-1 font-sans">Instructor / Professor</label>
                  <select
                    value={facultySlotForm.facultyId}
                    onChange={(e) => setFacultySlotForm({ ...facultySlotForm, facultyId: e.target.value })}
                    className="w-full bg-[#111b1b] border border-[#233535] rounded-lg px-3 py-2 text-[#f4f0ea] text-xs font-serif"
                  >
                    {facultyMembers.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name} ({f.email})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[#9caaa5] mb-1 font-sans">Course Assigned</label>
                  <select
                    value={facultySlotForm.courseId}
                    onChange={(e) => setFacultySlotForm({ ...facultySlotForm, courseId: e.target.value })}
                    className="w-full bg-[#111b1b] border border-[#233535] rounded-lg px-3 py-2 text-[#f4f0ea] text-xs font-mono"
                  >
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.id} — {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[#9caaa5] mb-1 font-sans">Classroom (Venue Centroid)</label>
                  <select
                    value={facultySlotForm.venueId}
                    onChange={(e) => setFacultySlotForm({ ...facultySlotForm, venueId: e.target.value })}
                    className="w-full bg-[#111b1b] border border-[#233535] rounded-lg px-3 py-2 text-[#f4f0ea] text-xs font-mono"
                  >
                    {venues.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name} ({v.building})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[#9caaa5] mb-1 font-sans">Day of Week</label>
                  <select
                    value={facultySlotForm.dayOfWeek}
                    onChange={(e) => setFacultySlotForm({ ...facultySlotForm, dayOfWeek: e.target.value as any })}
                    className="w-full bg-[#111b1b] border border-[#233535] rounded-lg px-3 py-2 text-[#f4f0ea] text-xs font-mono"
                  >
                    {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[#9caaa5] mb-1 font-mono">Start Time</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 11:00 AM"
                    value={facultySlotForm.startTime}
                    onChange={(e) => setFacultySlotForm({ ...facultySlotForm, startTime: e.target.value })}
                    className="w-full bg-[#111b1b] border border-[#233535] rounded-lg px-3 py-2 text-[#f4f0ea] text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[#9caaa5] mb-1 font-mono">End Time</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 12:30 PM"
                    value={facultySlotForm.endTime}
                    onChange={(e) => setFacultySlotForm({ ...facultySlotForm, endTime: e.target.value })}
                    className="w-full bg-[#111b1b] border border-[#233535] rounded-lg px-3 py-2 text-[#f4f0ea] text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[#9caaa5] mb-1 font-sans">Cohort / Semester</label>
                  <input
                    type="number"
                    required
                    value={facultySlotForm.semester}
                    onChange={(e) => setFacultySlotForm({ ...facultySlotForm, semester: parseInt(e.target.value) })}
                    className="w-full bg-[#111b1b] border border-[#233535] rounded-lg px-3 py-2 text-[#f4f0ea] text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[#9caaa5] mb-1 font-sans">Notes / Instructions</label>
                  <input
                    type="text"
                    placeholder="e.g. Theory & Lab Session"
                    value={facultySlotForm.notes}
                    onChange={(e) => setFacultySlotForm({ ...facultySlotForm, notes: e.target.value })}
                    className="w-full bg-[#111b1b] border border-[#233535] rounded-lg px-3 py-2 text-[#f4f0ea] text-xs font-sans"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddingFacultySlot(false)}
                  className="px-4 py-1.5 rounded-full text-[#788984] hover:text-[#f4f0ea] text-xs font-mono"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-1.5 rounded-full bg-[#df6448] hover:bg-[#ce553a] text-white text-xs font-medium shadow-md shadow-[#df6448]/20"
                >
                  Confirm Assignment Live
                </button>
              </div>
            </form>
          )}

          {/* Faculty Teaching Data Table: Demo data + Updated data together */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#1e2e2e] text-[#788984] uppercase text-[10px] font-mono tracking-wider">
                  <th className="py-2.5 px-3">Instructor</th>
                  <th className="py-2.5 px-3">Course Allocated</th>
                  <th className="py-2.5 px-3">Day & Time Slot</th>
                  <th className="py-2.5 px-3">Classroom Venue</th>
                  <th className="py-2.5 px-3">Semester</th>
                  <th className="py-2.5 px-3">Origin / Status</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1e2e2e]">
                {timetableData.facultySlots.map((slot) => (
                  <tr key={slot.id} className="hover:bg-[#142020] transition">
                    <td className="py-3 px-3">
                      <div className="font-serif font-bold text-[#f4f0ea]">{slot.facultyName}</div>
                      <div className="text-[10px] text-[#788984] font-mono">{slot.facultyId}</div>
                    </td>
                    <td className="py-3 px-3">
                      <span className="font-mono font-bold text-[#df6448]">{slot.courseId}</span>
                      <span className="text-[11px] text-[#9caaa5] block font-serif">{slot.courseName}</span>
                    </td>
                    <td className="py-3 px-3 font-mono">
                      <span className="text-[#f4f0ea] font-semibold block">{slot.dayOfWeek}</span>
                      <span className="text-[#d99b43] text-[11px]">
                        {slot.startTime} – {slot.endTime}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span className="text-[#dcd7cb] font-serif font-medium">{slot.venueName}</span>
                      <span className="text-[10px] text-[#788984] block font-mono">
                        {slot.venueBuilding || 'Main Hall'}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono text-[#8fa7a1]">
                      Sem {slot.semester} (Sec {slot.section})
                    </td>
                    <td className="py-3 px-3">
                      {slot.isDemo ? (
                        <span className="px-2 py-0.5 rounded-full text-[9px] font-mono uppercase bg-[#131e1e] text-[#788984] border border-[#1e2e2e]">
                          Demo Pre-Seeded
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[9px] font-mono uppercase bg-[#48b88d]/15 text-[#48b88d] border border-[#48b88d]/30 font-bold">
                          Live Updated
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        onClick={() => handleDeleteSlot(slot.id)}
                        className="p-1.5 text-[#788984] hover:text-[#df6448] hover:bg-[#162323] rounded-full transition"
                        title="Delete teaching slot"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PANEL 3: ROLES & USER ACCOUNTS MANAGEMENT (Add new roles, add users, edit roles) */}
      {activeTab === 'roles-users' && (
        <div className="bg-[#111b1b] border border-[#1e2e2e] rounded-2xl p-6 shadow-xl no-print space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#1e2e2e]">
            <div>
              <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#df6448] flex items-center">
                <Users className="w-3.5 h-3.5 mr-1" />
                Role-Based Authorization & Identity Directory
              </span>
              <h3 className="text-xl font-serif font-bold text-[#f4f0ea] mt-0.5">
                Role Management & User Accounts
              </h3>
              <p className="text-xs text-[#8a9b96] mt-0.5 font-sans">
                Administrators can create new accounts, assign custom institutional roles, and update credentials.
              </p>
            </div>

            <button
              onClick={() => setIsAddingUser(!isAddingUser)}
              className="flex items-center space-x-1.5 px-4 py-2 rounded-full bg-[#df6448] hover:bg-[#ce553a] text-white text-xs font-medium transition shadow-md shadow-[#df6448]/20"
            >
              <UserPlus className="w-4 h-4" />
              <span>{isAddingUser ? 'Close Form' : 'Add New User & Assign Role'}</span>
            </button>
          </div>

          {/* Create User & Role Form */}
          {isAddingUser && (
            <form onSubmit={handleCreateUser} className="p-5 rounded-xl bg-[#0b1212] border border-[#1e2e2e] space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-mono font-bold text-[#df6448] uppercase tracking-wider">
                  Create Institutional Account with Assigned Role
                </h4>
                <span className="text-[10px] font-mono text-[#48b88d]">Instant Live Activation</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div>
                  <label className="block text-[#9caaa5] mb-1 font-sans">Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Dr. Ananya Sen"
                    value={newUserForm.name}
                    onChange={(e) => setNewUserForm({ ...newUserForm, name: e.target.value })}
                    className="w-full bg-[#111b1b] border border-[#233535] rounded-lg px-3 py-2 text-[#f4f0ea] text-xs font-serif"
                  />
                </div>

                <div>
                  <label className="block text-[#9caaa5] mb-1 font-sans">Institutional Email *</label>
                  <input
                    type="email"
                    required
                    placeholder="e.g. ananya@college.edu"
                    value={newUserForm.email}
                    onChange={(e) => setNewUserForm({ ...newUserForm, email: e.target.value })}
                    className="w-full bg-[#111b1b] border border-[#233535] rounded-lg px-3 py-2 text-[#f4f0ea] text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[#9caaa5] mb-1 font-sans">Account Password *</label>
                  <input
                    type="password"
                    required
                    placeholder="Default: password123"
                    value={newUserForm.password}
                    onChange={(e) => setNewUserForm({ ...newUserForm, password: e.target.value })}
                    className="w-full bg-[#111b1b] border border-[#233535] rounded-lg px-3 py-2 text-[#f4f0ea] text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[#9caaa5] mb-1 font-sans">Assign Role *</label>
                  <select
                    value={newUserForm.role}
                    onChange={(e) => setNewUserForm({ ...newUserForm, role: e.target.value })}
                    className="w-full bg-[#111b1b] border border-[#233535] rounded-lg px-3 py-2 text-[#f4f0ea] text-xs font-mono font-bold"
                  >
                    <option value="FACULTY">FACULTY (Professor / Instructor)</option>
                    <option value="STUDENT">STUDENT (Undergraduate / Postgrad)</option>
                    <option value="WARDEN">WARDEN (Hostel Curfew & Roll-Call)</option>
                    <option value="ADMIN">ADMIN (Dean / Master Administrator)</option>
                    <option value="PROCTOR">PROCTOR (Disciplinary & Security Board)</option>
                    <option value="DEAN">DEAN (Academic Executive Council)</option>
                    <option value="LAB_INSTRUCTOR">LAB_INSTRUCTOR (Technical Fellow)</option>
                    <option value="CUSTOM">+ Define Custom Institutional Role</option>
                  </select>
                </div>

                {newUserForm.role === 'CUSTOM' && (
                  <div className="lg:col-span-2">
                    <label className="block text-[#df6448] mb-1 font-mono">Custom Role Title *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. CHIEF_PROCTOR, AUDITOR, LECTURER"
                      value={newUserForm.customRole}
                      onChange={(e) => setNewUserForm({ ...newUserForm, customRole: e.target.value })}
                      className="w-full bg-[#111b1b] border border-[#df6448]/60 rounded-lg px-3 py-2 text-[#f4f0ea] text-xs font-mono uppercase"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-[#9caaa5] mb-1 font-sans">Department / Office</label>
                  <input
                    type="text"
                    placeholder="e.g. Dept of Physics"
                    value={newUserForm.department}
                    onChange={(e) => setNewUserForm({ ...newUserForm, department: e.target.value })}
                    className="w-full bg-[#111b1b] border border-[#233535] rounded-lg px-3 py-2 text-[#f4f0ea] text-xs font-sans"
                  />
                </div>

                {newUserForm.role === 'STUDENT' && (
                  <>
                    <div>
                      <label className="block text-[#9caaa5] mb-1 font-mono">Roll Number</label>
                      <input
                        type="text"
                        placeholder="e.g. CS24B201"
                        value={newUserForm.rollNumber}
                        onChange={(e) => setNewUserForm({ ...newUserForm, rollNumber: e.target.value })}
                        className="w-full bg-[#111b1b] border border-[#233535] rounded-lg px-3 py-2 text-[#f4f0ea] text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[#9caaa5] mb-1 font-sans">Semester</label>
                      <input
                        type="number"
                        value={newUserForm.semester}
                        onChange={(e) => setNewUserForm({ ...newUserForm, semester: parseInt(e.target.value) })}
                        className="w-full bg-[#111b1b] border border-[#233535] rounded-lg px-3 py-2 text-[#f4f0ea] text-xs font-mono"
                      />
                    </div>
                  </>
                )}
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddingUser(false)}
                  className="px-4 py-1.5 rounded-full text-[#788984] hover:text-[#f4f0ea] text-xs font-mono"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-1.5 rounded-full bg-[#df6448] hover:bg-[#ce553a] text-white text-xs font-medium shadow-md shadow-[#df6448]/20"
                >
                  Create & Activate Account
                </button>
              </div>
            </form>
          )}

          {/* Users Table with Live Role Editor */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#1e2e2e] text-[#788984] uppercase text-[10px] font-mono tracking-wider">
                  <th className="py-2.5 px-3">Name</th>
                  <th className="py-2.5 px-3">Institutional Email</th>
                  <th className="py-2.5 px-3">Current Role</th>
                  <th className="py-2.5 px-3">Department / Hostel</th>
                  <th className="py-2.5 px-3">Account Origin</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1e2e2e]">
                {usersList.map((u) => {
                  const isEditing = editingUserRole?.id === u.id;

                  return (
                    <tr key={u.id} className="hover:bg-[#142020] transition">
                      <td className="py-3 px-3">
                        <span className="font-serif font-bold text-[#f4f0ea] block text-sm">{u.name}</span>
                        {u.rollNumber && (
                          <span className="text-[10px] text-[#788984] font-mono">Roll: {u.rollNumber}</span>
                        )}
                      </td>
                      <td className="py-3 px-3 font-mono text-[#9caaa5]">{u.email}</td>
                      <td className="py-3 px-3">
                        {isEditing ? (
                          <div className="flex items-center space-x-1.5">
                            <input
                              type="text"
                              value={editingUserRole.role}
                              onChange={(e) => setEditingUserRole({ ...editingUserRole, role: e.target.value.toUpperCase() })}
                              className="bg-[#0b1212] border border-[#df6448] px-2 py-1 rounded text-xs font-mono uppercase text-[#f4f0ea] w-32"
                            />
                            <button
                              onClick={() => handleUpdateRole(u.id, editingUserRole.role)}
                              className="p-1 rounded bg-[#48b88d] text-white hover:bg-[#3ea07a]"
                              title="Save role"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setEditingUserRole(null)}
                              className="p-1 rounded bg-[#1f2d2d] text-[#788984] hover:text-white"
                              title="Cancel"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center space-x-2">
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase bg-[#0b1212] text-[#f4f0ea] border border-[#233535]">
                              {u.role}
                            </span>
                            <button
                              onClick={() => setEditingUserRole({ id: u.id, role: u.role })}
                              className="text-[10px] text-[#788984] hover:text-[#df6448] flex items-center font-mono"
                              title="Edit role"
                            >
                              <Edit2 className="w-3 h-3 mr-0.5" />
                              Edit
                            </button>
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-[#dcd7cb] font-sans">
                        {u.department || u.hostelBlock || 'Institutional Administration'}
                      </td>
                      <td className="py-3 px-3">
                        {u.isDemo !== false ? (
                          <span className="px-2 py-0.5 rounded-full text-[9px] font-mono uppercase bg-[#131e1e] text-[#788984] border border-[#1e2e2e]">
                            Demo Pre-Seeded
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[9px] font-mono uppercase bg-[#48b88d]/15 text-[#48b88d] border border-[#48b88d]/30 font-bold">
                            Live Updated
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right">
                        {u.id !== user?.id && (
                          <button
                            onClick={() => handleDeleteUser(u.id)}
                            className="p-1.5 text-[#788984] hover:text-[#df6448] hover:bg-[#162323] rounded-full transition"
                            title="Remove account"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PANEL 4: CLASSROOM GEOFENCING VENUES */}
      {activeTab === 'venues' && (
        <div className="bg-[#111b1b] border border-[#1e2e2e] rounded-2xl p-6 shadow-xl no-print">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#1e2e2e]">
            <div>
              <h3 className="text-xl font-serif font-bold text-[#f4f0ea]">Classroom & Event Hall Venues</h3>
              <p className="text-xs text-[#8a9b96] mt-0.5 font-sans">
                Approved venue centroids and maximum scanning distance thresholds (default: 50m).
              </p>
            </div>

            <button
              onClick={() => setIsAddingVenue(!isAddingVenue)}
              className="flex items-center space-x-1.5 px-4 py-2 rounded-full bg-[#df6448] hover:bg-[#ce553a] text-white text-xs font-medium transition shadow-md shadow-[#df6448]/20"
            >
              <Plus className="w-4 h-4" />
              <span>{isAddingVenue ? 'Close Form' : 'Register New Venue'}</span>
            </button>
          </div>

          {/* Add Venue Form Drawer */}
          {isAddingVenue && (
            <form onSubmit={handleCreateVenue} className="mt-4 p-5 rounded-xl bg-[#0b1212] border border-[#1e2e2e] space-y-4">
              <h4 className="text-[10px] font-mono font-bold text-[#df6448] uppercase tracking-wider">
                Register New Classroom Geofence Centroid
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
                <div>
                  <label className="block text-[#9caaa5] mb-1 font-sans">Hall / Lab Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Physics Audi 201"
                    value={venueForm.name}
                    onChange={(e) => setVenueForm({ ...venueForm, name: e.target.value })}
                    className="w-full bg-[#111b1b] border border-[#233535] rounded-lg px-3 py-2 text-[#f4f0ea] text-xs font-serif"
                  />
                </div>
                <div>
                  <label className="block text-[#9caaa5] mb-1 font-sans">Building</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Science Block, 2nd Floor"
                    value={venueForm.building}
                    onChange={(e) => setVenueForm({ ...venueForm, building: e.target.value })}
                    className="w-full bg-[#111b1b] border border-[#233535] rounded-lg px-3 py-2 text-[#f4f0ea] text-xs font-sans"
                  />
                </div>
                <div>
                  <label className="block text-[#9caaa5] mb-1 font-mono">Latitude (° N)</label>
                  <input
                    type="number"
                    step="0.0001"
                    required
                    value={venueForm.latitude}
                    onChange={(e) => setVenueForm({ ...venueForm, latitude: parseFloat(e.target.value) })}
                    className="w-full bg-[#111b1b] border border-[#233535] rounded-lg px-3 py-2 text-[#f4f0ea] font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[#9caaa5] mb-1 font-mono">Longitude (° E)</label>
                  <input
                    type="number"
                    step="0.0001"
                    required
                    value={venueForm.longitude}
                    onChange={(e) => setVenueForm({ ...venueForm, longitude: parseFloat(e.target.value) })}
                    className="w-full bg-[#111b1b] border border-[#233535] rounded-lg px-3 py-2 text-[#f4f0ea] font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[#9caaa5] mb-1 font-mono">Radius (Meters)</label>
                  <input
                    type="number"
                    required
                    value={venueForm.radiusMeters}
                    onChange={(e) => setVenueForm({ ...venueForm, radiusMeters: parseInt(e.target.value) })}
                    className="w-full bg-[#111b1b] border border-[#233535] rounded-lg px-3 py-2 text-[#f4f0ea] font-mono text-xs"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddingVenue(false)}
                  className="px-4 py-1.5 rounded-full text-[#788984] hover:text-[#f4f0ea] text-xs font-mono"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-full bg-[#df6448] hover:bg-[#ce553a] text-white text-xs font-medium"
                >
                  Save Geofenced Venue
                </button>
              </div>
            </form>
          )}

          {/* Venues Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
            {venues.map((v) => (
              <div key={v.id} className="p-4 rounded-xl bg-[#0b1212] border border-[#1e2e2e] flex items-start justify-between">
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <span className="font-serif font-bold text-[#f4f0ea] text-sm">{v.name}</span>
                    <span className="px-2 py-0.5 rounded-full bg-[#48b88d]/10 text-[#48b88d] font-mono text-[10px] border border-[#48b88d]/20">
                      Geofence: {v.radiusMeters}m
                    </span>
                  </div>
                  <p className="text-xs text-[#9caaa5] font-sans">{v.building}</p>
                  <p className="text-[11px] font-mono text-[#788984] pt-1">
                    GPS Coordinates: {v.latitude.toFixed(4)}° N, {v.longitude.toFixed(4)}° E
                  </p>
                </div>

                <button
                  onClick={() => handleDeleteVenue(v.id)}
                  className="p-2 text-[#788984] hover:text-[#df6448] hover:bg-[#152222] rounded-full transition"
                  title="Delete Venue"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PANEL 5: FORMAL ATTENDANCE REPORTS & PRINTING */}
      {activeTab === 'reports' && (
        <div className="space-y-6">
          {/* Controls Bar */}
          <div className="bg-[#111b1b] border border-[#1e2e2e] rounded-2xl p-6 shadow-xl no-print">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <div>
                  <label className="block text-[#9caaa5] mb-1 font-sans">Filter Date</label>
                  <input
                    type="date"
                    value={reportDate}
                    onChange={(e) => setReportDate(e.target.value)}
                    className="bg-[#0b1212] border border-[#233535] text-[#f4f0ea] rounded-lg px-3 py-1.5 focus:outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[#9caaa5] mb-1 font-sans">Filter Course</label>
                  <select
                    value={reportCourse}
                    onChange={(e) => setReportCourse(e.target.value)}
                    className="bg-[#0b1212] border border-[#233535] text-[#f4f0ea] rounded-lg px-3 py-1.5 focus:outline-none font-mono"
                  >
                    <option value="">-- All Courses --</option>
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.id} — {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  onClick={handleFetchReport}
                  className="mt-5 px-4 py-2 rounded-full bg-[#df6448] hover:bg-[#ce553a] text-white font-medium flex items-center space-x-1.5 transition text-xs"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>Generate Report</span>
                </button>
              </div>

              <div className="flex items-center space-x-2 mt-2 sm:mt-0">
                <button
                  onClick={handleExportCSV}
                  className="flex items-center space-x-1.5 px-3.5 py-2 rounded-full bg-[#0b1212] hover:bg-[#182626] text-[#dcd7cb] border border-[#233535] text-xs font-mono transition"
                >
                  <Download className="w-3.5 h-3.5 text-[#48b88d]" />
                  <span>Export CSV</span>
                </button>

                <button
                  onClick={handlePrint}
                  className="flex items-center space-x-1.5 px-4 py-2 rounded-full bg-[#48b88d] hover:bg-[#3ea07a] text-white text-xs font-medium transition shadow-md shadow-[#48b88d]/20"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Formal Audit Report</span>
                </button>
              </div>
            </div>
          </div>

          {/* Formal University Audit Document (Optimized for Screen and Print) */}
          <div className="bg-[#111b1b] border border-[#1e2e2e] rounded-2xl p-8 shadow-2xl print-container">
            {/* Header */}
            <div className="border-b-2 border-[#233535] pb-5 mb-6 text-center">
              <span className="text-[10px] font-mono uppercase tracking-widest text-[#df6448] block mb-1">
                University Board of Academic Examiners
              </span>
              <h2 className="text-2xl font-serif font-bold text-[#f4f0ea] tracking-wide uppercase">
                Office of the Dean of Academic Affairs
              </h2>
              <h3 className="text-sm font-serif italic text-[#c2d1cd] mt-1">
                Official Academic Attendance Verification & Curfew Audit Log
              </h3>
              <p className="text-[11px] text-[#788984] font-mono mt-1">
                Generated from CampusSync Dynamic Anti-Proxy Verification System • {new Date().toLocaleString()}
              </p>
            </div>

            {/* Meta stats bar */}
            {reportData && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 rounded-xl bg-[#0b1212] border border-[#1e2e2e] mb-6 text-xs">
                <div>
                  <span className="text-[#788984] block text-[10px] uppercase font-mono">Audit Window</span>
                  <span className="font-bold text-[#f4f0ea] font-mono">
                    {reportData.filterDate === 'ALL_DATES' ? 'All Historical Dates' : reportData.filterDate}
                  </span>
                </div>
                <div>
                  <span className="text-[#788984] block text-[10px] uppercase font-mono">Course Scope</span>
                  <span className="font-serif font-bold text-[#f4f0ea]">
                    {reportData.filterCourse === 'ALL_COURSES' ? 'Institution Wide' : reportData.filterCourse}
                  </span>
                </div>
                <div>
                  <span className="text-[#788984] block text-[10px] uppercase font-mono">Total Scans Audited</span>
                  <span className="font-serif font-bold text-[#48b88d] text-base">{reportData.totalRecords} Records</span>
                </div>
                <div>
                  <span className="text-[#788984] block text-[10px] uppercase font-mono">Manual Exemptions</span>
                  <span className="font-serif font-bold text-[#df6448] text-base">{reportData.manualOverrideCount} cases</span>
                </div>
              </div>
            )}

            {/* Student Summary Table */}
            <div className="mb-6">
              <h4 className="text-xs font-mono font-bold text-[#8fa7a1] uppercase tracking-wider mb-2">
                Student Semester Attendance Eligibility Summary
              </h4>
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#1e2e2e] text-[#788984] uppercase text-[10px] font-mono">
                    <th className="py-2 px-2">Student</th>
                    <th className="py-2 px-2">Roll Number</th>
                    <th className="py-2 px-2">Lectures Held</th>
                    <th className="py-2 px-2">Present Count</th>
                    <th className="py-2 px-2">Attendance %</th>
                    <th className="py-2 px-2">Examination Eligibility</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1e2e2e]">
                  {reportData?.summaryByStudent?.map((std: any) => (
                    <tr key={std.id} className="hover:bg-[#142020]">
                      <td className="py-2.5 px-2 font-serif font-bold text-[#f4f0ea]">{std.name}</td>
                      <td className="py-2.5 px-2 font-mono text-[#788984]">{std.rollNumber || 'CS22B104'}</td>
                      <td className="py-2.5 px-2 text-[#dcd7cb] font-mono">{std.totalClasses}</td>
                      <td className="py-2.5 px-2 text-[#dcd7cb] font-mono">{std.presents}</td>
                      <td className="py-2.5 px-2 font-bold font-mono">
                        <span className={std.isBelow75 ? 'text-[#df6448]' : 'text-[#48b88d]'}>
                          {std.percentage}%
                        </span>
                      </td>
                      <td className="py-2.5 px-2">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                            std.isBelow75
                              ? 'bg-[#df6448]/20 text-[#df6448] border border-[#df6448]/30'
                              : 'bg-[#48b88d]/10 text-[#48b88d] border border-[#48b88d]/20'
                          }`}
                        >
                          {std.isBelow75 ? 'DEBARRED (< 75%)' : 'ELIGIBLE (>= 75%)'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Formal Signatures */}
            <div className="mt-12 pt-8 border-t border-[#1e2e2e] grid grid-cols-3 gap-6 text-center text-xs text-[#788984] font-serif">
              <div>
                <div className="h-10 border-b border-[#233535] mb-2" />
                <span className="font-semibold text-[#dcd7cb]">Course Instructor Signature</span>
              </div>
              <div>
                <div className="h-10 border-b border-[#233535] mb-2" />
                <span className="font-semibold text-[#dcd7cb]">Chief Hostel Warden</span>
              </div>
              <div>
                <div className="h-10 border-b border-[#233535] mb-2" />
                <span className="font-semibold text-[#dcd7cb]">Dean of Academic Affairs</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
