import React from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import {
  Bell,
  X,
  CheckCircle2,
  Mail,
  Clock,
  GraduationCap,
} from 'lucide-react';

interface AlertsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AlertsDrawer: React.FC<AlertsDrawerProps> = ({ isOpen, onClose }) => {
  const { alerts, refreshAlerts, user } = useAuth();

  if (!isOpen) return null;

  const handleMarkAllRead = async () => {
    try {
      await api.markAlertsRead();
      await refreshAlerts();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-[#0b1212]/80 backdrop-blur-xs flex justify-end no-print">
      <div className="w-full max-w-md bg-[#111b1b] border-l border-[#1e2e2e] h-full flex flex-col shadow-2xl">
        {/* Drawer Header */}
        <div className="p-4 border-b border-[#1e2e2e] flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-full bg-[#df6448]/10 text-[#df6448] flex items-center justify-center border border-[#df6448]/20">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-serif font-bold text-[#f4f0ea] text-base">Automated Dispatch Ledger</h3>
              <p className="text-[11px] font-mono text-[#788984]">
                {user?.role === 'STUDENT' ? 'Personal Notices' : 'System Wide Stream'}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={handleMarkAllRead}
              className="text-[11px] font-mono text-[#df6448] hover:text-[#f6beb3] px-3 py-1 rounded-full bg-[#0b1212] border border-[#1e2e2e]"
            >
              Mark Read
            </button>
            <button
              onClick={onClose}
              className="p-1 rounded-full text-[#788984] hover:text-[#f4f0ea] hover:bg-[#152222]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content list */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {alerts.length === 0 ? (
            <div className="text-center py-12 text-[#788984]">
              <CheckCircle2 className="w-10 h-10 text-[#48b88d]/40 mx-auto mb-2" />
              <p className="text-xs font-mono">No active alerts recorded</p>
            </div>
          ) : (
            alerts.map((alert) => {
              const isCurfew = alert.type === 'CURFEW_VIOLATION';

              return (
                <div
                  key={alert.id}
                  className={`p-3.5 rounded-xl border transition ${
                    isCurfew
                      ? 'bg-[#df6448]/10 border-[#df6448]/30'
                      : 'bg-[#d99b43]/10 border-[#d99b43]/30'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center space-x-1.5">
                      {isCurfew ? (
                        <Clock className="w-3.5 h-3.5 text-[#df6448] shrink-0" />
                      ) : (
                        <GraduationCap className="w-3.5 h-3.5 text-[#d99b43] shrink-0" />
                      )}
                      <span
                        className={`text-[10px] font-mono font-bold uppercase tracking-wider ${
                          isCurfew ? 'text-[#df6448]' : 'text-[#d99b43]'
                        }`}
                      >
                        {isCurfew ? 'Curfew Breach (10:00 PM)' : 'Academic Attendance Alert'}
                      </span>
                    </div>

                    <span className="text-[10px] text-[#788984] font-mono">{alert.date}</span>
                  </div>

                  <h4 className="text-sm font-serif font-bold text-[#f4f0ea] mt-1">{alert.message}</h4>
                  <p className="text-[11px] text-[#9caaa5] mt-1 leading-relaxed font-sans">{alert.details}</p>

                  <div className="mt-2.5 pt-2 border-t border-[#1e2e2e] flex items-center justify-between text-[10px] text-[#788984] font-mono">
                    <span className="flex items-center">
                      <Mail className="w-3 h-3 mr-1 text-[#788984]" />
                      Recipient: {alert.studentEmail}
                    </span>
                    <span className="text-[#48b88d]">Dispatched</span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer info */}
        <div className="p-3 border-t border-[#1e2e2e] bg-[#0b1212] text-[10px] font-mono text-[#788984] text-center">
          Automated rules: &lt; 75% attendance triggers email · Curfew breaches log at 10:00 PM
        </div>
      </div>
    </div>
  );
};
