import React, { useState } from 'react';
import { Clock, LogOut, RefreshCw } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { BrandLogo } from '../components/BrandLogo.jsx';

export function PendingApprovalPage() {
  const { user, refreshSession, logout, showToast } = useApp();
  const [checking, setChecking] = useState(false);

  const handleCheck = async () => {
    setChecking(true);
    const res = await refreshSession();
    setChecking(false);
    if (res?.user?.status === 'active') {
      showToast('Account approved!', 'success');
    } else {
      showToast('Still awaiting contractor verification.', 'error');
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between px-md py-xl bg-background text-on-background">
      <header className="max-w-lg w-full mx-auto flex items-center justify-between">
        <div className="flex items-center gap-compact">
          <BrandLogo size={42} />
          <span className="font-headline text-headline-md">Haajari Voice AI</span>
        </div>
        <button
          type="button"
          onClick={logout}
          className="inline-flex items-center gap-xs min-h-[40px] px-compact rounded-DEFAULT border border-border bg-surface font-label text-label-md hover:bg-surface-subtle"
        >
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </button>
      </header>

      <main className="max-w-lg w-full mx-auto my-lg">
        <section className="bg-surface border border-border rounded-lg p-lg lg:p-xl text-center flex flex-col items-center gap-md shadow-sm">
          <div className="w-16 h-16 rounded-full bg-accent-tint text-on-accent-tint flex items-center justify-center">
            <Clock className="w-8 h-8" />
          </div>
          <h1 className="font-headline text-headline-lg text-on-surface">
            Verification Pending
          </h1>
          <p className="font-body text-body-md text-text-secondary">
            Hello <strong>{user?.fullName}</strong>, your supervisor account for{' '}
            <strong>{user?.companyName || 'your company'}</strong> is waiting for verification and site assignment by the company Contractor.
          </p>
          <p className="font-label text-label-md text-text-muted">
            Ask your Contractor to authorize your email (<strong>{user?.email}</strong>) under Team &amp; Sites.
          </p>
          <button
            type="button"
            disabled={checking}
            onClick={handleCheck}
            className="min-h-[48px] px-xl rounded-md bg-accent text-on-accent font-label text-label-lg inline-flex items-center gap-sm hover:brightness-95"
          >
            <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
            <span>{checking ? 'Checking...' : 'Check Approval Status'}</span>
          </button>
        </section>
      </main>

      <footer className="max-w-lg w-full mx-auto text-center text-text-muted font-label text-label-md">
        Powered by Deep IT Labs
      </footer>
    </div>
  );
}
