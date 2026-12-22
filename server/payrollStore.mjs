import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { get, put } from '@vercel/blob';
import {
  buildDefaultAccounts,
  calculateNetSalary,
  findAuthorizedAccountByEmail,
  hashPasswordScrypt,
  INCENTIVE_STATUSES,
  LOGIN_TYPES,
  PAYSLIP_STATUSES,
  sanitizeEmployeeForClient,
  validateAttendancePayload,
  validateEmployeeUpdatePayload,
  validateIncentivePayload,
  validateNewEmployeePayload,
  validatePayslipPayload,
  verifyPasswordScrypt,
} from './shared.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, 'data');
const LOCAL_EMPLOYEES_FILE = path.join(DATA_DIR, 'employees.json');
const LOCAL_PAYROLL_FILE = path.join(DATA_DIR, 'payroll.json');

const BLOB_EMPLOYEES_PATH = 'payroll/employees.json';
const BLOB_PAYROLL_PATH = 'payroll/data.json';

function emptyPayrollState() {
  return {
    incentives: [],
    attendance: [],
    payslips: [],
    notifications: [],
    loginActivity: [],
    auditLogs: [],
  };
}

function normalizeEmployeeRecord(raw, fallbackTemplate = null) {
  const fullName = String(raw.fullName || raw.name || fallbackTemplate?.fullName || '').trim();
  const designation = String(
    raw.designation || raw.role || fallbackTemplate?.designation || 'Loan Advisor'
  ).trim();
  const roleType =
    raw.roleType ||
    fallbackTemplate?.roleType ||
    (Array.isArray(raw.loginTypes) && raw.loginTypes.includes('admin')
      ? 'superadmin'
      : Array.isArray(raw.loginTypes) && raw.loginTypes.includes('partner')
      ? 'partner'
      : 'employee');

  const loginTypes =
    Array.isArray(raw.loginTypes) && raw.loginTypes.length > 0
      ? raw.loginTypes
      : roleType === 'superadmin'
      ? ['employee', 'admin']
      : roleType === 'partner'
      ? ['partner']
      : ['employee'];

  let passwordHash = raw.passwordHash;
  if (!passwordHash && raw.plainPassword) {
    passwordHash = hashPasswordScrypt(raw.plainPassword);
  } else if (!passwordHash && fallbackTemplate?.plainPassword) {
    passwordHash = hashPasswordScrypt(fallbackTemplate.plainPassword);
  }

  return {
    id: raw.id || `emp-${crypto.randomBytes(4).toString('hex')}`,
    employeeId: String(raw.employeeId || '').trim().toUpperCase(),
    fullName,
    name: fullName,
    email: String(raw.email || fallbackTemplate?.email || '').trim().toLowerCase(),
    phone: String(raw.phone || fallbackTemplate?.phone || '').replace(/\D/g, ''),
    department: String(raw.department || fallbackTemplate?.department || 'Loan Operations').trim(),
    designation,
    role: designation,
    joiningDate: raw.joiningDate || fallbackTemplate?.joiningDate || new Date().toISOString().slice(0, 10),
    status: raw.status || (raw.active === false ? 'Inactive' : 'Active'),
    active: raw.status ? raw.status === 'Active' : raw.active !== false,
    roleType,
    loginTypes,
    passwordHash,
    basicSalary: Number(raw.basicSalary || 0),
    allowances: Number(raw.allowances || 0),
    deductions: Number(raw.deductions || 0),
    salaryUpdatedAt: raw.salaryUpdatedAt || null,
    lastLoginAt: raw.lastLoginAt || null,
    lastLoginPortal: raw.lastLoginPortal || '',
    createdAt: raw.createdAt || new Date().toISOString(),
    updatedAt: raw.updatedAt || new Date().toISOString(),
  };
}

function buildSeededEmployeeList() {
  return buildDefaultAccounts().map((item) => normalizeEmployeeRecord(item, item));
}

