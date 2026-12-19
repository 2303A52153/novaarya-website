import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashPassword } from './auth.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, 'data');
const UPLOAD_DIR = path.join(__dirname, 'uploads', 'resumes');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const EMPLOYEES_FILE = path.join(DATA_DIR, 'employees.json');

export const ALLOWED_STATUSES = ['Pending', 'Approved', 'Rejected'];

export const JOB_OPENINGS = [
  {
    id: 'loan-relationship-executive',
    title: 'Loan Relationship Executive',
    department: 'Retail & Business Lending',
    location: 'Hyderabad (Manikonda) & Field',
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
    location: 'Hyderabad / Pan-India Desk',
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
    location: 'Manikonda, Hyderabad',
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
    location: 'Manikonda, Hyderabad',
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
  { name: 'Gupteswara Prasad', designation: 'Managing Director' },
  { name: 'Rajeshwara Rao', designation: 'Managing Director' },
];

function ensureStorageReady() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });

  if (!fs.existsSync(DB_FILE)) {
    const emptyDb = {
      loanApplications: [],
      jobApplications: [],
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(emptyDb, null, 2), 'utf8');
  }

  if (!fs.existsSync(EMPLOYEES_FILE)) {
    const defaultAdminPass = process.env.SEED_ADMIN_PASSWORD || 'Novaarya@2026';
    const defaultAdvisorPass = process.env.SEED_ADVISOR_PASSWORD || 'NovaaryaAdvisor@2026';
    const initialEmployees = [
      {
        id: 'emp-1',
        employeeId: 'EMP001',
        email: 'enquiry@novaaryacapital.com',
        name: 'Operations Admin',
        role: 'Loan Operations Manager',
        passwordHash: hashPassword(defaultAdminPass),
        active: true,
      },
      {
        id: 'emp-2',
        employeeId: 'EMP002',
        email: '',
        name: 'Senior Credit Advisor',
        role: 'Senior Loan Advisor',
        passwordHash: hashPassword(defaultAdvisorPass),
        active: true,
      },
    ];
    fs.writeFileSync(EMPLOYEES_FILE, JSON.stringify(initialEmployees, null, 2), 'utf8');
  }
}

export function readDb() {
  ensureStorageReady();
  const raw = fs.readFileSync(DB_FILE, 'utf8');
  const parsed = JSON.parse(raw);
  return {
    loanApplications: Array.isArray(parsed.loanApplications) ? parsed.loanApplications : [],
    jobApplications: Array.isArray(parsed.jobApplications) ? parsed.jobApplications : [],
  };
}

function writeDb(nextDb) {
  ensureStorageReady();
  const tmpFile = `${DB_FILE}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(nextDb, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}

export function findEmployeeByIdentifier(identifier) {
  ensureStorageReady();
  const raw = fs.readFileSync(EMPLOYEES_FILE, 'utf8');
  const employees = JSON.parse(raw);
  const normalized = String(identifier || '').trim().toLowerCase();
  if (!normalized) return null;
  return (
    employees.find(
      (emp) =>
        emp.active !== false &&
        (emp.employeeId.toLowerCase() === normalized || emp.email.toLowerCase() === normalized)
    ) || null
  );
}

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

export function createLoanApplication(payload) {
  const db = readDb();
  const now = new Date().toISOString();
  const nextNumber = db.loanApplications.length + 1;
  const application = {
    id: `NC-${new Date().getFullYear()}-${String(nextNumber).padStart(4, '0')}-${crypto
      .randomBytes(2)
      .toString('hex')
      .toUpperCase()}`,
    fullName: payload.fullName,
    phone: payload.phone,
    email: payload.email || '',
    service: payload.service,
    stateName: payload.stateName,
    city: payload.city,
    notes: payload.notes || '',
    status: 'Pending',
    createdAt: now,
    updatedAt: now,
    updatedBy: '',
  };

  db.loanApplications.unshift(application);
  writeDb(db);
  return application;
}

export function updateLoanApplicationStatus(id, status, employee) {
  if (!ALLOWED_STATUSES.includes(status)) {
    throw new Error('Invalid status value');
  }
  const db = readDb();
  const target = db.loanApplications.find((item) => item.id === id);
  if (!target) return null;

  target.status = status;
  target.updatedAt = new Date().toISOString();
  target.updatedBy = `${employee.name} (${employee.employeeId})`;
  writeDb(db);
  return {
    application: target,
    stats: computeDashboardStats(db.loanApplications, db.jobApplications),
  };
}

export function saveResumeFile(originalName, base64Content) {
  ensureStorageReady();
  const ext = path.extname(originalName || '').toLowerCase();
  const allowedExt = new Set(['.pdf', '.doc', '.docx']);
  if (!allowedExt.has(ext)) {
    throw new Error('Only PDF, DOC, or DOCX resume files are allowed.');
  }

  const base64Clean = String(base64Content || '').replace(/^data:[^;]+;base64,/, '');
  const buffer = Buffer.from(base64Clean, 'base64');
  if (buffer.length === 0) {
    throw new Error('Uploaded resume file is empty.');
  }
  if (buffer.length > 5 * 1024 * 1024) {
    throw new Error('Resume file size must be 5 MB or less.');
  }

  const safeBase = path
    .basename(originalName, ext)
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'resume';
  const storedFileName = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${safeBase}${ext}`;
  const fullPath = path.join(UPLOAD_DIR, storedFileName);
  fs.writeFileSync(fullPath, buffer);

  return {
    originalFileName: path.basename(originalName),
    storedFileName,
    sizeBytes: buffer.length,
  };
}

export function createJobApplication(payload) {
  const db = readDb();
  const now = new Date().toISOString();
  const nextNumber = db.jobApplications.length + 1;
  const record = {
    id: `JOB-${new Date().getFullYear()}-${String(nextNumber).padStart(4, '0')}-${crypto
      .randomBytes(2)
      .toString('hex')
      .toUpperCase()}`,
    fullName: payload.fullName,
    email: payload.email,
    phone: payload.phone,
    position: payload.position,
    resumeOriginalName: payload.resume.originalFileName,
    resumeStoredName: payload.resume.storedFileName,
    resumeSizeBytes: payload.resume.sizeBytes,
    createdAt: now,
  };

  db.jobApplications.unshift(record);
  writeDb(db);
  return record;
}

export function resolveSafeResumePath(storedFileName) {
  ensureStorageReady();
  const base = path.basename(String(storedFileName || ''));
  if (!base) return null;
  const resolved = path.resolve(UPLOAD_DIR, base);
  if (!resolved.startsWith(path.resolve(UPLOAD_DIR) + path.sep)) {
    return null;
  }
  if (!fs.existsSync(resolved)) return null;
  return resolved;
}
