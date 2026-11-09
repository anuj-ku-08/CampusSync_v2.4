import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { StudentAttendanceData, HostelLog, ActiveSessionResponse, AcademicAttendance, TimetableSlot } from '../types';
import { QRScanner } from '../components/QRScanner';
import { TimetableGrid } from '../components/TimetableGrid';
import {
  GraduationCap,
  Calendar,
  AlertTriangle,
  CheckCircle,
  Clock,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  RefreshCw,
  QrCode,
  FileText,
  UserCheck,
  AlertOctagon,
} from 'lucide-react';

export const StudentDashboard: React.FC = () => {
  const { user } = useAuth();
  const [data, setData] = useState<StudentAttendanceData | null>(null);
  const [hostelLogs, setHostelLogs] = useState<HostelLog[]>([]);
  const [timetableSlots, setTimetableSlots] = useState<TimetableSlot[]>([]);
  const [activeSession, setActiveSession] = useState<ActiveSessionResponse>({
    isActive: false,
    session: null,
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<'attendance' | 'timetable' | 'hostel' | 'history'>('attendance');

  const loadData = async () => {
    if (!user) return;
    try {
      const [attData, hstData, sessionRes, ttData] = await Promise.all([
        api.getStudentAttendance(user.id),
        api.getHostelHistory(user.id),
        api.getActiveSession(),
        api.getStudentTimetable(user.semester || 5),
      ]);
      setData(attData);
      setHostelLogs(hstData);
      setActiveSession(sessionRes);
      setTimetableSlots(ttData);
    } catch (err) {
      console.error('Failed to load student portal data', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(async () => {
      try {
        const sessionRes = await api.getActiveSession();
        setActiveSession(sessionRes);
      } catch (e) {
        // quiet
      }
    }, 3000);
    return () => clearInterval(interval);
  }, [user]);

  const handleAttendanceMarked = async (newRecord: AcademicAttendance) => {
    await loadData();
  };

  if (isLoading || !data) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center text-[#788984]">
        <RefreshCw className="w-8 h-8 animate-spin text-[#df6448] mr-2" />
        <span className="font-mono text-xs">Loading Student Docket...</span>
      </div>
    );
  }

  const lowAttendanceCourses = data.summaryByCourse.filter((c) => c.isBelowThreshold);

  return (
    <div className="space-y-6">
      {/* Student Profile Header Banner - Ashworth & Vane Editorial Styling */}
      <div className="bg-[#111b1b] border border-[#1e2e2e] rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center space-x-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-[#162927] to-[#1e3a37] border border-[#2c4b46] text-[#48b88d] font-serif font-bold text-2xl flex items-center justify-center shadow-lg">
              {user?.name.charAt(0)}
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-2xl font-serif font-bold text-[#f4f0ea] tracking-tight">{user?.name}</h1>
                <span className="px-2 py-0.5 rounded bg-[#0b1212] text-[#8fa7a1] font-mono text-xs border border-[#1e2e2e]">
                  {user?.rollNumber || 'CS22B104'}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#48b88d]/10 text-[#48b88d] border border-[#48b88d]/20 text-[11px] font-semibold">
                  Semester {user?.semester || 5}
                </span>
              </div>
              <p className="text-xs text-[#9caaa5] mt-1 font-sans">
                {user?.department} • {user?.hostelBlock} (Room {user?.roomNumber})
              </p>
            </div>
          </div>

          {/* Large Editorial Stat Card - Similar to Proof section of PDF */}
          <div className="flex items-center space-x-5 bg-[#0b1212] px-6 py-3.5 rounded-xl border border-[#1e2e2e]">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-widest text-[#788984]">
                Aggregate Attendance
              </div>
              <div className="flex items-baseline space-x-2 mt-0.5">
                <span
                  className={`text-3xl font-serif font-bold ${
                    data.overallPercentage < 75 ? 'text-[#df6448]' : 'text-[#48b88d]'
                  }`}
                >
                  {data.overallPercentage}%
                </span>
                <span className="text-[11px] text-[#788984] font-mono">/ 75% required</span>
              </div>
            </div>
            {data.overallPercentage < 75 ? (
              <div className="p-2.5 rounded-lg bg-[#df6448]/10 border border-[#df6448]/20 text-[#df6448]">
                <AlertOctagon className="w-5 h-5" />
              </div>
            ) : (
              <div className="p-2.5 rounded-lg bg-[#48b88d]/10 border border-[#48b88d]/20 text-[#48b88d]">
                <TrendingUp className="w-5 h-5" />
              </div>
            )}
          </div>
        </div>

        {/* Low Attendance Threshold Warning Banner */}
        {lowAttendanceCourses.length > 0 && (
          <div className="mt-5 p-4 rounded-xl bg-[#df6448]/10 border border-[#df6448]/30 text-xs flex items-start space-x-3">
            <AlertTriangle className="w-5 h-5 text-[#df6448] shrink-0 mt-0.5" />
            <div className="flex-1">
              <span className="font-serif font-bold text-[#f4f0ea] text-sm block">
                Academic Threshold Warning (Below 75% Eligibility Limit)
              </span>
              <p className="text-[#f6beb3] mt-1 leading-relaxed">
                Attendance has fallen below the 75% minimum semester requirement in{' '}
                <strong className="text-white font-mono">
                  {lowAttendanceCourses.map((c) => `${c.courseId} (${c.percentage}%)`).join(', ')}
                </strong>
                . Formal automated alerts have been logged and dispatched to your advisor.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Navigation Tabs - Terracotta Pill Accent from PDF */}
      <div className="flex space-x-2 border-b border-[#1e2e2e] pb-2">
        <button
          onClick={() => setActiveTab('attendance')}
          className={`flex items-center space-x-2 px-4 py-2 rounded-full text-xs font-medium transition ${
            activeTab === 'attendance'
              ? 'bg-[#df6448] text-white shadow-md shadow-[#df6448]/20'
              : 'text-[#9caaa5] hover:text-[#f4f0ea] hover:bg-[#111b1b]'
          }`}
        >
          <QrCode className="w-4 h-4" />
          <span>Anti-Proxy QR Portal & Daily Status</span>
        </button>

        <button
          onClick={() => setActiveTab('timetable')}
          className={`flex items-center space-x-2 px-4 py-2 rounded-full text-xs font-medium transition ${
            activeTab === 'timetable'
              ? 'bg-[#df6448] text-white shadow-md shadow-[#df6448]/20'
              : 'text-[#9caaa5] hover:text-[#f4f0ea] hover:bg-[#111b1b]'
          }`}
        >
          <Calendar className="w-4 h-4" />
          <span>My Class Timetable</span>
          <span className="text-[10px] font-mono opacity-80">({timetableSlots.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('hostel')}
          className={`flex items-center space-x-2 px-4 py-2 rounded-full text-xs font-medium transition ${
            activeTab === 'hostel'
              ? 'bg-[#df6448] text-white shadow-md shadow-[#df6448]/20'
              : 'text-[#9caaa5] hover:text-[#f4f0ea] hover:bg-[#111b1b]'
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>Hostel Curfew & Stay Logs</span>
          {hostelLogs.some((l) => l.status === 'ABSENT_VIOLATION') && (
            <span className="w-2 h-2 rounded-full bg-[#df6448] animate-pulse" />
          )}
        </button>

        <button
          onClick={() => setActiveTab('history')}
          className={`flex items-center space-x-2 px-4 py-2 rounded-full text-xs font-medium transition ${
            activeTab === 'history'
              ? 'bg-[#df6448] text-white shadow-md shadow-[#df6448]/20'
              : 'text-[#9caaa5] hover:text-[#f4f0ea] hover:bg-[#111b1b]'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Attendance Audit Ledger</span>
        </button>
      </div>

      {/* TAB 1: ACTIVE QR PORTAL & LIVE DAILY STATUS */}
      {activeTab === 'attendance' && (
        <div className="space-y-6">
          {/* Active QR Scanner Portal */}
          <QRScanner activeSession={activeSession} onAttendanceMarked={handleAttendanceMarked} />

          {/* Live Daily Attendance Status directly beneath active QR interface (Styled like PDF Brief Excerpt) */}
          <div className="bg-[#111b1b] border border-[#1e2e2e] rounded-2xl p-6 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-[#1e2e2e]">
              <div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#48b88d] flex items-center">
                  <UserCheck className="w-3.5 h-3.5 mr-1" />
                  Live Daily Docket Verification
                </span>
                <h3 className="text-xl font-serif font-bold text-[#f4f0ea] mt-0.5">
                  Today&apos;s Lecture Attendance Roll-Call (
                  {new Date().toLocaleDateString('en-US', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                  )
                </h3>
              </div>
              <button
                onClick={loadData}
                className="text-xs text-[#df6448] hover:text-[#f6beb3] flex items-center space-x-1 font-mono"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Refresh Docket</span>
              </button>
            </div>

            <div className="mt-4">
              {data.todayAttendance.length === 0 ? (
                <div className="p-8 text-center bg-[#0b1212] rounded-xl border border-[#1e2e2e]">
                  <QrCode className="w-8 h-8 text-[#364949] mx-auto mb-2" />
                  <p className="text-xs text-[#8a9b96] font-sans">
                    No lecture attendance logged yet today. Use the live camera viewfinder above to scan the
                    professor&apos;s dynamic 15-second code once projected.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[#1e2e2e]">
                  {data.todayAttendance.map((rec) => (
                    <div
                      key={rec.id}
                      className="py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="font-mono font-bold text-[#f4f0ea] text-sm">{rec.courseId}</span>
                          <span className="text-[#9caaa5]">— {rec.courseName}</span>
                          <span className="px-2 py-0.5 rounded-full bg-[#48b88d]/10 text-[#48b88d] border border-[#48b88d]/20 font-mono text-[10px] font-semibold flex items-center">
                            <CheckCircle className="w-3 h-3 mr-1" />
                            {rec.status}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#788984] mt-1 flex items-center space-x-3 font-mono">
                          <span>Recorded: {rec.time}</span>
                          <span>Method: {rec.verificationMethod}</span>
                          {rec.locationCoordinates && (
                            <span className="text-[#48b88d]">
                              Geofence Verified ({rec.locationCoordinates.distanceMeters}m from venue)
                            </span>
                          )}
                          {rec.overrideReason && (
                            <span className="text-[#d99b43]">Override: {rec.overrideReason}</span>
                          )}
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] font-mono text-[#48b88d] bg-[#48b88d]/10 px-2.5 py-1 rounded-full border border-[#48b88d]/20">
                          Docket Verified Present
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Course-wise Breakdown Cards with Large Tabular Figures */}
          <div className="bg-[#111b1b] border border-[#1e2e2e] rounded-2xl p-6 shadow-xl">
            <h3 className="text-xl font-serif font-bold text-[#f4f0ea] mb-4">Course Attendance Ledger</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {data.summaryByCourse.map((c) => {
                const isCrit = c.isBelowThreshold;
                return (
                  <div
                    key={c.courseId}
                    className={`p-4 rounded-xl border transition ${
                      isCrit
                        ? 'bg-[#df6448]/10 border-[#df6448]/30'
                        : 'bg-[#0b1212] border-[#1e2e2e]'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <span className="font-mono font-bold text-[#f4f0ea] text-sm">{c.courseId}</span>
                      <span
                        className={`text-xs font-serif font-bold px-2 py-0.5 rounded-full ${
                          isCrit
                            ? 'bg-[#df6448]/20 text-[#df6448] border border-[#df6448]/30'
                            : 'bg-[#48b88d]/10 text-[#48b88d] border border-[#48b88d]/20'
                        }`}
                      >
                        {c.percentage}%
                      </span>
                    </div>

                    <h4 className="text-xs text-[#9caaa5] mt-1 line-clamp-1 font-serif">{c.courseName}</h4>

                    {/* Progress Bar */}
                    <div className="w-full bg-[#1b2a2a] h-1.5 rounded-full overflow-hidden mt-3 mb-2">
                      <div
                        className={`h-full ${isCrit ? 'bg-[#df6448]' : 'bg-[#48b88d]'}`}
                        style={{ width: `${Math.min(c.percentage, 100)}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-[#788984] mt-2 pt-2 border-t border-[#1e2e2e] font-mono">
                      <span>Attended: {c.presentCount} / {c.totalHeld}</span>
                      <span className={isCrit ? 'text-[#df6448] font-semibold' : 'text-[#788984]'}>
                        {isCrit ? '< 75% Warning' : 'Eligible'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB: TIMETABLE & CLASS SCHEDULE */}
      {activeTab === 'timetable' && (
        <TimetableGrid
          slots={timetableSlots}
          role="STUDENT"
          title={`Semester ${user?.semester || 5} Lecture Timetable`}
          subtitle="Review assigned lectures, classroom centroids, and jump directly to take live lecture attendance."
          onJoinAttendance={() => {
            setActiveTab('attendance');
          }}
        />
      )}

      {/* TAB 2: HOSTEL CURFEW & NIGHTLY LOGS (10:00 PM) */}
      {activeTab === 'hostel' && (
        <div className="space-y-6">
          <div className="bg-[#111b1b] border border-[#1e2e2e] rounded-2xl p-6 shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#1e2e2e]">
              <div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#d99b43] flex items-center">
                  <Clock className="w-3.5 h-3.5 mr-1" />
                  Hostel Curfew Governance (10:00 P.M. Cutoff)
                </span>
                <h3 className="text-xl font-serif font-bold text-[#f4f0ea] mt-0.5">
                  Hostel Stay History & Curfew Logbook
                </h3>
              </div>
              <div className="text-xs bg-[#0b1212] px-3.5 py-1.5 rounded-full border border-[#1e2e2e] text-[#dcd7cb] font-mono">
                Assigned: <strong className="text-white">{user?.hostelBlock}</strong>
              </div>
            </div>

            {/* Curfew Rules Notice */}
            <div className="mt-4 p-4 rounded-xl bg-[#0b1212] border border-[#1e2e2e] text-xs text-[#9caaa5] space-y-2">
              <div className="font-serif font-semibold text-[#f4f0ea] flex items-center text-sm">
                <ShieldCheck className="w-4 h-4 text-[#d99b43] mr-1.5" />
                Residential Curfew Policy
              </div>
              <p className="text-[11px] leading-relaxed">
                Undergraduate residents must check in before <strong className="text-white font-mono">10:00 P.M. (22:00)</strong>.
                Unaccounted absences trigger automated curfew violation notices logged directly to the Chief Warden and
                Proctorial Board.
              </p>
            </div>

            {/* Hostel Logs Table */}
            <div className="mt-6 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#1e2e2e] text-[#788984] uppercase text-[10px] font-mono tracking-wider">
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3">Cutoff</th>
                    <th className="py-2.5 px-3">Entry Time</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Warden</th>
                    <th className="py-2.5 px-3">Remarks / Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1e2e2e]">
                  {hostelLogs.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-[#788984] font-mono">
                        No historical hostel curfew records found.
                      </td>
                    </tr>
                  ) : (
                    hostelLogs.map((log) => {
                      const isViolation = log.status === 'ABSENT_VIOLATION';
                      const isLate = log.status === 'LATE';

                      return (
                        <tr key={log.id} className="hover:bg-[#142020] transition">
                          <td className="py-3 px-3 font-mono font-medium text-[#f4f0ea]">{log.date}</td>
                          <td className="py-3 px-3 text-[#788984] font-mono">{log.curfewTime} (10:00 PM)</td>
                          <td className="py-3 px-3 text-[#dcd7cb] font-mono">{log.entryTime || '—'}</td>
                          <td className="py-3 px-3">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                                isViolation
                                  ? 'bg-[#df6448]/20 text-[#df6448] border border-[#df6448]/30'
                                  : isLate
                                  ? 'bg-[#d99b43]/20 text-[#d99b43] border border-[#d99b43]/30'
                                  : 'bg-[#48b88d]/10 text-[#48b88d] border border-[#48b88d]/20'
                              }`}
                            >
                              {log.status === 'INSIDE'
                                ? 'INSIDE (COMPLIANT)'
                                : log.status === 'LATE'
                                ? 'LATE ENTRY'
                                : 'CURFEW BREACH'}
                            </span>
                          </td>
                          <td className="py-3 px-3 font-serif text-[#dcd7cb]">{log.wardenName}</td>
                          <td className="py-3 px-3 text-[#9caaa5] max-w-xs truncate font-sans">
                            {log.remarks || 'Standard nightly roll-call check.'}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: ATTENDANCE AUDIT LEDGER */}
      {activeTab === 'history' && (
        <div className="bg-[#111b1b] border border-[#1e2e2e] rounded-2xl p-6 shadow-xl">
          <div className="flex items-center justify-between pb-4 border-b border-[#1e2e2e] mb-4">
            <div>
              <h3 className="text-xl font-serif font-bold text-[#f4f0ea]">Academic Attendance Audit Ledger</h3>
              <p className="text-xs text-[#8a9b96]">
                Cryptographic audit trail of dynamic QR scans, GPS coordinates, and faculty manual exceptions.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#1e2e2e] text-[#788984] uppercase text-[10px] font-mono tracking-wider">
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3">Time</th>
                  <th className="py-2.5 px-3">Course</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Verification Method</th>
                  <th className="py-2.5 px-3">Geofence / Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1e2e2e]">
                {data.history.map((record) => (
                  <tr key={record.id} className="hover:bg-[#142020] transition">
                    <td className="py-3 px-3 font-mono text-[#f4f0ea]">{record.date}</td>
                    <td className="py-3 px-3 font-mono text-[#788984]">{record.time}</td>
                    <td className="py-3 px-3 font-mono font-semibold text-[#dcd7cb]">{record.courseId}</td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                          record.status === 'PRESENT'
                            ? 'bg-[#48b88d]/10 text-[#48b88d] border border-[#48b88d]/20'
                            : record.status === 'MANUAL_OVERRIDE'
                            ? 'bg-[#df6448]/10 text-[#df6448] border border-[#df6448]/20'
                            : 'bg-[#df6448]/20 text-[#df6448] border border-[#df6448]/30'
                        }`}
                      >
                        {record.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-[#9caaa5] font-sans">
                      {record.verificationMethod === 'QR_SCAN' ? 'Dynamic QR (15s)' : 'Manual Override'}
                    </td>
                    <td className="py-3 px-3 text-[#788984]">
                      {record.locationCoordinates ? (
                        <span className="font-mono text-[#48b88d]">
                          {record.locationCoordinates.distanceMeters}m from venue
                        </span>
                      ) : record.overrideReason ? (
                        <span className="text-[#d99b43] font-sans">{record.overrideReason}</span>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
