import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashPassword } from './auth.mjs';
import { ALLOWED_STATUSES, DIRECTORS_TEXT_ONLY, JOB_OPENINGS } from './shared.mjs';

export { ALLOWED_STATUSES, DIRECTORS_TEXT_ONLY, JOB_OPENINGS };

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, 'data');
const UPLOAD_DIR = path.join(__dirname, 'uploads', 'resumes');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const EMPLOYEES_FILE = path.join(DATA_DIR, 'employees.json');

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

  const defaultAdminPass = process.env.SEED_ADMIN_PASSWORD || 'Novaarya@2026';
  const defaultAdvisorPass = process.env.SEED_ADVISOR_PASSWORD || 'NovaaryaAdvisor@2026';
  const defaultPartnerPass = process.env.SEED_PARTNER_PASSWORD || 'NovaaryaPartner@2026';
  const defaultPortalAdminPass = process.env.SEED_ADMIN_PORTAL_PASSWORD || 'NovaaryaAdmin@2026';

  const defaultAccounts = [
    {
      id: 'emp-1',
      employeeId: 'EMP001',
      email: 'enquiry@novaaryacapital.com',
      name: 'Operations Admin',
      role: 'Loan Operations Manager',
      loginTypes: ['employee', 'admin'],
      passwordHash: hashPassword(defaultAdminPass),
      active: true,
    },
    {
      id: 'emp-2',
      employeeId: 'EMP002',
      email: '',
      name: 'Senior Credit Advisor',
      role: 'Senior Loan Advisor',
      loginTypes: ['employee'],
      passwordHash: hashPassword(defaultAdvisorPass),
      active: true,
    },
    {
      id: 'prt-1',
      employeeId: 'PRT001',
      email: '',
      name: 'Authorized Channel Partner',
      role: 'Channel Partner',
      loginTypes: ['partner'],
      passwordHash: hashPassword(defaultPartnerPass),
      active: true,
    },
    {
      id: 'adm-1',
      employeeId: 'ADM001',
      email: '',
      name: 'Portal Administrator',
      role: 'System Administrator',
      loginTypes: ['admin'],
      passwordHash: hashPassword(defaultPortalAdminPass),
      active: true,
    },
  ];

  if (!fs.existsSync(EMPLOYEES_FILE)) {
    fs.writeFileSync(EMPLOYEES_FILE, JSON.stringify(defaultAccounts, null, 2), 'utf8');
  } else {
    try {
      const existing = JSON.parse(fs.readFileSync(EMPLOYEES_FILE, 'utf8'));
      if (Array.isArray(existing)) {
        let changed = false;
        const byEmpId = new Map(existing.map((item) => [item.employeeId, item]));
        for (const def of defaultAccounts) {
          const found = byEmpId.get(def.employeeId);
          if (!found) {
            existing.push(def);
            changed = true;
          } else if (!Array.isArray(found.loginTypes) || found.loginTypes.length === 0) {
            found.loginTypes = def.loginTypes;
            changed = true;
          }
        }
        if (changed) {
          fs.writeFileSync(EMPLOYEES_FILE, JSON.stringify(existing, null, 2), 'utf8');
        }
      }
    } catch {
      // Preserve existing file if unreadable
    }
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
