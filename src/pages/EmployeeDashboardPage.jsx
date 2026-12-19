import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BriefcaseIcon,
  CheckCircleIcon,
  LayersIcon,
  SearchIcon,
  ShieldCheckIcon,
} from '../components/Icons';
import './EmployeeDashboardPage.css';

const STATUS_OPTIONS = ['Pending', 'Approved', 'Rejected'];

function formatTimestamp(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function EmployeeDashboardPage() {
  const navigate = useNavigate();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('loans'); // loans | careers
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [updatingId, setUpdatingId] = useState('');

  const fetchDashboardData = useCallback(async () => {
    const response = await fetch('/api/admin/dashboard', { credentials: 'include' });
    if (response.status === 401) {
      navigate('/employee-login', { replace: true });
      return null;
    }
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Could not load dashboard data.');
    }
    return data;
  }, [navigate]);

  useEffect(() => {
    let active = true;
    fetchDashboardData()
      .then((data) => {
        if (active && data) {
          setDashboard(data);
          setError('');
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load dashboard.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchDashboardData]);

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchDashboardData();
      if (data) setDashboard(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (appId, nextStatus) => {
    setUpdatingId(appId);
    setError('');
    try {
      const response = await fetch(
        `/api/admin/loan-applications/${encodeURIComponent(appId)}/status`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ status: nextStatus }),
        }
      );

      if (response.status === 401) {
        navigate('/employee-login', { replace: true });
        return;
      }

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error || 'Failed to update status.');
      }

      setDashboard((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          stats: payload.stats,
          loanApplications: prev.loanApplications.map((item) =>
            item.id === appId ? payload.application : item
          ),
        };
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Status update failed.');
    } finally {
      setUpdatingId('');
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }).catch(() => {});
    navigate('/employee-login', { replace: true });
  };

  const filteredLoans = useMemo(() => {
    const loans = dashboard?.loanApplications || [];
    const q = searchQuery.trim().toLowerCase();

    return loans.filter((item) => {
      if (statusFilter !== 'All' && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.id.toLowerCase().includes(q) ||
        item.fullName.toLowerCase().includes(q) ||
        item.phone.toLowerCase().includes(q) ||
        item.service.toLowerCase().includes(q) ||
        item.city.toLowerCase().includes(q) ||
        item.stateName.toLowerCase().includes(q)
      );
    });
  }, [dashboard, statusFilter, searchQuery]);

  const filteredJobs = useMemo(() => {
    const jobs = dashboard?.jobApplications || [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return jobs;
    return jobs.filter(
      (item) =>
        item.id.toLowerCase().includes(q) ||
        item.fullName.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.phone.toLowerCase().includes(q) ||
        item.position.toLowerCase().includes(q)
    );
  }, [dashboard, searchQuery]);

  const stats = dashboard?.stats || {
    totalApplications: 0,
    approvedCount: 0,
    pendingCount: 0,
    rejectedCount: 0,
    totalJobApplications: 0,
  };

  return (
    <section className="section section--alt dashboard-section">
      <div className="container">
        {/* Top Bar (Text-only employee & leadership info — zero photos) */}
        <div className="dashboard-topbar">
          <div>
            <span className="section-eyebrow">Employee Admin Dashboard</span>
            <h1 className="dashboard-title">Novaarya Capital Operations</h1>
            {dashboard?.employee && (
              <p className="dashboard-signed-in">
                Signed in as <strong>{dashboard.employee.name}</strong> (
                {dashboard.employee.employeeId} · {dashboard.employee.role})
              </p>
            )}
          </div>

          <div className="dashboard-actions">
            <button type="button" className="btn btn--outline-navy" onClick={loadDashboard}>
              Refresh Data
            </button>
            <button type="button" className="btn btn--gold" onClick={handleLogout}>
              Sign Out
            </button>
          </div>
        </div>

        {/* Text-Only Leadership Reference Strip (No Directors' Photos) */}
        {dashboard?.directors?.length > 0 && (
          <div className="dashboard-leadership-strip">
            <span className="dashboard-leadership-strip__label">Company Leadership:</span>
            <div className="dashboard-leadership-strip__items">
              {dashboard.directors.map((dir) => (
                <span key={dir.name} className="dashboard-director-chip">
                  <strong>{dir.name}</strong> — {dir.designation}
                </span>
              ))}
            </div>
          </div>
        )}

        {error && (
          <div className="enquiry-form__error-banner" role="alert">
            {error}
          </div>
        )}

        {/* Real Summary Stat Cards */}
        <div className="dashboard-stats-grid">
          <article className="stat-card">
            <div className="stat-card__icon stat-card__icon--blue">
              <LayersIcon size={20} />
            </div>
            <div>
              <span className="stat-card__label">Total Loan Applications</span>
              <strong className="stat-card__value">{stats.totalApplications}</strong>
            </div>
          </article>

          <article className="stat-card">
            <div className="stat-card__icon stat-card__icon--green">
              <CheckCircleIcon size={20} />
            </div>
            <div>
              <span className="stat-card__label">Approved</span>
              <strong className="stat-card__value stat-card__value--green">
                {stats.approvedCount}
              </strong>
            </div>
          </article>

          <article className="stat-card">
            <div className="stat-card__icon stat-card__icon--amber">
              <ShieldCheckIcon size={20} />
            </div>
            <div>
              <span className="stat-card__label">Pending</span>
              <strong className="stat-card__value stat-card__value--amber">
                {stats.pendingCount}
              </strong>
            </div>
          </article>

          <article className="stat-card">
            <div className="stat-card__icon stat-card__icon--red">
              <BriefcaseIcon size={20} />
            </div>
            <div>
              <span className="stat-card__label">Rejected</span>
              <strong className="stat-card__value stat-card__value--red">
                {stats.rejectedCount}
              </strong>
            </div>
          </article>
        </div>

        {/* Workspace Controls */}
        <div className="dashboard-panel">
          <div className="dashboard-panel__toolbar">
            <div className="dashboard-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'loans'}
                className={`dashboard-tab ${activeTab === 'loans' ? 'dashboard-tab--active' : ''}`}
                onClick={() => setActiveTab('loans')}
              >
                Loan Applications ({stats.totalApplications})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'careers'}
                className={`dashboard-tab ${
                  activeTab === 'careers' ? 'dashboard-tab--active' : ''
                }`}
                onClick={() => setActiveTab('careers')}
              >
                Career Applications ({stats.totalJobApplications})
              </button>
            </div>

            <div className="dashboard-filters">
              {activeTab === 'loans' && (
                <div className="dashboard-status-pills">
                  {['All', ...STATUS_OPTIONS].map((status) => (
                    <button
                      key={status}
                      type="button"
                      className={`status-filter-pill ${
                        statusFilter === status ? 'status-filter-pill--active' : ''
                      }`}
                      onClick={() => setStatusFilter(status)}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              )}

              <div className="dashboard-search">
                <SearchIcon size={16} />
                <input
                  type="search"
                  placeholder="Search ID, name, phone, loan or role..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label="Search applications"
                />
              </div>
            </div>
          </div>

          {loading ? (
            <div className="dashboard-empty">Loading application records...</div>
          ) : activeTab === 'loans' ? (
            filteredLoans.length === 0 ? (
              <div className="dashboard-empty">
                {stats.totalApplications === 0
                  ? 'No loan applications have been submitted yet. Submitted enquiries from Apply for Loan will appear here automatically.'
                  : 'No loan applications match the current filter.'}
              </div>
            ) : (
              <div className="dashboard-table-wrap">
                <table className="dashboard-table">
                  <thead>
                    <tr>
                      <th>Ref ID</th>
                      <th>Applicant</th>
                      <th>Loan Type</th>
                      <th>Location</th>
                      <th>Submitted</th>
                      <th>Notes</th>
                      <th>Status</th>
                      <th>Update Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredLoans.map((app) => (
                      <tr key={app.id}>
                        <td className="td-mono">{app.id}</td>
                        <td>
                          <div className="applicant-cell">
                            <strong>{app.fullName}</strong>
                            <span>{app.phone}</span>
                            {app.email && <span className="applicant-email">{app.email}</span>}
                          </div>
                        </td>
                        <td>{app.service}</td>
                        <td>
                          {app.city}, {app.stateName}
                        </td>
                        <td className="td-nowrap">{formatTimestamp(app.createdAt)}</td>
                        <td className="td-notes">{app.notes || '—'}</td>
                        <td>
                          <span className={`status-badge status-badge--${app.status.toLowerCase()}`}>
                            {app.status}
                          </span>
                        </td>
                        <td>
                          <div className="status-action-group" role="group" aria-label={`Update status for ${app.fullName}`}>
                            {STATUS_OPTIONS.map((opt) => (
                              <button
                                key={opt}
                                type="button"
                                className={`status-action-btn status-action-btn--${opt.toLowerCase()} ${
                                  app.status === opt ? 'status-action-btn--active' : ''
                                }`}
                                disabled={updatingId === app.id || app.status === opt}
                                onClick={() => handleStatusChange(app.id, opt)}
                              >
                                {opt === 'Approved' ? 'Approve' : opt === 'Rejected' ? 'Reject' : 'Pending'}
                              </button>
                            ))}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          ) : filteredJobs.length === 0 ? (
            <div className="dashboard-empty">
              {stats.totalJobApplications === 0
                ? 'No career applications have been submitted yet.'
                : 'No career applications match your search.'}
            </div>
          ) : (
            <div className="dashboard-table-wrap">
              <table className="dashboard-table">
                <thead>
                  <tr>
                    <th>Ref ID</th>
                    <th>Candidate</th>
                    <th>Position</th>
                    <th>Submitted</th>
                    <th>Resume</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredJobs.map((job) => (
                    <tr key={job.id}>
                      <td className="td-mono">{job.id}</td>
                      <td>
                        <div className="applicant-cell">
                          <strong>{job.fullName}</strong>
                          <span>{job.phone}</span>
                          <span className="applicant-email">{job.email}</span>
                        </div>
                      </td>
                      <td>{job.position}</td>
                      <td className="td-nowrap">{formatTimestamp(job.createdAt)}</td>
                      <td>
                        <a
                          href={`/api/admin/resumes/${encodeURIComponent(job.resumeStoredName)}`}
                          className="btn btn--outline-navy resume-download-btn"
                        >
                          Download ({job.resumeOriginalName})
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
