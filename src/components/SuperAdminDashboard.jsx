import { useCallback, useEffect, useMemo, useState } from 'react';
import { DIRECTORS } from '../data/siteData';
import { parseJsonResponse } from '../utils/api';
import {
  BriefcaseIcon,
  CalendarIcon,
  CheckCircleIcon,
  DownloadIcon,
  FileTextIcon,
  LayersIcon,
  ShieldCheckIcon,
  UsersIcon,
  WalletIcon,
} from './Icons';
import './PayrollDashboard.css';

const ADMIN_TABS = [
  { id: 'overview', label: 'Overview', icon: LayersIcon },
  { id: 'employees', label: 'Employees & Logins', icon: UsersIcon },
  { id: 'salaries', label: 'Salaries & Incentives', icon: WalletIcon },
  { id: 'attendance', label: 'Attendance', icon: CalendarIcon },
  { id: 'payslips', label: 'Payslips & Reports', icon: FileTextIcon },
  { id: 'operations', label: 'Operations & Audit', icon: ShieldCheckIcon },
];

const ATTENDANCE_OPTIONS = ['Present', 'Half-Day', 'Leave', 'Absent'];
const LOAN_STATUS_OPTIONS = ['Pending', 'Approved', 'Rejected'];

function getCurrentMonthValue() {
  const ist = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
  return ist.toISOString().slice(0, 7);
}

function getTodayDateValue() {
  const ist = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
  return ist.toISOString().slice(0, 10);
}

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

