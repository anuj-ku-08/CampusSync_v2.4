import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { TimetableGrid } from '../components/TimetableGrid';
import { TimetableSlot, Course, Venue } from '../types';
import {
  ShieldCheck,
  Calendar,
  Clock,
  BookOpen,
  MapPin,
  Users,
  Award,
  FileText,
  AlertTriangle,
} from 'lucide-react';

export const CustomRoleDashboard: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'student-timetable' | 'faculty-timetable' | 'venues'>(
    'student-timetable'
  );
  const [timetableData, setTimetableData] = useState<{
    studentSlots: TimetableSlot[];
    facultySlots: TimetableSlot[];
    allSlots: TimetableSlot[];
  }>({
    studentSlots: [],
    facultySlots: [],
    allSlots: [],
  });
  const [courses, setCourses] = useState<Course[]>([]);
  const [venues, setVenues] = useState<Venue[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [tt, crs, vns] = await Promise.all([
          api.getAllTimetable(),
          api.getCourses(),
          api.getVenues(),
        ]);
        setTimetableData(tt);
        setCourses(crs);
        setVenues(vns);
      } catch (err) {
        console.error('Error fetching institutional records', err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-[#111b1b] border border-[#1e2e2e] rounded-2xl p-6 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 rounded-full bg-[#d99b43]/15 text-[#d99b43] font-mono text-[10px] font-bold uppercase tracking-wider flex items-center border border-[#d99b43]/30">
                <Award className="w-3.5 h-3.5 mr-1" />
                Custom Institutional Officer Portal
              </span>
              <span className="text-[#48b88d] text-xs font-mono font-bold">Role: {user?.role}</span>
            </div>
            <h1 className="text-2xl font-serif font-bold text-[#f4f0ea] tracking-tight mt-1">
              {user?.name}
            </h1>
            <p className="text-xs text-[#9caaa5] mt-1 font-sans">
              Department: {user?.department || 'Institutional Academic Directorate'} · Authorized Official
            </p>
          </div>
          <div className="flex items-center space-x-3">
            <div className="text-right">
              <span className="text-[10px] font-mono text-[#788984] uppercase block">Assigned Role ID</span>
              <span className="text-sm font-mono font-bold text-[#f4f0ea]">{user?.role}</span>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#d99b43]/20 border border-[#d99b43]/40 flex items-center justify-center text-[#d99b43]">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Tab Controls */}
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
            <span>Student Class Timetable</span>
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
            <span>Faculty Teaching Timetable</span>
            <span className="text-[10px] font-mono opacity-80">({timetableData.facultySlots.length})</span>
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
            <span>Campus Venues ({venues.length})</span>
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      {activeTab === 'student-timetable' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-[#8a9b96] uppercase tracking-wider">
              Cohort Timetable Overview (Demo + Live Updated Data)
            </span>
            <span className="text-xs text-[#48b88d] font-mono">
              Total Student Lecture Slots: {timetableData.studentSlots.length}
            </span>
          </div>
          <TimetableGrid
            slots={timetableData.studentSlots}
            role="STUDENT"
            title="Institutional Student Lecture Schedule"
            subtitle="Complete weekly academic allocations across all cohorts and semesters."
          />
        </div>
      )}

      {activeTab === 'faculty-timetable' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-[#8a9b96] uppercase tracking-wider">
              Faculty Workload Overview (Demo + Live Updated Data)
            </span>
            <span className="text-xs text-[#48b88d] font-mono">
              Total Faculty Slots: {timetableData.facultySlots.length}
            </span>
          </div>
          <TimetableGrid
            slots={timetableData.facultySlots}
            role="FACULTY"
            title="Faculty Lecture & Lab Workloads"
            subtitle="Teaching periods assigned across professors and departments."
          />
        </div>
      )}

      {activeTab === 'venues' && (
        <div className="bg-[#111b1b] border border-[#1e2e2e] rounded-2xl p-6 shadow-xl space-y-4">
          <h3 className="text-lg font-serif font-bold text-[#f4f0ea]">Geofenced Academic Venues</h3>
          <p className="text-xs text-[#788984]">
            Locations configured with 50-meter centroid boundaries for anti-proxy attendance verification.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
            {venues.map((venue) => (
              <div
                key={venue.id}
                className="p-4 rounded-xl bg-[#0b1212] border border-[#1e2e2e] space-y-2"
              >
                <div className="flex items-start justify-between">
                  <h4 className="font-serif font-bold text-[#f4f0ea] text-sm">{venue.name}</h4>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#48b88d]/10 text-[#48b88d] border border-[#48b88d]/30">
                    {venue.radiusMeters}m Geofence
                  </span>
                </div>
                <p className="text-xs text-[#9caaa5]">{venue.building}</p>
                <div className="text-[10px] font-mono text-[#788984] pt-1 border-t border-[#1a2828] flex justify-between">
                  <span>Lat: {venue.latitude}</span>
                  <span>Long: {venue.longitude}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
