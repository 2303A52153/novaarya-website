import { useCallback, useEffect, useMemo, useState } from 'react';
import { parseJsonResponse } from '../utils/api';
import {
  BellIcon,
  CalendarIcon,
  CheckCircleIcon,
  DownloadIcon,
  FileTextIcon,
  ShieldCheckIcon,
  UserCheckIcon,
  WalletIcon,
} from './Icons';
import './PayrollDashboard.css';

const EMPLOYEE_TABS = [
  { id: 'profile', label: 'My Profile', icon: UserCheckIcon },
  { id: 'salary', label: 'My Salary', icon: WalletIcon },
  { id: 'incentives', label: 'My Incentives', icon: CheckCircleIcon },
  { id: 'attendance', label: 'My Attendance', icon: CalendarIcon },
  { id: 'payslips', label: 'My Payslips', icon: FileTextIcon },
  { id: 'notifications', label: 'Notifications', icon: BellIcon },
];

function formatInr(amount) {
  const num = Number(amount || 0);
  return `₹${num.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatMonthLabel(ym) {
  if (!ym || !/^\d{4}-\d{2}$/.test(ym)) return ym || '—';
  const [y, m] = ym.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export default function EmployeeSelfDashboard({ onSignOut, onSessionExpired }) {
  const [activeTab, setActiveTab] = useState('profile');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState({ type: '', text: '' });
  const [checkingIn, setCheckingIn] = useState(false);

  const [todayDateStr] = useState(() =>
    new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10)
  );

  const loadEmployeeData = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/employee/me', { credentials: 'include' });
      if (response.status === 401) {
        onSessionExpired?.();
        return;
      }
      const payload = await parseJsonResponse(response, 'Unable to load your dashboard.');
      if (!response.ok) {
        throw new Error(payload.error || 'Unable to load employee portal.');
      }
      setData(payload);
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to load employee records.',
      });
    } finally {
      setLoading(false);
    }
  }, [onSessionExpired]);

  useEffect(() => {
    let active = true;
    fetch('/api/employee/me', { credentials: 'include' })
      .then(async (response) => {
        if (response.status === 401) {
          if (active) onSessionExpired?.();
          return;
        }
        const payload = await parseJsonResponse(response, 'Unable to load your dashboard.');
        if (!response.ok) {
          throw new Error(payload.error || 'Unable to load employee portal.');
        }
        if (active) setData(payload);
      })
      .catch((err) => {
        if (active) {
          setBanner({
            type: 'error',
            text: err instanceof Error ? err.message : 'Unable to load employee records.',
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [onSessionExpired]);

  const unreadCount = useMemo(
    () => (data?.notifications || []).filter((n) => !n.read).length,
    [data]
  );

  const approvedIncentiveTotal = useMemo(
    () =>
      (data?.incentives || [])
        .filter((i) => i.status === 'Approved')
        .reduce((sum, i) => sum + Number(i.amount || 0), 0),
    [data]
  );

  const attendanceSummary = useMemo(() => {
    const list = data?.attendance || [];
    return {
      present: list.filter((a) => a.status === 'Present').length,
      halfDay: list.filter((a) => a.status === 'Half-Day').length,
      leave: list.filter((a) => a.status === 'Leave').length,
      absent: list.filter((a) => a.status === 'Absent').length,
    };
  }, [data]);

  const alreadyCheckedInToday = useMemo(
    () => (data?.attendance || []).some((a) => a.date === todayDateStr),
    [data, todayDateStr]
  );

  const handleMarkCheckIn = async () => {
    setCheckingIn(true);
    setBanner({ type: '', text: '' });
    try {
      const response = await fetch('/api/employee/attendance/check-in', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ notes: 'Self Check-In' }),
      });
      if (response.status === 401) {
        onSessionExpired?.();
        return;
      }
      const payload = await parseJsonResponse(response, 'Check-in failed.');
      if (!response.ok) throw new Error(payload.error || 'Could not record attendance.');
      setBanner({ type: 'success', text: `Attendance marked Present for ${todayDateStr}.` });
      await loadEmployeeData();
    } catch (err) {
      setBanner({ type: 'error', text: err instanceof Error ? err.message : 'Check-in failed.' });
    } finally {
      setCheckingIn(false);
    }
  };

  const handleMarkNotificationsRead = async () => {
    try {
      const response = await fetch('/api/employee/notifications/read', {
        method: 'POST',
        credentials: 'include',
      });
      if (response.ok) {
        await loadEmployeeData();
      }
    } catch {
      // Non-blocking UI feedback
    }
  };

  const profile = data?.profile;
  const salary = data?.salary || {
    basicSalary: 0,
    allowances: 0,
    deductions: 0,
    netEstimate: 0,
    salaryUpdatedAt: null,
  };

  return (
    <section className="section section--alt payroll-shell">
      <div className="container">
        <div className="payroll-layout">
          {/* Sidebar */}
          <aside className="payroll-sidebar" aria-label="Employee Portal Menu">
            <div className="payroll-sidebar__brand">
              <span className="payroll-sidebar__role-pill">Employee Portal</span>
              <strong className="payroll-sidebar__name">
                {profile?.fullName || 'Employee'}
              </strong>
              <span className="payroll-sidebar__meta">
                {profile?.employeeId || '—'} · {profile?.designation || 'Staff'}
              </span>
            </div>

            <nav className="payroll-sidebar__nav">
              {EMPLOYEE_TABS.map((tab) => {
                const IconComp = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    className={`payroll-nav-btn ${isActive ? 'payroll-nav-btn--active' : ''}`}
                    onClick={() => setActiveTab(tab.id)}
                  >
                    <span className="payroll-nav-btn__left">
                      <IconComp size={18} />
                      <span>{tab.label}</span>
                    </span>
                    {tab.id === 'notifications' && unreadCount > 0 && (
                      <span className="payroll-nav-badge">{unreadCount}</span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="payroll-sidebar__footer">
              <button
                type="button"
                className="btn btn--gold payroll-signout-btn"
                onClick={onSignOut}
              >
                Sign Out
              </button>
            </div>
          </aside>

          {/* Workspace */}
          <div className="payroll-main">
            <div className="payroll-header-bar">
              <div>
                <h1>
                  {EMPLOYEE_TABS.find((t) => t.id === activeTab)?.label || 'Employee Dashboard'}
                </h1>
                <p>
                  Personal employee portal — you can view only your own profile, salary,
                  incentives, attendance, and approved payslips.
                </p>
              </div>
              <div className="payroll-header-actions">
                <button
                  type="button"
                  className="btn btn--outline-navy"
                  onClick={loadEmployeeData}
                  disabled={loading}
                >
                  Refresh
                </button>
              </div>
            </div>

            {banner.text && (
              <div
                className={`payroll-banner ${
                  banner.type === 'error' ? 'payroll-banner--error' : 'payroll-banner--success'
                }`}
                role="status"
              >
                {banner.text}
              </div>
            )}

            {loading && !data ? (
              <div className="payroll-card payroll-empty">Loading your employee workspace...</div>
            ) : (
              <>
                {activeTab === 'profile' && (
                  <>
                    <div className="payroll-kpi-grid">
                      <article className="payroll-kpi-card">
                        <div className="payroll-kpi-card__icon">
                          <WalletIcon size={20} />
                        </div>
                        <div>
                          <span className="payroll-kpi-card__label">Monthly Base Net</span>
                          <strong className="payroll-kpi-card__value">
                            {formatInr(salary.netEstimate)}
                          </strong>
                          <span className="payroll-kpi-card__sub">Before monthly incentives</span>
                        </div>
                      </article>

                      <article className="payroll-kpi-card payroll-kpi-card--gold">
                        <div className="payroll-kpi-card__icon">
                          <FileTextIcon size={20} />
                        </div>
                        <div>
                          <span className="payroll-kpi-card__label">Published Payslips</span>
                          <strong className="payroll-kpi-card__value">
                            {data?.payslips?.length || 0}
                          </strong>
                          <span className="payroll-kpi-card__sub">Approved PDFs ready</span>
                        </div>
                      </article>

                      <article className="payroll-kpi-card">
                        <div className="payroll-kpi-card__icon">
                          <CheckCircleIcon size={20} />
                        </div>
                        <div>
                          <span className="payroll-kpi-card__label">Approved Incentives</span>
                          <strong className="payroll-kpi-card__value">
                            {formatInr(approvedIncentiveTotal)}
                          </strong>
                          <span className="payroll-kpi-card__sub">Total approved bonuses</span>
                        </div>
                      </article>

                      <article className="payroll-kpi-card payroll-kpi-card--gold">
                        <div className="payroll-kpi-card__icon">
                          <BellIcon size={20} />
                        </div>
                        <div>
                          <span className="payroll-kpi-card__label">Unread Alerts</span>
                          <strong className="payroll-kpi-card__value">{unreadCount}</strong>
                          <span className="payroll-kpi-card__sub">Payroll &amp; portal notices</span>
                        </div>
                      </article>
                    </div>

                    <div className="payroll-card">
                      <div className="payroll-card__header">
                        <div>
                          <h2 className="payroll-card__title">My Profile Details</h2>
                          <p className="payroll-card__subtitle">
                            Managed by Novaarya Capital Super Administration.
                          </p>
                        </div>
                        <span
                          className={`payroll-pill ${
                            profile?.status === 'Active'
                              ? 'payroll-pill--active'
                              : 'payroll-pill--inactive'
                          }`}
                        >
                          {profile?.status || 'Active'}
                        </span>
                      </div>

                      <div className="profile-kv-grid">
                        <div className="profile-kv-item">
                          <span>Employee ID</span>
                          <strong>{profile?.employeeId || '—'}</strong>
                        </div>
                        <div className="profile-kv-item">
                          <span>Full Name</span>
                          <strong>{profile?.fullName || '—'}</strong>
                        </div>
                        <div className="profile-kv-item">
                          <span>Designation</span>
                          <strong>{profile?.designation || '—'}</strong>
                        </div>
                        <div className="profile-kv-item">
                          <span>Department</span>
                          <strong>{profile?.department || '—'}</strong>
                        </div>
                        <div className="profile-kv-item">
                          <span>Official Email</span>
                          <strong>{profile?.email || '—'}</strong>
                        </div>
                        <div className="profile-kv-item">
                          <span>Phone Number</span>
                          <strong>{profile?.phone || '—'}</strong>
                        </div>
                        <div className="profile-kv-item">
                          <span>Date of Joining</span>
                          <strong>{profile?.joiningDate || '—'}</strong>
                        </div>
                        <div className="profile-kv-item">
                          <span>Last Login</span>
                          <strong>{formatDateTime(profile?.lastLoginAt)}</strong>
                        </div>
                        <div className="profile-kv-item">
                          <span>Last Portal Used</span>
                          <strong>{profile?.lastLoginPortal || 'Employee Login'}</strong>
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {activeTab === 'salary' && (
                  <div className="payroll-card">
                    <div className="payroll-card__header">
                      <div>
                        <h2 className="payroll-card__title">My Monthly Salary Structure</h2>
                        <p className="payroll-card__subtitle">
                          Read-only compensation breakdown. Only authorized Super Admin can update
                          salary terms.
                        </p>
                      </div>
                      <span className="payroll-pill payroll-pill--approved">Read Only</span>
                    </div>

                    <div className="profile-kv-grid">
                      <div className="profile-kv-item">
                        <span>Basic Salary</span>
                        <strong>{formatInr(salary.basicSalary)}</strong>
                      </div>
                      <div className="profile-kv-item">
                        <span>Allowances</span>
                        <strong>{formatInr(salary.allowances)}</strong>
                      </div>
                      <div className="profile-kv-item">
                        <span>Standard Deductions</span>
                        <strong>{formatInr(salary.deductions)}</strong>
                      </div>
                    </div>

                    <div className="payslip-summary-box">
                      <div className="payslip-summary-box__calc">
                        <div>
                          Base Gross:{' '}
                          <strong>{formatInr(salary.basicSalary + salary.allowances)}</strong>
                        </div>
                        <div>
                          Last Updated: <strong>{formatDateTime(salary.salaryUpdatedAt)}</strong>
                        </div>
                      </div>
                      <div className="payslip-summary-box__net">
                        <span>Estimated Monthly Net (Excl. Incentives)</span>
                        <strong>{formatInr(salary.netEstimate)}</strong>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'incentives' && (
                  <div className="payroll-card">
                    <div className="payroll-card__header">
                      <div>
                        <h2 className="payroll-card__title">My Monthly Incentives &amp; Bonuses</h2>
                        <p className="payroll-card__subtitle">
                          Incentives added and approved by Super Admin appear here.
                        </p>
                      </div>
                      <span className="payroll-pill payroll-pill--approved">
                        Approved Total: {formatInr(approvedIncentiveTotal)}
                      </span>
                    </div>

                    {(data?.incentives || []).length === 0 ? (
                      <div className="payroll-empty">
                        No incentives or bonuses have been recorded for your account yet.
                      </div>
                    ) : (
                      <div className="payroll-table-wrap">
                        <table className="payroll-table">
                          <thead>
                            <tr>
                              <th>Month</th>
                              <th>Title / Reason</th>
                              <th>Amount</th>
                              <th>Status</th>
                              <th>Notes</th>
                              <th>Reviewed By</th>
                            </tr>
                          </thead>
                          <tbody>
                            {data.incentives.map((inc) => (
                              <tr key={inc.id}>
                                <td>{formatMonthLabel(inc.month)}</td>
                                <td>
                                  <strong>{inc.title}</strong>
                                </td>
                                <td>
                                  <strong>{formatInr(inc.amount)}</strong>
                                </td>
                                <td>
                                  <span
                                    className={`payroll-pill payroll-pill--${inc.status.toLowerCase()}`}
                                  >
                                    {inc.status}
                                  </span>
                                </td>
                                <td>{inc.notes || '—'}</td>
                                <td>{inc.reviewedBy || 'Pending Review'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'attendance' && (
                  <div className="payroll-card">
                    <div className="payroll-card__header">
                      <div>
                        <h2 className="payroll-card__title">My Attendance Record</h2>
                        <p className="payroll-card__subtitle">
                          Present: {attendanceSummary.present} · Half-Day:{' '}
                          {attendanceSummary.halfDay} · Leave: {attendanceSummary.leave} · Absent:{' '}
                          {attendanceSummary.absent}
                        </p>
                      </div>

                      <button
                        type="button"
                        className="btn btn--gold"
                        disabled={checkingIn || alreadyCheckedInToday}
                        onClick={handleMarkCheckIn}
                      >
                        {alreadyCheckedInToday
                          ? `Checked In (${todayDateStr})`
                          : checkingIn
                          ? 'Marking...'
                          : `Mark Present Today (${todayDateStr})`}
                      </button>
                    </div>

                    {(data?.attendance || []).length === 0 ? (
                      <div className="payroll-empty">
                        No attendance entries recorded yet. Click Mark Present Today or contact Super
                        Admin.
                      </div>
                    ) : (
                      <div className="payroll-table-wrap">
                        <table className="payroll-table">
                          <thead>
                            <tr>
                              <th>Date</th>
                              <th>Status</th>
                              <th>Check-In</th>
                              <th>Check-Out</th>
                              <th>Notes</th>
                              <th>Marked By</th>
                            </tr>
                          </thead>
                          <tbody>
                            {data.attendance.map((att) => (
                              <tr key={att.id}>
                                <td className="payroll-mono">{att.date}</td>
                                <td>
                                  <span
                                    className={`payroll-pill payroll-pill--${att.status
                                      .toLowerCase()
                                      .replace(/[^a-z-]/g, '')}`}
                                  >
                                    {att.status}
                                  </span>
                                </td>
                                <td>{att.checkIn || '—'}</td>
                                <td>{att.checkOut || '—'}</td>
                                <td>{att.notes || '—'}</td>
                                <td>{att.markedBy || '—'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'payslips' && (
                  <div className="payroll-card">
                    <div className="payroll-card__header">
                      <div>
                        <h2 className="payroll-card__title">My Approved Payslips</h2>
                        <p className="payroll-card__subtitle">
                          Only approved and published monthly payslips for your account are shown
                          here.
                        </p>
                      </div>
                      <span className="payroll-pill payroll-pill--approved">
                        <ShieldCheckIcon size={14} /> Verified PDF
                      </span>
                    </div>

                    {(data?.payslips || []).length === 0 ? (
                      <div className="payroll-empty">
                        No payslips have been approved and published for your account yet.
                      </div>
                    ) : (
                      <div className="payroll-table-wrap">
                        <table className="payroll-table">
                          <thead>
                            <tr>
                              <th>Payslip No</th>
                              <th>Salary Month</th>
                              <th>Basic</th>
                              <th>Allowances</th>
                              <th>Incentives</th>
                              <th>Deductions</th>
                              <th>Net Salary</th>
                              <th>Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {data.payslips.map((slip) => (
                              <tr key={slip.id}>
                                <td className="payroll-mono">{slip.payslipNo}</td>
                                <td>
                                  <strong>{formatMonthLabel(slip.month)}</strong>
                                </td>
                                <td>{formatInr(slip.basicSalary)}</td>
                                <td>{formatInr(slip.allowances)}</td>
                                <td>{formatInr(slip.incentives)}</td>
                                <td>{formatInr(slip.deductions)}</td>
                                <td>
                                  <strong>{formatInr(slip.netSalary)}</strong>
                                </td>
                                <td>
                                  <a
                                    href={`/api/payroll/payslips/${encodeURIComponent(slip.id)}/pdf`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="payroll-btn-sm payroll-btn-sm--gold"
                                  >
                                    <DownloadIcon size={14} />
                                    <span>Download PDF</span>
                                  </a>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'notifications' && (
                  <div className="payroll-card">
                    <div className="payroll-card__header">
                      <div>
                        <h2 className="payroll-card__title">Notifications</h2>
                        <p className="payroll-card__subtitle">
                          Updates on approved payslips, incentives, salary structure, and account
                          changes.
                        </p>
                      </div>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          className="payroll-btn-sm"
                          onClick={handleMarkNotificationsRead}
                        >
                          Mark All Read
                        </button>
                      )}
                    </div>

                    {(data?.notifications || []).length === 0 ? (
                      <div className="payroll-empty">You have no notifications yet.</div>
                    ) : (
                      <div className="notification-list">
                        {data.notifications.map((note) => (
                          <article
                            key={note.id}
                            className={`notification-item ${
                              note.read ? '' : 'notification-item--unread'
                            }`}
                          >
                            <div>
                              <h4>{note.title}</h4>
                              <p>{note.message}</p>
                            </div>
                            <time>{formatDateTime(note.createdAt)}</time>
                          </article>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
