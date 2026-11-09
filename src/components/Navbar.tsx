import React, { useState, useEffect } from 'react';
import { useAuth, DEMO_CREDENTIALS } from '../context/AuthContext';
import { UserRole } from '../types';
import {
  ShieldCheck,
  QrCode,
  Clock,
  AlertTriangle,
  LogOut,
  Bell,
  Users,
  GraduationCap,
  ChevronDown,
} from 'lucide-react';

interface NavbarProps {
  onOpenAlerts?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenAlerts }) => {
  const { user, logout, switchDemoRole, unreadAlertCount } = useAuth();
  const [showRoleMenu, setShowRoleMenu] = useState(false);
  const [currentTime, setCurrentTime] = useState<string>('');
  const [curfewRemaining, setCurfewRemaining] = useState<string>('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true,
        })
      );

      // Curfew countdown calculation (10:00 PM = 22:00)
      const curfew = new Date();
      curfew.setHours(22, 0, 0, 0);

      const diffMs = curfew.getTime() - now.getTime();
      if (diffMs > 0) {
        const hours = Math.floor(diffMs / (1000 * 60 * 60));
        const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
        setCurfewRemaining(`${hours}h ${minutes}m to 10:00 PM curfew`);
      } else {
        setCurfewRemaining('10:00 PM Curfew active');
      }
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  if (!user) return null;

  const roleBadgeColors: Record<UserRole, { bg: string; text: string; border: string; icon: React.ReactNode }> = {
    STUDENT: {
      bg: 'bg-[#48b88d]/10',
      text: 'text-[#48b88d]',
      border: 'border-[#48b88d]/30',
      icon: <GraduationCap className="w-3.5 h-3.5 mr-1" />,
    },
    FACULTY: {
      bg: 'bg-[#df6448]/10',
      text: 'text-[#df6448]',
      border: 'border-[#df6448]/30',
      icon: <QrCode className="w-3.5 h-3.5 mr-1" />,
    },
    WARDEN: {
      bg: 'bg-[#d99b43]/10',
      text: 'text-[#d99b43]',
      border: 'border-[#d99b43]/30',
      icon: <Clock className="w-3.5 h-3.5 mr-1" />,
    },
    ADMIN: {
      bg: 'bg-[#8fa7a1]/10',
      text: 'text-[#c2d1cd]',
      border: 'border-[#8fa7a1]/30',
      icon: <ShieldCheck className="w-3.5 h-3.5 mr-1" />,
    },
  };

  const badge = roleBadgeColors[user.role] || {
    bg: 'bg-[#d99b43]/10',
    text: 'text-[#d99b43]',
    border: 'border-[#d99b43]/30',
    icon: <ShieldCheck className="w-3.5 h-3.5 mr-1" />,
  };

  const { allUsers, switchToUser } = useAuth();
  const customUsers = allUsers.filter(
    (u) => !['aarav@college.edu', 'gupta@college.edu', 'warden@hostel.edu', 'admin@college.edu'].includes(u.email)
  );

  return (
    <header className="sticky top-0 z-40 bg-[#0b1212]/95 backdrop-blur-md border-b border-[#1c2c2c] px-4 lg:px-8 py-3.5 transition-colors no-print">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        {/* Brand / Logo - Deciphered from Ashworth & Vane header */}
        <div className="flex items-center space-x-3.5">
          <div className="w-9 h-9 rounded-lg bg-[#df6448] flex items-center justify-center shadow-md shadow-[#df6448]/25 text-white font-serif font-bold text-base tracking-normal">
            CS
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-serif font-semibold text-[#f4f0ea] text-lg tracking-tight">
                CampusSync
              </span>
              <span className="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#131e1e] text-[#9caaa5] border border-[#233535]">
                Docket v2.4
              </span>
            </div>
            <p className="text-[11px] text-[#788984] hidden sm:block tracking-wide">
              Dual Academic & Curfew Governance System
            </p>
          </div>
        </div>

        {/* Center: System Curfew & Clock Indicator */}
        <div className="hidden md:flex items-center space-x-3 bg-[#111b1b] border border-[#1e2e2e] px-4 py-1.5 rounded-full text-xs">
          <span className="inline-block w-2 h-2 rounded-full bg-[#48b88d] animate-pulse" />
          <span className="text-[#d8d3c9] font-mono">{currentTime}</span>
          <span className="text-[#364949]">|</span>
          <span className="text-[#d99b43] font-medium flex items-center font-mono">
            <Clock className="w-3 h-3 mr-1 text-[#d99b43]" />
            {curfewRemaining}
          </span>
        </div>

        {/* Right Section: Role Switcher, Alerts & User Profile */}
        <div className="flex items-center space-x-2.5">
          {/* Quick Demo Switcher Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowRoleMenu(!showRoleMenu)}
              className="flex items-center space-x-1.5 px-3 py-1.5 text-xs font-medium rounded-full bg-[#131e1e] hover:bg-[#1a2828] text-[#d8d3c9] border border-[#233535] transition"
              title="Quick switch demonstration roles"
            >
              <Users className="w-3.5 h-3.5 text-[#df6448]" />
              <span className="hidden sm:inline">Role Switcher</span>
              <ChevronDown className="w-3 h-3 text-[#788984]" />
            </button>

            {showRoleMenu && (
              <div
                className="absolute right-0 mt-2 w-80 max-h-[80vh] overflow-y-auto rounded-xl bg-[#131e1e] border border-[#233535] shadow-2xl p-2 z-50 text-xs"
                onClick={() => setShowRoleMenu(false)}
              >
                <div className="px-2 py-1.5 font-semibold text-[#8a9b96] border-b border-[#1c2c2c] mb-1 flex items-center justify-between">
                  <span className="uppercase tracking-wider text-[10px]">Pre-Seeded Demo Roles</span>
                  <span className="text-[10px] text-[#788984] font-mono">Demo Data</span>
                </div>
                {(['STUDENT', 'FACULTY', 'WARDEN', 'ADMIN'] as UserRole[]).map((r) => {
                  const item = DEMO_CREDENTIALS[r];
                  const isActive = user.role === r && user.email === item.email;
                  return (
                    <button
                      key={r}
                      onClick={() => switchDemoRole(r)}
                      className={`w-full text-left p-2.5 rounded-lg transition flex items-start space-x-2.5 mb-1 ${
                        isActive
                          ? 'bg-[#df6448]/15 border border-[#df6448]/40 text-[#f4f0ea]'
                          : 'hover:bg-[#1a2828] text-[#9caaa5]'
                      }`}
                    >
                      <div className="mt-0.5">
                        {r === 'STUDENT' && <GraduationCap className="w-4 h-4 text-[#48b88d]" />}
                        {r === 'FACULTY' && <QrCode className="w-4 h-4 text-[#df6448]" />}
                        {r === 'WARDEN' && <Clock className="w-4 h-4 text-[#d99b43]" />}
                        {r === 'ADMIN' && <ShieldCheck className="w-4 h-4 text-[#c2d1cd]" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="font-serif font-medium text-[#f4f0ea]">{item.name}</span>
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-[#0b1212] text-[#8a9b96] uppercase font-mono">
                            {r}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#788984] truncate mt-0.5">{item.desc}</p>
                      </div>
                    </button>
                  );
                })}

                {/* Live Admin-Created Accounts & Roles */}
                {customUsers.length > 0 && (
                  <>
                    <div className="px-2 py-1.5 font-semibold text-[#48b88d] border-t border-b border-[#1c2c2c] my-1 flex items-center justify-between bg-[#48b88d]/5 rounded">
                      <span className="uppercase tracking-wider text-[10px]">Live Admin-Created Roles ({customUsers.length})</span>
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#48b88d]/20 text-[#48b88d] font-mono">Updated</span>
                    </div>
                    {customUsers.map((u) => {
                      const isActive = user.id === u.id;
                      return (
                        <button
                          key={u.id}
                          onClick={() => switchToUser(u.email)}
                          className={`w-full text-left p-2 rounded-lg transition flex items-start space-x-2 mb-1 ${
                            isActive
                              ? 'bg-[#48b88d]/15 border border-[#48b88d]/40 text-[#f4f0ea]'
                              : 'hover:bg-[#1a2828] text-[#9caaa5]'
                          }`}
                        >
                          <div className="w-2 h-2 rounded-full bg-[#48b88d] mt-1.5 shrink-0" />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                              <span className="font-serif font-medium text-[#f4f0ea] truncate">{u.name}</span>
                              <span className="text-[10px] px-1.5 py-0.2 rounded bg-[#0b1212] text-[#48b88d] uppercase font-mono font-bold">
                                {u.role}
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-[10px] text-[#788984] mt-0.5">
                              <span className="truncate">{u.email}</span>
                              <span className="text-[#48b88d] shrink-0 font-mono">Live</span>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </>
                )}
              </div>
            )}
          </div>

          {/* Notifications Button */}
          {onOpenAlerts && (
            <button
              onClick={onOpenAlerts}
              className="relative p-2 rounded-full bg-[#131e1e] hover:bg-[#1a2828] border border-[#233535] text-[#d8d3c9] transition"
              title="Automated Alerts & Warnings"
            >
              <Bell className="w-4 h-4" />
              {unreadAlertCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#df6448] text-[10px] font-bold text-white shadow-sm">
                  {unreadAlertCount}
                </span>
              )}
            </button>
          )}

          {/* Current User Badge */}
          <div className="flex items-center space-x-2 pl-2 border-l border-[#1c2c2c]">
            <div className="hidden sm:block text-right">
              <div className="text-xs font-serif font-medium text-[#f4f0ea]">{user.name}</div>
              <div className="text-[10px] font-mono text-[#788984]">{user.email}</div>
            </div>
            <div
              className={`flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${badge.bg} ${badge.text} ${badge.border}`}
            >
              {badge.icon}
              <span className="font-semibold text-[11px]">{user.role}</span>
            </div>
          </div>

          {/* Logout */}
          <button
            onClick={logout}
            className="p-2 text-[#788984] hover:text-[#df6448] hover:bg-[#131e1e] rounded-full transition"
            title="Sign Out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
