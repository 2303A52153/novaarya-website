import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRightIcon, ShieldCheckIcon } from '../components/Icons';
import PageHero from '../components/PageHero';
import './EmployeeLoginPage.css';

export default function EmployeeLoginPage() {
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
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

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (!identifier.trim() || !password) {
      setError('Please enter both your Employee ID / email and password.');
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
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error || 'Invalid employee credentials.');
      }

      navigate('/employee-dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <PageHero
        eyebrow="Authorized Staff Only"
        title="Employee Portal Login"
        subtitle="Sign in with your authorized employee account to manage loan applications."
        breadcrumb="Employee Login"
      />

      <section className="section section--alt">
        <div className="container login-container">
          <div className="login-card">
            <div className="login-card__header">
              <div className="login-card__icon">
                <ShieldCheckIcon size={24} />
              </div>
              <h2>Authorized Employee Sign In</h2>
              <p>Public registration is disabled. Access is restricted to staff accounts.</p>
            </div>

            {error && (
              <div className="enquiry-form__error-banner" role="alert">
                {error}
              </div>
            )}

            <form className="login-form" onSubmit={handleSubmit} noValidate>
              <div className="form-field">
                <label htmlFor="emp-identifier">Employee ID or Email</label>
                <input
                  id="emp-identifier"
                  type="text"
                  autoComplete="username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  placeholder="e.g., EMP001 or enquiry@novaaryacapital.com"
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

              <button type="submit" className="btn btn--gold login-submit-btn" disabled={submitting}>
                <span>{submitting ? 'Signing In...' : 'Sign In to Dashboard'}</span>
                <ArrowRightIcon size={17} />
              </button>
            </form>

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
