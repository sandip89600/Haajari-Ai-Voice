import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, KeyRound, Loader2 } from 'lucide-react';
import { authService } from '../services/dataService.js';
import { useApp } from '../context/AppContext.jsx';
import { BrandLogo } from '../components/BrandLogo.jsx';

export function ForgotPasswordPage() {
  const { showToast } = useApp();
  const navigate = useNavigate();

  const [step, setStep] = useState('request'); // request | reset
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [info, setInfo] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRequest = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);
    try {
      const res = await authService.forgotPassword({ email: email.trim() });
      setInfo(res.message);
      if (res.devResetToken) {
        setToken(res.devResetToken);
      }
      setStep('reset');
    } catch (err) {
      setError(err.message || 'Request failed');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setError('');
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await authService.resetPassword({ token: token.trim(), password, confirmPassword });
      showToast(res.message || 'Password updated!', 'success');
      navigate('/login');
    } catch (err) {
      setError(err.message || 'Password reset failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between px-md py-xl bg-background text-on-background">
      <header className="max-w-md w-full mx-auto flex items-center justify-between">
        <Link to="/login" className="flex items-center gap-compact">
          <BrandLogo size={42} />
          <span className="font-headline text-headline-md">Haajari Voice AI</span>
        </Link>
      </header>

      <main className="max-w-md w-full mx-auto my-lg">
        <section className="bg-surface border border-border rounded-lg p-lg lg:p-xl shadow-sm flex flex-col gap-md">
          <Link
            to="/login"
            className="inline-flex items-center gap-xs font-label text-label-md text-text-secondary hover:text-on-surface"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Login</span>
          </Link>

          <h1 className="font-headline text-headline-lg text-on-surface">
            {step === 'request' ? 'Forgot Password' : 'Reset Password'}
          </h1>

          {info && (
            <div className="p-md rounded-DEFAULT bg-success-tint text-on-success-tint font-body text-body-md">
              {info}
            </div>
          )}
          {error && (
            <div role="alert" className="p-md rounded-DEFAULT bg-error-tint text-on-error-tint font-body text-body-md">
              {error}
            </div>
          )}

          {step === 'request' ? (
            <form onSubmit={handleRequest} className="flex flex-col gap-md">
              <label className="flex flex-col gap-xs">
                <span className="font-label text-label-md text-text-secondary">Registered Email</span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="min-h-[48px] px-md rounded-DEFAULT border border-border-strong"
                />
              </label>
              <button
                type="submit"
                disabled={loading}
                className="min-h-[52px] rounded-md bg-accent text-on-accent font-label text-label-lg inline-flex items-center justify-center gap-sm"
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <KeyRound className="w-5 h-5" />}
                <span>Send Reset Token</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleReset} className="flex flex-col gap-md">
              <label className="flex flex-col gap-xs">
                <span className="font-label text-label-md text-text-secondary">Reset Token</span>
                <input
                  type="text"
                  required
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="Paste reset token"
                  className="min-h-[48px] px-md rounded-DEFAULT border border-border-strong"
                />
              </label>
              <label className="flex flex-col gap-xs">
                <span className="font-label text-label-md text-text-secondary">New Password</span>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 8 characters"
                  className="min-h-[48px] px-md rounded-DEFAULT border border-border-strong"
                />
              </label>
              <label className="flex flex-col gap-xs">
                <span className="font-label text-label-md text-text-secondary">Confirm Password</span>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat new password"
                  className="min-h-[48px] px-md rounded-DEFAULT border border-border-strong"
                />
              </label>
              <button
                type="submit"
                disabled={loading}
                className="min-h-[52px] rounded-md bg-accent text-on-accent font-label text-label-lg inline-flex items-center justify-center gap-sm"
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <KeyRound className="w-5 h-5" />}
                <span>Reset Password</span>
              </button>
            </form>
          )}
        </section>
      </main>

      <footer className="max-w-md w-full mx-auto text-center text-text-muted font-label text-label-md">
        Powered by Deep IT Labs
      </footer>
    </div>
  );
}
