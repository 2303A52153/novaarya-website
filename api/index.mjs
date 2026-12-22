import crypto from 'node:crypto';
import path from 'node:path';
import { get, list, put } from '@vercel/blob';
import {
  buildSessionCookie,
  clearSessionCookie,
  parseCookies,
  SESSION_COOKIE_NAME,
} from '../server/auth.mjs';
import {
  ALLOWED_STATUSES,
  computeDashboardStats,
  DIRECTORS_TEXT_ONLY,
  JOB_OPENINGS,
  LOGIN_TYPES,
  MIME_TYPES,
  validateCareerPayload,
  validateLoanPayload,
} from '../server/shared.mjs';
import { createPayrollStore } from '../server/payrollStore.mjs';
import { handlePayrollApi } from '../server/payrollRoutes.mjs';
import { createOtpChallenge, sendOtpEmail, verifyOtpChallenge } from '../server/otp.mjs';

const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const payrollStore = createPayrollStore('blob');

function getStatelessSessionSecret() {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 32) {
    return process.env.SESSION_SECRET;
  }
  const seed = process.env.BLOB_READ_WRITE_TOKEN || process.env.VERCEL_PROJECT_ID || 'novaarya-fallback';
  return crypto.createHmac('sha256', 'novaarya-session-derive').update(seed).digest('hex');
}

