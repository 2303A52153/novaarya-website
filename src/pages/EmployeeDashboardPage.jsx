import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import EmployeeSelfDashboard from '../components/EmployeeSelfDashboard';
import SuperAdminDashboard from '../components/SuperAdminDashboard';
import { SearchIcon } from '../components/Icons';
import { parseJsonResponse } from '../utils/api';
import './EmployeeDashboardPage.css';

function PartnerOperationsView({ currentUser, onSignOut, onSessionExpired }) {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const loadPartnerData = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/admin/dashboard', { credentials: 'include' });
      if (response.status === 401) {
        onSessionExpired();
        return;
      }
      const data = await parseJsonResponse(response, 'Could not load partner portal.');
      if (response.ok) setDashboard(data);
    } finally {
      setLoading(false);
    }
  }, [onSessionExpired]);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/dashboard', { credentials: 'include' })
      .then(async (response) => {
        if (response.status === 401) {
          if (active) onSessionExpired();
          return;
        }
        const data = await parseJsonResponse(response, 'Could not load partner portal.');
        if (active && response.ok) setDashboard(data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [onSessionExpired]);

  const filteredLoans = useMemo(() => {
    const loans = dashboard?.loanApplications || [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return loans;
    return loans.filter(
      (item) =>
        item.id.toLowerCase().includes(q) ||
        item.fullName.toLowerCase().includes(q) ||
        item.service.toLowerCase().includes(q)
    );
  }, [dashboard, searchQuery]);

  return (
    <section className="section section--alt dashboard-section">
      <div className="container">
        <div className="dashboard-topbar">
          <div>
            <span className="section-eyebrow">Partner Portal</span>
            <h1 className="dashboard-title">Novaarya Channel Partner Desk</h1>
            <p className="dashboard-signed-in">
              Signed in as <strong>{currentUser?.name}</strong> ({currentUser?.employeeId})
            </p>
          </div>
          <div className="dashboard-actions">
            <button type="button" className="btn btn--outline-navy" onClick={loadPartnerData}>
              Refresh
            </button>
            <button type="button" className="btn btn--gold" onClick={onSignOut}>
              Sign Out
            </button>
          </div>
        </div>

        <div className="dashboard-panel">
          <div className="dashboard-panel__toolbar">
            <h2 className="payroll-card__title">
              Loan Applications ({filteredLoans.length})
            </h2>
            <div className="dashboard-search">
              <SearchIcon size={16} />
              <input
                type="search"
                placeholder="Search ID, name or loan type..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          {loading ? (
            <div className="dashboard-empty">Loading applications...</div>
          ) : filteredLoans.length === 0 ? (
            <div className="dashboard-empty">No loan applications available yet.</div>
          ) : (
            <div className="dashboard-table-wrap">
              <table className="dashboard-table">
                <thead>
                  <tr>
                    <th>Ref ID</th>
                    <th>Applicant</th>
                    <th>Loan Type</th>
                    <th>Location</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLoans.map((app) => (
                    <tr key={app.id}>
                      <td className="td-mono">{app.id}</td>
                      <td>
                        <strong>{app.fullName}</strong>
                      </td>
                      <td>{app.service}</td>
                      <td>
                        {app.city}, {app.stateName}
                      </td>
                      <td>{app.status}</td>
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

export default function EmployeeDashboardPage() {
  const navigate = useNavigate();
  const [sessionUser, setSessionUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState('');

  const handleSessionExpired = useCallback(() => {
    navigate('/employee-login', { replace: true });
  }, [navigate]);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/me', { credentials: 'include' })
      .then(async (res) => {
        if (res.status === 401) {
          if (active) navigate('/employee-login', { replace: true });
          return;
        }
        const data = await parseJsonResponse(res, 'Could not verify portal session.');
        if (!res.ok) throw new Error(data.error || 'Could not load session.');
        if (active) setSessionUser(data.employee);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to verify session.');
        }
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [navigate]);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }).catch(() => {});
    navigate('/employee-login', { replace: true });
  };

  if (checking) {
    return (
      <section className="section section--alt">
        <div className="container" style={{ textAlign: 'center', paddingBlock: '64px' }}>
          <p>Loading your portal dashboard...</p>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="section section--alt">
        <div className="container" style={{ paddingBlock: '48px' }}>
          <div className="enquiry-form__error-banner" role="alert">
            {error}
          </div>
        </div>
      </section>
    );
  }

  if (sessionUser?.loginType === 'admin' && sessionUser?.roleType === 'superadmin') {
    return (
      <SuperAdminDashboard
        currentUser={sessionUser}
        onSignOut={handleLogout}
        onSessionExpired={handleSessionExpired}
      />
    );
  }

  if (sessionUser?.loginType === 'partner') {
    return (
      <PartnerOperationsView
        currentUser={sessionUser}
        onSignOut={handleLogout}
        onSessionExpired={handleSessionExpired}
      />
    );
  }

  return (
    <EmployeeSelfDashboard
      onSignOut={handleLogout}
      onSessionExpired={handleSessionExpired}
    />
  );
}