function mergeSeedDefaultsIntoEmployees(existingList) {
  const defaults = buildDefaultAccounts();
  const byEmpId = new Map(existingList.map((item) => [String(item.employeeId).toUpperCase(), item]));
  let changed = false;
  const normalizedList = existingList.map((item) => {
    const template = defaults.find(
      (d) => d.employeeId.toUpperCase() === String(item.employeeId).toUpperCase()
    );
    const normalized = normalizeEmployeeRecord(item, template || null);
    if (
      normalized.fullName !== item.fullName ||
      normalized.roleType !== item.roleType ||
      normalized.department !== item.department ||
      normalized.status !== item.status
    ) {
      changed = true;
    }
    return normalized;
  });

  for (const def of defaults) {
    if (!byEmpId.has(def.employeeId.toUpperCase())) {
      normalizedList.push(normalizeEmployeeRecord(def, def));
      changed = true;
    }
  }
  return { list: normalizedList, changed };
}

function createIoAdapter(mode) {
  if (mode === 'blob') {
    const readJson = async (pathname) => {
      try {
        const result = await get(pathname, { access: 'private', useCache: false });
        if (!result || result.statusCode !== 200 || !result.stream) return null;
        const text = await new Response(result.stream).text();
        return text ? JSON.parse(text) : null;
      } catch (err) {
        if (err && typeof err === 'object' && err.status === 404) return null;
        const msg = err instanceof Error ? err.message : '';
        if (msg.toLowerCase().includes('not found') || msg.toLowerCase().includes('does not exist')) {
          return null;
        }
        throw err;
      }
    };

    const writeJson = async (pathname, payload) => {
      await put(pathname, JSON.stringify(payload, null, 2), {
        access: 'private',
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: 'application/json',
      });
    };

    return {
      async loadEmployees() {
        const existing = await readJson(BLOB_EMPLOYEES_PATH);
        if (!Array.isArray(existing) || existing.length === 0) {
          const seeded = buildSeededEmployeeList();
          await writeJson(BLOB_EMPLOYEES_PATH, seeded);
          return seeded;
        }
        const { list, changed } = mergeSeedDefaultsIntoEmployees(existing);
        if (changed) {
          await writeJson(BLOB_EMPLOYEES_PATH, list);
        }
        return list;
      },
      async saveEmployees(list) {
        await writeJson(BLOB_EMPLOYEES_PATH, list);
      },
      async loadPayroll() {
        const existing = await readJson(BLOB_PAYROLL_PATH);
        const base = emptyPayrollState();
        if (!existing || typeof existing !== 'object') {
          await writeJson(BLOB_PAYROLL_PATH, base);
          return base;
        }
        return {
          incentives: Array.isArray(existing.incentives) ? existing.incentives : [],
          attendance: Array.isArray(existing.attendance) ? existing.attendance : [],
          payslips: Array.isArray(existing.payslips) ? existing.payslips : [],
          notifications: Array.isArray(existing.notifications) ? existing.notifications : [],
          loginActivity: Array.isArray(existing.loginActivity) ? existing.loginActivity : [],
          auditLogs: Array.isArray(existing.auditLogs) ? existing.auditLogs : [],
        };
      },
      async savePayroll(state) {
        await writeJson(BLOB_PAYROLL_PATH, state);
      },
    };
  }

  // Local filesystem adapter (server/data/employees.json + server/data/payroll.json)
  const ensureDir = () => fs.mkdirSync(DATA_DIR, { recursive: true });
  const atomicWrite = (filePath, payload) => {
    ensureDir();
    const tmp = `${filePath}.${crypto.randomUUID()}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(payload, null, 2), 'utf8');
    fs.renameSync(tmp, filePath);
  };

  return {
    async loadEmployees() {
      ensureDir();
      if (!fs.existsSync(LOCAL_EMPLOYEES_FILE)) {
        const seeded = buildSeededEmployeeList();
        atomicWrite(LOCAL_EMPLOYEES_FILE, seeded);
        return seeded;
      }
      const parsed = JSON.parse(fs.readFileSync(LOCAL_EMPLOYEES_FILE, 'utf8'));
      const rawList = Array.isArray(parsed) ? parsed : [];
      const { list, changed } = mergeSeedDefaultsIntoEmployees(rawList);
      if (changed) {
        atomicWrite(LOCAL_EMPLOYEES_FILE, list);
      }
      return list;
    },
    async saveEmployees(list) {
      atomicWrite(LOCAL_EMPLOYEES_FILE, list);
    },
    async loadPayroll() {
      ensureDir();
      if (!fs.existsSync(LOCAL_PAYROLL_FILE)) {
        const base = emptyPayrollState();
        atomicWrite(LOCAL_PAYROLL_FILE, base);
        return base;
      }
      const parsed = JSON.parse(fs.readFileSync(LOCAL_PAYROLL_FILE, 'utf8'));
      return {
        incentives: Array.isArray(parsed?.incentives) ? parsed.incentives : [],
        attendance: Array.isArray(parsed?.attendance) ? parsed.attendance : [],
        payslips: Array.isArray(parsed?.payslips) ? parsed.payslips : [],
        notifications: Array.isArray(parsed?.notifications) ? parsed.notifications : [],
        loginActivity: Array.isArray(parsed?.loginActivity) ? parsed.loginActivity : [],
        auditLogs: Array.isArray(parsed?.auditLogs) ? parsed.auditLogs : [],
      };
    },
    async savePayroll(state) {
      atomicWrite(LOCAL_PAYROLL_FILE, state);
    },
  };
}

function appendAudit(payroll, actor, action, targetId, summary) {
  payroll.auditLogs.unshift({
    id: `AUD-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
    actorId: actor?.employeeId || 'SYSTEM',
    actorName: actor?.name || 'Super Admin',
    action,
    targetId: targetId || '',
    summary,
    createdAt: new Date().toISOString(),
  });
  if (payroll.auditLogs.length > 500) {
    payroll.auditLogs = payroll.auditLogs.slice(0, 500);
  }
}

