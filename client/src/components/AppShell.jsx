import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  Home,
  Users,
  Mic,
  ClipboardCheck,
  Wallet,
  Languages,
  HelpCircle,
  MapPin,
  Building2,
  ArrowRight,
  HardHat,
  LogOut,
  Shield,
} from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { BrandLogo } from './BrandLogo.jsx';

export function formatReadableDate(dateStr) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(dt);
}

export function AppShell({ children }) {
  const { t, langMeta, user, company, logout, sites, siteId, setSiteId, businessDate } = useApp();

  const initials = (user?.fullName || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const navItems = [
    { to: '/', label: t.nav.home, icon: Home, end: true },
    { to: '/workers', label: t.nav.workers, icon: Users },
    { to: '/voice', label: t.nav.voice, icon: Mic, isVoice: true },
    { to: '/attendance', label: t.nav.attendance, icon: ClipboardCheck },
    { to: '/attendance/monthly', label: 'Monthly Register', icon: ClipboardCheck },
    { to: '/payments', label: t.nav.payments, icon: Wallet },
    ...(user?.role === 'contractor'
      ? [{ to: '/team', label: 'Sites & Team', icon: Shield }]
      : []),
  ];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-background text-on-background">
      {/* Desktop Fixed Left Sidebar (240px) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 bg-surface border-r border-border lg:sticky lg:top-0 lg:h-screen justify-between p-md">
        <div className="flex flex-col gap-lg">
          <Link
            to="/"
            className="flex items-center gap-compact px-sm py-xs rounded-md hover:bg-surface-subtle transition-colors"
          >
            <BrandLogo size={40} />
            <div className="min-w-0">
              <p className="font-label text-label-lg text-on-surface truncate">{t.brand}</p>
              <p className="font-label text-label-md text-text-muted truncate">
                {company?.name || user?.companyName || t.tagline}
              </p>
            </div>
          </Link>

          {/* Active Site Indicator */}
          <div className="bg-surface-subtle border border-border rounded-DEFAULT p-compact flex flex-col gap-xs">
            <span className="font-label text-label-md text-text-muted">Active Site</span>
            <div className="flex items-center gap-xs">
              <MapPin className="w-4 h-4 text-on-accent-tint shrink-0" aria-hidden="true" />
              {sites.length === 0 ? (
                <span className="font-label text-label-md text-text-muted">No sites yet</span>
              ) : (
                <select
                  aria-label="Select active construction site"
                  value={siteId}
                  onChange={(e) => setSiteId(e.target.value)}
                  className="w-full bg-transparent font-label text-label-lg text-on-surface focus:outline-none cursor-pointer"
                >
                  {sites.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {/* Primary Navigation */}
          <nav aria-label="Main Navigation" className="flex flex-col gap-xs">
            {navItems.map((item) => {
              const Icon = item.icon;
              if (item.isVoice) {
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className="flex items-center justify-between gap-compact min-h-[52px] px-compact rounded-md bg-accent text-on-accent font-label text-label-lg shadow-sm hover:brightness-95 my-xs transition-all"
                  >
                    <span className="flex items-center gap-compact">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                      <span>{item.label}</span>
                    </span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </NavLink>
                );
              }
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex items-center gap-compact min-h-[48px] px-compact rounded-md font-label text-label-lg transition-colors ${
                      isActive
                        ? 'bg-primary text-on-primary'
                        : 'text-text-secondary hover:bg-surface-subtle hover:text-on-surface'
                    }`
                  }
                >
                  <Icon className="w-5 h-5" aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer Metadata */}
        <div className="flex flex-col gap-xs pt-md border-t border-border">
          <Link
            to="/welcome"
            className="flex items-center gap-compact min-h-[40px] px-compact rounded-md text-text-secondary hover:bg-surface-subtle font-label text-label-md"
          >
            <Languages className="w-4 h-4" aria-hidden="true" />
            <span>
              {t.nav.language}: {langMeta.nativeName}
            </span>
          </Link>
          <Link
            to="/voice-states"
            className="flex items-center gap-compact min-h-[40px] px-compact rounded-md text-text-secondary hover:bg-surface-subtle font-label text-label-md"
          >
            <HelpCircle className="w-4 h-4" aria-hidden="true" />
            <span>{t.nav.voiceGuide}</span>
          </Link>
          <button
            type="button"
            onClick={logout}
            className="flex items-center gap-compact min-h-[40px] px-compact rounded-md text-on-error-tint hover:bg-error-tint font-label text-label-md text-left"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 pb-24 lg:pb-0">
        {/* Sticky Top Header */}
        <header className="sticky top-0 z-20 bg-surface border-b border-border px-sm sm:px-md lg:px-xl py-compact flex items-center justify-between gap-sm sm:gap-md">
          <div className="flex items-center gap-sm sm:gap-compact min-w-0">
            <div className="lg:hidden w-9 h-9 rounded-md bg-primary flex items-center justify-center text-accent shrink-0">
              <HardHat className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="flex items-center gap-sm min-w-0">
              <div className="inline-flex items-center gap-xs min-h-[40px] px-sm sm:px-compact rounded-DEFAULT bg-surface-subtle border border-border text-on-surface min-w-0">
                <Building2 className="w-4 h-4 text-on-accent-tint shrink-0" aria-hidden="true" />
                {sites.length === 0 ? (
                  <span className="font-label text-label-md text-text-muted">No sites yet</span>
                ) : (
                  <select
                    aria-label="Active construction site"
                    value={siteId}
                    onChange={(e) => setSiteId(e.target.value)}
                    className="bg-transparent font-label text-label-md sm:text-label-lg text-on-surface focus:outline-none cursor-pointer truncate max-w-[115px] sm:max-w-[200px] md:max-w-none"
                  >
                    {sites.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <span className="hidden md:inline font-body text-body-md text-text-secondary">
                {formatReadableDate(businessDate)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-xs sm:gap-sm shrink-0">
            <span className="hidden sm:inline-flex items-center px-sm py-xs rounded-full bg-surface-subtle border border-border font-label text-label-md text-text-secondary capitalize">
              {user?.role}
            </span>
            <Link
              to="/welcome"
              className="inline-flex items-center gap-xs min-h-[40px] px-sm sm:px-compact rounded-DEFAULT border border-border bg-surface text-on-surface font-label text-label-md hover:bg-surface-subtle"
            >
              <Languages className="w-4 h-4" aria-hidden="true" />
              <span>
                {langMeta.shortLabel}
                <span className="hidden sm:inline"> / EN</span>
              </span>
            </Link>
            <Link
              to="/profile"
              title={`${user?.fullName || 'Profile'} (${user?.role || ''})`}
              aria-label="Profile and Account Settings"
              className="w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center font-label text-label-lg hover:brightness-110"
            >
              {initials}
            </Link>
          </div>
        </header>

        <main className="p-md lg:p-xl max-w-6xl w-full mx-auto flex flex-col gap-lg">
          {children}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation */}
      <nav
        aria-label="Mobile Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-surface border-t border-border px-xs sm:px-sm pt-xs pb-[max(0.25rem,env(safe-area-inset-bottom))] flex items-center justify-around"
      >
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            `flex-1 min-w-0 flex flex-col items-center justify-center min-h-[48px] font-label text-[11px] sm:text-label-md ${
              isActive ? 'text-on-surface font-semibold' : 'text-text-muted'
            }`
          }
        >
          <Home className="w-5 h-5" aria-hidden="true" />
          <span className="truncate max-w-[64px]">{t.nav.home}</span>
        </NavLink>
        <NavLink
          to="/workers"
          className={({ isActive }) =>
            `flex-1 min-w-0 flex flex-col items-center justify-center min-h-[48px] font-label text-[11px] sm:text-label-md ${
              isActive ? 'text-on-surface font-semibold' : 'text-text-muted'
            }`
          }
        >
          <Users className="w-5 h-5" aria-hidden="true" />
          <span className="truncate max-w-[64px]">{t.nav.workers}</span>
        </NavLink>
        <NavLink
          to="/voice"
          aria-label={t.nav.voice}
          className="-mt-6 w-14 h-14 sm:w-16 sm:h-16 shrink-0 rounded-full bg-accent text-on-accent shadow-md ring-4 ring-surface flex items-center justify-center"
        >
          <Mic className="w-6 h-6 sm:w-7 sm:h-7" aria-hidden="true" />
        </NavLink>
        <NavLink
          to="/attendance"
          className={({ isActive }) =>
            `flex-1 min-w-0 flex flex-col items-center justify-center min-h-[48px] font-label text-[11px] sm:text-label-md ${
              isActive ? 'text-on-surface font-semibold' : 'text-text-muted'
            }`
          }
        >
          <ClipboardCheck className="w-5 h-5" aria-hidden="true" />
          <span className="truncate max-w-[64px]">{t.nav.attendance}</span>
        </NavLink>
        <NavLink
          to={user?.role === 'contractor' ? '/team' : '/payments'}
          className={({ isActive }) =>
            `flex-1 min-w-0 flex flex-col items-center justify-center min-h-[48px] font-label text-[11px] sm:text-label-md ${
              isActive ? 'text-on-surface font-semibold' : 'text-text-muted'
            }`
          }
        >
          {user?.role === 'contractor' ? (
            <>
              <Shield className="w-5 h-5" aria-hidden="true" />
              <span className="truncate max-w-[64px]">Team</span>
            </>
          ) : (
            <>
              <Wallet className="w-5 h-5" aria-hidden="true" />
              <span className="truncate max-w-[64px]">{t.nav.payments}</span>
            </>
          )}
        </NavLink>
      </nav>
    </div>
  );
}
