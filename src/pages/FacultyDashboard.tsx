import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { ActiveSessionResponse, Course, Venue, User, TimetableSlot } from '../types';
import { QRDisplay } from '../components/QRDisplay';
import { TimetableGrid } from '../components/TimetableGrid';
import {
  QrCode,
  Play,
  Users,
  CheckCircle,
  RefreshCw,
  Edit3,
  X,
  Calendar,
  FileText,
  Printer,
  Download,
  Search,
} from 'lucide-react';

export const FacultyDashboard: React.FC = () => {
  const { user } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [venues, setVenues] = useState<Venue[]>([]);
  const [students, setStudents] = useState<User[]>([]);
  const [timetableSlots, setTimetableSlots] = useState<TimetableSlot[]>([]);
  const [activeSession, setActiveSession] = useState<ActiveSessionResponse>({
    isActive: false,
    session: null,
  });

  const [activeTab, setActiveTab] = useState<'session' | 'timetable' | 'reports'>('session');

  const [selectedCourseId, setSelectedCourseId] = useState<string>('CS-501');
  const [selectedVenueId, setSelectedVenueId] = useState<string>('ven_1');
  const [isStarting, setIsStarting] = useState<boolean>(false);

  // Manual Fallback Modal state
  const [showManualModal, setShowManualModal] = useState<boolean>(false);
  const [manualStudentId, setManualStudentId] = useState<string>('');
  const [manualReason, setManualReason] = useState<string>('Device battery discharged during tutorial');
  const [manualSuccessMsg, setManualSuccessMsg] = useState<string | null>(null);
  const [isSubmittingManual, setIsSubmittingManual] = useState<boolean>(false);

  // Course attendance statistics breakdown
  const [courseStats, setCourseStats] = useState<any>(null);
  const [isLoadingStats, setIsLoadingStats] = useState<boolean>(false);

  // Preferred Date Report Printing state
  const [preferredDate, setPreferredDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [reportCourseId, setReportCourseId] = useState<string>('');
  const [reportData, setReportData] = useState<any>(null);
  const [isLoadingReport, setIsLoadingReport] = useState<boolean>(false);

  const loadData = async () => {
    try {
      const [crs, vns, usrs, sessionRes, ttSlots] = await Promise.all([
        api.getCourses(),
        api.getVenues(),
        api.getUsers(),
        api.getActiveSession(),
        api.getFacultyTimetable(user?.id),
      ]);

      setCourses(crs);
      setVenues(vns);
      setStudents(usrs.filter((u) => u.role === 'STUDENT'));
      setActiveSession(sessionRes);
      setTimetableSlots(ttSlots);

      if (crs.length > 0 && !selectedCourseId) {
        setSelectedCourseId(crs[0].id);
      }
      if (vns.length > 0 && !selectedVenueId) {
        setSelectedVenueId(vns[0].id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const loadCourseStats = async (courseId: string) => {
    setIsLoadingStats(true);
    try {
      const stats = await api.getCourseAttendance(courseId);
      setCourseStats(stats);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoadingStats(false);
    }
  };

  const loadFacultyReport = async () => {
    setIsLoadingReport(true);
    try {
      const rep = await api.getAttendanceReport({
        date: preferredDate || undefined,
        courseId: reportCourseId || undefined,
      });
      setReportData(rep);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoadingReport(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (selectedCourseId) {
      loadCourseStats(selectedCourseId);
    }
  }, [selectedCourseId]);

  useEffect(() => {
    if (activeTab === 'reports') {
      loadFacultyReport();
    }
  }, [activeTab, preferredDate, reportCourseId]);

  const handleStartSession = async (customCourseId?: string, customVenueId?: string) => {
    setIsStarting(true);
    try {
      const cId = customCourseId || selectedCourseId;
      const vId = customVenueId || selectedVenueId;
      const venue = venues.find((v) => v.id === vId);

      await api.startSession({
        courseId: cId,
        venueId: vId,
        latitude: venue?.latitude,
        longitude: venue?.longitude,
      });
      const updated = await api.getActiveSession();
      setActiveSession(updated);
      setSelectedCourseId(cId);
      setSelectedVenueId(vId);
      setActiveTab('session');
    } catch (err: any) {
      alert(err.message || 'Failed to start session');
    } finally {
      setIsStarting(false);
    }
  };

  const handleStopSession = async () => {
    try {
      await api.stopSession();
      setActiveSession({ isActive: false, session: null });
    } catch (err: any) {
      alert(err.message || 'Failed to stop session');
    }
  };

  const handleTakeAttendanceFromSlot = (slot: TimetableSlot) => {
    handleStartSession(slot.courseId, slot.venueId);
  };

  const handleManualOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualStudentId) return;

    setIsSubmittingManual(true);
    setManualSuccessMsg(null);
    try {
      const res = await api.manualOverride({
        studentId: manualStudentId,
        courseId: selectedCourseId,
        reason: manualReason,
      });

      setManualSuccessMsg(`Attendance override confirmed for ${res.attendance.studentName}`);
      loadCourseStats(selectedCourseId);
      setTimeout(() => {
        setShowManualModal(false);
        setManualSuccessMsg(null);
      }, 1800);
    } catch (err: any) {
      alert(err.message || 'Failed to mark manual override');
    } finally {
      setIsSubmittingManual(false);
    }
  };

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
    link.setAttribute('download', `Faculty_Attendance_Report_${preferredDate || 'all'}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner - Ashworth & Vane Editorial Styling */}
      <div className="bg-[#111b1b] border border-[#1e2e2e] rounded-2xl p-6 shadow-xl no-print">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 rounded-full bg-[#df6448]/10 text-[#df6448] font-mono text-[10px] font-bold uppercase tracking-wider">
                Faculty Academic Control
              </span>
              <span className="text-[#788984] text-xs font-mono">Instructor ID: {user?.id}</span>
            </div>
            <h1 className="text-2xl font-serif font-bold text-[#f4f0ea] tracking-tight mt-1">{user?.name}</h1>
            <p className="text-xs text-[#9caaa5] mt-1 font-sans">
              {user?.department} • 15s Dynamic Rotation Broadcaster & Class Timetable Manager
            </p>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={() => setShowManualModal(true)}
              className="flex items-center space-x-2 px-4 py-2 rounded-full bg-[#0b1212] hover:bg-[#182626] text-[#dcd7cb] border border-[#233535] text-xs font-medium transition"
            >
              <Edit3 className="w-3.5 h-3.5 text-[#df6448]" />
              <span>Manual Attendance Fallback</span>
            </button>
          </div>
        </div>

        {/* Tab Bar */}
        <div className="flex space-x-2 mt-6 border-t border-[#1e2e2e] pt-4">
          <button
            onClick={() => setActiveTab('session')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-full text-xs font-medium transition ${
              activeTab === 'session'
                ? 'bg-[#df6448] text-white shadow-md shadow-[#df6448]/20'
                : 'text-[#9caaa5] hover:text-[#f4f0ea] hover:bg-[#0b1212]'
            }`}
          >
            <QrCode className="w-4 h-4" />
            <span>Attendance Session & Roster</span>
          </button>

          <button
            onClick={() => setActiveTab('timetable')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-full text-xs font-medium transition ${
              activeTab === 'timetable'
                ? 'bg-[#df6448] text-white shadow-md shadow-[#df6448]/20'
                : 'text-[#9caaa5] hover:text-[#f4f0ea] hover:bg-[#0b1212]'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>Teaching Timetable</span>
            <span className="text-[10px] font-mono opacity-80">({timetableSlots.length})</span>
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
            <span>Print Attendance Report by Date</span>
          </button>
        </div>
      </div>

      {/* TAB 1: ATTENDANCE SESSION BROADCASTER & COURSE ROSTER */}
      {activeTab === 'session' && (
        <div className="space-y-6">
          {activeSession.isActive ? (
            <QRDisplay
              sessionData={activeSession}
              onSessionStop={handleStopSession}
              onRefresh={loadData}
            />
          ) : (
            <div className="bg-[#111b1b] border border-[#1e2e2e] rounded-2xl p-6 shadow-xl">
              <div className="max-w-2xl">
                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#df6448] flex items-center">
                  <QrCode className="w-3.5 h-3.5 mr-1" />
                  Dynamic QR Attendance Window
                </span>
                <h2 className="text-2xl font-serif font-bold text-[#f4f0ea] mt-1">
                  Broadcast Lecture Attendance Code
                </h2>
                <p className="text-xs text-[#9caaa5] mt-1 leading-relaxed font-sans">
                  When launched, the projection display will cycle a cryptographic QR code strictly every{' '}
                  <strong className="text-white font-mono">15 seconds</strong>. Scans are validated within the designated{' '}
                  <strong className="text-white font-mono">50m GPS geofence</strong>.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
                  {/* Select Course */}
                  <div>
                    <label className="block text-xs font-medium text-[#dcd7cb] mb-1.5 font-sans">
                      Lecture / Course
                    </label>
                    <select
                      value={selectedCourseId}
                      onChange={(e) => setSelectedCourseId(e.target.value)}
                      className="w-full bg-[#0b1212] border border-[#233535] rounded-xl px-3 py-2.5 text-xs text-[#f4f0ea] focus:outline-none focus:ring-1 focus:ring-[#df6448] font-mono"
                    >
                      {courses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.id} — {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Select Classroom */}
                  <div>
                    <label className="block text-xs font-medium text-[#dcd7cb] mb-1.5 font-sans">
                      Classroom (Geofence Perimeter)
                    </label>
                    <select
                      value={selectedVenueId}
                      onChange={(e) => setSelectedVenueId(e.target.value)}
                      className="w-full bg-[#0b1212] border border-[#233535] rounded-xl px-3 py-2.5 text-xs text-[#f4f0ea] focus:outline-none focus:ring-1 focus:ring-[#df6448] font-mono"
                    >
                      {venues.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.name} ({v.building}) — Radius {v.radiusMeters}m
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="mt-6 flex items-center space-x-3">
                  <button
                    onClick={() => handleStartSession()}
                    disabled={isStarting}
                    className="py-3 px-6 rounded-full bg-[#df6448] hover:bg-[#ce553a] disabled:opacity-50 text-white font-medium text-xs shadow-lg shadow-[#df6448]/20 transition flex items-center space-x-2"
                  >
                    {isStarting ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Play className="w-4 h-4 fill-current" />
                    )}
                    <span>Launch 15-Second Dynamic QR Stream</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Course Attendance List */}
          <div className="bg-[#111b1b] border border-[#1e2e2e] rounded-2xl p-6 shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#1e2e2e]">
              <div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#788984] flex items-center">
                  <Users className="w-3.5 h-3.5 mr-1 text-[#df6448]" />
                  Enrollment Roster & Compliance Overview
                </span>
                <h3 className="text-xl font-serif font-bold text-[#f4f0ea] mt-0.5">
                  Course {selectedCourseId} Attendance Ledger
                </h3>
              </div>

              <div className="flex items-center space-x-3">
                <select
                  value={selectedCourseId}
                  onChange={(e) => setSelectedCourseId(e.target.value)}
                  className="bg-[#0b1212] border border-[#233535] text-[#f4f0ea] text-xs font-mono rounded-lg px-3 py-1.5 focus:outline-none"
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.id}
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => loadCourseStats(selectedCourseId)}
                  className="text-xs text-[#df6448] hover:text-[#f6beb3] flex items-center font-mono"
                >
                  <RefreshCw className="w-3 h-3 mr-1" />
                  Refresh
                </button>
              </div>
            </div>

            {/* Student Roster Table */}
            <div className="mt-4 overflow-x-auto">
              {isLoadingStats ? (
                <div className="py-12 text-center text-[#788984] text-xs font-mono">
                  <RefreshCw className="w-6 h-6 animate-spin mx-auto text-[#df6448] mb-2" />
                  Loading student roster records...
                </div>
              ) : !courseStats ? (
                <div className="py-8 text-center text-[#788984] text-xs font-mono">No records available</div>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#1e2e2e] text-[#788984] uppercase text-[10px] font-mono tracking-wider">
                      <th className="py-2.5 px-3">Student Name</th>
                      <th className="py-2.5 px-3">Roll Number</th>
                      <th className="py-2.5 px-3">Email</th>
                      <th className="py-2.5 px-3">Lectures Attended</th>
                      <th className="py-2.5 px-3">Attendance %</th>
                      <th className="py-2.5 px-3">Eligibility Status</th>
                      <th className="py-2.5 px-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1e2e2e]">
                    {courseStats.studentBreakdown.map((row: any) => {
                      const isCrit = row.isBelowThreshold;
                      return (
                        <tr key={row.student.id} className="hover:bg-[#142020] transition">
                          <td className="py-3 px-3 font-serif font-bold text-[#f4f0ea]">{row.student.name}</td>
                          <td className="py-3 px-3 font-mono text-[#9caaa5]">{row.student.rollNumber || 'CS22B104'}</td>
                          <td className="py-3 px-3 text-[#788984] font-mono text-[11px]">{row.student.email}</td>
                          <td className="py-3 px-3 text-[#dcd7cb] font-mono">
                            {row.presents} / {row.total} sessions
                          </td>
                          <td className="py-3 px-3">
                            <span
                              className={`font-mono font-bold text-sm ${
                                isCrit ? 'text-[#df6448]' : 'text-[#48b88d]'
                              }`}
                            >
                              {row.percentage}%
                            </span>
                          </td>
                          <td className="py-3 px-3">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                                isCrit
                                  ? 'bg-[#df6448]/20 text-[#df6448] border border-[#df6448]/30'
                                  : 'bg-[#48b88d]/10 text-[#48b88d] border border-[#48b88d]/20'
                              }`}
                            >
                              {isCrit ? 'CRITICAL (< 75% ALERT)' : 'ELIGIBLE (>= 75%)'}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-right">
                            <button
                              onClick={() => {
                                setManualStudentId(row.student.id);
                                setShowManualModal(true);
                              }}
                              className="px-3 py-1 rounded-full bg-[#0b1212] hover:bg-[#182626] text-[#dcd7cb] text-[11px] font-mono border border-[#233535] transition"
                            >
                              Override
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: TEACHING TIMETABLE */}
      {activeTab === 'timetable' && (
        <TimetableGrid
          slots={timetableSlots}
          role="FACULTY"
          title="Teaching Schedule & Class Sessions"
          subtitle="View your allocated weekly lectures, designated classrooms, and take attendance with 1-click."
          onTakeAttendance={handleTakeAttendanceFromSlot}
        />
      )}

      {/* TAB 3: PRINT ATTENDANCE REPORT ACCORDING TO PREFERRED DATE */}
      {activeTab === 'reports' && (
        <div className="space-y-6">
          {/* Controls Bar */}
          <div className="bg-[#111b1b] border border-[#1e2e2e] rounded-2xl p-6 shadow-xl no-print">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <div>
                  <label className="block text-[#9caaa5] mb-1 font-sans">Preferred Date</label>
                  <input
                    type="date"
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    className="bg-[#0b1212] border border-[#233535] text-[#f4f0ea] rounded-lg px-3 py-1.5 focus:outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[#9caaa5] mb-1 font-sans">Select Course</label>
                  <select
                    value={reportCourseId}
                    onChange={(e) => setReportCourseId(e.target.value)}
                    className="bg-[#0b1212] border border-[#233535] text-[#f4f0ea] rounded-lg px-3 py-1.5 focus:outline-none font-mono"
                  >
                    <option value="">-- All My Courses --</option>
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.id} — {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  onClick={loadFacultyReport}
                  className="mt-5 px-4 py-2 rounded-full bg-[#df6448] hover:bg-[#ce553a] text-white font-medium flex items-center space-x-1.5 transition text-xs"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>Fetch Audit Log</span>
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
                  <span>Print Attendance Report</span>
                </button>
              </div>
            </div>
          </div>

          {/* Formal Printable Document */}
          <div className="bg-[#111b1b] border border-[#1e2e2e] rounded-2xl p-8 shadow-2xl print-container">
            {/* Header */}
            <div className="border-b-2 border-[#233535] pb-5 mb-6 text-center">
              <span className="text-[10px] font-mono uppercase tracking-widest text-[#df6448] block mb-1">
                Department of Computer Science & Engineering
              </span>
              <h2 className="text-2xl font-serif font-bold text-[#f4f0ea] tracking-wide uppercase">
                Faculty Course Attendance Report
              </h2>
              <h3 className="text-sm font-serif italic text-[#c2d1cd] mt-1">
                Audit Record for Date: {preferredDate || 'All Historical Dates'} • Instructor: {user?.name}
              </h3>
              <p className="text-[11px] text-[#788984] font-mono mt-1">
                Official CampusSync Cryptographic Log • Generated on {new Date().toLocaleString()}
              </p>
            </div>

            {/* Statistics */}
            {reportData && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 rounded-xl bg-[#0b1212] border border-[#1e2e2e] mb-6 text-xs">
                <div>
                  <span className="text-[#788984] block text-[10px] uppercase font-mono">Date Queried</span>
                  <span className="font-bold text-[#f4f0ea] font-mono">{preferredDate || 'All Dates'}</span>
                </div>
                <div>
                  <span className="text-[#788984] block text-[10px] uppercase font-mono">Course</span>
                  <span className="font-serif font-bold text-[#f4f0ea]">
                    {reportCourseId || 'All Enrolled Courses'}
                  </span>
                </div>
                <div>
                  <span className="text-[#788984] block text-[10px] uppercase font-mono">Attendance Marked</span>
                  <span className="font-serif font-bold text-[#48b88d] text-base">{reportData.totalRecords} Records</span>
                </div>
                <div>
                  <span className="text-[#788984] block text-[10px] uppercase font-mono">Manual Overrides</span>
                  <span className="font-serif font-bold text-[#df6448] text-base">{reportData.manualOverrideCount} cases</span>
                </div>
              </div>
            )}

            {/* Student Summary Table */}
            <div className="mb-6">
              <h4 className="text-xs font-mono font-bold text-[#8fa7a1] uppercase tracking-wider mb-2">
                Enrolled Student Roster Attendance Status
              </h4>
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#1e2e2e] text-[#788984] uppercase text-[10px] font-mono">
                    <th className="py-2 px-2">Student Name</th>
                    <th className="py-2 px-2">Roll Number</th>
                    <th className="py-2 px-2">Classes Held</th>
                    <th className="py-2 px-2">Classes Attended</th>
                    <th className="py-2 px-2">Attendance %</th>
                    <th className="py-2 px-2">Semester Eligibility</th>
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
                          {std.isBelow75 ? 'WARNING (< 75%)' : 'ELIGIBLE (>= 75%)'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Signature Area */}
            <div className="mt-12 pt-8 border-t border-[#1e2e2e] grid grid-cols-2 gap-8 text-center text-xs text-[#788984] font-serif">
              <div>
                <div className="h-10 border-b border-[#233535] mb-2" />
                <span className="font-semibold text-[#dcd7cb]">Course Instructor Signature ({user?.name})</span>
              </div>
              <div>
                <div className="h-10 border-b border-[#233535] mb-2" />
                <span className="font-semibold text-[#dcd7cb]">Head of Department Verification</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MANUAL ATTENDANCE OVERRIDE MODAL */}
      {showManualModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-[#0b1212]/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#111b1b] border border-[#1e2e2e] rounded-2xl max-w-lg w-full p-6 shadow-2xl relative">
            <button
              onClick={() => setShowManualModal(false)}
              className="absolute top-4 right-4 p-1.5 text-[#788984] hover:text-[#f4f0ea] rounded-lg hover:bg-[#182626]"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center space-x-2.5 mb-2">
              <div className="p-2 rounded-lg bg-[#df6448]/10 text-[#df6448] border border-[#df6448]/20">
                <Edit3 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-serif font-bold text-[#f4f0ea]">Manual Attendance Fallback</h3>
                <span className="text-[11px] font-mono text-[#788984]">Exception Handling Ledger</span>
              </div>
            </div>

            <p className="text-xs text-[#9caaa5] mt-2 leading-relaxed font-sans">
              Log an official override for verified hardware faults (camera defect, dead battery, or device freeze).
            </p>

            <form onSubmit={handleManualOverride} className="mt-5 space-y-4">
              {manualSuccessMsg && (
                <div className="p-3 rounded-xl bg-[#48b88d]/10 border border-[#48b88d]/30 text-[#48b88d] text-xs flex items-center space-x-2">
                  <CheckCircle className="w-4 h-4 text-[#48b88d] shrink-0" />
                  <span>{manualSuccessMsg}</span>
                </div>
              )}

              {/* Student Selector */}
              <div>
                <label className="block text-xs font-medium text-[#dcd7cb] mb-1.5 font-sans">
                  Select Student
                </label>
                <select
                  required
                  value={manualStudentId}
                  onChange={(e) => setManualStudentId(e.target.value)}
                  className="w-full bg-[#0b1212] border border-[#233535] rounded-xl px-3 py-2 text-xs text-[#f4f0ea] focus:outline-none focus:ring-1 focus:ring-[#df6448] font-mono"
                >
                  <option value="">-- Choose enrolled student --</option>
                  {students.map((std) => (
                    <option key={std.id} value={std.id}>
                      {std.name} ({std.rollNumber || 'CS22B104'}) — {std.email}
                    </option>
                  ))}
                </select>
              </div>

              {/* Course */}
              <div>
                <label className="block text-xs font-medium text-[#dcd7cb] mb-1.5 font-sans">Course</label>
                <input
                  type="text"
                  disabled
                  value={selectedCourseId}
                  className="w-full bg-[#0b1212] border border-[#1e2e2e] rounded-xl px-3 py-2 text-xs text-[#788984] font-mono"
                />
              </div>

              {/* Reason */}
              <div>
                <label className="block text-xs font-medium text-[#dcd7cb] mb-1.5 font-sans">
                  Exception Reason (Audit Record)
                </label>
                <select
                  value={manualReason}
                  onChange={(e) => setManualReason(e.target.value)}
                  className="w-full bg-[#0b1212] border border-[#233535] rounded-xl px-3 py-2 text-xs text-[#f4f0ea] focus:outline-none focus:ring-1 focus:ring-[#df6448]"
                >
                  <option value="Camera not working / lens damaged">Camera not working / lens damaged</option>
                  <option value="Device battery discharged during tutorial">
                    Device battery discharged during tutorial
                  </option>
                  <option value="Temporary GPS sensor calibration error">
                    Temporary GPS sensor calibration error
                  </option>
                  <option value="Official Departmental Representation / Leave">
                    Official Departmental Representation / Leave
                  </option>
                </select>
              </div>

              <div className="pt-2 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowManualModal(false)}
                  className="px-4 py-2 rounded-full text-xs font-medium text-[#8a9b96] hover:text-[#f4f0ea] hover:bg-[#182626]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingManual || !manualStudentId}
                  className="px-5 py-2 rounded-full bg-[#df6448] hover:bg-[#ce553a] disabled:opacity-50 text-white text-xs font-medium shadow-md shadow-[#df6448]/20 transition flex items-center space-x-2"
                >
                  {isSubmittingManual ? <span>Recording...</span> : <span>Confirm Manual Present</span>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
