import React, { useState } from 'react';
import { 
  User as UserIcon, 
  LogOut, 
  Calendar, 
  BookOpen, 
  TrendingUp,
  Clock,
  Award,
  AlertTriangle
} from 'lucide-react';
import { User } from '../App';

interface StudentDashboardProps {
  user: User;
  onLogout: () => void;
}

interface SubjectAttendance {
  id: string;
  subject: string;
  totalClasses: number;
  attendedClasses: number;
  percentage: number;
  lastAttended: string;
}

// Mock data
const mockSubjects: SubjectAttendance[] = [
  {
    id: '1',
    subject: 'Data Structures & Algorithms',
    totalClasses: 40,
    attendedClasses: 38,
    percentage: 95,
    lastAttended: '2025-01-20'
  },
  {
    id: '2',
    subject: 'Database Management Systems',
    totalClasses: 35,
    attendedClasses: 32,
    percentage: 91.4,
    lastAttended: '2025-01-19'
  },
  {
    id: '3',
    subject: 'Computer Networks',
    totalClasses: 30,
    attendedClasses: 25,
    percentage: 83.3,
    lastAttended: '2025-01-18'
  },
  {
    id: '4',
    subject: 'Operating Systems',
    totalClasses: 32,
    attendedClasses: 22,
    percentage: 68.8,
    lastAttended: '2025-01-15'
  },
  {
    id: '5',
    subject: 'Software Engineering',
    totalClasses: 28,
    attendedClasses: 26,
    percentage: 92.9,
    lastAttended: '2025-01-20'
  },
  {
    id: '6',
    subject: 'Computer Graphics',
    totalClasses: 25,
    attendedClasses: 20,
    percentage: 80.0,
    lastAttended: '2025-01-17'
  }
];

