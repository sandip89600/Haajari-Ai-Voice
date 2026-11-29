import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Eye, EyeOff, UserPlus, Loader2, HardHat, ClipboardList } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { BrandLogo } from '../components/BrandLogo.jsx';

export function RegisterPage() {
  const { register, showToast } = useApp();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    mobile: '',
    companyName: '',
    role: 'contractor',
    password: '',
    confirmPassword: '',
  });
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const updateField = (field, val) => setForm((prev) => ({ ...prev, [field]: val }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const session = await register({
        ...form,
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        mobile: form.mobile.trim(),
        companyName: form.companyName.trim(),
      });

      if (session?.user?.status === 'pending') {
        showToast('Account created! Awaiting contractor verification.', 'success');
        navigate('/pending-approval', { replace: true });
      } else {
        showToast('Company & account created!', 'success');
        navigate('/', { replace: true });
      }
    } catch (err) {
      setError(err.details?.[0]?.message || err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between px-md py-xl bg-background text-on-background">
      <header className="max-w-lg w-full mx-auto flex items-center justify-between">
        <Link to="/welcome" className="flex items-center gap-compact">
          <BrandLogo size={42} />
          <div>
            <p className="font-headline text-headline-md text-on-background">Haajari Voice AI</p>
            <p className="font-label text-label-md text-text-muted">Speak. Manage. Build.</p>
          </div>
        </Link>
      </header>

      <main className="max-w-lg w-full mx-auto my-lg">
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="bg-surface border border-border rounded-lg p-lg lg:p-xl shadow-sm flex flex-col gap-lg"
        >
          <div>
            <h1 className="font-headline text-headline-lg text-on-surface">Create your account</h1>
            <p className="font-body text-body-md text-text-secondary">
              Register as a Contractor to set up your company, or as a Supervisor to join an existing one.
            </p>
          </div>

          {error && (
            <div role="alert" className="p-md rounded-DEFAULT bg-error-tint text-on-error-tint font-body text-body-md">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-md">
            {/* Role Selection */}
            <div className="flex flex-col gap-xs">
              <span className="font-label text-label-md text-text-secondary">Select Role</span>
              <div className="grid grid-cols-2 gap-sm">
                <button
                  type="button"
                  onClick={() => updateField('role', 'contractor')}
                  className={`min-h-[56px] p-compact rounded-DEFAULT border-2 flex items-center gap-sm text-left transition-colors ${
                    form.role === 'contractor'
                      ? 'bg-accent-tint border-accent text-on-surface'
                      : 'bg-surface border-border text-text-secondary'
                  }`}
                >
                  <HardHat className="w-5 h-5 shrink-0" />
                  <div>
                    <p className="font-label text-label-lg">Contractor</p>
                    <p className="font-label text-label-md text-text-muted">Owner / Admin</p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => updateField('role', 'supervisor')}
                  className={`min-h-[56px] p-compact rounded-DEFAULT border-2 flex items-center gap-sm text-left transition-colors ${
                    form.role === 'supervisor'
                      ? 'bg-accent-tint border-accent text-on-surface'
                      : 'bg-surface border-border text-text-secondary'
                  }`}
                >
                  <ClipboardList className="w-5 h-5 shrink-0" />
                  <div>
                    <p className="font-label text-label-lg">Supervisor</p>
                    <p className="font-label text-label-md text-text-muted">Site Manager</p>
                  </div>
                </button>
              </div>
              {form.role === 'supervisor' && (
                <p className="font-label text-label-md text-on-accent-tint bg-accent-tint/60 px-compact py-xs rounded-DEFAULT">
                  Supervisors must be verified and assigned to sites by the company contractor before accessing data.
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
              <label className="flex flex-col gap-xs">
                <span className="font-label text-label-md text-text-secondary">Full Name</span>
                <input
                  type="text"
                  required
                  value={form.fullName}
                  onChange={(e) => updateField('fullName', e.target.value)}
                  placeholder="Vikram Kulkarni"
                  className="min-h-[48px] px-md rounded-DEFAULT border border-border-strong bg-surface"
                />
              </label>

              <label className="flex flex-col gap-xs">
                <span className="font-label text-label-md text-text-secondary">Mobile Number</span>
                <input
                  type="tel"
                  required
                  value={form.mobile}
                  onChange={(e) => updateField('mobile', e.target.value)}
                  placeholder="9876543210"
                  className="min-h-[48px] px-md rounded-DEFAULT border border-border-strong bg-surface"
                />
              </label>
            </div>

            <label className="flex flex-col gap-xs">
              <span className="font-label text-label-md text-text-secondary">Email Address</span>
              <input
                type="email"
                required
                autoComplete="email"
                value={form.email}
                onChange={(e) => updateField('email', e.target.value)}
                placeholder="name@company.com"
                className="min-h-[48px] px-md rounded-DEFAULT border border-border-strong bg-surface"
              />
            </label>

            <label className="flex flex-col gap-xs">
              <span className="font-label text-label-md text-text-secondary">Company Name</span>
              <input
                type="text"
                required
                value={form.companyName}
                onChange={(e) => updateField('companyName', e.target.value)}
                placeholder="e.g. Kulkarni Builders Pvt Ltd"
                className="min-h-[48px] px-md rounded-DEFAULT border border-border-strong bg-surface"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
              <label className="flex flex-col gap-xs">
                <span className="font-label text-label-md text-text-secondary">Password</span>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={form.password}
                    onChange={(e) => updateField('password', e.target.value)}
                    placeholder="Min 8 characters"
                    className="w-full min-h-[48px] pl-md pr-10 rounded-DEFAULT border border-border-strong bg-surface"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    aria-label={showPass ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-text-muted"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </label>

              <label className="flex flex-col gap-xs">
                <span className="font-label text-label-md text-text-secondary">Confirm Password</span>
                <div className="relative">
                  <input
                    type={showConfirm ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={form.confirmPassword}
                    onChange={(e) => updateField('confirmPassword', e.target.value)}
                    placeholder="Repeat password"
                    className="w-full min-h-[48px] pl-md pr-10 rounded-DEFAULT border border-border-strong bg-surface"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((v) => !v)}
                    aria-label={showConfirm ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-text-muted"
                  >
                    {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </label>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="min-h-[52px] px-lg rounded-md bg-accent text-on-accent font-label text-label-lg inline-flex items-center justify-center gap-sm hover:brightness-95 disabled:opacity-60 mt-xs"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <UserPlus className="w-5 h-5" />}
              <span>{loading ? 'Creating Account...' : 'Create Account'}</span>
            </button>
          </form>

          <p className="text-center font-body text-body-md text-text-secondary">
            Already have an account?{' '}
            <Link to="/login" className="font-label text-label-lg text-on-surface hover:underline">
              Sign in
            </Link>
          </p>
        </motion.section>
      </main>

      <footer className="max-w-lg w-full mx-auto text-center text-text-muted font-label text-label-md">
        Powered by Deep IT Labs
      </footer>
    </div>
  );
}
