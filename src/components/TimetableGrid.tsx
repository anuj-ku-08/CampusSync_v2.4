import React, { useState } from 'react';
import { TimetableSlot, UserRole } from '../types';
import {
  Calendar,
  Clock,
  MapPin,
  QrCode,
  User,
  Sparkles,
  BookOpen,
  ArrowRight,
  Play,
  CheckCircle,
  Tag,
} from 'lucide-react';

interface TimetableGridProps {
  slots: TimetableSlot[];
  role: UserRole;
  onTakeAttendance?: (slot: TimetableSlot) => void;
  onJoinAttendance?: (slot: TimetableSlot) => void;
  title?: string;
  subtitle?: string;
}

const DAYS: Array<'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday'> = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export const TimetableGrid: React.FC<TimetableGridProps> = ({
  slots,
  role,
  onTakeAttendance,
  onJoinAttendance,
  title = 'Institutional Lecture Timetable',
  subtitle = 'Weekly scheduled lecture periods with anti-proxy classroom geofence bindings.',
}) => {
  const [selectedDay, setSelectedDay] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const todayIndex = new Date().getDay(); // 0 is Sunday, 1 is Monday...
  const dayNameToday =
    todayIndex === 1
      ? 'Monday'
      : todayIndex === 2
      ? 'Tuesday'
      : todayIndex === 3
      ? 'Wednesday'
      : todayIndex === 4
      ? 'Thursday'
      : todayIndex === 5
      ? 'Friday'
      : todayIndex === 6
      ? 'Saturday'
      : 'Sunday';

  const filteredSlots = slots.filter((slot) => {
    const matchDay = selectedDay === 'All' || slot.dayOfWeek === selectedDay;
    const matchSearch =
      searchQuery === '' ||
      slot.courseId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      slot.courseName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      slot.venueName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      slot.facultyName.toLowerCase().includes(searchQuery.toLowerCase());
    return matchDay && matchSearch;
  });

  return (
    <div className="bg-[#111b1b] border border-[#1e2e2e] rounded-2xl p-6 shadow-xl space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#1e2e2e]">
        <div>
          <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#df6448] flex items-center">
            <Calendar className="w-3.5 h-3.5 mr-1" />
            Class Schedule & Lecture Windows
          </span>
          <h3 className="text-2xl font-serif font-bold text-[#f4f0ea] mt-0.5">{title}</h3>
          <p className="text-xs text-[#9caaa5] mt-1 font-sans">{subtitle}</p>
        </div>

        {/* Day of Week Filter Bar */}
        <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs">
          <button
            onClick={() => setSelectedDay('All')}
            className={`px-3 py-1.5 rounded-full transition ${
              selectedDay === 'All'
                ? 'bg-[#df6448] text-white shadow-md shadow-[#df6448]/20'
                : 'bg-[#0b1212] text-[#8fa7a1] hover:text-[#f4f0ea] border border-[#1e2e2e]'
            }`}
          >
            All Days ({slots.length})
          </button>

          {DAYS.map((day) => {
            const count = slots.filter((s) => s.dayOfWeek === day).length;
            const isToday = day === dayNameToday;
            return (
              <button
                key={day}
                onClick={() => setSelectedDay(day)}
                className={`px-3 py-1.5 rounded-full transition flex items-center space-x-1 ${
                  selectedDay === day
                    ? 'bg-[#df6448] text-white shadow-md shadow-[#df6448]/20'
                    : 'bg-[#0b1212] text-[#8fa7a1] hover:text-[#f4f0ea] border border-[#1e2e2e]'
                }`}
              >
                <span>{day.slice(0, 3)}</span>
                {isToday && (
                  <span className="w-1.5 h-1.5 rounded-full bg-[#48b88d] animate-pulse" title="Today" />
                )}
                {count > 0 && <span className="text-[10px] opacity-75">({count})</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Grid of Slots */}
      {filteredSlots.length === 0 ? (
        <div className="py-12 text-center bg-[#0b1212] rounded-xl border border-[#1e2e2e] p-6 text-[#788984]">
          <Calendar className="w-8 h-8 text-[#2a3c3c] mx-auto mb-2" />
          <p className="text-xs font-serif">No lecture classes scheduled for {selectedDay}.</p>
          <p className="text-[11px] text-[#5c6d69] mt-1 font-mono">
            New lecture periods scheduled by administration will automatically surface here live.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredSlots.map((slot) => {
            const isToday = slot.dayOfWeek === dayNameToday;

            return (
              <div
                key={slot.id}
                className={`p-5 rounded-2xl border transition flex flex-col justify-between relative group ${
                  isToday
                    ? 'bg-[#152323] border-[#2c4747] shadow-lg shadow-[#0b1212]/50'
                    : 'bg-[#0b1212] border-[#1e2e2e] hover:border-[#273d3d]'
                }`}
              >
                {/* Top metadata tags */}
                <div>
                  <div className="flex items-center justify-between text-xs mb-2.5">
                    <div className="flex items-center space-x-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#1b2b2b] text-[#f4f0ea] font-mono text-[10px] font-bold border border-[#263c3c]">
                        {slot.dayOfWeek}
                      </span>
                      {isToday && (
                        <span className="px-2 py-0.5 rounded-full bg-[#48b88d]/15 text-[#48b88d] font-mono text-[9px] font-semibold border border-[#48b88d]/30">
                          TODAY
                        </span>
                      )}
                    </div>

                    {slot.isDemo ? (
                      <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-[#131e1e] text-[#788984] border border-[#1e2e2e]">
                        Demo Data
                      </span>
                    ) : (
                      <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-[#48b88d]/15 text-[#48b88d] border border-[#48b88d]/30 font-bold">
                        Live Updated
                      </span>
                    )}
                  </div>

                  {/* Course code & name */}
                  <div className="space-y-1">
                    <span className="font-mono text-xs font-bold text-[#df6448]">{slot.courseId}</span>
                    <h4 className="text-base font-serif font-bold text-[#f4f0ea] leading-snug">
                      {slot.courseName}
                    </h4>
                  </div>

                  {/* Time and Venue specs */}
                  <div className="mt-4 space-y-2 text-xs font-mono text-[#9caaa5]">
                    <div className="flex items-center space-x-2">
                      <Clock className="w-3.5 h-3.5 text-[#d99b43] shrink-0" />
                      <span>
                        {slot.startTime} – {slot.endTime}
                      </span>
                    </div>

                    <div className="flex items-center space-x-2">
                      <MapPin className="w-3.5 h-3.5 text-[#48b88d] shrink-0" />
                      <span className="text-[#dcd7cb]">
                        {slot.venueName}
                        {slot.venueBuilding && (
                          <span className="text-[10px] text-[#788984] block font-sans">
                            {slot.venueBuilding}
                          </span>
                        )}
                      </span>
                    </div>

                    <div className="flex items-center space-x-2 text-[11px] text-[#788984]">
                      <User className="w-3.5 h-3.5 text-[#8fa7a1] shrink-0" />
                      <span>Faculty: {slot.facultyName}</span>
                    </div>

                    {slot.notes && (
                      <p className="text-[11px] font-sans text-[#788984] italic pt-1 border-t border-[#1e2e2e]">
                        &ldquo;{slot.notes}&rdquo;
                      </p>
                    )}
                  </div>
                </div>

                {/* Direct Action Buttons: Faculty Launches Attendance, Student Joins Class */}
                <div className="mt-5 pt-3 border-t border-[#1e2e2e]">
                  {role === 'FACULTY' && onTakeAttendance && (
                    <button
                      onClick={() => onTakeAttendance(slot)}
                      className="w-full py-2.5 px-3 rounded-full bg-[#df6448] hover:bg-[#ce553a] text-white text-xs font-medium shadow-md shadow-[#df6448]/20 transition flex items-center justify-center space-x-2 font-sans"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Take Class Attendance (Start 15s QR)</span>
                    </button>
                  )}

                  {role === 'STUDENT' && onJoinAttendance && (
                    <button
                      onClick={() => onJoinAttendance(slot)}
                      className="w-full py-2.5 px-3 rounded-full bg-[#48b88d] hover:bg-[#3ea07a] text-white text-xs font-medium shadow-md shadow-[#48b88d]/20 transition flex items-center justify-center space-x-2 font-sans"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      <span>Scan Live QR / Join Class</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
