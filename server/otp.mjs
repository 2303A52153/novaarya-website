import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resend } from 'resend';

const OTP_TTL_MS = 10 * 60 * 1000;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOCAL_ENV_FILE = path.resolve(__dirname, '..', '.env.local');

function loadLocalEnvFallback() {
  if (process.env.RESEND_API_KEY || !fs.existsSync(LOCAL_ENV_FILE)) return;
  try {
    const raw = fs.readFileSync(LOCAL_ENV_FILE, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      let val = trimmed.slice(eqIdx + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (key && !(key in process.env)) {
        process.env[key] = val;
      }
    }
  } catch {
    // Ignore local .env.local read errors
  }
}

function signString(value, secret) {
  return crypto.createHmac('sha256', secret).update(value).digest('base64url');
}

function hashOtpCode({ challengeId, email, loginType, employeeId, otpCode, exp, secret }) {
  return crypto
    .createHmac('sha256', secret)
    .update(`${challengeId}|${email}|${loginType}|${employeeId}|${otpCode}|${exp}`)
    .digest('hex');
}

/** Create a stateless HMAC-signed 6-digit email OTP challenge. */
export function createOtpChallenge({ employee, email, loginType, secret }) {
  const challengeId = crypto.randomBytes(12).toString('hex');
  const otpCode = String(crypto.randomInt(100000, 1000000));
  const exp = Date.now() + OTP_TTL_MS;
  const normalizedEmail = String(email).trim().toLowerCase();
  const otpDigest = hashOtpCode({
    challengeId,
    email: normalizedEmail,
    loginType,
    employeeId: employee.employeeId,
    otpCode,
    exp,
    secret,
  });

  const payload = {
    challengeId,
    email: normalizedEmail,
    loginType,
    employeeId: employee.employeeId,
    exp,
    otpDigest,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = signString(encoded, secret);

  return {
    otpCode,
    challengeToken: `${encoded}.${signature}`,
    expiresInMinutes: Math.floor(OTP_TTL_MS / 60000),
  };
}

/** Verify a submitted 6-digit OTP against the signed challenge token. */
export function verifyOtpChallenge({ challengeToken, otpCode, loginType, secret }) {
  if (!challengeToken || typeof challengeToken !== 'string' || !challengeToken.includes('.')) {
    return { error: 'Invalid or missing OTP verification session. Please request a new OTP.' };
  }

  const [encoded, signature] = challengeToken.split('.');
  const expectedSig = signString(encoded, secret);
  const sigBuf = Buffer.from(signature, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { error: 'Invalid OTP session. Please request a new OTP.' };
  }

  let payload;
  try {
    payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
  } catch {
    return { error: 'Invalid OTP session. Please request a new OTP.' };
  }

  if (!payload.exp || Date.now() > payload.exp) {
    return { error: 'This OTP has expired. Please request a new code.' };
  }

  if (payload.loginType !== loginType) {
    return { error: 'Login type changed. Please request a fresh OTP for this portal.' };
  }

  const cleanCode = String(otpCode || '').replace(/\D/g, '');
  if (cleanCode.length !== 6) {
    return { error: 'Please enter the 6-digit OTP code sent to your email.' };
  }

  const actualDigest = hashOtpCode({
    challengeId: payload.challengeId,
    email: payload.email,
    loginType: payload.loginType,
    employeeId: payload.employeeId,
    otpCode: cleanCode,
    exp: payload.exp,
    secret,
  });

  const a = Buffer.from(actualDigest, 'hex');
  const b = Buffer.from(String(payload.otpDigest || ''), 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { error: 'Incorrect OTP code. Please check your email and try again.' };
  }

  return { payload };
}

/** Send a 6-digit portal login OTP email via Resend. */
export async function sendOtpEmail({ toEmail, otpCode, portalLabel, accountName }) {
  loadLocalEnvFallback();
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return {
      ok: false,
      status: 503,
      error: 'Resend email service is not configured yet (missing RESEND_API_KEY).',
    };
  }

  const resend = new Resend(apiKey);
  const domain = process.env.RESEND_EMAIL_DOMAIN || 'novaaryacapital.com';
  const primaryFrom = process.env.RESEND_FROM_EMAIL || `Novaarya Capital <noreply@${domain}>`;
  const subject = `${otpCode} is your Novaarya Capital ${portalLabel} OTP`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; background-color: #ffffff; color: #08203e;">
      <div style="border-bottom: 3px solid #e08e00; padding-bottom: 14px; margin-bottom: 20px;">
        <h2 style="margin: 0; color: #08203e; font-size: 20px;">Novaarya Capital Private Limited</h2>
        <p style="margin: 4px 0 0; color: #005bb5; font-size: 13px; font-weight: 600;">${portalLabel} Verification</p>
      </div>
      <p style="font-size: 15px; line-height: 1.6; color: #334155;">Hello ${accountName || 'Team Member'},</p>
      <p style="font-size: 15px; line-height: 1.6; color: #334155;">Use the one-time verification code below to sign in to the <strong>${portalLabel}</strong> portal:</p>
      <div style="margin: 22px 0; padding: 16px; text-align: center; background-color: #f4f7fb; border: 1px solid #cbd5e1; border-radius: 10px;">
        <span style="font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #08203e;">${otpCode}</span>
      </div>
      <p style="font-size: 13px; color: #5b6b82; line-height: 1.5;">This code expires in <strong>10 minutes</strong>. Do not share it with anyone. If you did not request this login, you can ignore this email.</p>
    </div>
  `.trim();
  const text = `Novaarya Capital Private Limited - ${portalLabel}\n\nYour login OTP code is: ${otpCode}\nThis code expires in 10 minutes.`;

  const primaryResult = await resend.emails.send({
    from: primaryFrom,
    to: [toEmail],
    subject,
    html,
    text,
  });

  if (!primaryResult.error) {
    return { ok: true, messageId: primaryResult.data?.id || '', from: primaryFrom };
  }

  const errMsg = primaryResult.error.message || 'Resend failed to send email.';
  const shouldFallbackToSandbox =
    !process.env.RESEND_FROM_EMAIL &&
    /domain|verified|verify/i.test(errMsg);

  if (shouldFallbackToSandbox) {
    const sandboxFrom = 'Novaarya Capital <onboarding@resend.dev>';
    const fallbackResult = await resend.emails.send({
      from: sandboxFrom,
      to: [toEmail],
      subject,
      html,
      text,
    });
    if (!fallbackResult.error) {
      return {
        ok: true,
        messageId: fallbackResult.data?.id || '',
        from: sandboxFrom,
        sandboxFallback: true,
      };
    }
    return {
      ok: false,
      status: 502,
      error: `${fallbackResult.error.message} (Primary domain ${domain} is also not verified in Resend DNS yet.)`,
    };
  }

  return {
    ok: false,
    status: 502,
    error: errMsg,
  };
}