function createStatelessToken(employee, loginType = 'employee') {
  const payload = {
    sub: employee.id,
    employeeId: employee.employeeId,
    name: employee.fullName || employee.name,
    role: employee.designation || employee.role,
    roleType: employee.roleType || (loginType === 'admin' ? 'superadmin' : loginType),
    email: employee.email,
    loginType,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', getStatelessSessionSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${signature}`;
}

function verifyStatelessToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, signature] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getStatelessSessionSecret())
    .update(encoded)
    .digest('base64url');
  const sigBuf = Buffer.from(signature, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!payload.exp || Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

function getAuthenticatedEmployee(request) {
  const cookies = parseCookies(request.headers.get('cookie') || '');
  const token = cookies[SESSION_COOKIE_NAME];
  return verifyStatelessToken(token);
}

function isHttps(request) {
  const proto = request.headers.get('x-forwarded-proto') || '';
  return proto.split(',')[0].trim().toLowerCase() === 'https' || request.url.startsWith('https://');
}

function resolvePathname(request) {
  const urlObj = new URL(request.url);
  const rewritten = urlObj.searchParams.get('route');
  if (rewritten !== null) {
    return `/api/${rewritten.replace(/^\/+/, '')}`;
  }
  return urlObj.pathname;
}

async function readPrivateJson(pathname) {
  const result = await get(pathname, { access: 'private', useCache: false });
  if (!result || result.statusCode !== 200 || !result.stream) return null;
  const text = await new Response(result.stream).text();
  return JSON.parse(text);
}

async function listJsonCollection(prefix) {
  const blobs = [];
  let cursor;
  do {
    const page = await list({ prefix, cursor });
    blobs.push(...page.blobs);
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);

  const items = await Promise.all(
    blobs.map((blob) => readPrivateJson(blob.pathname).catch(() => null))
  );

  return items
    .filter(Boolean)
    .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
}

async function handleApiRequest(request) {
  const method = request.method.toUpperCase();
  const pathname = resolvePathname(request);

  try {
    if (method === 'GET' && pathname === '/api/health') {
      return jsonResponse({
        status: 'ok',
        runtime: 'vercel-functions',
        storageConfigured: Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID),
        resendConfigured: Boolean(process.env.RESEND_API_KEY),
        timestamp: new Date().toISOString(),
      });
    }

    if (pathname === '/api/auth/register' || pathname === '/api/auth/signup') {
      return jsonResponse({ error: 'Public employee registration is disabled.' }, 403);
    }

    if (method === 'POST' && pathname === '/api/auth/login') {
      const body = await request.json().catch(() => ({}));
      const identifier = String(body.identifier || '').trim();
      const password = String(body.password || '');
      const requestedType = String(body.loginType || 'employee').trim().toLowerCase();

      if (!Object.prototype.hasOwnProperty.call(LOGIN_TYPES, requestedType)) {
        return jsonResponse({ error: 'Invalid login type selected.' }, 400);
      }
      if (!identifier || !password) {
        return jsonResponse({ error: 'ID / email and password are required.' }, 400);
      }

      const authResult = await payrollStore.authenticateCredentials({
        identifier,
        password,
        loginType: requestedType,
      });
      if (authResult.error) {
        return jsonResponse({ error: authResult.error }, authResult.status || 401);
      }

      const employee = authResult.employee;
      const token = createStatelessToken(employee, requestedType);
      const cookie = buildSessionCookie(token, isHttps(request));
      return jsonResponse(
        {
          employee: {
            employeeId: employee.employeeId,
            name: employee.fullName || employee.name,
            role: employee.designation || employee.role,
            roleType: employee.roleType || 'employee',
            email: employee.email,
            loginType: requestedType,
          },
        },
        200,
        { 'Set-Cookie': cookie }
      );
    }

    if (method === 'POST' && pathname === '/api/auth/otp/send') {
      const body = await request.json().catch(() => ({}));
      const email = String(body.email || '').trim();
      const requestedType = String(body.loginType || 'employee').trim().toLowerCase();

      if (!Object.prototype.hasOwnProperty.call(LOGIN_TYPES, requestedType)) {
        return jsonResponse({ error: 'Invalid login type selected.' }, 400);
      }

      const lookup = await payrollStore.findAccountForOtp({ email, loginType: requestedType });
      if (lookup.error) {
        return jsonResponse({ error: lookup.error }, lookup.status || 403);
      }

      const { otpCode, challengeToken, expiresInMinutes } = createOtpChallenge({
        employee: lookup.account,
        email,
        loginType: requestedType,
        secret: getStatelessSessionSecret(),
      });

      const sendResult = await sendOtpEmail({
        toEmail: lookup.account.email || email,
        otpCode,
        portalLabel: LOGIN_TYPES[requestedType],
        accountName: lookup.account.fullName || lookup.account.name,
      });

      if (!sendResult.ok) {
        return jsonResponse({ error: sendResult.error }, sendResult.status || 502);
      }

      return jsonResponse({
        challengeToken,
        email: lookup.account.email || email.toLowerCase(),
        expiresInMinutes,
        message: `A 6-digit verification code has been sent to ${lookup.account.email || email}.`,
      });
    }

    if (method === 'POST' && pathname === '/api/auth/otp/verify') {
      const body = await request.json().catch(() => ({}));
      const challengeToken = String(body.challengeToken || '');
      const otpCode = String(body.otpCode || '');
      const requestedType = String(body.loginType || 'employee').trim().toLowerCase();

      if (!Object.prototype.hasOwnProperty.call(LOGIN_TYPES, requestedType)) {
        return jsonResponse({ error: 'Invalid login type selected.' }, 400);
      }

      const verified = verifyOtpChallenge({
        challengeToken,
        otpCode,
        loginType: requestedType,
        secret: getStatelessSessionSecret(),
      });
      if (verified.error) {
        return jsonResponse({ error: verified.error }, 401);
      }

      const lookup = await payrollStore.findAccountForOtp({
        email: verified.payload.email,
        loginType: requestedType,
      });
      if (lookup.error) {
        return jsonResponse({ error: lookup.error }, lookup.status || 403);
      }

      const employee = await payrollStore.recordOtpLogin({
        email: verified.payload.email,
        employeeId: verified.payload.employeeId || lookup.account.employeeId,
        loginType: requestedType,
      });

      const token = createStatelessToken(employee, requestedType);
      const cookie = buildSessionCookie(token, isHttps(request));
      return jsonResponse(
        {
          employee: {
            employeeId: employee.employeeId,
            name: employee.fullName || employee.name,
            role: employee.designation || employee.role,
            roleType: employee.roleType || 'employee',
            email: employee.email,
            loginType: requestedType,
          },
        },
        200,
        { 'Set-Cookie': cookie }
      );
    }

    if (method === 'POST' && pathname === '/api/auth/logout') {
      const cookie = clearSessionCookie(isHttps(request));
      return jsonResponse({ success: true }, 200, { 'Set-Cookie': cookie });
    }

    if (method === 'GET' && pathname === '/api/auth/me') {
      const employee = getAuthenticatedEmployee(request);
      if (!employee) {
        return jsonResponse({ error: 'Not authenticated' }, 401);
      }
      return jsonResponse({
        employee: {
          employeeId: employee.employeeId,
          name: employee.name,
          role: employee.role,
          roleType: employee.roleType || (employee.loginType === 'admin' ? 'superadmin' : 'employee'),
          email: employee.email,
          loginType: employee.loginType || 'employee',
        },
      });
    }

    if (method === 'GET' && pathname === '/api/careers/jobs') {
      return jsonResponse({ jobs: JOB_OPENINGS });
    }

    if (method === 'POST' && pathname === '/api/loan-applications') {
      const body = await request.json().catch(() => ({}));
      const validated = validateLoanPayload(body);
      if (validated.error) {
        return jsonResponse({ error: validated.error }, 400);
      }

      const existing = await listJsonCollection('loans/');
      const now = new Date().toISOString();
      const nextNumber = existing.length + 1;
      const application = {
        id: `NC-${new Date().getFullYear()}-${String(nextNumber).padStart(4, '0')}-${crypto
          .randomBytes(2)
          .toString('hex')
          .toUpperCase()}`,
        ...validated.value,
        status: 'Pending',
        createdAt: now,
        updatedAt: now,
        updatedBy: '',
      };

      await put(`loans/${application.id}.json`, JSON.stringify(application, null, 2), {
        access: 'private',
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: 'application/json',
      });

      return jsonResponse({ application }, 201);
    }

    if (method === 'POST' && pathname === '/api/career-applications') {
      const body = await request.json().catch(() => ({}));
      // Stay safely under Vercel Function 4.5 MB request body ceiling
      const validated = validateCareerPayload(body, 3 * 1024 * 1024);
      if (validated.error) {
        return jsonResponse({ error: validated.error }, 400);
      }

      const { fullName, email, phone, position, originalFileName, storedFileName, ext, buffer } =
        validated.value;

      await put(`resumes/${storedFileName}`, buffer, {
        access: 'private',
        addRandomSuffix: false,
        allowOverwrite: false,
        contentType: MIME_TYPES[ext] || 'application/octet-stream',
      });

      const existingJobs = await listJsonCollection('jobs/');
      const now = new Date().toISOString();
      const nextNumber = existingJobs.length + 1;
      const application = {
        id: `JOB-${new Date().getFullYear()}-${String(nextNumber).padStart(4, '0')}-${crypto
          .randomBytes(2)
          .toString('hex')
          .toUpperCase()}`,
        fullName,
        email,
        phone,
        position,
        resumeOriginalName: originalFileName,
        resumeStoredName: storedFileName,
        resumeSizeBytes: buffer.length,
        createdAt: now,
      };

      await put(`jobs/${application.id}.json`, JSON.stringify(application, null, 2), {
        access: 'private',
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: 'application/json',
      });

      return jsonResponse({ application }, 201);
    }

    if (method === 'GET' && pathname === '/api/admin/dashboard') {
      const employee = getAuthenticatedEmployee(request);
      if (!employee) {
        return jsonResponse({ error: 'Unauthorized access. Please log in.' }, 401);
      }

      const [loanApplications, jobApplications] = await Promise.all([
        listJsonCollection('loans/'),
        listJsonCollection('jobs/'),
      ]);
      const stats = computeDashboardStats(loanApplications, jobApplications);

      return jsonResponse({
        employee: {
          employeeId: employee.employeeId,
          name: employee.name,
          role: employee.role,
          email: employee.email,
          loginType: employee.loginType || 'employee',
        },
        directors: DIRECTORS_TEXT_ONLY,
        stats,
        loanApplications,
        jobApplications,
      });
    }

    const statusMatch = pathname.match(/^\/api\/admin\/loan-applications\/([^/]+)\/status$/);
    if (method === 'PATCH' && statusMatch) {
      const employee = getAuthenticatedEmployee(request);
      if (!employee) {
        return jsonResponse({ error: 'Unauthorized access. Please log in.' }, 401);
      }

      const appId = decodeURIComponent(statusMatch[1]);
      const body = await request.json().catch(() => ({}));
      const nextStatus = String(body.status || '').trim();
      if (!ALLOWED_STATUSES.includes(nextStatus)) {
        return jsonResponse({ error: 'Status must be Pending, Approved, or Rejected.' }, 400);
      }

      const blobPath = `loans/${path.basename(appId)}.json`;
      const target = await readPrivateJson(blobPath);
      if (!target) {
        return jsonResponse({ error: 'Loan application not found.' }, 404);
      }

      target.status = nextStatus;
      target.updatedAt = new Date().toISOString();
      target.updatedBy = `${employee.name} (${employee.employeeId})`;

      await put(blobPath, JSON.stringify(target, null, 2), {
        access: 'private',
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: 'application/json',
      });

      const [loanApplications, jobApplications] = await Promise.all([
        listJsonCollection('loans/'),
        listJsonCollection('jobs/'),
      ]);
      const stats = computeDashboardStats(loanApplications, jobApplications);

      return jsonResponse({ application: target, stats });
    }

    const resumeMatch = pathname.match(/^\/api\/admin\/resumes\/([^/]+)$/);
    if (method === 'GET' && resumeMatch) {
      const employee = getAuthenticatedEmployee(request);
      if (!employee) {
        return jsonResponse({ error: 'Unauthorized access. Please log in.' }, 401);
      }

      const storedName = path.basename(decodeURIComponent(resumeMatch[1]));
      if (!storedName) {
        return jsonResponse({ error: 'Resume file not found.' }, 404);
      }

      const privateFile = await get(`resumes/${storedName}`, { access: 'private' });
      if (!privateFile || privateFile.statusCode !== 200 || !privateFile.stream) {
        return jsonResponse({ error: 'Resume file not found.' }, 404);
      }

      const ext = path.extname(storedName).toLowerCase();
      return new Response(privateFile.stream, {
        status: 200,
        headers: {
          'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
          'Content-Disposition': `attachment; filename="${storedName}"`,
          'Cache-Control': 'private, no-store',
        },
      });
    }

    const payrollRes = await handlePayrollApi({
      method,
      pathname,
      searchParams: new URL(request.url).searchParams,
      readJsonBody: () => request.json().catch(() => ({})),
      employee: getAuthenticatedEmployee(request),
      store: payrollStore,
    });
    if (payrollRes) {
      if (payrollRes.binary) {
        return new Response(payrollRes.binary, {
          status: payrollRes.status,
          headers: payrollRes.headers,
        });
      }
      return jsonResponse(payrollRes.json, payrollRes.status);
    }

    return jsonResponse({ error: 'API endpoint not found.' }, 404);
  } catch (err) {
    console.error('[api/index] Request failed:', pathname, err);
    const message = err instanceof Error ? err.message : 'Internal server error';
    return jsonResponse({ error: message }, 500);
  }
}

export async function GET(request) {
  return handleApiRequest(request);
}

export async function POST(request) {
  return handleApiRequest(request);
}

export async function PATCH(request) {
  return handleApiRequest(request);
}

export async function OPTIONS() {
  return new Response(null, { status: 204 });
}
