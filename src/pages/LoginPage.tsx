import React, { useState } from 'react';
import { useAuth, DEMO_CREDENTIALS } from '../context/AuthContext';
import { UserRole } from '../types';
import {
  ShieldCheck,
  QrCode,
  Clock,
  GraduationCap,
  ArrowRight,
  Lock,
  Mail,
  AlertCircle,
  CheckCircle2,
  MapPin,
} from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { login, isLoading } = useAuth();
  const [email, setEmail] = useState('aarav@college.edu');
  const [password, setPassword] = useState('password123');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await login(email, password);
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Please verify credentials.');
    }
  };

  const handleSelectDemo = (role: UserRole) => {
    const cred = DEMO_CREDENTIALS[role];
    setEmail(cred.email);
    setPassword('password123');
  };

  return (
    <div className="min-h-screen bg-[#0b1212] text-[#f4f0ea] flex items-center justify-center p-4 lg:p-8">
      {/* Container with centered split layout - Ashworth & Vane editorial structure */}
      <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden border border-[#1e2e2e] bg-[#111b1b] shadow-2xl">
        {/* Left Side: Architectural Statement & Editorial Manifesto */}
        <div className="lg:col-span-6 bg-gradient-to-b from-[#0b1212] via-[#0f1818] to-[#121c1c] p-8 lg:p-12 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#1e2e2e] relative">
          {/* Top Brand mark */}
          <div className="relative z-10">
            <div className="flex items-center space-x-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-[#df6448] flex items-center justify-center shadow-lg shadow-[#df6448]/25 text-white font-serif font-bold text-lg">
                CS
              </div>
              <div>
                <span className="font-serif text-xl font-bold tracking-tight text-[#f4f0ea] block">
                  CampusSync
                </span>
                <span className="text-[11px] font-mono text-[#8fa7a1] uppercase tracking-wider">
                  Chartered 1988 · Institutional Ledger
                </span>
              </div>
            </div>

            <div className="text-[11px] font-mono uppercase tracking-widest text-[#df6448] font-semibold mb-2">
              Founding Principle
            </div>

            <h1 className="text-2xl lg:text-3xl font-serif font-normal text-[#f4f0ea] leading-tight tracking-tight">
              Every roll-call recorded, verified within the classroom perimeter.
            </h1>

            <p className="text-xs text-[#9caaa5] mt-4 leading-relaxed font-sans">
              CampusSync enforces strict anti-proxy academic attendance through 15-second dynamic sequence rotation,
              mandatory 50-meter classroom geofencing, and nightly 10:00 P.M. hostel curfew governance.
            </p>
          </div>

          {/* Editorial Excerpt Box - Deciphered from the Brief Excerpt section of PDF */}
          <div className="my-6 p-4 rounded-xl bg-[#0e1616] border border-[#1e2e2e] relative z-10">
            <div className="flex items-center justify-between text-[10px] font-mono text-[#8fa7a1] uppercase tracking-wider border-b border-[#1b2828] pb-2 mb-2.5">
              <span>EXCERPT — DOCKET NO. 24-ATTENDANCE, AUDIT PASS 1</span>
              <span className="text-[#48b88d]">COMPLIANT</span>
            </div>
            <p className="text-xs font-serif text-[#dcd7cb] italic leading-relaxed">
              &ldquo;No attendance entry leaves this system on assumption alone. Dynamic QR codes rotate every 15
              seconds, coordinates are checked against the classroom centroid, and curfew logs require warden
              sign-off.&rdquo;
            </p>
            <div className="mt-3 flex items-center space-x-3 text-[10px] font-mono text-[#788984]">
              <span className="flex items-center text-[#df6448]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#df6448] mr-1" />
                15s Token Rotation Active
              </span>
              <span>•</span>
              <span className="text-[#48b88d]">50m Geofence Bound</span>
            </div>
          </div>

          {/* Numbered Operational Principles (01, 02, 03 style from PDF) */}
          <div className="space-y-3 relative z-10">
            <div className="flex items-start space-x-3 text-xs">
              <span className="font-mono text-[11px] text-[#df6448] font-bold">01</span>
              <div className="text-[#9caaa5]">
                <strong className="text-[#f4f0ea] font-sans font-medium">15-Second Rotating Dynamic QR:</strong>{' '}
                Cryptographic sequence rotation blocks screenshots and proxy sharing.
              </div>
            </div>
            <div className="flex items-start space-x-3 text-xs">
              <span className="font-mono text-[11px] text-[#df6448] font-bold">02</span>
              <div className="text-[#9caaa5]">
                <strong className="text-[#f4f0ea] font-sans font-medium">Mandatory GPS Geofencing:</strong> Scans
                verified within a strict 50m radius of lecture hall coordinates.
              </div>
            </div>
            <div className="flex items-start space-x-3 text-xs">
              <span className="font-mono text-[11px] text-[#df6448] font-bold">03</span>
              <div className="text-[#9caaa5]">
                <strong className="text-[#f4f0ea] font-sans font-medium">10:00 P.M. Curfew Cutoff:</strong> Direct
                warden roll-call logging for residential compliance.
              </div>
            </div>
          </div>

          {/* Bottom Footer Note */}
          <div className="pt-6 mt-6 border-t border-[#1e2e2e] text-[11px] text-[#6b7b76] flex items-center justify-between relative z-10 font-mono">
            <span>Providence Governance Model</span>
            <span>Security Integrity 100%</span>
          </div>
        </div>

        {/* Right Side: Secure Credentials & Fast Demo Profile Selector */}
        <div className="lg:col-span-6 p-8 lg:p-12 flex flex-col justify-center bg-[#111b1b]">
          <div className="max-w-md mx-auto w-full">
            <div className="mb-6">
              <div className="text-[11px] font-mono uppercase tracking-widest text-[#df6448] font-semibold mb-1">
                Access Authorization
              </div>
              <h2 className="text-2xl font-serif font-bold text-[#f4f0ea] tracking-tight">
                Institutional Sign In
              </h2>
              <p className="text-xs text-[#9caaa5] mt-1">
                Select a demonstration profile below or enter institutional credentials.
              </p>
            </div>

            {/* Quick Demo Role Selector Chips */}
            <div className="mb-6">
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#788984] block mb-2 font-semibold">
                Demonstration Accounts (Password: password123)
              </span>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {(['STUDENT', 'FACULTY', 'WARDEN', 'ADMIN'] as UserRole[]).map((r) => {
                  const cred = DEMO_CREDENTIALS[r];
                  const isSelected = email === cred.email;
                  return (
                    <button
                      key={r}
                      type="button"
                      onClick={() => handleSelectDemo(r)}
                      className={`p-2.5 rounded-xl border text-left transition flex items-center space-x-2.5 ${
                        isSelected
                          ? 'bg-[#df6448]/15 border-[#df6448] text-[#f4f0ea]'
                          : 'bg-[#0b1212]/80 border-[#1e2e2e] text-[#9caaa5] hover:bg-[#162323]'
                      }`}
                    >
                      <div className="shrink-0">
                        {r === 'STUDENT' && <GraduationCap className="w-4 h-4 text-[#48b88d]" />}
                        {r === 'FACULTY' && <QrCode className="w-4 h-4 text-[#df6448]" />}
                        {r === 'WARDEN' && <Clock className="w-4 h-4 text-[#d99b43]" />}
                        {r === 'ADMIN' && <ShieldCheck className="w-4 h-4 text-[#c2d1cd]" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-serif font-medium text-xs leading-none truncate">{cred.name}</div>
                        <div className="text-[10px] text-[#788984] font-mono mt-1 uppercase">{r}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 rounded-xl bg-[#df6448]/15 border border-[#df6448]/40 text-[#f6beb3] text-xs flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 text-[#df6448] shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#dcd7cb] mb-1.5 font-sans">
                  Institutional Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#788984] absolute left-3.5 top-3" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="aarav@college.edu"
                    className="w-full pl-10 pr-4 py-2.5 bg-[#0b1212] border border-[#233535] rounded-xl text-[#f4f0ea] text-xs focus:outline-none focus:ring-1 focus:ring-[#df6448] focus:border-[#df6448] transition font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#dcd7cb] mb-1.5 font-sans">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#788984] absolute left-3.5 top-3" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full pl-10 pr-4 py-2.5 bg-[#0b1212] border border-[#233535] rounded-xl text-[#f4f0ea] text-xs focus:outline-none focus:ring-1 focus:ring-[#df6448] focus:border-[#df6448] transition font-mono"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-[#788984] pt-1 font-mono">
                <span className="flex items-center text-[10px]">
                  <CheckCircle2 className="w-3 h-3 text-[#48b88d] mr-1" />
                  Bcrypt Hashed Security
                </span>
                <span className="text-[10px]">Demo: password123</span>
              </div>

              {/* Terracotta Button from PDF */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full mt-2 py-3 px-4 rounded-full bg-[#df6448] hover:bg-[#ce553a] text-white font-medium text-xs shadow-lg shadow-[#df6448]/20 transition flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                {isLoading ? (
                  <span>Authenticating Credentials...</span>
                ) : (
                  <>
                    <span>Enter Institutional Ledger</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
