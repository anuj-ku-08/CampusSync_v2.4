import React, { useState, useEffect, useRef } from 'react';
import { api } from '../services/api';
import { ActiveSessionResponse, AcademicAttendance } from '../types';
import {
  Camera,
  MapPin,
  ShieldCheck,
  CheckCircle,
  XCircle,
  Upload,
  RefreshCw,
  Compass,
} from 'lucide-react';

interface QRScannerProps {
  activeSession: ActiveSessionResponse;
  onAttendanceMarked: (record: AcademicAttendance) => void;
}

export const QRScanner: React.FC<QRScannerProps> = ({ activeSession, onAttendanceMarked }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const [coords, setCoords] = useState<{ lat: number; lng: number; label: string }>({
    lat: 26.4499,
    lng: 80.3319,
    label: 'Inside CS Lab 302 (0m - Within Geofence)',
  });

  const [scannedToken, setScannedToken] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [resultMessage, setResultMessage] = useState<{ type: 'success' | 'error'; text: string; details?: string } | null>(
    null
  );

  useEffect(() => {
    let stream: MediaStream | null = null;

    async function initCamera() {
      try {
        if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'environment' },
          });
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.play();
            setCameraActive(true);
          }
        } else {
          setCameraError('Camera API not accessible in current sandbox. Visual viewfinder simulator active.');
        }
      } catch {
        setCameraError('Camera permission not granted or device camera unavailable in iframe.');
      }
    }

    initCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  useEffect(() => {
    if (activeSession.qrToken) {
      setScannedToken(activeSession.qrToken);
    }
  }, [activeSession.qrToken]);

  const handleFetchCurrentGPS = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setCoords({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            label: `Browser GPS (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)})`,
          });
        },
        () => {
          setResultMessage({
            type: 'error',
            text: 'GPS Location Permission Denied',
            details: 'Please allow browser location permissions or choose a coordinate preset below.',
          });
        }
      );
    }
  };

  const handleSubmitScan = async (overrideToken?: string) => {
    if (!activeSession.session) {
      setResultMessage({
        type: 'error',
        text: 'No Active Lecture Broadcast',
        details: 'The instructor has not initialized an attendance session yet.',
      });
      return;
    }

    const tokenToUse = overrideToken || scannedToken || activeSession.qrToken;
    if (!tokenToUse) {
      setResultMessage({
        type: 'error',
        text: 'No QR Code Detected',
        details: 'Aim the camera directly at the instructor’s projected screen.',
      });
      return;
    }

    setIsSubmitting(true);
    setResultMessage(null);

    try {
      const res = await api.scanAttendance({
        courseId: activeSession.session.courseId,
        qrToken: tokenToUse,
        latitude: coords.lat,
        longitude: coords.lng,
        clientMode: 'LIVE_CAMERA',
      });

      setResultMessage({
        type: 'success',
        text: 'Attendance Confirmed!',
        details: res.message,
      });

      onAttendanceMarked(res.attendance);
    } catch (err: any) {
      setResultMessage({
        type: 'error',
        text: 'Verification Rejected',
        details: err.message,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAttemptImageUpload = () => {
    setResultMessage({
      type: 'error',
      text: 'Security Policy Violation: Upload Prohibited',
      details: 'Anti-Proxy Rule: Static screenshot & photo uploads are strictly blocked. Live camera capture is mandatory.',
    });
  };

  const venue = activeSession.venue;

  return (
    <div className="bg-[#111b1b] border border-[#1e2e2e] rounded-2xl p-6 shadow-xl relative overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#1e2e2e]">
        <div>
          <span className="text-[10px] font-mono font-bold text-[#df6448] uppercase tracking-widest flex items-center">
            <Camera className="w-3.5 h-3.5 mr-1" />
            Anti-Proxy Academic Attendance Scanner
          </span>
          <h3 className="text-xl font-serif font-bold text-[#f4f0ea] mt-0.5">
            {activeSession.isActive ? (
              <span>Scan Active Session: {activeSession.session?.courseName}</span>
            ) : (
              <span className="text-[#788984]">No active lecture broadcast in progress</span>
            )}
          </h3>
        </div>

        <div className="flex items-center space-x-2 text-xs">
          <span className="px-3 py-1 rounded-full bg-[#48b88d]/10 text-[#48b88d] border border-[#48b88d]/20 flex items-center font-mono text-[11px]">
            <ShieldCheck className="w-3.5 h-3.5 mr-1" />
            Hardware Camera Enforced
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 mt-5">
        {/* Viewfinder Column */}
        <div className="md:col-span-6 flex flex-col items-center">
          <div className="w-full aspect-square max-w-sm rounded-xl overflow-hidden bg-[#0b1212] border border-[#1e2e2e] relative flex items-center justify-center">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`w-full h-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
            />

            {!cameraActive && (
              <div className="p-6 text-center space-y-3">
                <div className="w-16 h-16 rounded-full bg-[#111b1b] border border-[#1e2e2e] flex items-center justify-center mx-auto text-[#df6448]">
                  <Camera className="w-8 h-8 animate-pulse" />
                </div>
                <div>
                  <h4 className="text-xs font-serif font-semibold text-[#f4f0ea]">Anti-Proxy Viewfinder</h4>
                  <p className="text-[11px] text-[#8a9b96] mt-1 max-w-xs font-sans">
                    {cameraError || 'Aim camera at classroom projection'}
                  </p>
                </div>
              </div>
            )}

            {/* Target lines */}
            <div className="absolute inset-8 border-2 border-dashed border-[#df6448]/40 rounded-xl pointer-events-none flex items-center justify-center">
              <div className="w-10 h-0.5 bg-[#df6448] rounded-full animate-bounce" />
            </div>

            {/* Laser scan line */}
            <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-[#df6448] to-transparent shadow-[0_0_10px_#df6448] animate-pulse" />
          </div>

          {/* Test Anti-Proxy Blocked Upload */}
          <div className="w-full max-w-sm mt-3">
            <button
              type="button"
              onClick={handleAttemptImageUpload}
              className="w-full flex items-center justify-center space-x-2 py-2 px-3 rounded-full bg-[#0b1212] hover:bg-[#152020] border border-[#1e2e2e] text-[#8a9b96] hover:text-[#f4f0ea] text-xs transition font-mono text-[11px]"
              title="Test Anti-Proxy rule: Static image uploads are blocked"
            >
              <Upload className="w-3.5 h-3.5 text-[#df6448]" />
              <span>Simulate Image Upload (Anti-Proxy Test)</span>
            </button>
          </div>
        </div>

        {/* Location & Controls */}
        <div className="md:col-span-6 space-y-4">
          <div className="bg-[#0b1212] border border-[#1e2e2e] rounded-xl p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-serif font-semibold text-[#f4f0ea] flex items-center">
                <MapPin className="w-3.5 h-3.5 mr-1 text-[#48b88d]" />
                Classroom Geofencing Verification
              </span>
              <button
                onClick={handleFetchCurrentGPS}
                className="text-[11px] text-[#df6448] hover:text-[#f6beb3] flex items-center font-mono"
              >
                <Compass className="w-3 h-3 mr-1" />
                Read GPS
              </button>
            </div>

            <p className="text-[11px] text-[#8a9b96] mb-2.5 font-sans">
              Validating against <span className="text-[#f4f0ea] font-medium">{venue?.name || 'CS Lab 302'}</span>{' '}
              centroid (Radius: {venue?.radiusMeters || 50}m).
            </p>

            {/* Coordinate Presets */}
            <div className="space-y-1.5">
              <span className="text-[10px] text-[#788984] uppercase font-mono font-semibold block">
                Simulate Coordinate Position:
              </span>
              <div className="grid grid-cols-1 gap-1.5 text-xs font-mono">
                <button
                  type="button"
                  onClick={() =>
                    setCoords({
                      lat: 26.4499,
                      lng: 80.3319,
                      label: 'Inside CS Lab 302 (0m - Within Geofence)',
                    })
                  }
                  className={`text-left p-2 rounded-lg border text-xs flex items-center justify-between transition ${
                    coords.label.includes('Inside')
                      ? 'bg-[#df6448]/15 border-[#df6448] text-[#f4f0ea]'
                      : 'bg-[#111b1b] border-[#1e2e2e] hover:bg-[#162323] text-[#9caaa5]'
                  }`}
                >
                  <span className="font-sans">Inside CS Lab 302</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#48b88d]/15 text-[#48b88d]">
                    0m (Pass)
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setCoords({
                      lat: 26.4501,
                      lng: 80.332,
                      label: 'Lecture Hall Door (22m - Within Geofence)',
                    })
                  }
                  className={`text-left p-2 rounded-lg border text-xs flex items-center justify-between transition ${
                    coords.label.includes('Door')
                      ? 'bg-[#df6448]/15 border-[#df6448] text-[#f4f0ea]'
                      : 'bg-[#111b1b] border-[#1e2e2e] hover:bg-[#162323] text-[#9caaa5]'
                  }`}
                >
                  <span className="font-sans">Classroom Door Corridor</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#48b88d]/15 text-[#48b88d]">
                    22m (Pass)
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setCoords({
                      lat: 26.4515,
                      lng: 80.3332,
                      label: 'Academic Courtyard (180m - Geofence Breach)',
                    })
                  }
                  className={`text-left p-2 rounded-lg border text-xs flex items-center justify-between transition ${
                    coords.label.includes('Courtyard')
                      ? 'bg-[#df6448]/15 border-[#df6448] text-[#f4f0ea]'
                      : 'bg-[#111b1b] border-[#1e2e2e] hover:bg-[#162323] text-[#9caaa5]'
                  }`}
                >
                  <span className="font-sans">Courtyard Cafeteria</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#df6448]/20 text-[#df6448]">
                    180m (Reject)
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setCoords({
                      lat: 26.455,
                      lng: 80.336,
                      label: 'Ramanujan Hostel B (620m - Geofence Breach)',
                    })
                  }
                  className={`text-left p-2 rounded-lg border text-xs flex items-center justify-between transition ${
                    coords.label.includes('Hostel')
                      ? 'bg-[#df6448]/15 border-[#df6448] text-[#f4f0ea]'
                      : 'bg-[#111b1b] border-[#1e2e2e] hover:bg-[#162323] text-[#9caaa5]'
                  }`}
                >
                  <span className="font-sans">Hostel Dormitory</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#df6448]/20 text-[#df6448]">
                    620m (Reject)
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Confirm Scan Action Button - Terracotta */}
          <div className="space-y-2">
            <button
              onClick={() => handleSubmitScan()}
              disabled={isSubmitting || !activeSession.isActive}
              className="w-full py-3 px-4 rounded-full bg-[#df6448] hover:bg-[#ce553a] disabled:opacity-50 text-white font-medium text-xs shadow-lg shadow-[#df6448]/20 transition flex items-center justify-center space-x-2"
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Verifying Geofence & Cryptographic Sequence...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>Confirm Live QR Scan & Mark Attendance</span>
                </>
              )}
            </button>
            <div className="text-[10px] font-mono text-center text-[#788984]">
              Rotates every 15s • Synchronized with Instructor Display
            </div>
          </div>

          {/* Feedback */}
          {resultMessage && (
            <div
              className={`p-3.5 rounded-xl border text-xs flex items-start space-x-2.5 transition ${
                resultMessage.type === 'success'
                  ? 'bg-[#48b88d]/10 border-[#48b88d]/30 text-[#48b88d]'
                  : 'bg-[#df6448]/15 border-[#df6448]/40 text-[#f6beb3]'
              }`}
            >
              {resultMessage.type === 'success' ? (
                <CheckCircle className="w-4 h-4 text-[#48b88d] mt-0.5 shrink-0" />
              ) : (
                <XCircle className="w-4 h-4 text-[#df6448] mt-0.5 shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                <div className="font-serif font-bold text-sm">{resultMessage.text}</div>
                {resultMessage.details && (
                  <div className="text-[11px] opacity-90 mt-0.5 font-sans leading-relaxed">
                    {resultMessage.details}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
