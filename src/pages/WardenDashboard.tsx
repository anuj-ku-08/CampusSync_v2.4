import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { HostelLog } from '../types';
import {
  Clock,
  CheckCircle,
  RefreshCw,
} from 'lucide-react';

export const WardenDashboard: React.FC = () => {
  const { user } = useAuth();
  const [dailyData, setDailyData] = useState<{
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
  } | null>(null);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const loadData = async () => {
    try {
      const res = await api.getHostelDailySheet();
      setDailyData(res);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleUpdateStatus = async (
    studentId: string,
    status: 'INSIDE' | 'LATE' | 'ABSENT_VIOLATION',
    remarks?: string
  ) => {
    setSubmittingId(studentId);
    setActionSuccess(null);
    try {
      const res = await api.submitHostelRollCall({
        studentId,
        status,
        remarks:
          remarks ||
          (status === 'INSIDE'
            ? 'Checked into room before 22:00 curfew cutoff.'
            : status === 'LATE'
            ? 'Reported past 22:00 cutoff. Late entry recorded.'
            : 'Unreported absence at 10:00 PM roll-call. Immediate curfew violation logged.'),
      });

      setActionSuccess(`Logged: ${res.log.studentName} marked ${status}`);
      await loadData();
    } catch (err: any) {
      alert(err.message || 'Failed to update curfew record');
    } finally {
      setSubmittingId(null);
    }
  };

  if (isLoading || !dailyData) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center text-[#788984]">
        <RefreshCw className="w-8 h-8 animate-spin text-[#d99b43] mr-2" />
        <span className="font-mono text-xs">Loading Nightly Roll-Call Sheet...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-[#111b1b] border border-[#1e2e2e] rounded-2xl p-6 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 rounded-full bg-[#d99b43]/10 text-[#d99b43] font-mono text-[10px] font-bold uppercase tracking-wider flex items-center">
                <Clock className="w-3.5 h-3.5 mr-1" />
                Hostel Warden Command
              </span>
              <span className="text-[#788984] text-xs font-mono">Curfew Cutoff: 10:00 P.M. (22:00)</span>
            </div>
            <h1 className="text-2xl font-serif font-bold text-[#f4f0ea] tracking-tight mt-1">{user?.name}</h1>
            <p className="text-xs text-[#9caaa5] mt-1 font-sans">
              Hostel Block: <strong className="text-slate-200">{user?.hostelBlock || 'Ramanujan Hostel Block B'}</strong>
            </p>
          </div>

          <button
            onClick={loadData}
            className="flex items-center space-x-2 px-4 py-2 rounded-full bg-[#0b1212] hover:bg-[#182626] text-[#dcd7cb] text-xs font-mono border border-[#233535] transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh Sheet</span>
          </button>
        </div>

        {/* Stats Row - Large Editorial Numerals from PDF Proof block */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mt-6">
          <div className="p-4 rounded-xl bg-[#0b1212] border border-[#1e2e2e]">
            <span className="text-[10px] font-mono uppercase tracking-wider text-[#788984] block">Residents</span>
            <span className="text-2xl font-serif font-bold text-[#f4f0ea]">{dailyData.stats.totalResidents}</span>
          </div>

          <div className="p-4 rounded-xl bg-[#0b1212] border border-[#1e2e2e]">
            <span className="text-[10px] font-mono uppercase tracking-wider text-[#48b88d] block">Inside (Compliant)</span>
            <span className="text-2xl font-serif font-bold text-[#48b88d]">{dailyData.stats.insideCount}</span>
          </div>

          <div className="p-4 rounded-xl bg-[#0b1212] border border-[#1e2e2e]">
            <span className="text-[10px] font-mono uppercase tracking-wider text-[#d99b43] block">Late (Past 10 PM)</span>
            <span className="text-2xl font-serif font-bold text-[#d99b43]">{dailyData.stats.lateCount}</span>
          </div>

          <div className="p-4 rounded-xl bg-[#0b1212] border border-[#1e2e2e]">
            <span className="text-[10px] font-mono uppercase tracking-wider text-[#df6448] block">Curfew Violations</span>
            <span className="text-2xl font-serif font-bold text-[#df6448]">{dailyData.stats.violationCount}</span>
          </div>

          <div className="p-4 rounded-xl bg-[#0b1212] border border-[#1e2e2e]">
            <span className="text-[10px] font-mono uppercase tracking-wider text-[#788984] block">Pending Check</span>
            <span className="text-2xl font-serif font-bold text-[#f4f0ea]">{dailyData.stats.pendingCount}</span>
          </div>
        </div>

        {actionSuccess && (
          <div className="mt-4 p-3 rounded-xl bg-[#48b88d]/10 border border-[#48b88d]/30 text-[#48b88d] text-xs flex items-center space-x-2">
            <CheckCircle className="w-4 h-4 text-[#48b88d] shrink-0" />
            <span>{actionSuccess}</span>
          </div>
        )}
      </div>

      {/* Nightly Roll-Call Sheet Table */}
      <div className="bg-[#111b1b] border border-[#1e2e2e] rounded-2xl p-6 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#1e2e2e]">
          <div>
            <h3 className="text-xl font-serif font-bold text-[#f4f0ea]">
              Nightly Curfew Roll-Call Sheet ({dailyData.date})
            </h3>
            <p className="text-xs text-[#8a9b96] mt-0.5 font-sans">
              Cutoff: 10:00 P.M. Log compliance for each student resident.
            </p>
          </div>

          <span className="text-xs px-3 py-1 rounded-full bg-[#d99b43]/10 text-[#d99b43] border border-[#d99b43]/20 font-mono">
            Mandatory Cutoff: 22:00 HRS
          </span>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#1e2e2e] text-[#788984] uppercase text-[10px] font-mono tracking-wider">
                <th className="py-2.5 px-3">Student Name</th>
                <th className="py-2.5 px-3">Room / Hostel</th>
                <th className="py-2.5 px-3">Roll Number</th>
                <th className="py-2.5 px-3">Current Status</th>
                <th className="py-2.5 px-3">Entry Time / Remarks</th>
                <th className="py-2.5 px-3 text-right">Quick Roll-Call Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1e2e2e]">
              {dailyData.rollCallList.map(({ student, log, status }) => {
                const isViolation = status === 'ABSENT_VIOLATION';
                const isLate = status === 'LATE';
                const isInside = status === 'INSIDE';
                const isCurrentSubmitting = submittingId === student.id;

                return (
                  <tr key={student.id} className="hover:bg-[#142020] transition">
                    <td className="py-3 px-3">
                      <div className="font-serif font-bold text-[#f4f0ea]">{student.name}</div>
                    </td>
                    <td className="py-3 px-3">
                      <span className="font-medium text-[#dcd7cb]">Room {student.roomNumber || 'B-304'}</span>
                      <div className="text-[10px] text-[#788984] font-mono">{student.hostelBlock}</div>
                    </td>
                    <td className="py-3 px-3 font-mono text-[#788984]">{student.rollNumber || 'CS22B104'}</td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                          isInside
                            ? 'bg-[#48b88d]/10 text-[#48b88d] border border-[#48b88d]/20'
                            : isLate
                            ? 'bg-[#d99b43]/15 text-[#d99b43] border border-[#d99b43]/30'
                            : isViolation
                            ? 'bg-[#df6448]/20 text-[#df6448] border border-[#df6448]/30'
                            : 'bg-[#0b1212] text-[#788984] border border-[#1e2e2e]'
                        }`}
                      >
                        {isInside
                          ? 'INSIDE'
                          : isLate
                          ? 'LATE ENTRY'
                          : isViolation
                          ? 'ABSENT VIOLATION'
                          : 'PENDING CHECK'}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-[#9caaa5] max-w-xs">
                      {log ? (
                        <div>
                          {log.entryTime && (
                            <span className="font-mono text-[#f4f0ea] text-[11px] block">
                              In at: {log.entryTime}
                            </span>
                          )}
                          <span className="text-[10px] text-[#788984] line-clamp-1">{log.remarks}</span>
                        </div>
                      ) : (
                        <span className="text-[#788984] italic font-serif">Awaiting check-in</span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <div className="flex items-center justify-end space-x-1.5 font-mono">
                        <button
                          type="button"
                          disabled={isCurrentSubmitting}
                          onClick={() => handleUpdateStatus(student.id, 'INSIDE')}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition ${
                            isInside
                              ? 'bg-[#48b88d] text-white'
                              : 'bg-[#0b1212] hover:bg-[#48b88d]/20 text-[#dcd7cb] border border-[#1e2e2e]'
                          }`}
                          title="Mark Inside before 10:00 PM"
                        >
                          Inside
                        </button>

                        <button
                          type="button"
                          disabled={isCurrentSubmitting}
                          onClick={() => handleUpdateStatus(student.id, 'LATE')}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition ${
                            isLate
                              ? 'bg-[#d99b43] text-white'
                              : 'bg-[#0b1212] hover:bg-[#d99b43]/20 text-[#dcd7cb] border border-[#1e2e2e]'
                          }`}
                          title="Mark Late arrival"
                        >
                          Late
                        </button>

                        <button
                          type="button"
                          disabled={isCurrentSubmitting}
                          onClick={() =>
                            handleUpdateStatus(
                              student.id,
                              'ABSENT_VIOLATION',
                              'Unreported absence at 10:00 PM roll-call. No approved gate pass found.'
                            )
                          }
                          className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition ${
                            isViolation
                              ? 'bg-[#df6448] text-white'
                              : 'bg-[#0b1212] hover:bg-[#df6448]/20 text-[#dcd7cb] border border-[#1e2e2e]'
                          }`}
                          title="Log Curfew Violation past 10:00 PM cutoff"
                        >
                          Curfew Breach
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
