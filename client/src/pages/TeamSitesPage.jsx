import React, { useCallback, useEffect, useState } from 'react';
import { Building2, Plus, ShieldCheck, UserCheck, Users } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { dataService } from '../services/dataService.js';
import { AppShell } from '../components/AppShell.jsx';

export function TeamSitesPage() {
  const { user, sites, refreshSites, triggerRefresh, showToast } = useApp();

  const [siteName, setSiteName] = useState('');
  const [siteLocation, setSiteLocation] = useState('');
  const [creatingSite, setCreatingSite] = useState(false);

  const [supData, setSupData] = useState({ assigned: [], pendingRequests: [] });
  const [authEmail, setAuthEmail] = useState('');
  const [selectedSiteIds, setSelectedSiteIds] = useState([]);
  const [perms, setPerms] = useState({
    canMarkAttendance: true,
    canManageWorkers: false,
    canViewReports: true,
    canRecordPayments: false,
  });

  const loadSupervisors = useCallback(async () => {
    try {
      const res = await dataService.getSupervisors();
      setSupData(res);
    } catch (err) {
      showToast(err.message || 'Failed to load supervisors', 'error');
    }
  }, [showToast]);

  useEffect(() => {
    if (user?.role === 'contractor') {
      loadSupervisors();
    }
  }, [user, loadSupervisors]);

  if (user?.role !== 'contractor') {
    return (
      <AppShell>
        <div className="bg-surface border border-border rounded-lg p-xl text-center">
          <h1 className="font-headline text-headline-md text-on-surface">Contractor Access Only</h1>
          <p className="font-body text-body-md text-text-secondary mt-xs">
            Supervisors cannot manage company sites or team permissions.
          </p>
        </div>
      </AppShell>
    );
  }

  const handleCreateSite = async (e) => {
    e.preventDefault();
    if (!siteName.trim()) return;
    setCreatingSite(true);
    try {
      await dataService.createSite({ name: siteName.trim(), location: siteLocation.trim() });
      setSiteName('');
      setSiteLocation('');
      await refreshSites();
      triggerRefresh();
      showToast('Construction site created', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to create site', 'error');
    } finally {
      setCreatingSite(false);
    }
  };

  const handleAuthorize = async (payload) => {
    try {
      await dataService.authorizeSupervisor(payload);
      setAuthEmail('');
      await loadSupervisors();
      triggerRefresh();
      showToast('Supervisor authorized and assigned', 'success');
    } catch (err) {
      showToast(err.message || 'Authorization failed', 'error');
    }
  };

  const handleToggleSite = (id) => {
    setSelectedSiteIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleUpdateSupervisor = async (supId, updates) => {
    try {
      await dataService.updateSupervisor(supId, updates);
      await loadSupervisors();
      showToast('Supervisor updated', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to update supervisor', 'error');
    }
  };

  return (
    <AppShell>
      <div className="flex flex-col gap-xs">
        <h1 className="font-headline text-headline-lg text-on-background">Sites &amp; Team Management</h1>
        <p className="font-body text-body-md text-text-secondary">
          Create construction sites, verify supervisors, and assign site permissions.
        </p>
      </div>

      {/* Construction Sites Section */}
      <section className="bg-surface border border-border rounded-lg p-lg flex flex-col gap-md">
        <div className="flex items-center gap-xs">
          <Building2 className="w-5 h-5 text-on-accent-tint" />
          <h2 className="font-headline text-headline-md text-on-surface">
            Construction Sites ({sites.length})
          </h2>
        </div>

        <form onSubmit={handleCreateSite} className="grid grid-cols-1 sm:grid-cols-3 gap-sm">
          <input
            type="text"
            required
            value={siteName}
            onChange={(e) => setSiteName(e.target.value)}
            placeholder="Site name (e.g. Skyline Towers)"
            className="min-h-[48px] px-md rounded-DEFAULT border border-border-strong"
          />
          <input
            type="text"
            value={siteLocation}
            onChange={(e) => setSiteLocation(e.target.value)}
            placeholder="Location (optional)"
            className="min-h-[48px] px-md rounded-DEFAULT border border-border-strong"
          />
          <button
            type="submit"
            disabled={creatingSite}
            className="min-h-[48px] px-lg rounded-md bg-accent text-on-accent font-label text-label-lg inline-flex items-center justify-center gap-xs hover:brightness-95"
          >
            <Plus className="w-5 h-5" />
            <span>{creatingSite ? 'Creating...' : 'Create Site'}</span>
          </button>
        </form>

        {sites.length === 0 ? (
          <p className="font-body text-body-md text-text-muted py-sm">
            No construction sites yet. Create your first site.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-sm">
            {sites.map((s) => (
              <div key={s.id} className="p-md rounded-DEFAULT border border-border bg-background">
                <p className="font-label text-label-lg text-on-surface">{s.name}</p>
                <p className="font-label text-label-md text-text-muted">
                  {s.location || 'Location not specified'}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Authorize Supervisor by Email */}
      <section className="bg-surface border border-border rounded-lg p-lg flex flex-col gap-md">
        <div className="flex items-center gap-xs">
          <UserCheck className="w-5 h-5 text-on-success-tint" />
          <h2 className="font-headline text-headline-md text-on-surface">Authorize Supervisor</h2>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAuthorize({
              email: authEmail.trim(),
              assignedSiteIds: selectedSiteIds,
              permissions: perms,
            });
          }}
          className="flex flex-col gap-md"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
            <label className="flex flex-col gap-xs">
              <span className="font-label text-label-md text-text-secondary">
                Registered Supervisor Email
              </span>
              <input
                type="email"
                required
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder="supervisor@company.com"
                className="min-h-[48px] px-md rounded-DEFAULT border border-border-strong"
              />
            </label>

            <div className="flex flex-col gap-xs">
              <span className="font-label text-label-md text-text-secondary">Assign Sites</span>
              {sites.length === 0 ? (
                <p className="font-label text-label-md text-text-muted">Create a site first</p>
              ) : (
                <div className="flex flex-wrap gap-xs">
                  {sites.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => handleToggleSite(s.id)}
                      className={`min-h-[36px] px-compact rounded-full font-label text-label-md border ${
                        selectedSiteIds.includes(s.id)
                          ? 'bg-primary text-on-primary border-primary'
                          : 'bg-surface border-border text-text-secondary'
                      }`}
                    >
                      {s.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-md">
            {[
              ['canMarkAttendance', 'Mark Attendance'],
              ['canManageWorkers', 'Manage Workers'],
              ['canViewReports', 'View Reports'],
              ['canRecordPayments', 'Record Payments'],
            ].map(([key, label]) => (
              <label key={key} className="inline-flex items-center gap-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={perms[key]}
                  onChange={(e) => setPerms((p) => ({ ...p, [key]: e.target.checked }))}
                />
                <span className="font-label text-label-md text-on-surface">{label}</span>
              </label>
            ))}
          </div>

          <div>
            <button
              type="submit"
              className="min-h-[48px] px-lg rounded-md bg-primary text-on-primary font-label text-label-lg"
            >
              Verify &amp; Authorize Supervisor
            </button>
          </div>
        </form>

        {/* Pending Requests */}
        {supData.pendingRequests.length > 0 && (
          <div className="pt-md border-t border-border flex flex-col gap-sm">
            <h3 className="font-label text-label-lg text-on-accent-tint">
              Pending Requests Matching Your Company ({supData.pendingRequests.length})
            </h3>
            {supData.pendingRequests.map((req) => (
              <div
                key={req.id}
                className="p-md rounded-DEFAULT border border-accent bg-accent-tint/40 flex flex-col sm:flex-row sm:items-center justify-between gap-sm"
              >
                <div>
                  <p className="font-label text-label-lg text-on-surface">{req.fullName}</p>
                  <p className="font-label text-label-md text-text-secondary">
                    {req.email} · {req.mobile}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleAuthorize({
                      userId: req.id,
                      assignedSiteIds: sites.map((s) => s.id),
                      permissions: perms,
                    })
                  }
                  className="min-h-[40px] px-md rounded-md bg-accent text-on-accent font-label text-label-md"
                >
                  Approve &amp; Assign All Sites
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Active Supervisors */}
      <section className="bg-surface border border-border rounded-lg p-lg flex flex-col gap-md">
        <div className="flex items-center gap-xs">
          <Users className="w-5 h-5 text-text-secondary" />
          <h2 className="font-headline text-headline-md text-on-surface">
            Company Supervisors ({supData.assigned.length})
          </h2>
        </div>

        {supData.assigned.length === 0 ? (
          <p className="font-body text-body-md text-text-muted">
            No supervisors assigned yet.
          </p>
        ) : (
          <div className="divide-y divide-border">
            {supData.assigned.map((sup) => (
              <div key={sup.id} className="py-md flex flex-col sm:flex-row sm:items-center justify-between gap-md">
                <div>
                  <div className="flex items-center gap-xs">
                    <p className="font-label text-label-lg text-on-surface">{sup.fullName}</p>
                    <span
                      className={`px-sm py-xs rounded-full font-label text-label-md ${
                        sup.status === 'active'
                          ? 'bg-success-tint text-on-success-tint'
                          : 'bg-error-tint text-on-error-tint'
                      }`}
                    >
                      {sup.status}
                    </span>
                  </div>
                  <p className="font-label text-label-md text-text-muted">
                    {sup.email} · {sup.assignedSiteIds?.length || 0} site(s) assigned
                  </p>
                </div>
                <div className="flex items-center gap-sm">
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateSupervisor(sup.id, {
                        status: sup.status === 'active' ? 'suspended' : 'active',
                      })
                    }
                    className="min-h-[40px] px-md rounded-md border border-border-strong font-label text-label-md hover:bg-surface-subtle"
                  >
                    {sup.status === 'active' ? 'Suspend' : 'Reactivate'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </AppShell>
  );
}
