import React, { useState, useEffect, useRef } from 'react';
import { Camera, Users, CheckCircle, Clock, Wifi, WifiOff } from 'lucide-react';
import kioskAPI from '../services/kioskAPI';

interface DetectedStudent {
  student_id: number;
  student_name: string;
  confidence: number;
  timestamp?: string;
}

/**
 * RecognitionKiosk - Full-screen standalone interface for door/gate placement
 * Auto-polls recognition status and displays live camera feed
 * Public access - no authentication required
 */
const RecognitionKiosk: React.FC = () => {
  const [isActive, setIsActive] = useState(false);
  const [detectedStudents, setDetectedStudents] = useState<DetectedStudent[]>([]);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());
  const [isConnected, setIsConnected] = useState(true);
  const [currentTime, setCurrentTime] = useState<Date>(new Date());
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const videoFeedUrl = kioskAPI.getVideoFeedUrl();

  // Poll recognition status
  useEffect(() => {
    const pollStatus = async () => {
      try {
        const status = await kioskAPI.getStatus();

        setIsConnected(true);
        setIsActive(status.status === 'active');

        if (status.current_detections && status.current_detections.length > 0) {
          setDetectedStudents(status.current_detections);
          setLastUpdate(new Date());
        }
      } catch (err) {
        console.error('Failed to poll status:', err);
        setIsConnected(false);
      }
    };

    // Poll every 2 seconds
    pollStatus();
    pollIntervalRef.current = setInterval(pollStatus, 2000);

    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }
    };
  }, []);

  // Update clock every second
  useEffect(() => {
    const clockInterval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(clockInterval);
  }, []);

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    });
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-indigo-900 to-purple-900 text-white">
      {/* Header Bar */}
      <div className="bg-black/40 backdrop-blur-md border-b border-white/10">
        <div className="px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-xl">
              <Camera className="h-10 w-10" />
            </div>
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Attendance Kiosk</h1>
              <p className="text-sm text-gray-300 mt-1">Face Recognition System</p>
            </div>
          </div>

          <div className="flex items-center gap-8">
            {/* Connection Status */}
            <div className="flex items-center gap-2">
              {isConnected ? (
                <>
                  <Wifi className="h-6 w-6 text-green-400" />
                  <span className="text-sm font-medium text-green-400">Connected</span>
                </>
              ) : (
                <>
                  <WifiOff className="h-6 w-6 text-red-400" />
                  <span className="text-sm font-medium text-red-400">Disconnected</span>
                </>
              )}
            </div>

            {/* Recognition Status */}
            <div className="flex items-center gap-3 px-4 py-2 rounded-lg bg-white/10 border border-white/20">
              {isActive ? (
                <>
                  <span className="relative flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
                  </span>
                  <span className="text-sm font-semibold text-green-400">ACTIVE</span>
                </>
              ) : (
                <>
                  <span className="h-3 w-3 rounded-full bg-gray-500"></span>
                  <span className="text-sm font-semibold text-gray-400">INACTIVE</span>
                </>
              )}
            </div>

            {/* Clock */}
            <div className="text-right">
              <div className="text-3xl font-bold tabular-nums">{formatTime(currentTime)}</div>
              <div className="text-sm text-gray-300">{formatDate(currentTime)}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="p-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 h-[calc(100vh-160px)]">
          {/* Left: Camera Feed (2/3 width) */}
          <div className="lg:col-span-2 bg-black/40 backdrop-blur-md rounded-2xl border-2 border-white/10 overflow-hidden flex flex-col">
            <div className="bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-3 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Camera className="h-6 w-6" />
                <span className="font-semibold text-lg">Live Feed</span>
              </div>
              {isActive && (
                <span className="px-3 py-1 bg-white/20 rounded-full text-sm font-medium">
                  Recording
                </span>
              )}
            </div>

            <div className="flex-1 relative bg-gray-900 flex items-center justify-center">
              {isActive ? (
                <img
                  src={videoFeedUrl}
                  alt="Camera Feed"
                  className="w-full h-full object-contain"
                  onError={() => console.error('Failed to load video feed')}
                />
              ) : (
                <div className="text-center p-12">
                  <Camera className="h-24 w-24 mx-auto mb-4 text-gray-600" />
                  <p className="text-xl font-semibold text-gray-400 mb-2">Recognition System Inactive</p>
                  <p className="text-sm text-gray-500">Waiting for admin to start recognition session...</p>
                </div>
              )}
            </div>
          </div>

          {/* Right: Detected Students (1/3 width) */}
          <div className="bg-black/40 backdrop-blur-md rounded-2xl border-2 border-white/10 overflow-hidden flex flex-col">
            <div className="bg-gradient-to-r from-green-600 to-emerald-600 px-6 py-3 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Users className="h-6 w-6" />
                <span className="font-semibold text-lg">Detected</span>
              </div>
              <span className="px-3 py-1 bg-white/20 rounded-full text-sm font-medium">
                {detectedStudents.length}
              </span>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {!isActive ? (
                <div className="text-center py-12">
                  <Users className="h-16 w-16 mx-auto mb-4 text-gray-600" />
                  <p className="text-gray-400">No active session</p>
                </div>
              ) : detectedStudents.length === 0 ? (
                <div className="text-center py-12">
                  <Clock className="h-16 w-16 mx-auto mb-4 text-gray-600 animate-pulse" />
                  <p className="text-gray-400">Waiting for faces...</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {detectedStudents.map((student, index) => (
                    <div
                      key={index}
                      className="bg-gradient-to-r from-green-500/20 to-emerald-500/20 backdrop-blur-sm border-2 border-green-400/30 rounded-xl p-4 transform transition-all hover:scale-105"
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-green-500 rounded-lg">
                            <CheckCircle className="h-6 w-6" />
                          </div>
                          <div>
                            <h3 className="text-lg font-bold text-white">{student.student_name}</h3>
                            <p className="text-sm text-gray-300">ID: {student.student_id}</p>
                          </div>
                        </div>
                      </div>

                      {/* Confidence Bar */}
                      <div className="mt-3">
                        <div className="flex items-center justify-between text-xs text-gray-300 mb-1">
                          <span>Confidence</span>
                          <span className="font-semibold">{(student.confidence * 100).toFixed(1)}%</span>
                        </div>
                        <div className="w-full bg-gray-700 rounded-full h-2 overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-green-400 to-emerald-400 transition-all duration-500"
                            style={{ width: `${student.confidence * 100}%` }}
                          ></div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Last Update */}
            {detectedStudents.length > 0 && (
              <div className="px-6 py-3 bg-white/5 border-t border-white/10">
                <div className="flex items-center justify-center gap-2 text-xs text-gray-400">
                  <Clock className="h-4 w-4" />
                  <span>Last updated: {formatTime(lastUpdate)}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="fixed bottom-0 left-0 right-0 bg-black/40 backdrop-blur-md border-t border-white/10 px-8 py-3">
        <div className="flex items-center justify-between text-sm text-gray-400">
          <span>AI-Powered Student Attendance System</span>
          <span>Kiosk Mode - Public Interface</span>
        </div>
      </div>
    </div>
  );
};

export default RecognitionKiosk;
