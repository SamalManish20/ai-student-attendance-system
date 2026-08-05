import React, { useState, useEffect } from 'react';
import {
  Users,
  Clock,
  Download,
  Edit3,
  LogOut,
  Calendar,
  Search,
  CheckCircle,
  XCircle,
  AlertCircle,
  Plus,
  UserPlus
} from 'lucide-react';
import { User } from '../App';
import { studentAPI, attendanceAPI, subjectAPI } from '../services/api';
import { useSocket } from '../contexts/SocketContext';
import StudentRegistration from './StudentRegistration';
import AttendanceModal from './AttendanceModal';
import toast from 'react-hot-toast';
import type { Student, AttendanceLog, Subject as SubjectType } from '../types';

interface TeacherDashboardProps {
  user: User;
  onLogout: () => void;
}

const TeacherDashboardIntegrated: React.FC<TeacherDashboardProps> = ({ user, onLogout }) => {
  // State management
  const [students, setStudents] = useState<Student[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceLog[]>([]);
  const [subjects, setSubjects] = useState<SubjectType[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<number | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'present' | 'absent' | 'late'>('all');
  const [filterSection, setFilterSection] = useState<string>('all');
  const [currentTime, setCurrentTime] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [showRegistrationModal, setShowRegistrationModal] = useState(false);
  const [selectedAttendance, setSelectedAttendance] = useState<AttendanceLog | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);

  // Socket for real-time updates
  const { onAttendanceMarked, onAttendanceUpdated } = useSocket();

  // Clock update
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch initial data
  useEffect(() => {
    fetchInitialData();
  }, []);

  // Fetch data when subject changes
  useEffect(() => {
    if (selectedSubject) {
      fetchAttendance();
    }
  }, [selectedSubject]);

  // Listen for real-time attendance updates
  useEffect(() => {
    const cleanup1 = onAttendanceMarked((data) => {
      toast.success(`Attendance marked for ${data.count} students`);
      fetchAttendance();
    });

    const cleanup2 = onAttendanceUpdated((data) => {
      setAttendanceRecords(prev => {
        const index = prev.findIndex(a => a.id === data.attendance.id);
        if (index !== -1) {
          const updated = [...prev];
          updated[index] = data.attendance;
          return updated;
        }
        return [...prev, data.attendance];
      });
    });

    return () => {
      cleanup1?.();
      cleanup2?.();
    };
  }, [onAttendanceMarked, onAttendanceUpdated]);

  const fetchInitialData = async () => {
    try {
      setLoading(true);

      // Fetch subjects and students in parallel
      const [subjectsRes, studentsRes] = await Promise.all([
        subjectAPI.getAll(),
        studentAPI.getAll()
      ]);

      setSubjects(subjectsRes.subjects);
      setStudents(studentsRes.students);

      // Select first subject by default
      if (subjectsRes.subjects.length > 0) {
        setSelectedSubject(subjectsRes.subjects[0].id);
      }
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || err.message || 'Failed to fetch data';
      toast.error(errorMessage);
      console.error('Fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchAttendance = async () => {
    if (!selectedSubject) return;

    try {
      const today = new Date().toISOString().split('T')[0];
      const response = await attendanceAPI.getRecords({
        subject_id: selectedSubject,
        date: today
      });

      setAttendanceRecords(response.attendance);
    } catch (err: any) {
      console.error('Fetch attendance error:', err);
    }
  };

  // Get attendance status for a student
  const getStudentStatus = (studentId: number): 'present' | 'absent' | 'late' | undefined => {
    const record = attendanceRecords.find(a => a.student_id === studentId);
    return record?.status as any;
  };

  // Filter students
  const filteredStudents = students.filter(student => {
    const matchesSearch = student.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         student.roll_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         student.reg_number?.toLowerCase().includes(searchTerm.toLowerCase());

    const studentStatus = getStudentStatus(student.id);
    const matchesFilter = filterStatus === 'all' || studentStatus === filterStatus;
    const matchesSection = filterSection === 'all' || student.section === filterSection;

    return matchesSearch && matchesFilter && matchesSection;
  });

  // Calculate stats
  const presentCount = attendanceRecords.filter(a => a.status === 'present').length;
  const absentCount = students.length - attendanceRecords.length;
  const lateCount = attendanceRecords.filter(a => a.status === 'late').length;
  const attendanceRate = students.length > 0
    ? ((presentCount + lateCount) / students.length * 100).toFixed(1)
    : '0.0';

  // Status helpers
  const getStatusIcon = (status?: string) => {
    switch (status) {
      case 'present':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'absent':
        return <XCircle className="h-5 w-5 text-red-500" />;
      case 'late':
        return <AlertCircle className="h-5 w-5 text-orange-500" />;
      default:
        return <XCircle className="h-5 w-5 text-gray-400" />;
    }
  };

  const getStatusColor = (status?: string) => {
    switch (status) {
      case 'present':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'absent':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'late':
        return 'bg-orange-100 text-orange-800 border-orange-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  // Export to CSV
  const exportToCSV = async () => {
    if (!selectedSubject) {
      toast.error('Please select a subject');
      return;
    }

    try {
      const today = new Date().toISOString().split('T')[0];
      const blob = await attendanceAPI.export({
        subject_id: selectedSubject,
        date: today
      });

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `attendance_${today}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);

      toast.success('Attendance exported successfully');
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || err.message || 'Export failed';
      toast.error(errorMessage);
    }
  };

  // Handle opening edit modal
  const handleEditAttendance = (student: Student) => {
    // Find the attendance record for this student
    const attendanceRecord = attendanceRecords.find(
      record => record.student_id === student.id
    );

    if (attendanceRecord) {
      setSelectedAttendance(attendanceRecord);
      setShowEditModal(true);
    } else {
      toast.error('No attendance record found for this student');
    }
  };

  // Handle attendance update completion
  const handleAttendanceUpdated = () => {
    fetchAttendance(); // Refresh attendance data
    setShowEditModal(false);
    setSelectedAttendance(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm shadow-sm border-b border-white/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <div className="h-8 w-8 bg-indigo-600 rounded-full flex items-center justify-center">
                <Users className="h-5 w-5 text-white" />
              </div>
              <div className="ml-3">
                <h1 className="text-lg font-semibold text-gray-900">Teacher Dashboard</h1>
                <p className="text-sm text-gray-500">Welcome, {user.name}</p>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <div className="text-sm text-gray-600">
                <Clock className="inline h-4 w-4 mr-1" />
                {currentTime.toLocaleTimeString()}
              </div>
              <button
                onClick={onLogout}
                className="flex items-center px-3 py-2 text-sm font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-100 rounded-md transition-colors duration-200"
              >
                <LogOut className="h-4 w-4 mr-2" />
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 shadow-md border border-white/20">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <CheckCircle className="h-8 w-8 text-green-500" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Present</p>
                <p className="text-2xl font-bold text-gray-900">{presentCount}</p>
              </div>
            </div>
          </div>

          <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 shadow-md border border-white/20">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <XCircle className="h-8 w-8 text-red-500" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Absent</p>
                <p className="text-2xl font-bold text-gray-900">{absentCount}</p>
              </div>
            </div>
          </div>

          <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 shadow-md border border-white/20">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <AlertCircle className="h-8 w-8 text-orange-500" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Late</p>
                <p className="text-2xl font-bold text-gray-900">{lateCount}</p>
              </div>
            </div>
          </div>

          <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 shadow-md border border-white/20">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Users className="h-8 w-8 text-blue-500" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Attendance Rate</p>
                <p className="text-2xl font-bold text-gray-900">{attendanceRate}%</p>
              </div>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="bg-white/80 backdrop-blur-sm rounded-xl p-4 sm:p-6 shadow-md border border-white/20 mb-8">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center space-y-4 lg:space-y-0">
            <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4 flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search students..."
                  className="w-full sm:w-64 pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              <select
                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                value={selectedSubject || ''}
                onChange={(e) => setSelectedSubject(Number(e.target.value))}
              >
                <option value="">Select Subject</option>
                {subjects.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.name} ({subject.code})
                  </option>
                ))}
              </select>

              <select
                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value as any)}
              >
                <option value="all">All Status</option>
                <option value="present">Present</option>
                <option value="absent">Absent</option>
                <option value="late">Late</option>
              </select>

              <select
                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                value={filterSection}
                onChange={(e) => setFilterSection(e.target.value)}
              >
                <option value="all">All Sections</option>
                <option value="A">Section A</option>
                <option value="B">Section B</option>
                <option value="C">Section C</option>
                <option value="D">Section D</option>
              </select>
            </div>

            <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-2 w-full lg:w-auto">
              <button
                onClick={() => setShowRegistrationModal(true)}
                className="flex items-center justify-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors duration-200"
              >
                <UserPlus className="h-4 w-4 mr-2" />
                Register Student
              </button>
              <button
                onClick={exportToCSV}
                disabled={!selectedSubject}
                className="flex items-center justify-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Download className="h-4 w-4 mr-2" />
                Export CSV
              </button>
            </div>
          </div>
        </div>

        {/* Students Table */}
        <div className="bg-white/80 backdrop-blur-sm rounded-xl shadow-md border border-white/20 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center">
              <div>
                <h3 className="text-lg font-medium text-gray-900">Student Attendance</h3>
                <p className="text-sm text-gray-500">Today's attendance records</p>
              </div>
              <div className="mt-2 sm:mt-0 text-sm text-gray-600">
                Total Students: {filteredStudents.length}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50/50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Student
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden sm:table-cell">
                    Details
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden md:table-cell">
                    Section
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white/50 divide-y divide-gray-200">
                {filteredStudents.map((student) => {
                  const status = getStudentStatus(student.id);

                  return (
                    <tr key={student.id} className="hover:bg-gray-50/50 transition-colors duration-200">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="h-10 w-10 flex-shrink-0">
                            <div className="h-10 w-10 rounded-full bg-indigo-100 flex items-center justify-center">
                              <span className="text-sm font-medium text-indigo-600">
                                {student.name?.charAt(0) || 'S'}
                              </span>
                            </div>
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-medium text-gray-900">{student.name}</div>
                            <div className="text-xs text-gray-500">{student.roll_number}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 hidden sm:table-cell">
                        <div>
                          <div className="text-sm text-gray-900">{student.class_name}</div>
                          <div className="text-xs text-gray-500">{student.reg_number}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(status)}`}>
                          {getStatusIcon(status)}
                          <span className="ml-1 capitalize">{status || 'absent'}</span>
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 hidden md:table-cell">
                        {student.section}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <button
                          onClick={() => handleEditAttendance(student)}
                          className="inline-flex items-center px-3 py-1.5 bg-indigo-50 text-indigo-600 hover:bg-indigo-100 rounded-lg transition-colors duration-200"
                          title="Edit Attendance"
                        >
                          <Edit3 className="h-4 w-4 mr-1" />
                          <span className="hidden sm:inline">Edit</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {filteredStudents.length === 0 && (
            <div className="text-center py-8">
              <p className="text-gray-500">No students found matching your criteria.</p>
            </div>
          )}
        </div>
      </div>

      {/* Student Registration Modal */}
      <StudentRegistration
        isOpen={showRegistrationModal}
        onClose={() => setShowRegistrationModal(false)}
        onSuccess={() => {
          fetchInitialData(); // Refresh student list
          toast.success('Student registered successfully!');
        }}
      />

      {/* Attendance Edit Modal */}
      <AttendanceModal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          setSelectedAttendance(null);
        }}
        attendance={selectedAttendance}
        onUpdate={handleAttendanceUpdated}
      />
    </div>
  );
};

export default TeacherDashboardIntegrated;
