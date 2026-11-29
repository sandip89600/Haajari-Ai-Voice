import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { AppProvider, useApp } from './context/AppContext.jsx';
import { WelcomePage } from './pages/WelcomePage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage.jsx';
import { PendingApprovalPage } from './pages/PendingApprovalPage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { VoiceAssistantPage } from './pages/VoiceAssistantPage.jsx';
import { SmartConfirmationPage } from './pages/SmartConfirmationPage.jsx';
import { SuccessPage } from './pages/SuccessPage.jsx';
import { WorkersPage } from './pages/WorkersPage.jsx';
import { AttendancePage } from './pages/AttendancePage.jsx';
import { MonthlyRegisterPage } from './pages/MonthlyRegisterPage.jsx';
import { PaymentsPage } from './pages/PaymentsPage.jsx';
import { TeamSitesPage } from './pages/TeamSitesPage.jsx';
import { ProfilePage } from './pages/ProfilePage.jsx';
import { VoiceStatesPage } from './pages/VoiceStatesPage.jsx';

function ToastBanner() {
  const { toast } = useApp();
  if (!toast) return null;

  const isError = toast.tone === 'error';
  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-24 lg:bottom-6 right-4 z-50 px-md py-compact rounded-md shadow-lg font-label text-label-lg border ${
        isError
          ? 'bg-error-tint text-on-error-tint border-error/30'
          : 'bg-primary text-on-primary border-border'
      }`}
    >
      {toast.message}
    </div>
  );
}

function ProtectedRoute({ children }) {
  const { user, authLoading } = useApp();
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-10 h-10 border-4 border-accent border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (user.status === 'pending') return <Navigate to="/pending-approval" replace />;
  return children;
}

function GuestOnlyRoute({ children }) {
  const { user, authLoading } = useApp();
  if (authLoading) return null;
  if (user) {
    if (user.status === 'pending') return <Navigate to="/pending-approval" replace />;
    return <Navigate to="/" replace />;
  }
  return children;
}

function PendingOnlyRoute({ children }) {
  const { user, authLoading } = useApp();
  if (authLoading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (user.status !== 'pending') return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AppProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/welcome" element={<WelcomePage />} />
            <Route path="/login" element={<GuestOnlyRoute><LoginPage /></GuestOnlyRoute>} />
            <Route path="/register" element={<GuestOnlyRoute><RegisterPage /></GuestOnlyRoute>} />
            <Route path="/forgot-password" element={<GuestOnlyRoute><ForgotPasswordPage /></GuestOnlyRoute>} />
            <Route path="/pending-approval" element={<PendingOnlyRoute><PendingApprovalPage /></PendingOnlyRoute>} />

            <Route path="/" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
            <Route path="/voice" element={<ProtectedRoute><VoiceAssistantPage /></ProtectedRoute>} />
            <Route path="/confirm" element={<ProtectedRoute><SmartConfirmationPage /></ProtectedRoute>} />
            <Route path="/success" element={<ProtectedRoute><SuccessPage /></ProtectedRoute>} />
            <Route path="/workers" element={<ProtectedRoute><WorkersPage /></ProtectedRoute>} />
            <Route path="/attendance" element={<ProtectedRoute><AttendancePage /></ProtectedRoute>} />
            <Route path="/attendance/monthly" element={<ProtectedRoute><MonthlyRegisterPage /></ProtectedRoute>} />
            <Route path="/payments" element={<ProtectedRoute><PaymentsPage /></ProtectedRoute>} />
            <Route path="/team" element={<ProtectedRoute><TeamSitesPage /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
            <Route path="/voice-states" element={<ProtectedRoute><VoiceStatesPage /></ProtectedRoute>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <ToastBanner />
        </BrowserRouter>
      </AppProvider>
    </MotionConfig>
  );
}