function appendNotification(payroll, employeeId, title, message, type = 'account') {
  payroll.notifications.unshift({
    id: `NTF-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
    employeeId: String(employeeId).toUpperCase(),
    title,
    message,
    type,
    read: false,
    createdAt: new Date().toISOString(),
  });
  if (payroll.notifications.length > 500) {
    payroll.notifications = payroll.notifications.slice(0, 500);
  }
}

function appendLoginEvent(payroll, employee, loginType, method = 'password') {
  payroll.loginActivity.unshift({
    id: `LOG-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
    employeeId: employee.employeeId,
    employeeName: employee.fullName || employee.name,
    email: employee.email || '',
    loginType,
    method,
    loggedInAt: new Date().toISOString(),
  });
  if (payroll.loginActivity.length > 300) {
    payroll.loginActivity = payroll.loginActivity.slice(0, 300);
  }
}

/** Check whether an authenticated session user holds Super Admin permissions. */
export function isSuperAdminSession(sessionUser) {
  if (!sessionUser) return false;
  return sessionUser.loginType === 'admin' && sessionUser.roleType === 'superadmin';
}

export function createPayrollStore(mode = 'local') {
  const io = createIoAdapter(mode);

  return {
    async authenticateCredentials({ identifier, password, loginType }) {
      const normalized = String(identifier || '').trim().toLowerCase();
      const employees = await io.loadEmployees();
      const idx = employees.findIndex(
        (emp) =>
          emp.active !== false &&
          emp.status !== 'Inactive' &&
          (emp.employeeId.toLowerCase() === normalized ||
            (emp.email && emp.email.toLowerCase() === normalized))
      );

      if (idx === -1) {
        return { error: 'Invalid credentials.', status: 401 };
      }

      const employee = employees[idx];
      const valid =
        verifyPasswordScrypt(password, employee.passwordHash) ||
        verifyPasswordScrypt(String(password).trim(), employee.passwordHash);

      if (!valid) {
        return { error: 'Invalid credentials.', status: 401 };
      }

      if (!employee.loginTypes.includes(loginType)) {
        return {
          error: `This account is not authorized for ${LOGIN_TYPES[loginType]}. Please choose the matching portal.`,
          status: 403,
        };
      }

      const now = new Date().toISOString();
      employees[idx] = {
        ...employee,
        lastLoginAt: now,
        lastLoginPortal: LOGIN_TYPES[loginType] || loginType,
      };
      await io.saveEmployees(employees);

      const payroll = await io.loadPayroll();
      appendLoginEvent(payroll, employees[idx], LOGIN_TYPES[loginType] || loginType, 'password');
      await io.savePayroll(payroll);

      return { employee: sanitizeEmployeeForClient(employees[idx]) };
    },

    async findAccountForOtp({ email, loginType }) {
      const employees = await io.loadEmployees();
      return findAuthorizedAccountByEmail(employees, email, loginType);
    },

    async recordOtpLogin({ email, employeeId, loginType }) {
      const employees = await io.loadEmployees();
      const normEmail = String(email || '').trim().toLowerCase();
      const idx = employees.findIndex(
        (emp) =>
          (employeeId && emp.employeeId === employeeId) ||
          (emp.email && emp.email.toLowerCase() === normEmail)
      );

      const now = new Date().toISOString();
      if (idx !== -1) {
        employees[idx] = {
          ...employees[idx],
          lastLoginAt: now,
          lastLoginPortal: LOGIN_TYPES[loginType] || loginType,
        };
        await io.saveEmployees(employees);

        const payroll = await io.loadPayroll();
        appendLoginEvent(payroll, employees[idx], LOGIN_TYPES[loginType] || loginType, 'otp');
        await io.savePayroll(payroll);
        return sanitizeEmployeeForClient(employees[idx]);
      }

      const lookup = findAuthorizedAccountByEmail(employees, email, loginType);
      const fallback = lookup.account || employees[0];
      const payroll = await io.loadPayroll();
      appendLoginEvent(payroll, fallback, LOGIN_TYPES[loginType] || loginType, 'otp');
      await io.savePayroll(payroll);
      return sanitizeEmployeeForClient(fallback);
    },

    async getSuperAdminOverview() {
      const [employees, payroll] = await Promise.all([io.loadEmployees(), io.loadPayroll()]);
      const safeEmployees = employees.map(sanitizeEmployeeForClient);
      const currentMonth = new Date().toISOString().slice(0, 7);

      const staffOnly = safeEmployees.filter((e) => e.roleType !== 'partner');
      const activeStaff = staffOnly.filter((e) => e.status === 'Active');

      // Sum published/approved payslips for current month; if none generated this month yet, sum configured active salary structures
      const thisMonthApprovedPayslips = payroll.payslips.filter(
        (p) => p.month === currentMonth && p.status === 'Approved'
      );
      const monthlySalaryExpense =
        thisMonthApprovedPayslips.length > 0
          ? thisMonthApprovedPayslips.reduce((sum, p) => sum + Number(p.netSalary || 0), 0)
          : activeStaff.reduce(
              (sum, e) =>
                sum +
                Math.max(
                  0,
                  Number(e.basicSalary || 0) +
                    Number(e.allowances || 0) -
                    Number(e.deductions || 0)
                ),
              0
            );

      return {
        employees: safeEmployees,
        incentives: payroll.incentives,
        attendance: payroll.attendance,
        payslips: payroll.payslips,
        loginActivity: payroll.loginActivity,
        auditLogs: payroll.auditLogs,
        payrollStats: {
          currentMonth,
          totalEmployees: staffOnly.length,
          activeEmployees: activeStaff.length,
          monthlySalaryExpense: Math.round(monthlySalaryExpense * 100) / 100,
          pendingIncentivesCount: payroll.incentives.filter((i) => i.status === 'Pending').length,
          draftPayslipsCount: payroll.payslips.filter((p) => p.status === 'Draft').length,
          publishedPayslipsCount: payroll.payslips.filter((p) => p.status === 'Approved').length,
        },
      };
    },

    async createEmployee(body, actor) {
      const validated = validateNewEmployeePayload(body);
      if (validated.error) return { error: validated.error, status: 400 };
      const val = validated.value;

      const [employees, payroll] = await Promise.all([io.loadEmployees(), io.loadPayroll()]);

      let nextEmpId = val.employeeId;
      if (!nextEmpId) {
        let seq = employees.filter((e) => e.employeeId.startsWith('EMP')).length + 1;
        do {
          nextEmpId = `EMP${String(seq).padStart(3, '0')}`;
          seq += 1;
        } while (employees.some((e) => e.employeeId.toUpperCase() === nextEmpId));
      }

      if (employees.some((e) => e.employeeId.toUpperCase() === nextEmpId)) {
        return { error: `Employee ID ${nextEmpId} already exists.`, status: 409 };
      }
      if (employees.some((e) => e.email && e.email.toLowerCase() === val.email)) {
        return { error: `Email ${val.email} is already assigned to another account.`, status: 409 };
      }

      const now = new Date().toISOString();
      const created = normalizeEmployeeRecord({
        id: `emp-${crypto.randomBytes(4).toString('hex')}`,
        employeeId: nextEmpId,
        fullName: val.fullName,
        email: val.email,
        phone: val.phone,
        department: val.department,
        designation: val.designation,
        joiningDate: val.joiningDate,
        status: val.status,
        roleType: 'employee',
        loginTypes: ['employee'],
        passwordHash: hashPasswordScrypt(val.password),
        basicSalary: val.basicSalary,
        allowances: val.allowances,
        deductions: val.deductions,
        salaryUpdatedAt:
          val.basicSalary > 0 || val.allowances > 0 || val.deductions > 0 ? now : null,
        createdAt: now,
        updatedAt: now,
      });

      employees.push(created);
      await io.saveEmployees(employees);

      appendAudit(
        payroll,
        actor,
        'employee_created',
        created.employeeId,
        `Added employee ${created.fullName} (${created.employeeId}) with login credentials.`
      );
      appendNotification(
        payroll,
        created.employeeId,
        'Welcome to Novaarya Capital',
        `Your employee portal account (${created.employeeId}) is ready.`,
        'account'
      );
      await io.savePayroll(payroll);

      return { employee: sanitizeEmployeeForClient(created) };
    },

    async updateEmployee(targetEmployeeId, body, actor) {
      const validated = validateEmployeeUpdatePayload(body);
      if (validated.error) return { error: validated.error, status: 400 };
      const update = validated.value;

      const [employees, payroll] = await Promise.all([io.loadEmployees(), io.loadPayroll()]);
      const idx = employees.findIndex(
        (e) => e.employeeId.toUpperCase() === String(targetEmployeeId).trim().toUpperCase()
      );
      if (idx === -1) return { error: 'Employee not found.', status: 404 };

      const current = employees[idx];
      if (
        update.email &&
        employees.some(
          (e, i) => i !== idx && e.email && e.email.toLowerCase() === update.email
        )
      ) {
        return { error: `Email ${update.email} is already assigned to another account.`, status: 409 };
      }

      const now = new Date().toISOString();
      const salaryChanged =
        (update.basicSalary !== undefined && update.basicSalary !== current.basicSalary) ||
        (update.allowances !== undefined && update.allowances !== current.allowances) ||
        (update.deductions !== undefined && update.deductions !== current.deductions);

      const passwordChanged = Boolean(update.newPassword);

      const nextRecord = {
        ...current,
        fullName: update.fullName ?? current.fullName,
        name: update.fullName ?? current.fullName,
        email: update.email ?? current.email,
        phone: update.phone ?? current.phone,
        department: update.department ?? current.department,
        designation: update.designation ?? current.designation,
        role: update.designation ?? current.designation,
        joiningDate: update.joiningDate ?? current.joiningDate,
        status: update.status ?? current.status,
        active: (update.status ?? current.status) === 'Active',
        basicSalary: update.basicSalary ?? current.basicSalary,
        allowances: update.allowances ?? current.allowances,
        deductions: update.deductions ?? current.deductions,
        salaryUpdatedAt: salaryChanged ? now : current.salaryUpdatedAt,
        passwordHash: passwordChanged
          ? hashPasswordScrypt(update.newPassword)
          : current.passwordHash,
        updatedAt: now,
      };

      employees[idx] = nextRecord;
      await io.saveEmployees(employees);

      if (salaryChanged) {
        const net =
          nextRecord.basicSalary + nextRecord.allowances - nextRecord.deductions;
        appendAudit(
          payroll,
          actor,
          'salary_updated',
          nextRecord.employeeId,
          `Updated salary for ${nextRecord.fullName} (${nextRecord.employeeId}): Basic Rs.${nextRecord.basicSalary}, Allowances Rs.${nextRecord.allowances}, Deductions Rs.${nextRecord.deductions}, Monthly Base Net Rs.${net}.`
        );
        appendNotification(
          payroll,
          nextRecord.employeeId,
          'Salary Structure Updated',
          `Super Admin updated your monthly salary structure (Basic Rs.${nextRecord.basicSalary.toLocaleString('en-IN')}).`,
          'salary'
        );
      }

      if (passwordChanged) {
        appendAudit(
          payroll,
          actor,
          'password_reset',
          nextRecord.employeeId,
          `Reset login password for ${nextRecord.fullName} (${nextRecord.employeeId}).`
        );
        appendNotification(
          payroll,
          nextRecord.employeeId,
          'Login Credentials Updated',
          'Your employee portal password was updated by Super Admin.',
          'account'
        );
      }

      if (!salaryChanged && !passwordChanged) {
        appendAudit(
          payroll,
          actor,
          'employee_updated',
          nextRecord.employeeId,
          `Updated profile / status (${nextRecord.status}) for ${nextRecord.fullName} (${nextRecord.employeeId}).`
        );
      }

      await io.savePayroll(payroll);
      return { employee: sanitizeEmployeeForClient(nextRecord) };
    },

    async addIncentive(body, actor) {
      const validated = validateIncentivePayload(body);
      if (validated.error) return { error: validated.error, status: 400 };
      const val = validated.value;

      const [employees, payroll] = await Promise.all([io.loadEmployees(), io.loadPayroll()]);
      const emp = employees.find((e) => e.employeeId === val.employeeId);
      if (!emp) return { error: 'Selected employee not found.', status: 404 };

      const record = {
        id: `INC-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
        employeeId: emp.employeeId,
        employeeName: emp.fullName || emp.name,
        month: val.month,
        title: val.title,
        amount: val.amount,
        notes: val.notes,
        status: 'Pending',
        createdBy: `${actor.name} (${actor.employeeId})`,
        createdAt: new Date().toISOString(),
        reviewedBy: '',
        reviewedAt: null,
      };

      payroll.incentives.unshift(record);
      appendAudit(
        payroll,
        actor,
        'incentive_added',
        emp.employeeId,
        `Added ${val.title} (Rs.${val.amount}) for ${emp.fullName} (${val.month}) - Pending approval.`
      );
      await io.savePayroll(payroll);

      return { incentive: record };
    },

    async updateIncentiveStatus(incentiveId, nextStatus, actor) {
      if (!INCENTIVE_STATUSES.includes(nextStatus)) {
        return { error: 'Invalid incentive status.', status: 400 };
      }

      const payroll = await io.loadPayroll();
      const target = payroll.incentives.find((i) => i.id === incentiveId);
      if (!target) return { error: 'Incentive record not found.', status: 404 };

      target.status = nextStatus;
      target.reviewedBy = `${actor.name} (${actor.employeeId})`;
      target.reviewedAt = new Date().toISOString();

      appendAudit(
        payroll,
        actor,
        `incentive_${nextStatus.toLowerCase()}`,
        target.employeeId,
        `${nextStatus} incentive "${target.title}" (Rs.${target.amount}) for ${target.employeeName} (${target.month}).`
      );
      appendNotification(
        payroll,
        target.employeeId,
        `Incentive ${nextStatus}`,
        `Your "${target.title}" incentive of Rs.${target.amount.toLocaleString('en-IN')} for ${target.month} was ${nextStatus.toLowerCase()}.`,
        'incentive'
      );
      await io.savePayroll(payroll);

      return { incentive: target };
    },

    async logAttendance(body, actor) {
      const validated = validateAttendancePayload(body);
      if (validated.error) return { error: validated.error, status: 400 };
      const val = validated.value;

      const [employees, payroll] = await Promise.all([io.loadEmployees(), io.loadPayroll()]);
      const emp = employees.find((e) => e.employeeId === val.employeeId);
      if (!emp) return { error: 'Employee not found.', status: 404 };

      const existingIdx = payroll.attendance.findIndex(
        (a) => a.employeeId === emp.employeeId && a.date === val.date
      );
      const record = {
        id:
          existingIdx !== -1
            ? payroll.attendance[existingIdx].id
            : `ATT-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
        employeeId: emp.employeeId,
        employeeName: emp.fullName || emp.name,
        date: val.date,
        month: val.month,
        status: val.status,
        checkIn: val.checkIn,
        checkOut: val.checkOut,
        notes: val.notes,
        markedBy: `${actor.name} (${actor.employeeId})`,
        createdAt:
          existingIdx !== -1
            ? payroll.attendance[existingIdx].createdAt
            : new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      if (existingIdx !== -1) {
        payroll.attendance[existingIdx] = record;
      } else {
        payroll.attendance.unshift(record);
      }

      await io.savePayroll(payroll);
      return { attendance: record };
    },

    async generatePayslip(body, actor) {
      const validated = validatePayslipPayload(body);
      if (validated.error) return { error: validated.error, status: 400 };
      const val = validated.value;

      const [employees, payroll] = await Promise.all([io.loadEmployees(), io.loadPayroll()]);
      const emp = employees.find((e) => e.employeeId === val.employeeId);
      if (!emp) return { error: 'Selected employee not found.', status: 404 };

      const now = new Date().toISOString();
      const nextNum = payroll.payslips.length + 1;
      const payslip = {
        id: `PSL-${val.month.replace('-', '')}-${String(nextNum).padStart(4, '0')}-${crypto
          .randomBytes(2)
          .toString('hex')
          .toUpperCase()}`,
        payslipNo: `NC-PAY-${val.month.replace('-', '')}-${String(nextNum).padStart(3, '0')}`,
        employeeId: emp.employeeId,
        employeeName: emp.fullName || emp.name,
        department: emp.department || 'Loan Operations',
        designation: emp.designation || emp.role || 'Loan Advisor',
        month: val.month,
        basicSalary: val.basicSalary,
        allowances: val.allowances,
        incentives: val.incentives,
        deductions: val.deductions,
        grossSalary: val.grossSalary,
        netSalary: val.netSalary,
        notes: val.notes,
        status: val.publishNow ? 'Approved' : 'Draft',
        publishedToEmployee: val.publishNow,
        generatedBy: `${actor.name} (${actor.employeeId})`,
        generatedAt: now,
        approvedBy: val.publishNow ? `${actor.name} (${actor.employeeId})` : '',
        approvedAt: val.publishNow ? now : null,
      };

      payroll.payslips.unshift(payslip);
      appendAudit(
        payroll,
        actor,
        val.publishNow ? 'payslip_generated_published' : 'payslip_generated',
        emp.employeeId,
        `Generated ${val.month} payslip (${payslip.payslipNo}) for ${emp.fullName}: Net Rs.${val.netSalary} [${payslip.status}].`
      );

      if (val.publishNow) {
        appendNotification(
          payroll,
          emp.employeeId,
          `Payslip Published (${val.month})`,
          `Your salary payslip (${payslip.payslipNo}) for ${val.month} (Net Rs.${val.netSalary.toLocaleString('en-IN')}) is now approved and ready to download.`,
          'payslip'
        );
      }

      await io.savePayroll(payroll);
      return { payslip };
    },

    async updatePayslipStatus(payslipId, nextStatus, actor) {
      if (!PAYSLIP_STATUSES.includes(nextStatus)) {
        return { error: 'Payslip status must be Draft, Approved, or Rejected.', status: 400 };
      }

      const payroll = await io.loadPayroll();
      const target = payroll.payslips.find((p) => p.id === payslipId);
      if (!target) return { error: 'Payslip not found.', status: 404 };

      const now = new Date().toISOString();
      target.status = nextStatus;
      target.publishedToEmployee = nextStatus === 'Approved';
      if (nextStatus === 'Approved') {
        target.approvedBy = `${actor.name} (${actor.employeeId})`;
        target.approvedAt = now;
      }

      appendAudit(
        payroll,
        actor,
        `payslip_${nextStatus.toLowerCase()}`,
        target.employeeId,
        `${nextStatus === 'Approved' ? 'Approved & published' : nextStatus} payslip ${target.payslipNo} (${target.month}) for ${target.employeeName} (Net Rs.${target.netSalary}).`
      );

      if (nextStatus === 'Approved') {
        appendNotification(
          payroll,
          target.employeeId,
          `Payslip Published (${target.month})`,
          `Your salary payslip (${target.payslipNo}) for ${target.month} (Net Rs.${Number(target.netSalary).toLocaleString('en-IN')}) is ready to download.`,
          'payslip'
        );
      }

      await io.savePayroll(payroll);
      return { payslip: target };
    },

    async getMonthlyPayrollReportData(month) {
      const payroll = await io.loadPayroll();
      const cleanMonth = month && /^\d{4}-\d{2}$/.test(month) ? month : '';
      const payslips = cleanMonth
        ? payroll.payslips.filter((p) => p.month === cleanMonth)
        : payroll.payslips;
      return { month: cleanMonth, payslips };
    },

    async getEmployeePortalData(employeeId) {
      const [employees, payroll] = await Promise.all([io.loadEmployees(), io.loadPayroll()]);
      const targetId = String(employeeId || '').trim().toUpperCase();
      const emp = employees.find((e) => e.employeeId.toUpperCase() === targetId);
      if (!emp) return { error: 'Employee profile not found.', status: 404 };

      const profile = sanitizeEmployeeForClient(emp);
      const salaryCalc = calculateNetSalary({
        basicSalary: profile.basicSalary,
        allowances: profile.allowances,
        incentives: 0,
        deductions: profile.deductions,
      });

      return {
        profile,
        salary: {
          basicSalary: salaryCalc.basicSalary,
          allowances: salaryCalc.allowances,
          deductions: salaryCalc.deductions,
          netEstimate: salaryCalc.netSalary,
          salaryUpdatedAt: profile.salaryUpdatedAt,
        },
        incentives: payroll.incentives.filter((i) => i.employeeId === targetId),
        attendance: payroll.attendance.filter((a) => a.employeeId === targetId),
        // Employees can ONLY see approved & published payslips belonging to themselves
        payslips: payroll.payslips.filter(
          (p) =>
            p.employeeId === targetId &&
            p.status === 'Approved' &&
            p.publishedToEmployee === true
        ),
        notifications: payroll.notifications.filter((n) => n.employeeId === targetId),
      };
    },

    async markNotificationsRead(employeeId) {
      const payroll = await io.loadPayroll();
      const targetId = String(employeeId || '').trim().toUpperCase();
      let updated = 0;
      for (const note of payroll.notifications) {
        if (note.employeeId === targetId && !note.read) {
          note.read = true;
          updated += 1;
        }
      }
      if (updated > 0) {
        await io.savePayroll(payroll);
      }
      return { updated };
    },

    async getPayslipForDownload(payslipId, requester) {
      const [employees, payroll] = await Promise.all([io.loadEmployees(), io.loadPayroll()]);
      const payslip = payroll.payslips.find(
        (p) => p.id === payslipId || p.payslipNo === payslipId
      );
      if (!payslip) return { error: 'Payslip not found.', status: 404 };

      const isAdmin = isSuperAdminSession(requester);
      if (!isAdmin) {
        if (
          payslip.employeeId.toUpperCase() !== String(requester.employeeId || '').toUpperCase() ||
          payslip.status !== 'Approved' ||
          payslip.publishedToEmployee !== true
        ) {
          return {
            error: 'Access denied. You can only download your own approved payslips.',
            status: 403,
          };
        }
      }

      const emp = employees.find(
        (e) => e.employeeId.toUpperCase() === payslip.employeeId.toUpperCase()
      );
      return {
        payslip,
        employee: sanitizeEmployeeForClient(emp),
      };
    },
  };
}
