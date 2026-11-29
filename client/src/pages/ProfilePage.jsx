import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Save, Shield, Trash2, User as UserIcon, X } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { authService, dataService } from '../services/dataService.js';
import { AppShell } from '../components/AppShell.jsx';

export function ProfilePage() {
  const { user, company, refreshSession, logout, showToast } = useApp();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [mobile, setMobile] = useState(user?.mobile || '');
  const [companyName, setCompanyName] = useState(company?.name || user?.companyName || '');
  const [saving, setSaving] = useState(false);

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const initials = (user?.fullName || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await authService.updateProfile({ fullName: fullName.trim(), mobile: mobile.trim() });
      if (user?.role === 'contractor' && companyName.trim() && companyName.trim() !== company?.name) {
        await dataService.updateCompany({ name: companyName.trim() });
      }
      await refreshSession();
      showToast('Profile updated successfully', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to update profile', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    setDeleteError('');
    setDeleting(true);
    try {
      await authService.deleteAccount({ password: deletePassword });
      await logout();
      showToast('Account deleted permanently', 'success');
      navigate('/login', { replace: true });
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete account');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AppShell>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-md">
        <div>
          <h1 className="font-headline text-headline-lg text-on-background">Profile &amp; Account Settings</h1>
          <p className="font-body text-body-md text-text-secondary">
            Manage your personal details and company information.
          </p>
        </div>
        <button
          type="button"
          onClick={logout}
          className="inline-flex items-center justify-center gap-xs min-h-[48px] px-lg rounded-md border border-border-strong bg-surface text-on-error-tint font-label text-label-lg hover:bg-error-tint"
        >
          <LogOut className="w-5 h-5" />
          <span>Logout</span>
        </button>
      </div>

      {/* Identity Card */}
      <section className="bg-surface border border-border rounded-lg p-lg flex flex-col sm:flex-row sm:items-center justify-between gap-md">
        <div className="flex items-center gap-md">
          <div className="w-16 h-16 rounded-full bg-primary text-on-primary flex items-center justify-center font-headline text-headline-lg shrink-0">
            {initials}
          </div>
          <div>
            <h2 className="font-headline text-headline-md text-on-surface">{user?.fullName}</h2>
            <p className="font-body text-body-md text-text-secondary">{user?.email}</p>
            <div className="flex flex-wrap items-center gap-xs mt-xs">
              <span className="inline-flex items-center gap-xs px-compact py-xs rounded-full bg-accent-tint text-on-accent-tint font-label text-label-md capitalize">
                <Shield className="w-3.5 h-3.5" />
                <span>{user?.role}</span>
              </span>
              <span className="font-label text-label-md text-text-muted">
                {company?.name || user?.companyName}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Account Settings Form */}
      <form
        onSubmit={handleSave}
        className="bg-surface border border-border rounded-lg p-lg flex flex-col gap-md max-w-2xl"
      >
        <div className="flex items-center gap-xs">
          <UserIcon className="w-5 h-5 text-text-secondary" />
          <h3 className="font-headline text-headline-md text-on-surface">Account Details</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
          <label className="flex flex-col gap-xs">
            <span className="font-label text-label-md text-text-secondary">Full Name</span>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="min-h-[48px] px-md rounded-DEFAULT border border-border-strong"
            />
          </label>
          <label className="flex flex-col gap-xs">
            <span className="font-label text-label-md text-text-secondary">Mobile Number</span>
            <input
              type="tel"
              required
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              className="min-h-[48px] px-md rounded-DEFAULT border border-border-strong"
            />
          </label>
        </div>

        <label className="flex flex-col gap-xs">
          <span className="font-label text-label-md text-text-secondary">Email Address</span>
          <input
            type="email"
            disabled
            value={user?.email || ''}
            className="min-h-[48px] px-md rounded-DEFAULT border border-border bg-surface-subtle text-text-muted"
          />
        </label>

        <label className="flex flex-col gap-xs">
          <span className="font-label text-label-md text-text-secondary">Company Name</span>
          <input
            type="text"
            disabled={user?.role !== 'contractor'}
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            className={`min-h-[48px] px-md rounded-DEFAULT border ${
              user?.role === 'contractor'
                ? 'border-border-strong bg-surface'
                : 'border-border bg-surface-subtle text-text-muted'
            }`}
          />
        </label>

        <div>
          <button
            type="submit"
            disabled={saving}
            className="min-h-[48px] px-xl rounded-md bg-accent text-on-accent font-label text-label-lg inline-flex items-center gap-xs hover:brightness-95"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Changes'}</span>
          </button>
        </div>
      </form>

      {/* Danger Zone */}
      <section className="bg-surface border border-error/40 rounded-lg p-lg flex flex-col sm:flex-row sm:items-center justify-between gap-md max-w-2xl">
        <div>
          <h3 className="font-headline text-headline-md text-on-error-tint">Danger Zone</h3>
          <p className="font-body text-body-md text-text-secondary">
            {user?.role === 'contractor'
              ? 'Permanently delete your account, company, sites, workers, and all attendance/payment records.'
              : 'Permanently delete your supervisor account. Company records will not be affected.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setDeletePassword('');
            setDeleteError('');
            setDeleteModalOpen(true);
          }}
          className="min-h-[48px] px-lg rounded-md bg-error text-on-error font-label text-label-lg inline-flex items-center justify-center gap-xs hover:brightness-95 shrink-0"
        >
          <Trash2 className="w-4 h-4" />
          <span>Delete Account</span>
        </button>
      </section>

      {/* Delete Account Confirmation Modal */}
      {deleteModalOpen && (
        <div className="fixed inset-0 z-50 bg-primary/40 flex items-center justify-center p-md">
          <form
            onSubmit={handleDeleteAccount}
            className="bg-surface border border-border rounded-lg p-lg max-w-md w-full shadow-lg flex flex-col gap-md"
          >
            <header className="flex items-start justify-between gap-md">
              <div>
                <h2 className="font-headline text-headline-md text-on-error-tint">
                  Confirm Account Deletion
                </h2>
                <p className="font-body text-body-md text-text-secondary">
                  This action cannot be undone. Enter your password to permanently delete your account.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDeleteModalOpen(false)}
                aria-label="Close"
                className="w-10 h-10 rounded-md hover:bg-surface-subtle flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </header>

            {deleteError && (
              <div role="alert" className="p-sm rounded-DEFAULT bg-error-tint text-on-error-tint font-body text-body-md">
                {deleteError}
              </div>
            )}

            <label className="flex flex-col gap-xs">
              <span className="font-label text-label-md text-text-secondary">Your Password</span>
              <input
                type="password"
                required
                autoFocus
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                placeholder="Enter password to confirm"
                className="min-h-[48px] px-md rounded-DEFAULT border border-border-strong"
              />
            </label>

            <footer className="flex justify-end gap-sm pt-sm border-t border-border">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteModalOpen(false)}
                className="min-h-[48px] px-lg rounded-md border border-border-strong font-label text-label-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={deleting}
                className="min-h-[48px] px-lg rounded-md bg-error text-on-error font-label text-label-lg inline-flex items-center gap-xs disabled:opacity-60"
              >
                <Trash2 className="w-4 h-4" />
                <span>{deleting ? 'Deleting...' : 'Delete Permanently'}</span>
              </button>
            </footer>
          </form>
        </div>
      )}
    </AppShell>
  );
}
