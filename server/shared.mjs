import crypto from 'node:crypto';
import path from 'node:path';

export const ALLOWED_STATUSES = ['Pending', 'Approved', 'Rejected'];
export const ATTENDANCE_STATUSES = ['Present', 'Half-Day', 'Leave', 'Absent'];
export const INCENTIVE_STATUSES = ['Pending', 'Approved', 'Rejected'];
export const PAYSLIP_STATUSES = ['Draft', 'Approved', 'Rejected'];
export const EMPLOYEE_STATUSES = ['Active', 'Inactive'];

export const LOGIN_TYPES = {
  employee: 'Employee Login',
  partner: 'Partner Login',
  admin: 'Super Admin Login',
};

export const JOB_OPENINGS = [
  {
    id: 'loan-relationship-executive',
    title: 'Loan Relationship Executive',
    department: 'Retail & Business Lending',
    location: 'Andhra Pradesh & Telangana (Head Office: Hyderabad)',
    employmentType: 'Full-Time',
    experience: '1–3 Years',
    description:
      'Guide individuals and small business owners through loan options, explain required paperwork clearly, and follow up through completion.',
    skills: [
      'Clear verbal communication in English, Telugu, or Hindi',
      'Basic knowledge of personal, home, LAP, or business loans',
      'Customer-friendly approach and follow-up discipline',
      'Accurate document verification skills',
    ],
  },
  {
    id: 'business-loan-specialist',
    title: 'Business & MSME Loan Specialist',
    department: 'Business & Corporate Finance',
    location: 'Andhra Pradesh & Telangana',
    employmentType: 'Full-Time',
    experience: '2–5 Years',
    description:
      'Assist MSME owners, traders, and enterprises with working capital, machinery, and property-backed loan enquiries.',
    skills: [
      'Understanding of MSME, SME, and LAP documentation',
      'Ability to read basic financial statements and GST returns',
      'Relationship management with clients and lending partners',
      'Structured problem-solving mindset',
    ],
  },
  {
    id: 'operations-documentation-coordinator',
    title: 'Loan Operations & Documentation Coordinator',
    department: 'Operations & Credit Support',
    location: 'Hyderabad, Telangana & Andhra Pradesh',
    employmentType: 'Full-Time',
    experience: '1–3 Years',
    description:
      'Review submitted loan enquiry files, maintain accurate application records, and coordinate updates with advisors and clients.',
    skills: [
      'Attention to detail in KYC and financial document checklists',
      'Proficiency with spreadsheets and tracking tools',
      'Organized workflow and timely status updates',
      'Strong written and phone coordination skills',
    ],
  },
  {
    id: 'customer-support-tele-advisor',
    title: 'Customer Support & Tele-Advisory Executive',
    department: 'Client Advisory Desk',
    location: 'Hyderabad, Telangana & Andhra Pradesh',
    employmentType: 'Full-Time',
    experience: '0–2 Years',
    description:
      'Connect warmly with incoming website and phone loan enquiries, capture initial requirements accurately, and schedule advisor callbacks.',
    skills: [
      'Polite and clear phone etiquette',
      'Fluency in Telugu, English, and Hindi preferred',
      'Comfort with CRM / application tracking systems',
      'Eagerness to learn loan categories',
    ],
  },
];

export const DIRECTORS_TEXT_ONLY = [
  { name: 'Rajeswara Rao Varanasi', designation: 'Managing Director' },
  { name: 'Gupteswara Prasad Singumahanti', designation: 'Managing Director' },
];

export const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

/** Compute summary counters across loan and job applications. */
export function computeDashboardStats(loanApplications, jobApplications) {
  let approvedCount = 0;
  let pendingCount = 0;
  let rejectedCount = 0;

  for (const app of loanApplications) {
    if (app.status === 'Approved') approvedCount += 1;
    else if (app.status === 'Rejected') rejectedCount += 1;
    else pendingCount += 1;
  }

  return {
    totalApplications: loanApplications.length,
    approvedCount,
    pendingCount,
    rejectedCount,
    totalJobApplications: jobApplications.length,
  };
}

