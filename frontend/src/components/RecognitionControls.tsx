import React, { useState, useEffect } from 'react';
import { Play, Square, Users, CheckCircle, AlertCircle } from 'lucide-react';
import { recognitionAPI, subjectAPI } from '../services/api';
import toast from 'react-hot-toast';
import type { Subject, RecognitionResult } from '../types';

interface RecognitionControlsProps {
  onSessionStart?: (subjectId: number) => void;
  onSessionStop?: () => void;
  onRecognitionUpdate?: (results: RecognitionResult[]) => void;
}

/**
 * Recognition Controls component for teacher dashboard
 */
const RecognitionControls: React.FC<RecognitionControlsProps> = ({
  onSessionStart,
  onSessionStop,
  onRecognitionUpdate,
}) => {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState<number | null>(null);
  const [isSessionActive, setIsSessionActive] = useState(false);
  const [recognizedCount, setRecognizedCount] = useState(0);
  const [currentDetections, setCurrentDetections] = useState<RecognitionResult[]>([]);
  const [loading, setLoading] = useState(false);

  /**
   * Fetch subjects on mount
   */
  useEffect(() => {
    const fetchSubjects = async () => {
      try {
        const response = await subjectAPI.getAll();
        setSubjects(response.subjects);

        // Select first subject by default
        if (response.subjects.length > 0) {
          setSelectedSubjectId(response.subjects[0].id);
        }
      } catch (err) {
        console.error('Failed to fetch subjects:', err);
        toast.error('Failed to load subjects');
      }
    };

    fetchSubjects();
  }, []);

  /**
   * Check recognition session status
   */
  useEffect(() => {
    const checkStatus = async () => {
      try {
        const status = await recognitionAPI.getStatus();

        if (status.status === 'active') {
          setIsSessionActive(true);
          setSelectedSubjectId(status.subject_id || null);
          setCurrentDetections(status.current_detections || []);
          setRecognizedCount(status.total_recognitions || 0);

          // Notify parent
          if (onRecognitionUpdate && status.current_detections) {
            onRecognitionUpdate(status.current_detections);
          }
        } else {
          setIsSessionActive(false);
        }
      } catch (err) {
        // Session not active is not an error
        setIsSessionActive(false);
      }
    };

    checkStatus();
  }, [onRecognitionUpdate]);

  /**
   * Start recognition session
   */
  const handleStartSession = async () => {
    if (!selectedSubjectId) {
      toast.error('Please select a subject');
      return;
    }

    try {
      setLoading(true);

      const response = await recognitionAPI.startSession(selectedSubjectId);

      setIsSessionActive(true);
      setRecognizedCount(0);
      setCurrentDetections([]);

      toast.success(response.message || 'Recognition session started');

      // Notify parent
      if (onSessionStart) {
        onSessionStart(selectedSubjectId);
      }
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || err.message || 'Failed to start session';
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Stop recognition session
   */
  const handleStopSession = async () => {
    try {
      setLoading(true);

      const response = await recognitionAPI.stopSession();

      setIsSessionActive(false);
      setRecognizedCount(0);
      setCurrentDetections([]);

      toast.success(
        `Session stopped. ${response.summary?.unique_students || 0} unique students recognized.`
      );

      // Notify parent
      if (onSessionStop) {
        onSessionStop();
      }
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || err.message || 'Failed to stop session';
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Mark attendance for recognized students
   */
  const handleMarkAttendance = async () => {
    if (!isSessionActive) {
      toast.error('No active recognition session');
      return;
    }

    if (currentDetections.length === 0) {
      toast.error('No students detected');
      return;
    }

    try {
      setLoading(true);

      const response = await recognitionAPI.markAttendance();

      toast.success(
        `Attendance marked for ${response.marked_students.length} students`,
        { duration: 5000 }
      );

      // Show details
      if (response.marked_students.length > 0) {
        const names = response.marked_students
          .slice(0, 3)
          .map(s => s.name)
          .join(', ');

        const more = response.marked_students.length > 3
          ? ` +${response.marked_students.length - 3} more`
          : '';

        setTimeout(() => {
          toast(names + more, {
            icon: '✓',
            duration: 4000,
          });
        }, 500);
      }
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || err.message || 'Failed to mark attendance';
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-md p-6 border border-gray-200">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-800">Face Recognition</h3>
        <div className="flex items-center gap-2">
          <div
            className={`h-3 w-3 rounded-full ${
              isSessionActive ? 'bg-green-500 animate-pulse' : 'bg-gray-300'
            }`}
          ></div>
          <span className="text-sm text-gray-600">
            {isSessionActive ? 'Active' : 'Inactive'}
          </span>
        </div>
      </div>

      {/* Subject Selection */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Subject
        </label>
        <select
          value={selectedSubjectId || ''}
          onChange={(e) => setSelectedSubjectId(Number(e.target.value))}
          disabled={isSessionActive}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
        >
          <option value="">Select Subject</option>
          {subjects.map((subject) => (
            <option key={subject.id} value={subject.id}>
              {subject.name} ({subject.code})
            </option>
          ))}
        </select>
      </div>

      {/* Session Stats */}
      {isSessionActive && (
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="bg-blue-50 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-1">
              <Users className="h-4 w-4 text-blue-600" />
              <span className="text-xs font-medium text-blue-600">Detected</span>
            </div>
            <p className="text-2xl font-bold text-blue-700">{currentDetections.length}</p>
          </div>
          <div className="bg-green-50 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-1">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <span className="text-xs font-medium text-green-600">Total</span>
            </div>
            <p className="text-2xl font-bold text-green-700">{recognizedCount}</p>
          </div>
        </div>
      )}

      {/* Control Buttons */}
      <div className="space-y-3">
        {!isSessionActive ? (
          <button
            onClick={handleStartSession}
            disabled={loading || !selectedSubjectId}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
            ) : (
              <>
                <Play className="h-5 w-5" />
                Start Recognition
              </>
            )}
          </button>
        ) : (
          <>
            <button
              onClick={handleMarkAttendance}
              disabled={loading || currentDetections.length === 0}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
              ) : (
                <>
                  <CheckCircle className="h-5 w-5" />
                  Mark Attendance
                </>
              )}
            </button>

            <button
              onClick={handleStopSession}
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
              ) : (
                <>
                  <Square className="h-5 w-5" />
                  Stop Session
                </>
              )}
            </button>
          </>
        )}
      </div>

      {/* Current Detections List */}
      {isSessionActive && currentDetections.length > 0 && (
        <div className="mt-6">
          <h4 className="text-sm font-medium text-gray-700 mb-3">Currently Detected:</h4>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {currentDetections.map((detection, index) => (
              <div
                key={index}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
              >
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-indigo-100 flex items-center justify-center">
                    <span className="text-sm font-medium text-indigo-700">
                      {detection.student?.name?.charAt(0) || 'S'}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      {detection.student?.name || `Student #${detection.student_id}`}
                    </p>
                    <p className="text-xs text-gray-500">
                      Confidence: {(detection.confidence * 100).toFixed(1)}%
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Warning when no detections */}
      {isSessionActive && currentDetections.length === 0 && (
        <div className="mt-6 flex items-start gap-3 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
          <AlertCircle className="h-5 w-5 text-yellow-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-yellow-800">No Faces Detected</p>
            <p className="text-xs text-yellow-700 mt-1">
              Make sure students are visible in the camera feed
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default RecognitionControls;
