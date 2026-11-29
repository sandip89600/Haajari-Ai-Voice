import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Eye, EyeOff, LogIn, Loader2 } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { BrandLogo } from '../components/BrandLogo.jsx';

export function LoginPage() {
  const { login, showToast } = useApp();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const session = await login({ email: email.trim(), password, rememberMe });
      if (session?.user?.status === 'pending') {
        navigate('/pending-approval', { replace: true });
      } else {
        showToast('Welcome back!', 'success');
        navigate('/', { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between px-md py-xl bg-background text-on-background">
      <header className="max-w-md w-full mx-auto flex items-center justify-between">
        <Link to="/welcome" className="flex items-center gap-compact">
          <BrandLogo size={42} />
          <div>
            <p className="font-headline text-headline-md text-on-background">Haajari Voice AI</p>
            <p className="font-label text-label-md text-text-muted">Speak. Manage. Build.</p>
          </div>
        </Link>
      </header>

      <main className="max-w-md w-full mx-auto my-lg">
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="bg-surface border border-border rounded-lg p-lg lg:p-xl shadow-sm flex flex-col gap-lg"
        >
          <div>
            <h1 className="font-headline text-headline-lg text-on-surface">Sign in to your account</h1>
            <p className="font-body text-body-md text-text-secondary">
              Access your company sites, attendance, and voice ledger.
            </p>
          </div>

          {error && (
            <div role="alert" className="p-md rounded-DEFAULT bg-error-tint text-on-error-tint font-body text-body-md">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-md">
            <label className="flex flex-col gap-xs">
              <span className="font-label text-label-md text-text-secondary">Email Address</span>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                className="min-h-[48px] px-md rounded-DEFAULT border border-border-strong bg-surface text-on-surface"
              />
            </label>

            <label className="flex flex-col gap-xs">
              <span className="font-label text-label-md text-text-secondary">Password</span>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full min-h-[48px] pl-md pr-12 rounded-DEFAULT border border-border-strong bg-surface text-on-surface"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center text-text-muted hover:text-on-surface"
                >
                  {showPass ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </label>

            <div className="flex items-center justify-between gap-sm">
              <label className="inline-flex items-center gap-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-border-strong"
                />
                <span className="font-body text-body-md text-text-secondary">Remember me</span>
              </label>
              <Link
                to="/forgot-password"
                className="font-label text-label-md text-on-surface hover:underline"
              >
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="min-h-[52px] px-lg rounded-md bg-accent text-on-accent font-label text-label-lg inline-flex items-center justify-center gap-sm hover:brightness-95 disabled:opacity-60"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <LogIn className="w-5 h-5" />}
              <span>{loading ? 'Signing in...' : 'Sign In'}</span>
            </button>
          </form>

          <p className="text-center font-body text-body-md text-text-secondary">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="font-label text-label-lg text-on-surface hover:underline">
              Create account
            </Link>
          </p>
        </motion.section>
      </main>

      <footer className="max-w-md w-full mx-auto text-center text-text-muted font-label text-label-md">
        Powered by Deep IT Labs
      </footer>
    </div>
  );
}
