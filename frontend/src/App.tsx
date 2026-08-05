import React from 'react';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { SocketProvider } from './contexts/SocketContext';
import { NotificationProvider } from './contexts/NotificationContext';
import LoginPage from './components/LoginPage';
import AdminDashboard from './components/AdminDashboard';
import TeacherDashboardIntegrated from './components/TeacherDashboardIntegrated';
import StudentDashboard from './components/StudentDashboard';
import RecognitionKiosk from './components/RecognitionKiosk';

// Legacy type exports for backward compatibility with existing components
// These will be replaced gradually as components are updated
export interface User {
  id: string;
  username: string;
  role: 'admin' | 'teacher' | 'student';
  name: string;
}

export interface Student {
  id: string;
  name: string;
  rollNumber: string;
  regdNumber: string;
  college: string;
  class: string;
  section: string;
  email: string;
  phone: string;
  status: 'present' | 'absent' | 'late';
  entryTime?: string;
  exitTime?: string;
  notes?: string;
  subjects: { [key: string]: SubjectAttendance };
}

export interface SubjectAttendance {
  totalClasses: number;
  attendedClasses: number;
  percentage: number;
  lastAttended: string;
  status: 'present' | 'absent' | 'late';
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  date: string;
  status: 'present' | 'absent' | 'late';
  subject: string;
  entryTime?: string;
  exitTime?: string;
  notes?: string;
}

/**
 * Main app component with authentication logic
 */
function AppContent() {
  const { user, loading, logout } = useAuth();

  // Check if accessing kiosk route (public, no auth required)
  if (window.location.pathname === '/kiosk') {
    return <RecognitionKiosk />;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  // Convert user to legacy format for existing components
  const legacyUser: User = {
    id: user.id.toString(),
    username: user.username,
    role: user.role as 'admin' | 'teacher' | 'student',
    name: user.name,
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {user.role === 'admin' ? (
        <AdminDashboard user={legacyUser} onLogout={logout} />
      ) : user.role === 'teacher' ? (
        <TeacherDashboardIntegrated user={legacyUser} onLogout={logout} />
      ) : (
        <StudentDashboard user={legacyUser} onLogout={logout} />
      )}
    </div>
  );
}

/**
 * Root app component with all context providers
 */
function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <NotificationProvider>
          <AppContent />
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: '#363636',
                color: '#fff',
              },
              success: {
                duration: 3000,
                iconTheme: {
                  primary: '#10b981',
                  secondary: '#fff',
                },
              },
              error: {
                duration: 5000,
                iconTheme: {
                  primary: '#ef4444',
                  secondary: '#fff',
                },
              },
            }}
          />
        </NotificationProvider>
      </SocketProvider>
    </AuthProvider>
  );
}

export default App;