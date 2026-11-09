import React, { useEffect, useState, useRef } from 'react';
import QRCode from 'qrcode';
import { api } from '../services/api';
import { ActiveSessionResponse, Venue } from '../types';
import {
  QrCode,
  ShieldCheck,
  RefreshCw,
  MapPin,
  Clock,
  Radio,
  Sparkles,
  StopCircle,
} from 'lucide-react';

interface QRDisplayProps {
  sessionData: ActiveSessionResponse;
  onSessionStop: () => void;
  onRefresh: () => void;
}

export const QRDisplay: React.FC<QRDisplayProps> = ({ sessionData, onSessionStop, onRefresh }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(15);
  const [currentToken, setCurrentToken] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);

  useEffect(() => {
    let timer: NodeJS.Timeout;

    const poll = async () => {
      try {
        const res = await api.getActiveSession();
        if (res.isActive && res.qrToken) {
          setCurrentToken(res.qrToken);
          if (res.remainingSeconds !== undefined) {
            setSecondsLeft(res.remainingSeconds);
          }
        }
      } catch (err) {
        console.error('Error polling active session', err);
      }
    };

    poll();
    timer = setInterval(poll, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const ticker = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) return 15;
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(ticker);
  }, []);

  useEffect(() => {
    if (currentToken && canvasRef.current) {
      setIsGenerating(true);
      QRCode.toCanvas(
        canvasRef.current,
        currentToken,
        {
          width: 280,
          margin: 2,
          color: {
            dark: '#0b1212',
            light: '#f7f5f0',
          },
          errorCorrectionLevel: 'H',
        },
        (error) => {
          setIsGenerating(false);
          if (error) console.error('QR rendering error', error);
        }
      );
    }
  }, [currentToken]);

  const venue = sessionData.venue;
  const session = sessionData.session;
  const progressPercent = ((15 - secondsLeft) / 15) * 100;

  return (
    <div className="bg-[#111b1b] border border-[#1e2e2e] rounded-2xl p-6 shadow-2xl relative overflow-hidden">
      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#1e2e2e]">
        <div>
          <div className="flex items-center space-x-2">
            <span className="flex h-2.5 w-2.5 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#48b88d] opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#48b88d]"></span>
            </span>
            <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#48b88d]">
              Live Rotating Session Active
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#0b1212] text-[#8fa7a1] font-mono border border-[#1e2e2e]">
              15s Cryptographic Window
            </span>
          </div>
          <h2 className="text-2xl font-serif font-bold text-[#f4f0ea] tracking-tight mt-1">
            {session?.courseId} — {session?.courseName}
          </h2>
        </div>

        <button
          onClick={onSessionStop}
          className="flex items-center space-x-2 px-4 py-2 rounded-full bg-[#df6448]/15 hover:bg-[#df6448] text-[#df6448] hover:text-white border border-[#df6448]/40 text-xs font-semibold transition"
        >
          <StopCircle className="w-4 h-4" />
          <span>Terminate Attendance Window</span>
        </button>
      </div>

      {/* Main Dual Grid: QR Display Box on Left, Geofencing & Anti-Proxy Specs on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6 items-center">
        {/* Left: The Rotating QR Screen */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center p-6 bg-[#0b1212] rounded-xl border border-[#1e2e2e] text-center relative">
          {/* 15s Timer Ring & Countdown Header */}
          <div className="w-full flex items-center justify-between mb-3 px-2">
            <span className="text-xs font-sans text-[#9caaa5] flex items-center">
              <Clock className="w-3.5 h-3.5 mr-1 text-[#df6448]" />
              Rotation Window
            </span>
            <span
              className={`text-xs font-mono font-bold ${
                secondsLeft <= 3 ? 'text-[#df6448] animate-pulse' : 'text-[#df6448]'
              }`}
            >
              {secondsLeft}s remaining
            </span>
          </div>

          {/* Progress bar */}
          <div className="w-full bg-[#162323] h-1.5 rounded-full overflow-hidden mb-5">
            <div
              className="h-full bg-[#df6448] transition-all duration-1000"
              style={{ width: `${100 - progressPercent}%` }}
            />
          </div>

          {/* QR Canvas Container with parchment background */}
          <div className="p-3 bg-[#f7f5f0] rounded-xl shadow-inner relative group border border-[#1e2e2e]">
            <canvas ref={canvasRef} className="rounded" />
            {isGenerating && (
              <div className="absolute inset-0 bg-[#f7f5f0]/80 backdrop-blur-xs flex items-center justify-center rounded">
                <RefreshCw className="w-8 h-8 text-[#df6448] animate-spin" />
              </div>
            )}
          </div>

          {/* Active Token Preview */}
          <div className="mt-4 w-full">
            <div className="text-[11px] font-mono text-[#8fa7a1] bg-[#111b1b] py-1.5 px-3 rounded-lg border border-[#1e2e2e] truncate">
              Token: <span className="text-[#f4f0ea]">{currentToken || 'Hashing...'}</span>
            </div>
          </div>

          <p className="text-[11px] text-[#788984] mt-2 flex items-center justify-center font-sans">
            <Radio className="w-3 h-3 mr-1 text-[#48b88d]" />
            Live dynamic broadcast for classroom display
          </p>
        </div>

        {/* Right: Security & Geofence Metrics */}
        <div className="lg:col-span-7 space-y-4">
          {/* Classroom Geofence Card */}
          <div className="bg-[#0b1212] border border-[#1e2e2e] rounded-xl p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#8fa7a1] flex items-center">
                <MapPin className="w-3.5 h-3.5 mr-1 text-[#df6448]" />
                Designated Geofence Centroid
              </span>
              <span className="text-xs font-mono text-[#48b88d] bg-[#48b88d]/10 px-2.5 py-0.5 rounded-full border border-[#48b88d]/20">
                Radius: {venue?.radiusMeters || 50}m
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs mt-3">
              <div className="bg-[#111b1b] p-3 rounded-xl border border-[#1e2e2e]">
                <span className="text-[#788984] block text-[10px] uppercase font-mono">Lecture Hall</span>
                <span className="font-serif font-bold text-[#f4f0ea] text-sm mt-0.5 block">
                  {venue?.name || 'CS Lab 302'}
                </span>
                <span className="text-[#9caaa5] block text-[11px] mt-0.5">{venue?.building}</span>
              </div>
              <div className="bg-[#111b1b] p-3 rounded-xl border border-[#1e2e2e]">
                <span className="text-[#788984] block text-[10px] uppercase font-mono">GPS Centroid</span>
                <span className="font-mono text-[#dcd7cb] text-xs mt-0.5 block">
                  {venue?.latitude.toFixed(4)}° N, {venue?.longitude.toFixed(4)}° E
                </span>
                <span className="text-[#48b88d] block text-[10px] mt-0.5 font-mono">Hardware GPS Check</span>
              </div>
            </div>
          </div>

          {/* Anti-Proxy Security Protocol */}
          <div className="bg-[#0b1212] border border-[#1e2e2e] rounded-xl p-4 space-y-2.5 text-xs">
            <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#8fa7a1] flex items-center">
              <ShieldCheck className="w-3.5 h-3.5 mr-1 text-[#48b88d]" />
              Anti-Proxy Security Triple Guardrail
            </span>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-[11px]">
              <div className="p-2.5 rounded-lg bg-[#111b1b] border border-[#1e2e2e]">
                <div className="text-[#df6448] font-mono font-semibold mb-0.5">15s Hash Rotation</div>
                <div className="text-[#8a9b96] leading-relaxed">Blocks screenshot forwards via messaging apps.</div>
              </div>
              <div className="p-2.5 rounded-lg bg-[#111b1b] border border-[#1e2e2e]">
                <div className="text-[#df6448] font-mono font-semibold mb-0.5">50m GPS Radius</div>
                <div className="text-[#8a9b96] leading-relaxed">Rejects scans from dorms, cafes, or off-campus.</div>
              </div>
              <div className="p-2.5 rounded-lg bg-[#111b1b] border border-[#1e2e2e]">
                <div className="text-[#df6448] font-mono font-semibold mb-0.5">Camera Sensor Only</div>
                <div className="text-[#8a9b96] leading-relaxed">Prohibits static gallery and screenshot uploads.</div>
              </div>
            </div>
          </div>

          {/* Instructor Notes */}
          <div className="p-3 rounded-xl bg-[#131f1f] border border-[#233535] text-xs text-[#9caaa5] flex items-start space-x-2.5">
            <Sparkles className="w-4 h-4 text-[#df6448] mt-0.5 shrink-0" />
            <div>
              <span className="font-semibold text-[#f4f0ea]">Instructor Directive:</span> Project this screen to the
              lecture hall display. If a student experiences a discharged battery or defective camera sensor,
              invoke the <strong className="text-white font-mono">Manual Attendance Fallback</strong> below.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