export default function SuperAdminDashboard({ currentUser, onSignOut, onSessionExpired }) {
  const [activeTab, setActiveTab] = useState('overview');
  const [overview, setOverview] = useState(null);
  const [opsData, setOpsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState('');
  const [banner, setBanner] = useState({ type: '', text: '' });

  // Add Employee form state
  const [newEmp, setNewEmp] = useState({
    fullName: '',
    employeeId: '',
    email: '',
    phone: '',
    department: 'Loan Operations',
    designation: 'Loan Advisor',
    joiningDate: getTodayDateValue(),
    password: '',
    basicSalary: '',
    allowances: '',
    deductions: '',
  });

  // Edit Employee modal state
  const [editingEmp, setEditingEmp] = useState(null);

  // Salary form state
  const [salaryForm, setSalaryForm] = useState({
    employeeId: '',
    basicSalary: '0',
    allowances: '0',
    deductions: '0',
  });

  // Incentive form state
  const [incentiveForm, setIncentiveForm] = useState({
    employeeId: '',
    month: getCurrentMonthValue(),
    title: '',
    amount: '',
    notes: '',
  });

  // Attendance form state
  const [attendanceForm, setAttendanceForm] = useState({
    employeeId: '',
    date: getTodayDateValue(),
    status: 'Present',
    checkIn: '09:30',
    checkOut: '18:30',
    notes: '',
  });

  // Automatic Payslip form state
  const [payslipForm, setPayslipForm] = useState({
    employeeId: '',
    month: getCurrentMonthValue(),
    basicSalary: '0',
    allowances: '0',
    incentives: '0',
    deductions: '0',
    notes: '',
  });

  // Report month filter
  const [reportMonth, setReportMonth] = useState(getCurrentMonthValue());

  const initializeDefaultForms = useCallback((payrollJson) => {
    const staff = (payrollJson?.employees || []).filter((e) => e.roleType !== 'partner');
    if (staff.length === 0) return;
    const defaultEmp = staff.find((e) => e.roleType === 'employee') || staff[0];
    const currentMonth = getCurrentMonthValue();
    const approvedMonthIncentives = (payrollJson?.incentives || [])
      .filter(
        (i) =>
          i.employeeId === defaultEmp.employeeId &&
          i.month === currentMonth &&
          i.status === 'Approved'
      )
      .reduce((sum, i) => sum + Number(i.amount || 0), 0);

    setSalaryForm((prev) =>
      prev.employeeId
        ? prev
        : {
            employeeId: defaultEmp.employeeId,
            basicSalary: String(defaultEmp.basicSalary ?? 0),
            allowances: String(defaultEmp.allowances ?? 0),
            deductions: String(defaultEmp.deductions ?? 0),
          }
    );
    setIncentiveForm((prev) => (prev.employeeId ? prev : { ...prev, employeeId: defaultEmp.employeeId }));
    setAttendanceForm((prev) =>
      prev.employeeId ? prev : { ...prev, employeeId: defaultEmp.employeeId }
    );
    setPayslipForm((prev) =>
      prev.employeeId
        ? prev
        : {
            employeeId: defaultEmp.employeeId,
            month: currentMonth,
            basicSalary: String(defaultEmp.basicSalary ?? 0),
            allowances: String(defaultEmp.allowances ?? 0),
            incentives: String(approvedMonthIncentives),
            deductions: String(defaultEmp.deductions ?? 0),
            notes: '',
          }
    );
  }, []);

  const loadAllData = useCallback(async () => {
    setLoading(true);
    try {
      const [payrollRes, opsRes] = await Promise.all([
        fetch('/api/super-admin/overview', { credentials: 'include' }),
        fetch('/api/admin/dashboard', { credentials: 'include' }),
      ]);

      if (payrollRes.status === 401 || opsRes.status === 401) {
        onSessionExpired?.();
        return;
      }

      const payrollJson = await parseJsonResponse(payrollRes, 'Failed to load payroll overview.');
      if (!payrollRes.ok) {
        throw new Error(payrollJson.error || 'Failed to load Super Admin overview.');
      }
      setOverview(payrollJson);
      initializeDefaultForms(payrollJson);

      if (opsRes.ok) {
        const opsJson = await parseJsonResponse(opsRes, 'Failed to load operations.');
        setOpsData(opsJson);
      }
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to load Super Admin workspace.',
      });
    } finally {
      setLoading(false);
    }
  }, [onSessionExpired, initializeDefaultForms]);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/api/super-admin/overview', { credentials: 'include' }),
      fetch('/api/admin/dashboard', { credentials: 'include' }),
    ])
      .then(async ([payrollRes, opsRes]) => {
        if (payrollRes.status === 401 || opsRes.status === 401) {
          if (active) onSessionExpired?.();
          return;
        }
        const payrollJson = await parseJsonResponse(payrollRes, 'Failed to load payroll overview.');
        if (!payrollRes.ok) {
          throw new Error(payrollJson.error || 'Failed to load Super Admin overview.');
        }
        if (active) {
          setOverview(payrollJson);
          initializeDefaultForms(payrollJson);
        }
        if (opsRes.ok) {
          const opsJson = await parseJsonResponse(opsRes, 'Failed to load operations.');
          if (active) setOpsData(opsJson);
        }
      })
      .catch((err) => {
        if (active) {
          setBanner({
            type: 'error',
            text: err instanceof Error ? err.message : 'Unable to load Super Admin workspace.',
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [onSessionExpired, initializeDefaultForms]);

  const staffList = useMemo(
    () => (overview?.employees || []).filter((e) => e.roleType !== 'partner'),
    [overview]
  );

  // Pre-fill Payslip form whenever Super Admin selects an Employee or Salary Month
  const applyEmployeeMonthDefaults = useCallback(
    (empId, month) => {
      const emp = staffList.find((e) => e.employeeId === empId);
      const approvedMonthIncentives = (overview?.incentives || [])
        .filter((i) => i.employeeId === empId && i.month === month && i.status === 'Approved')
        .reduce((sum, i) => sum + Number(i.amount || 0), 0);

      setPayslipForm((prev) => ({
        ...prev,
        employeeId: empId,
        month,
        basicSalary: String(emp?.basicSalary ?? 0),
        allowances: String(emp?.allowances ?? 0),
        incentives: String(approvedMonthIncentives),
        deductions: String(emp?.deductions ?? 0),
      }));
    },
    [staffList, overview]
  );

  const payslipPreviewTotals = useMemo(() => {
    const basic = Math.max(0, Number(payslipForm.basicSalary || 0));
    const allow = Math.max(0, Number(payslipForm.allowances || 0));
    const inc = Math.max(0, Number(payslipForm.incentives || 0));
    const ded = Math.max(0, Number(payslipForm.deductions || 0));
    const gross = basic + allow + inc;
    const net = gross - ded;
    return { basic, allow, inc, ded, gross, net };
  }, [payslipForm]);

  const handleCreateEmployee = async (event) => {
    event.preventDefault();
    setBusyAction('create-emp');
    setBanner({ type: '', text: '' });
    try {
      const res = await fetch('/api/super-admin/employees', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(newEmp),
      });
      const payload = await parseJsonResponse(res, 'Could not create employee.');
      if (!res.ok) throw new Error(payload.error || 'Failed to add employee.');

      setBanner({
        type: 'success',
        text: `Employee ${payload.employee.fullName} (${payload.employee.employeeId}) added with login credentials.`,
      });
      setNewEmp({
        fullName: '',
        employeeId: '',
        email: '',
        phone: '',
        department: 'Loan Operations',
        designation: 'Loan Advisor',
        joiningDate: getTodayDateValue(),
        password: '',
        basicSalary: '',
        allowances: '',
        deductions: '',
      });
      await loadAllData();
    } catch (err) {
      setBanner({ type: 'error', text: err instanceof Error ? err.message : 'Create failed.' });
    } finally {
      setBusyAction('');
    }
  };

  const handleSaveEditEmployee = async (event) => {
    event.preventDefault();
    if (!editingEmp) return;
    setBusyAction('edit-emp');
    setBanner({ type: '', text: '' });
    try {
      const res = await fetch(
        `/api/super-admin/employees/${encodeURIComponent(editingEmp.employeeId)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            fullName: editingEmp.fullName,
            email: editingEmp.email,
            phone: editingEmp.phone,
            department: editingEmp.department,
            designation: editingEmp.designation,
            joiningDate: editingEmp.joiningDate,
            status: editingEmp.status,
            newPassword: editingEmp.newPassword || undefined,
          }),
        }
      );
      const payload = await parseJsonResponse(res, 'Could not update employee.');
      if (!res.ok) throw new Error(payload.error || 'Update failed.');

      setBanner({
        type: 'success',
        text: `Updated employee record for ${payload.employee.fullName} (${payload.employee.employeeId}).`,
      });
      setEditingEmp(null);
      await loadAllData();
    } catch (err) {
      setBanner({ type: 'error', text: err instanceof Error ? err.message : 'Update failed.' });
    } finally {
      setBusyAction('');
    }
  };

  const handleSaveSalary = async (event) => {
    event.preventDefault();
    if (!salaryForm.employeeId) return;
    setBusyAction('save-salary');
    setBanner({ type: '', text: '' });
    try {
      const res = await fetch(
        `/api/super-admin/employees/${encodeURIComponent(salaryForm.employeeId)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            basicSalary: Number(salaryForm.basicSalary || 0),
            allowances: Number(salaryForm.allowances || 0),
            deductions: Number(salaryForm.deductions || 0),
          }),
        }
      );
      const payload = await parseJsonResponse(res, 'Failed to update salary.');
      if (!res.ok) throw new Error(payload.error || 'Salary update failed.');

      setBanner({
        type: 'success',
        text: `Updated salary structure for ${payload.employee.fullName} (${payload.employee.employeeId}).`,
      });
      await loadAllData();
    } catch (err) {
      setBanner({ type: 'error', text: err instanceof Error ? err.message : 'Salary save failed.' });
    } finally {
      setBusyAction('');
    }
  };

  const handleAddIncentive = async (event) => {
    event.preventDefault();
    setBusyAction('add-incentive');
    setBanner({ type: '', text: '' });
    try {
      const res = await fetch('/api/super-admin/incentives', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          ...incentiveForm,
          amount: Number(incentiveForm.amount || 0),
        }),
      });
      const payload = await parseJsonResponse(res, 'Failed to add incentive.');
      if (!res.ok) throw new Error(payload.error || 'Could not add incentive.');

      setBanner({
        type: 'success',
        text: `Added incentive "${payload.incentive.title}" (${formatInr(payload.incentive.amount)}) — pending approval.`,
      });
      setIncentiveForm((prev) => ({ ...prev, title: '', amount: '', notes: '' }));
      await loadAllData();
    } catch (err) {
      setBanner({ type: 'error', text: err instanceof Error ? err.message : 'Failed to add incentive.' });
    } finally {
      setBusyAction('');
    }
  };

  const handleIncentiveDecision = async (id, status) => {
    setBusyAction(`inc-${id}`);
    setBanner({ type: '', text: '' });
    try {
      const res = await fetch(`/api/super-admin/incentives/${encodeURIComponent(id)}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ status }),
      });
      const payload = await parseJsonResponse(res, 'Failed to update incentive status.');
      if (!res.ok) throw new Error(payload.error || 'Incentive update failed.');

      setBanner({
        type: 'success',
        text: `Incentive for ${payload.incentive.employeeName} marked ${status}.`,
      });
      await loadAllData();
    } catch (err) {
      setBanner({ type: 'error', text: err instanceof Error ? err.message : 'Action failed.' });
    } finally {
      setBusyAction('');
    }
  };

  const handleSaveAttendance = async (event) => {
    event.preventDefault();
    setBusyAction('save-att');
    setBanner({ type: '', text: '' });
    try {
      const res = await fetch('/api/super-admin/attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(attendanceForm),
      });
      const payload = await parseJsonResponse(res, 'Failed to save attendance.');
      if (!res.ok) throw new Error(payload.error || 'Attendance update failed.');

      setBanner({
        type: 'success',
        text: `Attendance saved for ${payload.attendance.employeeName} on ${payload.attendance.date} (${payload.attendance.status}).`,
      });
      await loadAllData();
    } catch (err) {
      setBanner({ type: 'error', text: err instanceof Error ? err.message : 'Attendance save failed.' });
    } finally {
      setBusyAction('');
    }
  };

  const handleGeneratePayslip = async (publishNow) => {
    setBusyAction('gen-payslip');
    setBanner({ type: '', text: '' });
    try {
      const res = await fetch('/api/super-admin/payslips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          employeeId: payslipForm.employeeId,
          month: payslipForm.month,
          basicSalary: Number(payslipForm.basicSalary || 0),
          allowances: Number(payslipForm.allowances || 0),
          incentives: Number(payslipForm.incentives || 0),
          deductions: Number(payslipForm.deductions || 0),
          notes: payslipForm.notes,
          publishNow,
        }),
      });
      const payload = await parseJsonResponse(res, 'Failed to generate payslip.');
      if (!res.ok) throw new Error(payload.error || 'Could not generate payslip.');

      setBanner({
        type: 'success',
        text: publishNow
          ? `Payslip ${payload.payslip.payslipNo} generated, approved & published to ${payload.payslip.employeeName}.`
          : `Draft payslip ${payload.payslip.payslipNo} generated for review.`,
      });
      await loadAllData();
    } catch (err) {
      setBanner({ type: 'error', text: err instanceof Error ? err.message : 'Payslip error.' });
    } finally {
      setBusyAction('');
    }
  };

  const handlePayslipDecision = async (id, status) => {
    setBusyAction(`pay-${id}`);
    setBanner({ type: '', text: '' });
    try {
      const res = await fetch(`/api/super-admin/payslips/${encodeURIComponent(id)}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ status }),
      });
      const payload = await parseJsonResponse(res, 'Failed to update payslip status.');
      if (!res.ok) throw new Error(payload.error || 'Payslip status update failed.');

      setBanner({
        type: 'success',
        text:
          status === 'Approved'
            ? `Payslip ${payload.payslip.payslipNo} approved & published to ${payload.payslip.employeeName}.`
            : `Payslip ${payload.payslip.payslipNo} marked ${status}.`,
      });
      await loadAllData();
    } catch (err) {
      setBanner({ type: 'error', text: err instanceof Error ? err.message : 'Action failed.' });
    } finally {
      setBusyAction('');
    }
  };

  const handleLoanStatusChange = async (appId, nextStatus) => {
    setBusyAction(`loan-${appId}`);
    setBanner({ type: '', text: '' });
    try {
      const res = await fetch(`/api/admin/loan-applications/${encodeURIComponent(appId)}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ status: nextStatus }),
      });
      const payload = await parseJsonResponse(res, 'Failed to update loan status.');
      if (!res.ok) throw new Error(payload.error || 'Loan status update failed.');
      await loadAllData();
    } catch (err) {
      setBanner({ type: 'error', text: err instanceof Error ? err.message : 'Update failed.' });
    } finally {
      setBusyAction('');
    }
  };

  const stats = overview?.payrollStats || {
    currentMonth: getCurrentMonthValue(),
    totalEmployees: 0,
    activeEmployees: 0,
    monthlySalaryExpense: 0,
    pendingIncentivesCount: 0,
    draftPayslipsCount: 0,
    publishedPayslipsCount: 0,
  };

  const selectedPayslipEmployee = staffList.find(
    (e) => e.employeeId === payslipForm.employeeId
  );

  return (
    <section className="section section--alt payroll-shell">
      <div className="container">
        <div className="payroll-layout">
          {/* Super Admin Sidebar */}
          <aside className="payroll-sidebar" aria-label="Super Admin Navigation">
            <div className="payroll-sidebar__brand">
              <span className="payroll-sidebar__role-pill">Super Admin</span>
              <strong className="payroll-sidebar__name">
                {currentUser?.name || 'Super Admin'}
              </strong>
              <span className="payroll-sidebar__meta">
                {currentUser?.employeeId} · Payroll &amp; HR Control
              </span>
            </div>

            <nav className="payroll-sidebar__nav">
              {ADMIN_TABS.map((tab) => {
                const IconComp = tab.icon;
                const isActive = activeTab === tab.id;
                let badge = 0;
                if (tab.id === 'salaries') badge = stats.pendingIncentivesCount;
                if (tab.id === 'payslips') badge = stats.draftPayslipsCount;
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
                    {badge > 0 && <span className="payroll-nav-badge">{badge}</span>}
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

          {/* Main Workspace */}
          <div className="payroll-main">
            <div className="payroll-header-bar">
              <div>
                <h1>
                  {ADMIN_TABS.find((t) => t.id === activeTab)?.label || 'Super Admin Dashboard'}
                </h1>
                <p>
                  Novaarya Capital Employee Management &amp; Payroll System — authorized Super Admin
                  workspace.
                </p>
              </div>
              <div className="payroll-header-actions">
                <button
                  type="button"
                  className="btn btn--outline-navy"
                  onClick={loadAllData}
                  disabled={loading}
                >
                  Refresh Data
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

            {loading && !overview ? (
              <div className="payroll-card payroll-empty">Loading Super Admin payroll workspace...</div>
            ) : (
              <>
                {/* 1. OVERVIEW */}
                {activeTab === 'overview' && (
                  <>
                    <div className="payroll-kpi-grid">
                      <article className="payroll-kpi-card">
                        <div className="payroll-kpi-card__icon">
                          <UsersIcon size={20} />
                        </div>
                        <div>
                          <span className="payroll-kpi-card__label">Total Employees</span>
                          <strong className="payroll-kpi-card__value">{stats.totalEmployees}</strong>
                          <span className="payroll-kpi-card__sub">
                            {stats.activeEmployees} active staff accounts
                          </span>
                        </div>
                      </article>

                      <article className="payroll-kpi-card payroll-kpi-card--gold">
                        <div className="payroll-kpi-card__icon">
                          <WalletIcon size={20} />
                        </div>
                        <div>
                          <span className="payroll-kpi-card__label">Monthly Salary Expense</span>
                          <strong className="payroll-kpi-card__value">
                            {formatInr(stats.monthlySalaryExpense)}
                          </strong>
                          <span className="payroll-kpi-card__sub">
                            {formatMonthLabel(stats.currentMonth)}
                          </span>
                        </div>
                      </article>

                      <article className="payroll-kpi-card">
                        <div className="payroll-kpi-card__icon">
                          <CheckCircleIcon size={20} />
                        </div>
                        <div>
                          <span className="payroll-kpi-card__label">Pending Incentives</span>
                          <strong className="payroll-kpi-card__value">
                            {stats.pendingIncentivesCount}
                          </strong>
                          <span className="payroll-kpi-card__sub">Awaiting Super Admin approval</span>
                        </div>
                      </article>

                      <article className="payroll-kpi-card payroll-kpi-card--gold">
                        <div className="payroll-kpi-card__icon">
                          <FileTextIcon size={20} />
                        </div>
                        <div>
                          <span className="payroll-kpi-card__label">Published Payslips</span>
                          <strong className="payroll-kpi-card__value">
                            {stats.publishedPayslipsCount}
                          </strong>
                          <span className="payroll-kpi-card__sub">
                            {stats.draftPayslipsCount} drafts awaiting review
                          </span>
                        </div>
                      </article>
                    </div>

                    <div className="payroll-card">
                      <div className="payroll-card__header">
                        <div>
                          <h2 className="payroll-card__title">Recent Employee Login Activity</h2>
                          <p className="payroll-card__subtitle">
                            Live sign-in events across Employee &amp; Super Admin portals.
                          </p>
                        </div>
                        <button
                          type="button"
                          className="payroll-btn-sm"
                          onClick={() => setActiveTab('employees')}
                        >
                          Manage Employees
                        </button>
                      </div>

                      {(overview?.loginActivity || []).length === 0 ? (
                        <div className="payroll-empty">No login events recorded yet.</div>
                      ) : (
                        <div className="payroll-table-wrap">
                          <table className="payroll-table">
                            <thead>
                              <tr>
                                <th>Employee ID</th>
                                <th>Name</th>
                                <th>Portal</th>
                                <th>Method</th>
                                <th>Timestamp</th>
                              </tr>
                            </thead>
                            <tbody>
                              {overview.loginActivity.slice(0, 8).map((log) => (
                                <tr key={log.id}>
                                  <td className="payroll-mono">{log.employeeId}</td>
                                  <td>
                                    <strong>{log.employeeName}</strong>
                                  </td>
                                  <td>{log.loginType}</td>
                                  <td>{String(log.method || 'password').toUpperCase()}</td>
                                  <td>{formatDateTime(log.loggedInAt)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                    <div className="payroll-card">
                      <div className="payroll-card__header">
                        <div>
                          <h2 className="payroll-card__title">Managing Directors (Text Record)</h2>
                          <p className="payroll-card__subtitle">
                            Corporate leadership summary without profile imagery.
                          </p>
                        </div>
                      </div>
                      <div className="profile-kv-grid">
                        {(opsData?.directors || DIRECTORS).map((d) => (
                          <div className="profile-kv-item" key={d.name}>
                            <span>{d.designation}</span>
                            <strong>{d.name}</strong>
                          </div>
                        ))}
                        <div className="profile-kv-item">
                          <span>Loan / Career Enquiries</span>
                          <strong>
                            {opsData?.stats?.totalApplications || 0} Loans ·{' '}
                            {opsData?.stats?.totalJobApplications || 0} Careers
                          </strong>
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {/* 2. EMPLOYEES & LOGIN CREDENTIALS */}
                {activeTab === 'employees' && (
                  <>
                    <div className="payroll-card">
                      <div className="payroll-card__header">
                        <div>
                          <h2 className="payroll-card__title">
                            Add New Employee &amp; Create Login Credentials
                          </h2>
                          <p className="payroll-card__subtitle">
                            Only Super Admin can create employee accounts and set passwords.
                          </p>
                        </div>
                      </div>

                      <form onSubmit={handleCreateEmployee}>
                        <div className="payroll-form-grid">
                          <div className="payroll-field">
                            <label htmlFor="new-emp-name">Full Name *</label>
                            <input
                              id="new-emp-name"
                              type="text"
                              required
                              placeholder="e.g., Sai Kiran"
                              value={newEmp.fullName}
                              onChange={(e) => setNewEmp({ ...newEmp, fullName: e.target.value })}
                            />
                          </div>
                          <div className="payroll-field">
                            <label htmlFor="new-emp-id">Employee ID (optional)</label>
                            <input
                              id="new-emp-id"
                              type="text"
                              placeholder="Auto-generated if blank (e.g., EMP003)"
                              value={newEmp.employeeId}
                              onChange={(e) => setNewEmp({ ...newEmp, employeeId: e.target.value })}
                            />
                          </div>
                          <div className="payroll-field">
                            <label htmlFor="new-emp-email">Work Email *</label>
                            <input
                              id="new-emp-email"
                              type="email"
                              required
                              placeholder="name@novaaryacapital.com"
                              value={newEmp.email}
                              onChange={(e) => setNewEmp({ ...newEmp, email: e.target.value })}
                            />
                          </div>
                          <div className="payroll-field">
                            <label htmlFor="new-emp-phone">Phone (10 digits)</label>
                            <input
                              id="new-emp-phone"
                              type="tel"
                              placeholder="9876543210"
                              value={newEmp.phone}
                              onChange={(e) => setNewEmp({ ...newEmp, phone: e.target.value })}
                            />
                          </div>
                          <div className="payroll-field">
                            <label htmlFor="new-emp-dept">Department</label>
                            <input
                              id="new-emp-dept"
                              type="text"
                              value={newEmp.department}
                              onChange={(e) => setNewEmp({ ...newEmp, department: e.target.value })}
                            />
                          </div>
                          <div className="payroll-field">
                            <label htmlFor="new-emp-role">Designation</label>
                            <input
                              id="new-emp-role"
                              type="text"
                              value={newEmp.designation}
                              onChange={(e) =>
                                setNewEmp({ ...newEmp, designation: e.target.value })
                              }
                            />
                          </div>
                          <div className="payroll-field">
                            <label htmlFor="new-emp-join">Joining Date</label>
                            <input
                              id="new-emp-join"
                              type="date"
                              value={newEmp.joiningDate}
                              onChange={(e) =>
                                setNewEmp({ ...newEmp, joiningDate: e.target.value })
                              }
                            />
                          </div>
                          <div className="payroll-field">
                            <label htmlFor="new-emp-pass">Initial Login Password *</label>
                            <input
                              id="new-emp-pass"
                              type="password"
                              required
                              minLength={6}
                              placeholder="Minimum 6 characters"
                              value={newEmp.password}
                              onChange={(e) => setNewEmp({ ...newEmp, password: e.target.value })}
                            />
                          </div>
                          <div className="payroll-field">
                            <label htmlFor="new-emp-basic">Basic Salary (INR)</label>
                            <input
                              id="new-emp-basic"
                              type="number"
                              min="0"
                              step="0.01"
                              placeholder="e.g., 25000"
                              value={newEmp.basicSalary}
                              onChange={(e) =>
                                setNewEmp({ ...newEmp, basicSalary: e.target.value })
                              }
                            />
                          </div>
                          <div className="payroll-field">
                            <label htmlFor="new-emp-allow">Allowances (INR)</label>
                            <input
                              id="new-emp-allow"
                              type="number"
                              min="0"
                              step="0.01"
                              placeholder="e.g., 5000"
                              value={newEmp.allowances}
                              onChange={(e) => setNewEmp({ ...newEmp, allowances: e.target.value })}
                            />
                          </div>
                          <div className="payroll-field">
                            <label htmlFor="new-emp-ded">Deductions (INR)</label>
                            <input
                              id="new-emp-ded"
                              type="number"
                              min="0"
                              step="0.01"
                              placeholder="e.g., 1500"
                              value={newEmp.deductions}
                              onChange={(e) => setNewEmp({ ...newEmp, deductions: e.target.value })}
                            />
                          </div>
                        </div>

                        <div className="payroll-form-actions">
                          <button
                            type="submit"
                            className="btn btn--gold"
                            disabled={busyAction === 'create-emp'}
                          >
                            {busyAction === 'create-emp'
                              ? 'Creating Account...'
                              : 'Create Employee & Credentials'}
                          </button>
                        </div>
                      </form>
                    </div>

                    <div className="payroll-card">
                      <div className="payroll-card__header">
                        <div>
                          <h2 className="payroll-card__title">
                            All Employee Profiles &amp; Last Login ({staffList.length})
                          </h2>
                          <p className="payroll-card__subtitle">
                            View profiles, edit employee status or reset passwords, and inspect last
                            login timestamps.
                          </p>
                        </div>
                      </div>

                      <div className="payroll-table-wrap">
                        <table className="payroll-table">
                          <thead>
                            <tr>
                              <th>Emp ID</th>
                              <th>Employee Name</th>
                              <th>Role &amp; Dept</th>
                              <th>Email / Phone</th>
                              <th>Last Login</th>
                              <th>Status</th>
                              <th>Manage</th>
                            </tr>
                          </thead>
                          <tbody>
                            {staffList.map((emp) => (
                              <tr key={emp.employeeId}>
                                <td className="payroll-mono">{emp.employeeId}</td>
                                <td>
                                  <strong>{emp.fullName}</strong>
                                </td>
                                <td>
                                  <div>{emp.designation}</div>
                                  <small>{emp.department}</small>
                                </td>
                                <td>
                                  <div>{emp.email || '—'}</div>
                                  <small>{emp.phone || '—'}</small>
                                </td>
                                <td>
                                  <div>{formatDateTime(emp.lastLoginAt)}</div>
                                  <small>{emp.lastLoginPortal || ''}</small>
                                </td>
                                <td>
                                  <span
                                    className={`payroll-pill payroll-pill--${emp.status.toLowerCase()}`}
                                  >
                                    {emp.status}
                                  </span>
                                </td>
                                <td>
                                  <button
                                    type="button"
                                    className="payroll-btn-sm"
                                    onClick={() => setEditingEmp({ ...emp, newPassword: '' })}
                                  >
                                    Edit / Reset Password
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </>
                )}

                {/* 3. SALARIES & INCENTIVES */}
                {activeTab === 'salaries' && (
                  <>
                    <div className="payroll-card">
                      <div className="payroll-card__header">
                        <div>
                          <h2 className="payroll-card__title">Update Employee Salary Structure</h2>
                          <p className="payroll-card__subtitle">
                            Every salary modification is logged cleanly in the audit trail.
                          </p>
                        </div>
                      </div>

                      <form onSubmit={handleSaveSalary}>
                        <div className="payroll-form-grid">
                          <div className="payroll-field">
                            <label htmlFor="sal-emp">Select Employee</label>
                            <select
                              id="sal-emp"
                              value={salaryForm.employeeId}
                              onChange={(e) => {
                                const target = staffList.find(
                                  (emp) => emp.employeeId === e.target.value
                                );
                                setSalaryForm({
                                  employeeId: e.target.value,
                                  basicSalary: String(target?.basicSalary ?? 0),
                                  allowances: String(target?.allowances ?? 0),
                                  deductions: String(target?.deductions ?? 0),
                                });
                              }}
                            >
                              {staffList.map((emp) => (
                                <option key={emp.employeeId} value={emp.employeeId}>
                                  {emp.fullName} ({emp.employeeId})
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="payroll-field">
                            <label htmlFor="sal-basic">Basic Salary (INR)</label>
                            <input
                              id="sal-basic"
                              type="number"
                              min="0"
                              step="0.01"
                              required
                              value={salaryForm.basicSalary}
                              onChange={(e) =>
                                setSalaryForm({ ...salaryForm, basicSalary: e.target.value })
                              }
                            />
                          </div>
                          <div className="payroll-field">
                            <label htmlFor="sal-allow">Allowances (INR)</label>
                            <input
                              id="sal-allow"
                              type="number"
                              min="0"
                              step="0.01"
                              required
                              value={salaryForm.allowances}
                              onChange={(e) =>
                                setSalaryForm({ ...salaryForm, allowances: e.target.value })
                              }
                            />
                          </div>
                          <div className="payroll-field">
                            <label htmlFor="sal-ded">Standard Deductions (INR)</label>
                            <input
                              id="sal-ded"
                              type="number"
                              min="0"
                              step="0.01"
                              required
                              value={salaryForm.deductions}
                              onChange={(e) =>
                                setSalaryForm({ ...salaryForm, deductions: e.target.value })
                              }
                            />
                          </div>
                        </div>

                        <div className="payroll-form-actions">
                          <button
                            type="submit"
                            className="btn btn--gold"
                            disabled={busyAction === 'save-salary'}
                          >
                            {busyAction === 'save-salary' ? 'Saving...' : 'Save Salary Structure'}
                          </button>
                        </div>
                      </form>
                    </div>

                    <div className="payroll-card">
                      <div className="payroll-card__header">
                        <div>
                          <h2 className="payroll-card__title">All Employees Salary Records</h2>
                          <p className="payroll-card__subtitle">
                            Current monthly compensation structure per employee.
                          </p>
                        </div>
                      </div>

                      <div className="payroll-table-wrap">
                        <table className="payroll-table">
                          <thead>
                            <tr>
                              <th>Emp ID</th>
                              <th>Employee</th>
                              <th>Basic</th>
                              <th>Allowances</th>
                              <th>Deductions</th>
                              <th>Base Net</th>
                              <th>Updated</th>
                            </tr>
                          </thead>
                          <tbody>
                            {staffList.map((emp) => {
                              const baseNet =
                                Number(emp.basicSalary || 0) +
                                Number(emp.allowances || 0) -
                                Number(emp.deductions || 0);
                              return (
                                <tr key={emp.employeeId}>
                                  <td className="payroll-mono">{emp.employeeId}</td>
                                  <td>
                                    <strong>{emp.fullName}</strong>
                                    <div>
                                      <small>{emp.designation}</small>
                                    </div>
                                  </td>
                                  <td>{formatInr(emp.basicSalary)}</td>
                                  <td>{formatInr(emp.allowances)}</td>
                                  <td>{formatInr(emp.deductions)}</td>
                                  <td>
                                    <strong>{formatInr(baseNet)}</strong>
                                  </td>
                                  <td>{formatDateTime(emp.salaryUpdatedAt)}</td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div className="payroll-card">
                      <div className="payroll-card__header">
                        <div>
                          <h2 className="payroll-card__title">
                            Add &amp; Approve Monthly Incentives / Bonuses
                          </h2>
                          <p className="payroll-card__subtitle">
                            Approved incentives automatically pre-fill into the monthly payslip
                            generator.
                          </p>
                        </div>
                      </div>

                      <form onSubmit={handleAddIncentive}>
                        <div className="payroll-form-grid">
                          <div className="payroll-field">
                            <label htmlFor="inc-emp">Employee</label>
                            <select
                              id="inc-emp"
                              value={incentiveForm.employeeId}
                              onChange={(e) =>
                                setIncentiveForm({ ...incentiveForm, employeeId: e.target.value })
                              }
                            >
                              {staffList.map((emp) => (
                                <option key={emp.employeeId} value={emp.employeeId}>
                                  {emp.fullName} ({emp.employeeId})
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="payroll-field">
                            <label htmlFor="inc-month">Month</label>
                            <input
                              id="inc-month"
                              type="month"
                              required
                              value={incentiveForm.month}
                              onChange={(e) =>
                                setIncentiveForm({ ...incentiveForm, month: e.target.value })
                              }
                            />
                          </div>
                          <div className="payroll-field">
                            <label htmlFor="inc-title">Incentive / Bonus Title *</label>
                            <input
                              id="inc-title"
                              type="text"
                              required
                              placeholder="e.g., Monthly Disbursement Bonus"
                              value={incentiveForm.title}
                              onChange={(e) =>
                                setIncentiveForm({ ...incentiveForm, title: e.target.value })
                              }
                            />
                          </div>
                          <div className="payroll-field">
                            <label htmlFor="inc-amount">Amount (INR) *</label>
                            <input
                              id="inc-amount"
                              type="number"
                              min="1"
                              step="0.01"
                              required
                              placeholder="e.g., 3500"
                              value={incentiveForm.amount}
                              onChange={(e) =>
                                setIncentiveForm({ ...incentiveForm, amount: e.target.value })
                              }
                            />
                          </div>
                          <div className="payroll-field">
                            <label htmlFor="inc-notes">Notes (optional)</label>
                            <input
                              id="inc-notes"
                              type="text"
                              placeholder="Performance remarks"
                              value={incentiveForm.notes}
                              onChange={(e) =>
                                setIncentiveForm({ ...incentiveForm, notes: e.target.value })
                              }
                            />
                          </div>
                        </div>

                        <div className="payroll-form-actions">
                          <button
                            type="submit"
                            className="btn btn--gold"
                            disabled={busyAction === 'add-incentive'}
                          >
                            {busyAction === 'add-incentive' ? 'Adding...' : 'Add Incentive'}
                          </button>
                        </div>
                      </form>

                      <div className="payroll-table-wrap" style={{ marginTop: '22px' }}>
                        {(overview?.incentives || []).length === 0 ? (
                          <div className="payroll-empty">No monthly incentives added yet.</div>
                        ) : (
                          <table className="payroll-table">
                            <thead>
                              <tr>
                                <th>Employee</th>
                                <th>Month</th>
                                <th>Title</th>
                                <th>Amount</th>
                                <th>Status</th>
                                <th>Action</th>
                              </tr>
                            </thead>
                            <tbody>
                              {overview.incentives.map((inc) => (
                                <tr key={inc.id}>
                                  <td>
                                    <strong>{inc.employeeName}</strong>
                                    <div>
                                      <small className="payroll-mono">{inc.employeeId}</small>
                                    </div>
                                  </td>
                                  <td>{formatMonthLabel(inc.month)}</td>
                                  <td>{inc.title}</td>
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
                                  <td>
                                    <div className="payroll-inline-actions">
                                      {inc.status !== 'Approved' && (
                                        <button
                                          type="button"
                                          className="payroll-btn-sm payroll-btn-sm--green"
                                          disabled={busyAction === `inc-${inc.id}`}
                                          onClick={() =>
                                            handleIncentiveDecision(inc.id, 'Approved')
                                          }
                                        >
                                          Approve
                                        </button>
                                      )}
                                      {inc.status !== 'Rejected' && (
                                        <button
                                          type="button"
                                          className="payroll-btn-sm payroll-btn-sm--red"
                                          disabled={busyAction === `inc-${inc.id}`}
                                          onClick={() =>
                                            handleIncentiveDecision(inc.id, 'Rejected')
                                          }
                                        >
                                          Reject
                                        </button>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                      </div>
                    </div>
                  </>
                )}

                {/* 4. ATTENDANCE */}
                {activeTab === 'attendance' && (
                  <div className="payroll-card">
                    <div className="payroll-card__header">
                      <div>
                        <h2 className="payroll-card__title">Employee Attendance Management</h2>
                        <p className="payroll-card__subtitle">
                          Record or review daily employee attendance across Present, Half-Day, Leave,
                          or Absent.
                        </p>
                      </div>
                    </div>

                    <form onSubmit={handleSaveAttendance}>
                      <div className="payroll-form-grid">
                        <div className="payroll-field">
                          <label htmlFor="att-emp">Employee</label>
                          <select
                            id="att-emp"
                            value={attendanceForm.employeeId}
                            onChange={(e) =>
                              setAttendanceForm({ ...attendanceForm, employeeId: e.target.value })
                            }
                          >
                            {staffList.map((emp) => (
                              <option key={emp.employeeId} value={emp.employeeId}>
                                {emp.fullName} ({emp.employeeId})
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="payroll-field">
                          <label htmlFor="att-date">Date</label>
                          <input
                            id="att-date"
                            type="date"
                            required
                            value={attendanceForm.date}
                            onChange={(e) =>
                              setAttendanceForm({ ...attendanceForm, date: e.target.value })
                            }
                          />
                        </div>
                        <div className="payroll-field">
                          <label htmlFor="att-status">Status</label>
                          <select
                            id="att-status"
                            value={attendanceForm.status}
                            onChange={(e) =>
                              setAttendanceForm({ ...attendanceForm, status: e.target.value })
                            }
                          >
                            {ATTENDANCE_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="payroll-field">
                          <label htmlFor="att-in">Check-In</label>
                          <input
                            id="att-in"
                            type="time"
                            value={attendanceForm.checkIn}
                            onChange={(e) =>
                              setAttendanceForm({ ...attendanceForm, checkIn: e.target.value })
                            }
                          />
                        </div>
                        <div className="payroll-field">
                          <label htmlFor="att-out">Check-Out</label>
                          <input
                            id="att-out"
                            type="time"
                            value={attendanceForm.checkOut}
                            onChange={(e) =>
                              setAttendanceForm({ ...attendanceForm, checkOut: e.target.value })
                            }
                          />
                        </div>
                        <div className="payroll-field">
                          <label htmlFor="att-notes">Notes</label>
                          <input
                            id="att-notes"
                            type="text"
                            placeholder="Optional remarks"
                            value={attendanceForm.notes}
                            onChange={(e) =>
                              setAttendanceForm({ ...attendanceForm, notes: e.target.value })
                            }
                          />
                        </div>
                      </div>

                      <div className="payroll-form-actions">
                        <button
                          type="submit"
                          className="btn btn--gold"
                          disabled={busyAction === 'save-att'}
                        >
                          {busyAction === 'save-att' ? 'Saving...' : 'Save Attendance Record'}
                        </button>
                      </div>
                    </form>

                    <div className="payroll-table-wrap" style={{ marginTop: '22px' }}>
                      {(overview?.attendance || []).length === 0 ? (
                        <div className="payroll-empty">No attendance records logged yet.</div>
                      ) : (
                        <table className="payroll-table">
                          <thead>
                            <tr>
                              <th>Date</th>
                              <th>Employee</th>
                              <th>Status</th>
                              <th>Check-In / Out</th>
                              <th>Notes</th>
                              <th>Marked By</th>
                            </tr>
                          </thead>
                          <tbody>
                            {overview.attendance.map((att) => (
                              <tr key={att.id}>
                                <td className="payroll-mono">{att.date}</td>
                                <td>
                                  <strong>{att.employeeName}</strong>
                                  <div>
                                    <small className="payroll-mono">{att.employeeId}</small>
                                  </div>
                                </td>
                                <td>
                                  <span
                                    className={`payroll-pill payroll-pill--${att.status
                                      .toLowerCase()
                                      .replace(/[^a-z-]/g, '')}`}
                                  >
                                    {att.status}
                                  </span>
                                </td>
                                <td>
                                  {att.checkIn || '—'} / {att.checkOut || '—'}
                                </td>
                                <td>{att.notes || '—'}</td>
                                <td>{att.markedBy || '—'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                  </div>
                )}

                {/* 5. AUTOMATIC PAYSLIP GENERATOR, APPROVALS & REPORTS */}
                {activeTab === 'payslips' && (
                  <>
                    <div className="payroll-card">
                      <div className="payroll-card__header">
                        <div>
                          <h2 className="payroll-card__title">
                            Automatic Payslip Generator (Salary Form)
                          </h2>
                          <p className="payroll-card__subtitle">
                            Enter or verify values — Net Salary calculates automatically and builds a
                            branded Novaarya Capital PDF payslip.
                          </p>
                        </div>
                      </div>

                      <div className="payroll-form-grid">
                        <div className="payroll-field">
                          <label htmlFor="pay-emp-name">Employee Name</label>
                          <select
                            id="pay-emp-name"
                            value={payslipForm.employeeId}
                            onChange={(e) =>
                              applyEmployeeMonthDefaults(e.target.value, payslipForm.month)
                            }
                          >
                            {staffList.map((emp) => (
                              <option key={emp.employeeId} value={emp.employeeId}>
                                {emp.fullName}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="payroll-field">
                          <label htmlFor="pay-emp-id">Employee ID</label>
                          <input
                            id="pay-emp-id"
                            type="text"
                            readOnly
                            value={selectedPayslipEmployee?.employeeId || payslipForm.employeeId}
                          />
                        </div>

                        <div className="payroll-field">
                          <label htmlFor="pay-month">Salary Month</label>
                          <input
                            id="pay-month"
                            type="month"
                            value={payslipForm.month}
                            onChange={(e) =>
                              applyEmployeeMonthDefaults(payslipForm.employeeId, e.target.value)
                            }
                          />
                        </div>

                        <div className="payroll-field">
                          <label htmlFor="pay-basic">Basic Salary (INR)</label>
                          <input
                            id="pay-basic"
                            type="number"
                            min="0"
                            step="0.01"
                            value={payslipForm.basicSalary}
                            onChange={(e) =>
                              setPayslipForm({ ...payslipForm, basicSalary: e.target.value })
                            }
                          />
                        </div>

                        <div className="payroll-field">
                          <label htmlFor="pay-allow">Allowances (INR)</label>
                          <input
                            id="pay-allow"
                            type="number"
                            min="0"
                            step="0.01"
                            value={payslipForm.allowances}
                            onChange={(e) =>
                              setPayslipForm({ ...payslipForm, allowances: e.target.value })
                            }
                          />
                        </div>

                        <div className="payroll-field">
                          <label htmlFor="pay-inc">Incentives (INR)</label>
                          <input
                            id="pay-inc"
                            type="number"
                            min="0"
                            step="0.01"
                            value={payslipForm.incentives}
                            onChange={(e) =>
                              setPayslipForm({ ...payslipForm, incentives: e.target.value })
                            }
                          />
                        </div>

                        <div className="payroll-field">
                          <label htmlFor="pay-ded">Deductions (INR)</label>
                          <input
                            id="pay-ded"
                            type="number"
                            min="0"
                            step="0.01"
                            value={payslipForm.deductions}
                            onChange={(e) =>
                              setPayslipForm({ ...payslipForm, deductions: e.target.value })
                            }
                          />
                        </div>

                        <div className="payroll-field">
                          <label htmlFor="pay-net">Net Salary (Auto-Calculated)</label>
                          <input
                            id="pay-net"
                            type="text"
                            readOnly
                            value={formatInr(payslipPreviewTotals.net)}
                          />
                        </div>

                        <div className="payroll-field">
                          <label htmlFor="pay-notes">Payslip Remarks (optional)</label>
                          <input
                            id="pay-notes"
                            type="text"
                            placeholder="e.g., Credited via NEFT"
                            value={payslipForm.notes}
                            onChange={(e) =>
                              setPayslipForm({ ...payslipForm, notes: e.target.value })
                            }
                          />
                        </div>
                      </div>

                      <div className="payslip-summary-box">
                        <div className="payslip-summary-box__calc">
                          <div>
                            Basic: <strong>{formatInr(payslipPreviewTotals.basic)}</strong>
                          </div>
                          <div>
                            Allowances: <strong>{formatInr(payslipPreviewTotals.allow)}</strong>
                          </div>
                          <div>
                            Incentives: <strong>{formatInr(payslipPreviewTotals.inc)}</strong>
                          </div>
                          <div>
                            Gross: <strong>{formatInr(payslipPreviewTotals.gross)}</strong>
                          </div>
                          <div>
                            Deductions: <strong>- {formatInr(payslipPreviewTotals.ded)}</strong>
                          </div>
                        </div>
                        <div className="payslip-summary-box__net">
                          <span>Calculated Net Salary</span>
                          <strong>{formatInr(payslipPreviewTotals.net)}</strong>
                        </div>
                      </div>

                      <div className="payroll-form-actions">
                        <button
                          type="button"
                          className="btn btn--outline-navy"
                          disabled={busyAction === 'gen-payslip' || payslipPreviewTotals.net < 0}
                          onClick={() => handleGeneratePayslip(false)}
                        >
                          Generate Draft for Review
                        </button>
                        <button
                          type="button"
                          className="btn btn--gold"
                          disabled={busyAction === 'gen-payslip' || payslipPreviewTotals.net < 0}
                          onClick={() => handleGeneratePayslip(true)}
                        >
                          Generate, Approve &amp; Publish PDF
                        </button>
                      </div>
                    </div>

                    <div className="payroll-card">
                      <div className="payroll-card__header">
                        <div>
                          <h2 className="payroll-card__title">Monthly Payroll Report Downloads</h2>
                          <p className="payroll-card__subtitle">
                            Export all monthly payslip records for accounts &amp; compliance review.
                          </p>
                        </div>
                        <div className="payroll-inline-actions">
                          <input
                            type="month"
                            aria-label="Report month"
                            value={reportMonth}
                            onChange={(e) => setReportMonth(e.target.value)}
                            style={{
                              padding: '7px 10px',
                              borderRadius: '8px',
                              border: '1px solid var(--border-medium)',
                            }}
                          />
                          <a
                            href={`/api/super-admin/reports/payroll?month=${encodeURIComponent(
                              reportMonth
                            )}&format=pdf`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="payroll-btn-sm payroll-btn-sm--gold"
                          >
                            <DownloadIcon size={14} />
                            <span>Monthly Report PDF</span>
                          </a>
                          <a
                            href={`/api/super-admin/reports/payroll?month=${encodeURIComponent(
                              reportMonth
                            )}&format=csv`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="payroll-btn-sm"
                          >
                            <DownloadIcon size={14} />
                            <span>Export CSV</span>
                          </a>
                        </div>
                      </div>

                      {(overview?.payslips || []).length === 0 ? (
                        <div className="payroll-empty">
                          No payslips generated yet. Use the Automatic Payslip Generator form above.
                        </div>
                      ) : (
                        <div className="payroll-table-wrap">
                          <table className="payroll-table">
                            <thead>
                              <tr>
                                <th>Payslip No</th>
                                <th>Employee</th>
                                <th>Month</th>
                                <th>Gross</th>
                                <th>Deductions</th>
                                <th>Net Salary</th>
                                <th>Status</th>
                                <th>Review &amp; PDF</th>
                              </tr>
                            </thead>
                            <tbody>
                              {overview.payslips.map((slip) => (
                                <tr key={slip.id}>
                                  <td className="payroll-mono">{slip.payslipNo}</td>
                                  <td>
                                    <strong>{slip.employeeName}</strong>
                                    <div>
                                      <small className="payroll-mono">{slip.employeeId}</small>
                                    </div>
                                  </td>
                                  <td>{formatMonthLabel(slip.month)}</td>
                                  <td>{formatInr(slip.grossSalary)}</td>
                                  <td>{formatInr(slip.deductions)}</td>
                                  <td>
                                    <strong>{formatInr(slip.netSalary)}</strong>
                                  </td>
                                  <td>
                                    <span
                                      className={`payroll-pill payroll-pill--${slip.status.toLowerCase()}`}
                                    >
                                      {slip.status === 'Approved' ? 'Approved & Published' : slip.status}
                                    </span>
                                  </td>
                                  <td>
                                    <div className="payroll-inline-actions">
                                      <a
                                        href={`/api/payroll/payslips/${encodeURIComponent(
                                          slip.id
                                        )}/pdf`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="payroll-btn-sm"
                                      >
                                        <DownloadIcon size={14} />
                                        <span>PDF</span>
                                      </a>
                                      {slip.status !== 'Approved' && (
                                        <button
                                          type="button"
                                          className="payroll-btn-sm payroll-btn-sm--green"
                                          disabled={busyAction === `pay-${slip.id}`}
                                          onClick={() =>
                                            handlePayslipDecision(slip.id, 'Approved')
                                          }
                                        >
                                          Approve &amp; Publish
                                        </button>
                                      )}
                                      {slip.status === 'Draft' && (
                                        <button
                                          type="button"
                                          className="payroll-btn-sm payroll-btn-sm--red"
                                          disabled={busyAction === `pay-${slip.id}`}
                                          onClick={() =>
                                            handlePayslipDecision(slip.id, 'Rejected')
                                          }
                                        >
                                          Reject
                                        </button>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </>
                )}

                {/* 6. OPERATIONS & AUDIT LOG */}
                {activeTab === 'operations' && (
                  <>
                    <div className="payroll-card">
                      <div className="payroll-card__header">
                        <div>
                          <h2 className="payroll-card__title">
                            Salary Changes, Credentials &amp; Approvals Audit Log
                          </h2>
                          <p className="payroll-card__subtitle">
                            Security log of employee creation, salary revisions, incentive
                            decisions, and payslip publications.
                          </p>
                        </div>
                      </div>

                      {(overview?.auditLogs || []).length === 0 ? (
                        <div className="payroll-empty">No audit events recorded yet.</div>
                      ) : (
                        <div className="payroll-table-wrap">
                          <table className="payroll-table">
                            <thead>
                              <tr>
                                <th>Time</th>
                                <th>Actor</th>
                                <th>Action</th>
                                <th>Target</th>
                                <th>Summary</th>
                              </tr>
                            </thead>
                            <tbody>
                              {overview.auditLogs.map((entry) => (
                                <tr key={entry.id}>
                                  <td>{formatDateTime(entry.createdAt)}</td>
                                  <td>
                                    <strong>{entry.actorName}</strong>
                                    <div>
                                      <small className="payroll-mono">{entry.actorId}</small>
                                    </div>
                                  </td>
                                  <td className="payroll-mono">{entry.action}</td>
                                  <td className="payroll-mono">{entry.targetId || '—'}</td>
                                  <td>{entry.summary}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                    <div className="payroll-card">
                      <div className="payroll-card__header">
                        <div>
                          <h2 className="payroll-card__title">
                            Customer Loan Applications ({opsData?.loanApplications?.length || 0})
                          </h2>
                          <p className="payroll-card__subtitle">
                            Existing customer loan enquiries from Apply for Loan.
                          </p>
                        </div>
                      </div>

                      {(opsData?.loanApplications || []).length === 0 ? (
                        <div className="payroll-empty">No customer loan applications yet.</div>
                      ) : (
                        <div className="payroll-table-wrap">
                          <table className="payroll-table">
                            <thead>
                              <tr>
                                <th>Ref ID</th>
                                <th>Applicant</th>
                                <th>Loan Type</th>
                                <th>Location</th>
                                <th>Status</th>
                                <th>Update</th>
                              </tr>
                            </thead>
                            <tbody>
                              {opsData.loanApplications.map((app) => (
                                <tr key={app.id}>
                                  <td className="payroll-mono">{app.id}</td>
                                  <td>
                                    <strong>{app.fullName}</strong>
                                    <div>
                                      <small>{app.phone}</small>
                                    </div>
                                  </td>
                                  <td>{app.service}</td>
                                  <td>
                                    {app.city}, {app.stateName}
                                  </td>
                                  <td>
                                    <span
                                      className={`payroll-pill payroll-pill--${app.status.toLowerCase()}`}
                                    >
                                      {app.status}
                                    </span>
                                  </td>
                                  <td>
                                    <select
                                      aria-label={`Loan status for ${app.id}`}
                                      value={app.status}
                                      disabled={busyAction === `loan-${app.id}`}
                                      onChange={(e) =>
                                        handleLoanStatusChange(app.id, e.target.value)
                                      }
                                    >
                                      {LOAN_STATUS_OPTIONS.map((opt) => (
                                        <option key={opt} value={opt}>
                                          {opt}
                                        </option>
                                      ))}
                                    </select>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                    <div className="payroll-card">
                      <div className="payroll-card__header">
                        <div>
                          <h2 className="payroll-card__title">
                            Career Applications ({opsData?.jobApplications?.length || 0})
                          </h2>
                          <p className="payroll-card__subtitle">
                            Candidate submissions from the Careers page.
                          </p>
                        </div>
                      </div>

                      {(opsData?.jobApplications || []).length === 0 ? (
                        <div className="payroll-empty">No career applications submitted yet.</div>
                      ) : (
                        <div className="payroll-table-wrap">
                          <table className="payroll-table">
                            <thead>
                              <tr>
                                <th>App ID</th>
                                <th>Candidate</th>
                                <th>Position</th>
                                <th>Submitted</th>
                                <th>Resume</th>
                              </tr>
                            </thead>
                            <tbody>
                              {opsData.jobApplications.map((job) => (
                                <tr key={job.id}>
                                  <td className="payroll-mono">{job.id}</td>
                                  <td>
                                    <strong>{job.fullName}</strong>
                                    <div>
                                      <small>
                                        {job.phone} · {job.email}
                                      </small>
                                    </div>
                                  </td>
                                  <td>
                                    <BriefcaseIcon size={14} /> {job.position}
                                  </td>
                                  <td>{formatDateTime(job.createdAt)}</td>
                                  <td>
                                    <a
                                      href={`/api/admin/resumes/${encodeURIComponent(
                                        job.resumeStoredName
                                      )}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="payroll-btn-sm"
                                    >
                                      <DownloadIcon size={14} />
                                      <span>Download Resume</span>
                                    </a>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Edit Employee / Reset Credentials Modal */}
      {editingEmp && (
        <div className="payroll-modal-backdrop" role="dialog" aria-modal="true">
          <div className="payroll-modal">
            <div className="payroll-card__header">
              <div>
                <h2 className="payroll-card__title">
                  Edit Employee: {editingEmp.fullName} ({editingEmp.employeeId})
                </h2>
                <p className="payroll-card__subtitle">
                  Update employee details, status, or reset login password.
                </p>
              </div>
              <button
                type="button"
                className="payroll-btn-sm"
                onClick={() => setEditingEmp(null)}
              >
                Close
              </button>
            </div>

            <form onSubmit={handleSaveEditEmployee}>
              <div className="payroll-form-grid payroll-form-grid--2">
                <div className="payroll-field">
                  <label htmlFor="edit-emp-name">Full Name</label>
                  <input
                    id="edit-emp-name"
                    type="text"
                    required
                    value={editingEmp.fullName}
                    onChange={(e) =>
                      setEditingEmp({ ...editingEmp, fullName: e.target.value })
                    }
                  />
                </div>
                <div className="payroll-field">
                  <label htmlFor="edit-emp-email">Email</label>
                  <input
                    id="edit-emp-email"
                    type="email"
                    required
                    value={editingEmp.email}
                    onChange={(e) => setEditingEmp({ ...editingEmp, email: e.target.value })}
                  />
                </div>
                <div className="payroll-field">
                  <label htmlFor="edit-emp-phone">Phone</label>
                  <input
                    id="edit-emp-phone"
                    type="tel"
                    value={editingEmp.phone}
                    onChange={(e) => setEditingEmp({ ...editingEmp, phone: e.target.value })}
                  />
                </div>
                <div className="payroll-field">
                  <label htmlFor="edit-emp-dept">Department</label>
                  <input
                    id="edit-emp-dept"
                    type="text"
                    value={editingEmp.department}
                    onChange={(e) =>
                      setEditingEmp({ ...editingEmp, department: e.target.value })
                    }
                  />
                </div>
                <div className="payroll-field">
                  <label htmlFor="edit-emp-role">Designation</label>
                  <input
                    id="edit-emp-role"
                    type="text"
                    value={editingEmp.designation}
                    onChange={(e) =>
                      setEditingEmp({ ...editingEmp, designation: e.target.value })
                    }
                  />
                </div>
                <div className="payroll-field">
                  <label htmlFor="edit-emp-status">Account Status</label>
                  <select
                    id="edit-emp-status"
                    value={editingEmp.status}
                    onChange={(e) => setEditingEmp({ ...editingEmp, status: e.target.value })}
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
                <div className="payroll-field" style={{ gridColumn: '1 / -1' }}>
                  <label htmlFor="edit-emp-pass">
                    Reset Password (leave blank to keep current password)
                  </label>
                  <input
                    id="edit-emp-pass"
                    type="password"
                    minLength={6}
                    placeholder="Enter new password if resetting..."
                    value={editingEmp.newPassword || ''}
                    onChange={(e) =>
                      setEditingEmp({ ...editingEmp, newPassword: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="payroll-form-actions">
                <button
                  type="submit"
                  className="btn btn--gold"
                  disabled={busyAction === 'edit-emp'}
                >
                  {busyAction === 'edit-emp' ? 'Saving...' : 'Save Changes'}
                </button>
                <button
                  type="button"
                  className="btn btn--outline-navy"
                  onClick={() => setEditingEmp(null)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
