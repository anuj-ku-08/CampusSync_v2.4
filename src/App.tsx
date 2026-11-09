/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LoginPage } from './pages/LoginPage';
import { StudentDashboard } from './pages/StudentDashboard';
import { FacultyDashboard } from './pages/FacultyDashboard';
import { WardenDashboard } from './pages/WardenDashboard';
import { AdminDashboard } from './pages/AdminDashboard';
import { CustomRoleDashboard } from './pages/CustomRoleDashboard';
import { Navbar } from './components/Navbar';
import { AlertsDrawer } from './components/AlertsDrawer';
import { RefreshCw } from 'lucide-react';

const DashboardRouter: React.FC = () => {
  const { user, isLoading } = useAuth();
  const [isAlertsOpen, setIsAlertsOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0b1212] flex items-center justify-center text-[#788984]">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-10 h-10 rounded-xl bg-[#df6448] flex items-center justify-center shadow-lg shadow-[#df6448]/25 text-white font-serif font-bold text-lg animate-pulse">
            CS
          </div>
          <div className="flex items-center space-x-2 text-xs font-mono">
            <RefreshCw className="w-4 h-4 animate-spin text-[#df6448]" />
            <span>Initializing Institutional Ledger...</span>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  return (
    <div className="min-h-screen bg-[#0b1212] text-[#f4f0ea] flex flex-col selection:bg-[#df6448] selection:text-white">
      <Navbar onOpenAlerts={() => setIsAlertsOpen(true)} />

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 lg:p-8">
        {user.role === 'STUDENT' && <StudentDashboard />}
        {user.role === 'FACULTY' && <FacultyDashboard />}
        {user.role === 'WARDEN' && <WardenDashboard />}
        {user.role === 'ADMIN' && <AdminDashboard />}
        {!['STUDENT', 'FACULTY', 'WARDEN', 'ADMIN'].includes(user.role) && <CustomRoleDashboard />}
      </main>

      <AlertsDrawer isOpen={isAlertsOpen} onClose={() => setIsAlertsOpen(false)} />

      <footer className="border-t border-[#1e2e2e] bg-[#0b1212] py-4 px-6 text-center text-xs text-[#788984] no-print">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <span className="font-serif">CampusSync Dual Academic & Hostel Curfew Ledger</span>
          <span className="font-mono text-[11px] text-[#5b6a66]">
            Anti-Proxy 15s Rotation · 50m Geofence Centroid · 10:00 PM Curfew Governance
          </span>
        </div>
      </footer>
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <DashboardRouter />
    </AuthProvider>
  );
}
