import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { AppProvider, useApp } from './context/AppContext.jsx';
import { WelcomePage } from './pages/WelcomePage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { VoiceAssistantPage } from './pages/VoiceAssistantPage.jsx';
import { SmartConfirmationPage } from './pages/SmartConfirmationPage.jsx';
import { SuccessPage } from './pages/SuccessPage.jsx';
import { WorkersPage } from './pages/WorkersPage.jsx';
import { AttendancePage } from './pages/AttendancePage.jsx';
import { PaymentsPage } from './pages/PaymentsPage.jsx';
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

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AppProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/welcome" element={<WelcomePage />} />
            <Route path="/" element={<DashboardPage />} />
            <Route path="/voice" element={<VoiceAssistantPage />} />
            <Route path="/confirm" element={<SmartConfirmationPage />} />
            <Route path="/success" element={<SuccessPage />} />
            <Route path="/workers" element={<WorkersPage />} />
            <Route path="/attendance" element={<AttendancePage />} />
            <Route path="/payments" element={<PaymentsPage />} />
            <Route path="/voice-states" element={<VoiceStatesPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <ToastBanner />
        </BrowserRouter>
      </AppProvider>
    </MotionConfig>
  );
}
