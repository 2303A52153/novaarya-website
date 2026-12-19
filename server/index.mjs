import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildSessionCookie,
  clearSessionCookie,
  createSessionToken,
  parseCookies,
  SESSION_COOKIE_NAME,
  verifyPassword,
  verifySessionToken,
} from './auth.mjs';
import {
  ALLOWED_STATUSES,
  computeDashboardStats,
  createJobApplication,
  createLoanApplication,
  DIRECTORS_TEXT_ONLY,
  findEmployeeByIdentifier,
  JOB_OPENINGS,
  readDb,
  resolveSafeResumePath,
  saveResumeFile,
  updateLoanApplicationStatus,
} from './store.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '..', 'dist');
const PORT = Number(process.env.PORT || 4173);
const HOST = process.env.HOST || '127.0.0.1';
const MAX_BODY_BYTES = 8 * 1024 * 1024; // 8 MB to accommodate up to 5 MB base64 resume

const MIME_TYPES = {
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

function sendJson(res, statusCode, data, extraHeaders = {}) {
  const body = JSON.stringify(data);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error('Request payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Invalid JSON request body'));
      }
    });
    req.on('error', () => reject(new Error('Failed to read request body')));
  });
}

function isHttpsRequest(req) {
  const proto = req.headers['x-forwarded-proto'];
  return typeof proto === 'string' && proto.split(',')[0].trim().toLowerCase() === 'https';
}

function getAuthenticatedEmployee(req) {
  const cookies = parseCookies(req.headers.cookie || '');
  const token = cookies[SESSION_COOKIE_NAME];
  return verifySessionToken(token);
}

function serveStaticFile(res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const headers = { 'Content-Type': contentType };
  if (ext === '.html') {
    headers['Cache-Control'] = 'no-cache, no-store, must-revalidate';
    headers.Pragma = 'no-cache';
    headers.Expires = '0';
  } else if (filePath.includes(`${path.sep}assets${path.sep}index-`)) {
    headers['Cache-Control'] = 'public, max-age=31536000, immutable';
  }
  res.writeHead(200, headers);
  fs.createReadStream(filePath).pipe(res);
}