const StudentDashboard: React.FC<StudentDashboardProps> = ({ user, onLogout }) => {
  const [selectedPeriod, setSelectedPeriod] = useState<'semester' | 'month' | 'week'>('semester');
  const [selectedSubject, setSelectedSubject] = useState<string | null>(null);

  const subjects = mockSubjects;
  const overallAttendance = subjects.reduce((acc, curr) => acc + curr.percentage, 0) / subjects.length;
  const totalClasses = subjects.reduce((acc, curr) => acc + curr.totalClasses, 0);
  const totalAttended = subjects.reduce((acc, curr) => acc + curr.attendedClasses, 0);

  const getAttendanceColor = (percentage: number) => {
    if (percentage >= 90) return 'text-green-600';
    if (percentage >= 75) return 'text-orange-600';
    return 'text-red-600';
  };

  const getProgressBarColor = (percentage: number) => {
    if (percentage >= 90) return 'bg-green-500';
    if (percentage >= 75) return 'bg-orange-500';
    return 'bg-red-500';
  };

  const getAttendanceStatus = (percentage: number) => {
    if (percentage >= 90) return { text: 'Excellent', color: 'bg-green-100 text-green-800', icon: <Award className="h-4 w-4" /> };
    if (percentage >= 75) return { text: 'Good', color: 'bg-orange-100 text-orange-800', icon: <TrendingUp className="h-4 w-4" /> };
    return { text: 'At Risk', color: 'bg-red-100 text-red-800', icon: <AlertTriangle className="h-4 w-4" /> };
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm shadow-sm border-b border-white/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <div className="h-8 w-8 bg-indigo-600 rounded-full flex items-center justify-center">
                <UserIcon className="h-5 w-5 text-white" />
              </div>
              <div className="ml-3">
                <h1 className="text-lg font-semibold text-gray-900">Student Portal</h1>
                <p className="text-sm text-gray-500">Welcome, {user.name}</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-2 sm:space-x-4">
              <div className="hidden sm:flex items-center space-x-2">
                <Calendar className="h-4 w-4 text-gray-500" />
                <select
                  value={selectedPeriod}
                  onChange={(e) => setSelectedPeriod(e.target.value as any)}
                  className="text-xs sm:text-sm border border-gray-300 rounded-md px-2 py-1 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="semester">This Semester</option>
                  <option value="month">This Month</option>
                  <option value="week">This Week</option>
                </select>
              </div>
              <button
                onClick={onLogout}
                className="flex items-center px-2 sm:px-3 py-2 text-xs sm:text-sm font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-100 rounded-md transition-colors duration-200"
              >
                <LogOut className="h-4 w-4 mr-2" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Student Info Card */}
        <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 shadow-sm border border-white/20 mb-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between">
            <div className="flex items-center mb-4 sm:mb-0">
              <div className="h-16 w-16 bg-indigo-100 rounded-full flex items-center justify-center">
                <span className="text-xl font-bold text-indigo-600">
                  {user.name.split(' ').map(n => n[0]).join('')}
                </span>
              </div>
              <div className="ml-4">
                <h2 className="text-xl font-bold text-gray-900">{user.name}</h2>
                <div className="text-sm text-gray-500 space-y-1">
                  <p>Roll: CS001 • Reg: REG2024001</p>
                  <p>B.Tech Computer Science Engineering - Section A</p>
                  <p>Indian Institute of Technology</p>
                </div>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-500">Academic Year</p>
              <p className="text-lg font-semibold text-gray-900">2024-25</p>
            </div>
          </div>
        </div>

        {/* Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 shadow-sm border border-white/20">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Overall Attendance</p>
                <p className={`text-3xl font-bold ${getAttendanceColor(overallAttendance)}`}>
                  {overallAttendance.toFixed(1)}%
                </p>
              </div>
              <div className={`p-3 rounded-full ${getAttendanceStatus(overallAttendance).color}`}>
                {getAttendanceStatus(overallAttendance).icon}
              </div>
            </div>
            <div className="mt-4">
              <div className="flex justify-between text-xs text-gray-500 mb-1">
                <span>Progress</span>
                <span>{totalAttended}/{totalClasses} classes</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className={`h-2 rounded-full ${getProgressBarColor(overallAttendance)}`}
                  style={{ width: `${overallAttendance}%` }}
                ></div>
              </div>
            </div>
          </div>

          <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 shadow-sm border border-white/20">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Total Subjects</p>
                <p className="text-3xl font-bold text-gray-900">{subjects.length}</p>
              </div>
              <div className="p-3 rounded-full bg-blue-100">
                <BookOpen className="h-6 w-6 text-blue-600" />
              </div>
            </div>
            <p className="text-xs text-gray-500 mt-2">
              {subjects.filter(s => s.percentage >= 90).length} subjects with excellent attendance
            </p>
          </div>

          <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 shadow-sm border border-white/20">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Classes This Week</p>
                <p className="text-3xl font-bold text-gray-900">18</p>
              </div>
              <div className="p-3 rounded-full bg-green-100">
                <Clock className="h-6 w-6 text-green-600" />
              </div>
            </div>
            <p className="text-xs text-gray-500 mt-2">16 attended, 2 missed</p>
          </div>
        </div>

        {/* Subject-wise Attendance */}
        <div className="bg-white/80 backdrop-blur-sm rounded-xl shadow-sm border border-white/20 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center">
              <div>
                <h3 className="text-lg font-medium text-gray-900">Subject-wise Attendance</h3>
                <p className="text-sm text-gray-500">Your attendance record for each subject</p>
              </div>
              <div className="mt-2 sm:mt-0">
                <select
                  value={selectedPeriod}
                  onChange={(e) => setSelectedPeriod(e.target.value as any)}
                  className="text-sm border border-gray-300 rounded-md px-3 py-1 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="semester">This Semester</option>
                  <option value="month">This Month</option>
                  <option value="week">This Week</option>
                </select>
              </div>
            </div>
          </div>

          <div className="p-6">
            <div className="space-y-6">
              {subjects.map((subject) => {
                const status = getAttendanceStatus(subject.percentage);
                return (
                  <div
                    key={subject.id}
                    className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-all duration-200 cursor-pointer hover:border-indigo-300"
                    onClick={() => setSelectedSubject(selectedSubject === subject.id ? null : subject.id)}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between">
                      <div className="flex-1">
                        <h4 className="text-lg font-medium text-gray-900">{subject.subject}</h4>
                        <div className="mt-2 flex flex-col sm:flex-row sm:items-center sm:space-x-4 text-sm text-gray-500">
                          <span>Classes: {subject.attendedClasses}/{subject.totalClasses}</span>
                          <span>Last attended: {new Date(subject.lastAttended).toLocaleDateString()}</span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between sm:justify-end space-x-4 mt-4 sm:mt-0">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${status.color}`}>
                          {status.icon}
                          <span className="ml-1">{status.text}</span>
                        </span>
                        <div className="text-right">
                          <p className={`text-2xl font-bold ${getAttendanceColor(subject.percentage)}`}>
                            {subject.percentage.toFixed(1)}%
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4">
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full transition-all duration-300 ${getProgressBarColor(subject.percentage)}`}
                          style={{ width: `${subject.percentage}%` }}
                        ></div>
                      </div>
                    </div>

                    {selectedSubject === subject.id && (
                      <div className="mt-4 p-4 bg-gray-50 rounded-lg animate-fadeIn">
                        <h5 className="font-medium text-gray-900 mb-2">Detailed History</h5>
                        <div className="space-y-3">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                            <div>
                              <span className="font-medium">Classes Missed:</span>
                              <span className="ml-2">{subject.totalClasses - subject.attendedClasses}</span>
                            </div>
                            <div>
                              <span className="font-medium">Required for 75%:</span>
                              <span className="ml-2">{Math.max(0, Math.ceil(subject.totalClasses * 0.75) - subject.attendedClasses)}</span>
                            </div>
                          </div>
                          <div className="flex flex-col sm:flex-row justify-between text-sm">
                            <span>Classes Missed: {subject.totalClasses - subject.attendedClasses}</span>
                            <span>Attendance Required for 75%: {Math.max(0, Math.ceil(subject.totalClasses * 0.75) - subject.attendedClasses)}</span>
                          </div>
                          {subject.percentage < 75 && (
                            <div className="flex items-center space-x-2 text-sm text-red-600">
                              <AlertTriangle className="h-4 w-4" />
                              <span>Warning: Attendance below 75% requirement</span>
                            </div>
                          )}
                          <div className="mt-3 p-3 bg-blue-50 rounded-lg">
                            <h6 className="font-medium text-blue-900 mb-2">Recent Activity</h6>
                            <div className="text-xs text-blue-700 space-y-1">
                              <p>Jan 20: Present (09:15 AM)</p>
                              <p>Jan 19: Present (09:10 AM)</p>
                              <p>Jan 18: Late (09:25 AM)</p>
                              <p>Jan 17: Absent</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentDashboard;