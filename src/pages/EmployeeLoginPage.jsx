import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRightIcon, ShieldCheckIcon } from '../components/Icons';
import PageHero from '../components/PageHero';
import { parseJsonResponse } from '../utils/api';
import './EmployeeLoginPage.css';

const LOGIN_PORTAL_META = {
  employee: {
    optionLabel: 'Employee Login',
    eyebrow: 'Authorized Employees Only',
    heroTitle: 'Employee Portal Login',
    heroSubtitle:
      'Sign in with your employee ID or email to view your profile, salary, attendance, and payslips.',
    breadcrumb: 'Employee Login',
    cardTitle: 'Employee Sign In',
    identifierLabel: 'Employee ID or Email',
    identifierPlaceholder: 'e.g., EMP002 or employee email',
  },
  admin: {
    optionLabel: 'Super Admin Login',
    eyebrow: 'Super Admin Access Only',
    heroTitle: 'Super Admin Portal Login',
    heroSubtitle:
      'Sign in with your authorized Super Admin account to manage employees, salaries, attendance, and payslips.',
    breadcrumb: 'Super Admin Login',
    cardTitle: 'Super Admin Sign In',
    identifierLabel: 'Super Admin ID or Email',
    identifierPlaceholder: 'e.g., ADM001 or enquiry@novaaryacapital.com',
  },
  partner: {
    optionLabel: 'Partner Login',
    eyebrow: 'Authorized Partners Only',
    heroTitle: 'Partner Portal Login',
    heroSubtitle: 'Sign in with your authorized partner account to access the portal.',
    breadcrumb: 'Partner Login',
    cardTitle: 'Partner Sign In',
    identifierLabel: 'Partner ID or Email',
    identifierPlaceholder: 'e.g., PRT001 or partner email',
  },
};

function normalizeLoginType(value) {
  const normalized = String(value || '').trim().toLowerCase();
  return Object.prototype.hasOwnProperty.call(LOGIN_PORTAL_META, normalized)
    ? normalized
    : 'employee';
}

export default function EmployeeLoginPage({ defaultType = 'employee' }) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlType = searchParams.get('type');
  const loginType = normalizeLoginType(urlType || defaultType);
  const portal = LOGIN_PORTAL_META[loginType];

  const [authMode, setAuthMode] = useState('password'); // password | otp
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [otpEmail, setOtpEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [challengeToken, setChallengeToken] = useState('');
  const [otpNotice, setOtpNotice] = useState('');

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/me', { credentials: 'include' })
      .then((res) => {
        if (active && res.ok) {
          navigate('/employee-dashboard', { replace: true });
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [navigate]);

  const resetOtpFlow = () => {
    setChallengeToken('');
    setOtpCode('');
    setOtpNotice('');
  };

  const handleLoginTypeChange = (event) => {
    const nextType = normalizeLoginType(event.target.value);
    setError('');
    resetOtpFlow();
    setSearchParams({ type: nextType }, { replace: true });
  };

  const handleAuthModeChange = (nextMode) => {
    setAuthMode(nextMode);
    setError('');
    if (nextMode === 'password') {
      resetOtpFlow();
    }
  };

  const handlePasswordSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (!identifier.trim() || !password) {
      setError(`Please enter both your ${portal.identifierLabel} and password.`);
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          identifier: identifier.trim(),
          password,
          loginType,
        }),
      });

      const payload = await parseJsonResponse(
        response,
        'Authentication service is unavailable right now.'
      );
      if (!response.ok) {
        throw new Error(payload.error || 'Invalid credentials.');
      }

      navigate('/employee-dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendOtp = async (event) => {
    event.preventDefault();
    setError('');
    setOtpNotice('');

    const trimmedEmail = otpEmail.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter your authorized email address.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/auth/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: trimmedEmail,
          loginType,
        }),
      });

      const payload = await parseJsonResponse(
        response,
        'Email verification service is unavailable right now.'
      );
      if (!response.ok) {
        throw new Error(payload.error || 'Could not send OTP to this email.');
      }

      setChallengeToken(payload.challengeToken);
      setOtpCode('');
      setOtpNotice(
        payload.message || `A 6-digit verification code has been sent to ${trimmedEmail}.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send email OTP.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (event) => {
    event.preventDefault();
    setError('');

    const cleanCode = otpCode.replace(/\D/g, '');
    if (cleanCode.length !== 6) {
      setError('Please enter the 6-digit OTP code from your email.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/auth/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          challengeToken,
          otpCode: cleanCode,
          loginType,
        }),
      });

      const payload = await parseJsonResponse(
        response,
        'Authentication service is unavailable right now.'
      );
      if (!response.ok) {
        throw new Error(payload.error || 'Invalid OTP code.');
      }

      navigate('/employee-dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to verify OTP.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <PageHero
        eyebrow={portal.eyebrow}
        title={portal.heroTitle}
        subtitle={portal.heroSubtitle}
        breadcrumb={portal.breadcrumb}
      />

      <section className="section section--alt">
        <div className="container login-container">
          <div className="login-card">
            <div className="login-card__header">
              <div className="login-card__icon">
                <ShieldCheckIcon size={24} />
              </div>
              <h2>{portal.cardTitle}</h2>
              <p>Separate login for Employees and Super Admin. Public registration is disabled.</p>
            </div>

            <div className="login-method-tabs" role="tablist" aria-label="Sign-In Method">
              <button
                type="button"
                role="tab"
                aria-selected={authMode === 'password'}
                className={`login-method-tab ${
                  authMode === 'password' ? 'login-method-tab--active' : ''
                }`}
                onClick={() => handleAuthModeChange('password')}
              >
                ID &amp; Password
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={authMode === 'otp'}
                className={`login-method-tab ${
                  authMode === 'otp' ? 'login-method-tab--active' : ''
                }`}
                onClick={() => handleAuthModeChange('otp')}
              >
                Email OTP
              </button>
            </div>

            {error && (
              <div className="enquiry-form__error-banner" role="alert">
                {error}
              </div>
            )}

            {otpNotice && (
              <div className="login-otp-banner" role="status">
                {otpNotice}
              </div>
            )}

            {authMode === 'password' ? (
              <form className="login-form" onSubmit={handlePasswordSubmit} noValidate>
                <div className="form-field">
                  <label htmlFor="login-portal-type">Login Type</label>
                  <select
                    id="login-portal-type"
                    className="login-type-select"
                    value={loginType}
                    onChange={handleLoginTypeChange}
                  >
                    {Object.entries(LOGIN_PORTAL_META).map(([key, meta]) => (
                      <option key={key} value={key}>
                        {meta.optionLabel}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-field">
                  <label htmlFor="emp-identifier">{portal.identifierLabel}</label>
                  <input
                    id="emp-identifier"
                    type="text"
                    autoComplete="username"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    placeholder={portal.identifierPlaceholder}
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    required
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="emp-password">Password</label>
                  <div className="password-input-wrap">
                    <input
                      id="emp-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      className="password-toggle-btn"
                      onClick={() => setShowPassword((prev) => !prev)}
                    >
                      {showPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn--gold login-submit-btn"
                  disabled={submitting}
                >
                  <span>{submitting ? 'Signing In...' : 'Sign In to Dashboard'}</span>
                  <ArrowRightIcon size={17} />
                </button>
              </form>
            ) : (
              <form
                className="login-form"
                onSubmit={challengeToken ? handleVerifyOtp : handleSendOtp}
                noValidate
              >
                <div className="form-field">
                  <label htmlFor="login-portal-type-otp">Login Type</label>
                  <select
                    id="login-portal-type-otp"
                    className="login-type-select"
                    value={loginType}
                    onChange={handleLoginTypeChange}
                  >
                    {Object.entries(LOGIN_PORTAL_META).map(([key, meta]) => (
                      <option key={key} value={key}>
                        {meta.optionLabel}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-field">
                  <label htmlFor="emp-otp-email">Authorized Email Address</label>
                  <input
                    id="emp-otp-email"
                    type="email"
                    autoComplete="email"
                    placeholder="e.g., enquiry@novaaryacapital.com"
                    value={otpEmail}
                    onChange={(e) => setOtpEmail(e.target.value)}
                    disabled={Boolean(challengeToken)}
                    required
                  />
                </div>

                {challengeToken && (
                  <div className="form-field">
                    <label htmlFor="emp-otp-code">6-Digit Email OTP</label>
                    <input
                      id="emp-otp-code"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      autoComplete="one-time-code"
                      placeholder="Enter 6-digit code"
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                      required
                    />
                  </div>
                )}

                <button
                  type="submit"
                  className="btn btn--gold login-submit-btn"
                  disabled={submitting}
                >
                  <span>
                    {submitting
                      ? challengeToken
                        ? 'Verifying OTP...'
                        : 'Sending OTP...'
                      : challengeToken
                        ? 'Verify OTP & Sign In'
                        : 'Send OTP to Email'}
                  </span>
                  <ArrowRightIcon size={17} />
                </button>

                {challengeToken && (
                  <div className="login-otp-actions">
                    <button
                      type="button"
                      className="login-otp-link"
                      disabled={submitting}
                      onClick={handleSendOtp}
                    >
                      Resend OTP
                    </button>
                    <button
                      type="button"
                      className="login-otp-link"
                      disabled={submitting}
                      onClick={() => {
                        setError('');
                        resetOtpFlow();
                      }}
                    >
                      Change Email
                    </button>
                  </div>
                )}
              </form>
            )}

            <div className="login-card__footer">
              <Link to="/" className="login-back-link">
                ← Return to Public Website
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