/** Validate and normalize a loan enquiry request payload. */
export function validateLoanPayload(body) {
  const fullName = String(body.fullName || '').trim();
  const phone = String(body.phone || '').replace(/\D/g, '');
  const email = String(body.email || '').trim();
  const service = String(body.service || '').trim();
  const stateName = String(body.stateName || '').trim();
  const city = String(body.city || '').trim();
  const notes = String(body.notes || '').trim();

  if (fullName.length < 2) {
    return { error: 'Please enter a valid full name.' };
  }
  if (phone.length !== 10) {
    return { error: 'Please enter a valid 10-digit phone number.' };
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: 'Please enter a valid email address.' };
  }
  if (!service || !stateName || city.length < 2) {
    return { error: 'Loan type, state, and city are required.' };
  }

  return {
    value: { fullName, phone, email, service, stateName, city, notes },
  };
}

/** Validate and decode a career application request + resume binary buffer. */
export function validateCareerPayload(body, maxBytes = 5 * 1024 * 1024) {
  const fullName = String(body.fullName || '').trim();
  const email = String(body.email || '').trim();
  const phone = String(body.phone || '').replace(/\D/g, '');
  const position = String(body.position || '').trim();
  const resumeFileName = String(body.resumeFileName || '').trim();
  const resumeBase64 = String(body.resumeBase64 || '');

  if (fullName.length < 2) {
    return { error: 'Please enter your full name.' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: 'Please enter a valid email address.' };
  }
  if (phone.length !== 10) {
    return { error: 'Please enter a valid 10-digit mobile number.' };
  }
  if (!position) {
    return { error: 'Please select a position.' };
  }
  if (!resumeFileName || !resumeBase64) {
    return { error: 'Please upload your resume (PDF, DOC, or DOCX).' };
  }

  const ext = path.extname(resumeFileName).toLowerCase();
  const allowedExt = new Set(['.pdf', '.doc', '.docx']);
  if (!allowedExt.has(ext)) {
    return { error: 'Only PDF, DOC, or DOCX resume files are allowed.' };
  }

  const base64Clean = resumeBase64.replace(/^data:[^;]+;base64,/, '');
  const buffer = Buffer.from(base64Clean, 'base64');
  if (buffer.length === 0) {
    return { error: 'Uploaded resume file is empty.' };
  }
  if (buffer.length > maxBytes) {
    const maxMb = Math.floor(maxBytes / (1024 * 1024));
    return { error: `Resume file size must be ${maxMb} MB or less.` };
  }

  const safeBase =
    path
      .basename(resumeFileName, ext)
      .replace(/[^a-zA-Z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'resume';
  const storedFileName = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${safeBase}${ext}`;

  return {
    value: {
      fullName,
      email,
      phone,
      position,
      originalFileName: path.basename(resumeFileName),
      storedFileName,
      ext,
      buffer,
    },
  };
}

/** Hash a plaintext password with a random per-user scrypt salt. */
export function hashPasswordScrypt(plainPassword, salt = crypto.randomBytes(16).toString('hex')) {
  const derived = crypto.scryptSync(String(plainPassword), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

/** Verify a candidate password against a salted scrypt hash in constant time. */
export function verifyPasswordScrypt(plainPassword, storedHash) {
  if (!plainPassword || !storedHash || !String(storedHash).includes(':')) return false;
  const [salt, expectedHex] = String(storedHash).split(':');
  if (!salt || !expectedHex) return false;
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  const actualBuf = crypto.scryptSync(String(plainPassword), salt, 64);
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

function toAmount(value) {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.round(num * 100) / 100;
}

/** Compute gross and net monthly salary from component figures. */
export function calculateNetSalary({
  basicSalary = 0,
  allowances = 0,
  incentives = 0,
  deductions = 0,
}) {
  const basic = toAmount(basicSalary);
  const allow = toAmount(allowances);
  const inc = toAmount(incentives);
  const ded = toAmount(deductions);
  const grossSalary = Math.round((basic + allow + inc) * 100) / 100;
  const netSalary = Math.round((grossSalary - ded) * 100) / 100;
  return {
    basicSalary: basic,
    allowances: allow,
    incentives: inc,
    deductions: ded,
    grossSalary,
    netSalary,
  };
}

/** Strip sensitive passwordHash before sending an employee object to clients. */
export function sanitizeEmployeeForClient(emp) {
  if (!emp) return null;
  const copy = { ...emp };
  delete copy.passwordHash;
  delete copy.plainPassword;
  return copy;
}

/** Validate Super Admin payload to create a new employee with login credentials. */
export function validateNewEmployeePayload(body) {
  const fullName = String(body.fullName || body.name || '').trim();
  const employeeId = String(body.employeeId || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '');
  const email = String(body.email || '').trim().toLowerCase();
  const phone = String(body.phone || '').replace(/\D/g, '');
  const department = String(body.department || '').trim() || 'Loan Operations';
  const designation = String(body.designation || body.role || '').trim() || 'Loan Advisor';
  const joiningDate = String(body.joiningDate || '').trim() || new Date().toISOString().slice(0, 10);
  const password = String(body.password || '');
  const basicSalary = toAmount(body.basicSalary);
  const allowances = toAmount(body.allowances);
  const deductions = toAmount(body.deductions);
  const status = EMPLOYEE_STATUSES.includes(body.status) ? body.status : 'Active';

  if (fullName.length < 2) {
    return { error: 'Please enter the employee full name (at least 2 characters).' };
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: 'Please enter a valid employee email address.' };
  }
  if (phone && phone.length !== 10) {
    return { error: 'Phone number must be 10 digits if provided.' };
  }
  if (password.length < 6) {
    return { error: 'Initial employee password must be at least 6 characters.' };
  }

  return {
    value: {
      employeeId,
      fullName,
      email,
      phone,
      department,
      designation,
      joiningDate,
      password,
      basicSalary,
      allowances,
      deductions,
      status,
    },
  };
}

/** Validate partial employee profile, salary, status, or password update. */
export function validateEmployeeUpdatePayload(body) {
  const update = {};
  if (body.fullName !== undefined || body.name !== undefined) {
    const fullName = String(body.fullName ?? body.name ?? '').trim();
    if (fullName.length < 2) return { error: 'Full name must be at least 2 characters.' };
    update.fullName = fullName;
  }
  if (body.email !== undefined) {
    const email = String(body.email || '').trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { error: 'Please provide a valid email address.' };
    }
    update.email = email;
  }
  if (body.phone !== undefined) {
    const phone = String(body.phone || '').replace(/\D/g, '');
    if (phone && phone.length !== 10) return { error: 'Phone number must be 10 digits.' };
    update.phone = phone;
  }
  if (body.department !== undefined) {
    update.department = String(body.department || '').trim() || 'Loan Operations';
  }
  if (body.designation !== undefined || body.role !== undefined) {
    update.designation = String(body.designation ?? body.role ?? '').trim() || 'Loan Advisor';
  }
  if (body.joiningDate !== undefined) {
    update.joiningDate = String(body.joiningDate || '').trim();
  }
  if (body.status !== undefined) {
    if (!EMPLOYEE_STATUSES.includes(body.status)) {
      return { error: 'Employee status must be Active or Inactive.' };
    }
    update.status = body.status;
  }
  for (const field of ['basicSalary', 'allowances', 'deductions']) {
    if (body[field] !== undefined) {
      const parsed = Number(body[field]);
      if (!Number.isFinite(parsed) || parsed < 0) {
        return { error: `${field} must be a non-negative number.` };
      }
      update[field] = Math.round(parsed * 100) / 100;
    }
  }
  if (body.newPassword !== undefined && String(body.newPassword) !== '') {
    const nextPass = String(body.newPassword);
    if (nextPass.length < 6) {
      return { error: 'New password must be at least 6 characters.' };
    }
    update.newPassword = nextPass;
  }
  return { value: update };
}

/** Validate monthly incentive / bonus entry from Super Admin. */
export function validateIncentivePayload(body) {
  const employeeId = String(body.employeeId || '').trim().toUpperCase();
  const month = String(body.month || '').trim();
  const title = String(body.title || '').trim();
  const amount = Number(body.amount);
  const notes = String(body.notes || '').trim();

  if (!employeeId) return { error: 'Please select an employee.' };
  if (!/^\d{4}-\d{2}$/.test(month)) return { error: 'Month must use YYYY-MM format.' };
  if (title.length < 2) return { error: 'Please enter an incentive or bonus title.' };
  if (!Number.isFinite(amount) || amount <= 0) {
    return { error: 'Incentive amount must be greater than zero.' };
  }

  return {
    value: {
      employeeId,
      month,
      title,
      amount: Math.round(amount * 100) / 100,
      notes,
    },
  };
}

/** Validate attendance log payload. */
export function validateAttendancePayload(body) {
  const employeeId = String(body.employeeId || '').trim().toUpperCase();
  const date = String(body.date || '').trim();
  const status = String(body.status || 'Present').trim();
  const checkIn = String(body.checkIn || '').trim();
  const checkOut = String(body.checkOut || '').trim();
  const notes = String(body.notes || '').trim();

  if (!employeeId) return { error: 'Employee is required.' };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return { error: 'Attendance date must use YYYY-MM-DD format.' };
  }
  if (!ATTENDANCE_STATUSES.includes(status)) {
    return { error: `Status must be one of: ${ATTENDANCE_STATUSES.join(', ')}.` };
  }

  return {
    value: {
      employeeId,
      date,
      month: date.slice(0, 7),
      status,
      checkIn,
      checkOut,
      notes,
    },
  };
}

/** Validate Super Admin salary form payload for automatic payslip generation. */
export function validatePayslipPayload(body) {
  const employeeId = String(body.employeeId || '').trim().toUpperCase();
  const month = String(body.month || '').trim();
  const notes = String(body.notes || '').trim();
  const publishNow = Boolean(body.publishNow);

  if (!employeeId) return { error: 'Please select an employee.' };
  if (!/^\d{4}-\d{2}$/.test(month)) return { error: 'Salary month must be in YYYY-MM format.' };

  for (const [label, raw] of [
    ['Basic salary', body.basicSalary],
    ['Allowances', body.allowances],
    ['Incentives', body.incentives],
    ['Deductions', body.deductions],
  ]) {
    const val = Number(raw ?? 0);
    if (!Number.isFinite(val) || val < 0) {
      return { error: `${label} must be zero or a positive number.` };
    }
  }

  const totals = calculateNetSalary({
    basicSalary: body.basicSalary ?? 0,
    allowances: body.allowances ?? 0,
    incentives: body.incentives ?? 0,
    deductions: body.deductions ?? 0,
  });

  if (totals.netSalary < 0) {
    return { error: 'Net salary cannot be negative. Check deductions amount.' };
  }

  return {
    value: {
      employeeId,
      month,
      ...totals,
      notes,
      publishNow,
    },
  };
}

/** Build the initial seeded authorized accounts for bootstrap initialization. */
export function buildDefaultAccounts() {
  return [
    {
      id: 'adm-1',
      employeeId: 'ADM001',
      email: (process.env.ADM001_EMAIL || 'enquiry@novaaryacapital.com').trim().toLowerCase(),
      name: 'Portal Super Admin',
      fullName: 'Portal Super Admin',
      role: 'Super Admin',
      designation: 'Super Admin',
      department: 'Executive & Payroll',
      phone: '7207770852',
      joiningDate: '2024-01-01',
      status: 'Active',
      roleType: 'superadmin',
      loginTypes: ['admin'],
      plainPassword: process.env.SEED_ADMIN_PORTAL_PASSWORD || 'NovaaryaAdmin@2026',
      basicSalary: 0,
      allowances: 0,
      deductions: 0,
      active: true,
    },
    {
      id: 'emp-1',
      employeeId: 'EMP001',
      email: (process.env.EMP001_EMAIL || 'enquiry@novaaryacapital.com').trim().toLowerCase(),
      name: 'Operations Admin',
      fullName: 'Operations Admin',
      role: 'Loan Operations Manager',
      designation: 'Loan Operations Manager',
      department: 'Loan Operations',
      phone: '7207770852',
      joiningDate: '2024-01-15',
      status: 'Active',
      roleType: 'superadmin',
      loginTypes: ['employee', 'admin'],
      plainPassword: process.env.SEED_ADMIN_PASSWORD || 'Novaarya@2026',
      basicSalary: 0,
      allowances: 0,
      deductions: 0,
      active: true,
    },
    {
      id: 'emp-2',
      employeeId: 'EMP002',
      email: (process.env.EMP002_EMAIL || 'advisor@novaaryacapital.com').trim().toLowerCase(),
      name: 'Senior Credit Advisor',
      fullName: 'Senior Credit Advisor',
      role: 'Senior Loan Advisor',
      designation: 'Senior Loan Advisor',
      department: 'Retail Lending',
      phone: '9398366456',
      joiningDate: '2025-02-01',
      status: 'Active',
      roleType: 'employee',
      loginTypes: ['employee'],
      plainPassword: process.env.SEED_ADVISOR_PASSWORD || 'NovaaryaAdvisor@2026',
      basicSalary: 0,
      allowances: 0,
      deductions: 0,
      active: true,
    },
    {
      id: 'prt-1',
      employeeId: 'PRT001',
      email: (process.env.PRT001_EMAIL || '').trim().toLowerCase(),
      name: 'Authorized Channel Partner',
      fullName: 'Authorized Channel Partner',
      role: 'Channel Partner',
      designation: 'Channel Partner',
      department: 'Partner Network',
      phone: '',
      joiningDate: '2025-01-01',
      status: 'Active',
      roleType: 'partner',
      loginTypes: ['partner'],
      plainPassword: process.env.SEED_PARTNER_PASSWORD || 'NovaaryaPartner@2026',
      basicSalary: 0,
      allowances: 0,
      deductions: 0,
      active: true,
    },
  ];
}

function getExtraOtpEmails(loginType) {
  const map = {
    employee: process.env.OTP_EMPLOYEE_EMAILS || '',
    partner: process.env.OTP_PARTNER_EMAILS || '',
    admin: process.env.OTP_ADMIN_EMAILS || '',
  };
  return String(map[loginType] || '')
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

/** Find an authorized portal account matching a submitted email address for OTP login. */
export function findAuthorizedAccountByEmail(accounts, email, requestedType) {
  const normalized = String(email || '').trim().toLowerCase();
  if (!normalized || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    return { error: 'Please enter a valid email address.', status: 400 };
  }

  const extraEmails = getExtraOtpEmails(requestedType);
  const byEmail = accounts.find(
    (acc) => acc.active !== false && acc.email && acc.email.toLowerCase() === normalized
  );

  if (byEmail) {
    const types = Array.isArray(byEmail.loginTypes) && byEmail.loginTypes.length > 0
      ? byEmail.loginTypes
      : ['employee'];
    if (!types.includes(requestedType) && !extraEmails.includes(normalized)) {
      return {
        error: `This email is not authorized for ${LOGIN_TYPES[requestedType]}. Please select the matching login type.`,
        status: 403,
      };
    }
    return { account: byEmail };
  }

  if (extraEmails.includes(normalized)) {
    const fallbackTemplate =
      accounts.find(
        (acc) =>
          acc.active !== false &&
          Array.isArray(acc.loginTypes) &&
          acc.loginTypes.includes(requestedType)
      ) || accounts[0];
    return {
      account: {
        ...fallbackTemplate,
        email: normalized,
      },
    };
  }

  return {
    error: `This email is not registered for ${LOGIN_TYPES[requestedType]}. Contact your administrator.`,
    status: 403,
  };
}