function handleStaticRequest(req, res, pathname) {
  if (!fs.existsSync(DIST_DIR)) {
    sendJson(res, 503, { error: 'Frontend build (dist/) not found. Run npm run build.' });
    return;
  }

  let decodedPath = '/';
  try {
    decodedPath = decodeURIComponent(pathname);
  } catch {
    res.writeHead(400);
    res.end('Bad Request');
    return;
  }

  const relative = decodedPath.replace(/^\/+/, '');
  const candidate = path.resolve(DIST_DIR, relative);

  if (candidate.startsWith(DIST_DIR + path.sep) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    serveStaticFile(res, candidate);
    return;
  }

  const indexHtml = path.join(DIST_DIR, 'index.html');
  if (fs.existsSync(indexHtml)) {
    serveStaticFile(res, indexHtml);
    return;
  }

  res.writeHead(404);
  res.end('Not Found');
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = urlObj.pathname;
  const method = req.method || 'GET';

  try {
    // Health check
    if (method === 'GET' && pathname === '/api/health') {
      sendJson(res, 200, { status: 'ok', timestamp: new Date().toISOString() });
      return;
    }

    // Explicitly block any public employee registration attempts
    if (pathname === '/api/auth/register' || pathname === '/api/auth/signup') {
      sendJson(res, 403, { error: 'Public employee registration is disabled.' });
      return;
    }

    // Employee Login
    if (method === 'POST' && pathname === '/api/auth/login') {
      const body = await readJsonBody(req);
      const identifier = String(body.identifier || '').trim();
      const password = String(body.password || '');

      if (!identifier || !password) {
        sendJson(res, 400, { error: 'Employee ID / email and password are required.' });
        return;
      }

      const employee = findEmployeeByIdentifier(identifier);
      const validPassword =
        employee &&
        (verifyPassword(password, employee.passwordHash) ||
          verifyPassword(password.trim(), employee.passwordHash));
      if (!employee || !validPassword) {
        sendJson(res, 401, { error: 'Invalid employee credentials.' });
        return;
      }

      const token = createSessionToken(employee);
      const cookie = buildSessionCookie(token, isHttpsRequest(req));
      sendJson(
        res,
        200,
        {
          employee: {
            employeeId: employee.employeeId,
            name: employee.name,
            role: employee.role,
            email: employee.email,
          },
        },
        { 'Set-Cookie': cookie }
      );
      return;
    }

    // Employee Logout
    if (method === 'POST' && pathname === '/api/auth/logout') {
      const cookie = clearSessionCookie(isHttpsRequest(req));
      sendJson(res, 200, { success: true }, { 'Set-Cookie': cookie });
      return;
    }

    // Current Employee Session Check
    if (method === 'GET' && pathname === '/api/auth/me') {
      const employee = getAuthenticatedEmployee(req);
      if (!employee) {
        sendJson(res, 401, { error: 'Not authenticated' });
        return;
      }
      sendJson(res, 200, {
        employee: {
          employeeId: employee.employeeId,
          name: employee.name,
          role: employee.role,
          email: employee.email,
        },
      });
      return;
    }

    // Public: Submit Loan Application
    if (method === 'POST' && pathname === '/api/loan-applications') {
      const body = await readJsonBody(req);
      const fullName = String(body.fullName || '').trim();
      const phone = String(body.phone || '').replace(/\D/g, '');
      const email = String(body.email || '').trim();
      const service = String(body.service || '').trim();
      const stateName = String(body.stateName || '').trim();
      const city = String(body.city || '').trim();
      const notes = String(body.notes || '').trim();

      if (fullName.length < 2) {
        sendJson(res, 400, { error: 'Please enter a valid full name.' });
        return;
      }
      if (phone.length !== 10) {
        sendJson(res, 400, { error: 'Please enter a valid 10-digit phone number.' });
        return;
      }
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        sendJson(res, 400, { error: 'Please enter a valid email address.' });
        return;
      }
      if (!service || !stateName || city.length < 2) {
        sendJson(res, 400, { error: 'Loan type, state, and city are required.' });
        return;
      }

      const created = createLoanApplication({
        fullName,
        phone,
        email,
        service,
        stateName,
        city,
        notes,
      });

      sendJson(res, 201, { application: created });
      return;
    }

    // Public: List Open Job Positions
    if (method === 'GET' && pathname === '/api/careers/jobs') {
      sendJson(res, 200, { jobs: JOB_OPENINGS });
      return;
    }

    // Public: Submit Job Application with Resume Upload
    if (method === 'POST' && pathname === '/api/career-applications') {
      const body = await readJsonBody(req);
      const fullName = String(body.fullName || '').trim();
      const email = String(body.email || '').trim();
      const phone = String(body.phone || '').replace(/\D/g, '');
      const position = String(body.position || '').trim();
      const resumeFileName = String(body.resumeFileName || '').trim();
      const resumeBase64 = String(body.resumeBase64 || '');

      if (fullName.length < 2) {
        sendJson(res, 400, { error: 'Please enter your full name.' });
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        sendJson(res, 400, { error: 'Please enter a valid email address.' });
        return;
      }
      if (phone.length !== 10) {
        sendJson(res, 400, { error: 'Please enter a valid 10-digit mobile number.' });
        return;
      }
      if (!position) {
        sendJson(res, 400, { error: 'Please select a position.' });
        return;
      }
      if (!resumeFileName || !resumeBase64) {
        sendJson(res, 400, { error: 'Please upload your resume (PDF, DOC, or DOCX).' });
        return;
      }

      const storedResume = saveResumeFile(resumeFileName, resumeBase64);
      const created = createJobApplication({
        fullName,
        email,
        phone,
        position,
        resume: storedResume,
      });

      sendJson(res, 201, { application: created });
      return;
    }

    // Protected: Employee Admin Dashboard Data (NO director photos)
    if (method === 'GET' && pathname === '/api/admin/dashboard') {
      const employee = getAuthenticatedEmployee(req);
      if (!employee) {
        sendJson(res, 401, { error: 'Unauthorized access. Please log in.' });
        return;
      }
      const db = readDb();
      const stats = computeDashboardStats(db.loanApplications, db.jobApplications);
      sendJson(res, 200, {
        employee: {
          employeeId: employee.employeeId,
          name: employee.name,
          role: employee.role,
          email: employee.email,
        },
        directors: DIRECTORS_TEXT_ONLY,
        stats,
        loanApplications: db.loanApplications,
        jobApplications: db.jobApplications,
      });
      return;
    }

    // Protected: Update Loan Application Status
    const statusMatch = pathname.match(/^\/api\/admin\/loan-applications\/([^/]+)\/status$/);
    if (method === 'PATCH' && statusMatch) {
      const employee = getAuthenticatedEmployee(req);
      if (!employee) {
        sendJson(res, 401, { error: 'Unauthorized access. Please log in.' });
        return;
      }

      const appId = decodeURIComponent(statusMatch[1]);
      const body = await readJsonBody(req);
      const nextStatus = String(body.status || '').trim();
      if (!ALLOWED_STATUSES.includes(nextStatus)) {
        sendJson(res, 400, { error: 'Status must be Pending, Approved, or Rejected.' });
        return;
      }

      const result = updateLoanApplicationStatus(appId, nextStatus, employee);
      if (!result) {
        sendJson(res, 404, { error: 'Loan application not found.' });
        return;
      }
      sendJson(res, 200, result);
      return;
    }

    // Protected: Download Candidate Resume
    const resumeMatch = pathname.match(/^\/api\/admin\/resumes\/([^/]+)$/);
    if (method === 'GET' && resumeMatch) {
      const employee = getAuthenticatedEmployee(req);
      if (!employee) {
        sendJson(res, 401, { error: 'Unauthorized access. Please log in.' });
        return;
      }
      const storedName = decodeURIComponent(resumeMatch[1]);
      const fullPath = resolveSafeResumePath(storedName);
      if (!fullPath) {
        sendJson(res, 404, { error: 'Resume file not found.' });
        return;
      }
      const ext = path.extname(fullPath).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
        'Content-Disposition': `attachment; filename="${path.basename(fullPath)}"`,
      });
      fs.createReadStream(fullPath).pipe(res);
      return;
    }

    // Fallback for unknown /api routes
    if (pathname.startsWith('/api/')) {
      sendJson(res, 404, { error: 'API endpoint not found.' });
      return;
    }

    // Serve built SPA static assets & React Router routes
    handleStaticRequest(req, res, pathname);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    const status = message.includes('too large') ? 413 : 400;
    sendJson(res, status, { error: message });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Novaarya Capital server listening at http://${HOST}:${PORT}/`);
});
