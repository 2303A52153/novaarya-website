import { useEffect, useRef, useState } from 'react';
import {
  ArrowRightIcon,
  BriefcaseIcon,
  CheckCircleIcon,
  MapPinIcon,
} from '../components/Icons';
import PageHero from '../components/PageHero';
import { JOB_OPENINGS } from '../data/siteData';
import { handleCardPointerMove } from '../utils/cardSpotlight';
import './CareersPage.css';

const ALLOWED_RESUME_EXTENSIONS = ['.pdf', '.doc', '.docx'];
const MAX_RESUME_BYTES = 5 * 1024 * 1024;

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIndex = result.indexOf(',');
      resolve(commaIndex >= 0 ? result.slice(commaIndex + 1) : result);
    };
    reader.onerror = () => reject(new Error('Could not read the selected resume file.'));
    reader.readAsDataURL(file);
  });
}

export default function CareersPage() {
  const [jobs, setJobs] = useState(JOB_OPENINGS);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [position, setPosition] = useState(JOB_OPENINGS[0].title);
  const [resumeFile, setResumeFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedApp, setSubmittedApp] = useState(null);

  const fileInputRef = useRef(null);
  const formSectionRef = useRef(null);

  useEffect(() => {
    let active = true;
    fetch('/api/careers/jobs')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && Array.isArray(data?.jobs) && data.jobs.length > 0) {
          setJobs(data.jobs);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleSelectJob = (jobTitle) => {
    setPosition(jobTitle);
    setSubmittedApp(null);
    formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0] || null;
    if (!file) {
      setResumeFile(null);
      return;
    }

    const lowerName = file.name.toLowerCase();
    const validExt = ALLOWED_RESUME_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
    if (!validExt) {
      setErrors((prev) => ({
        ...prev,
        resume: 'Please upload a PDF, DOC, or DOCX file.',
      }));
      setResumeFile(null);
      return;
    }

    if (file.size > MAX_RESUME_BYTES) {
      setErrors((prev) => ({
        ...prev,
        resume: 'Resume file must be 5 MB or smaller.',
      }));
      setResumeFile(null);
      return;
    }

    setErrors((prev) => ({ ...prev, resume: '' }));
    setResumeFile(file);
  };

  const validate = () => {
    const nextErrors = {};
    const cleanedPhone = phone.replace(/\D/g, '');

    if (fullName.trim().length < 2) {
      nextErrors.fullName = 'Please enter your full name.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (cleanedPhone.length !== 10) {
      nextErrors.phone = 'Please enter a valid 10-digit mobile number.';
    }
    if (!position) {
      nextErrors.position = 'Please select a position.';
    }
    if (!resumeFile) {
      nextErrors.resume = 'Please upload your resume (PDF, DOC, or DOCX).';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      const resumeBase64 = await readFileAsBase64(resumeFile);
      const response = await fetch('/api/career-applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.replace(/\D/g, ''),
          position,
          resumeFileName: resumeFile.name,
          resumeBase64,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error || 'Unable to submit your application.');
      }

      setSubmittedApp(payload.application);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to submit right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setFullName('');
    setEmail('');
    setPhone('');
    setResumeFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setErrors({});
    setSubmitError('');
    setSubmittedApp(null);
  };

  return (
    <>
      <PageHero
        eyebrow="Careers"
        title="Build Your Career With Novaarya"
        subtitle="Explore open positions and apply online to join our growing advisory and operations team."
        breadcrumb="Careers"
      />

      {/* Available Job Openings */}
      <section className="section">
        <div className="container">
          <div className="section-header section-header--center">
            <span className="section-eyebrow">Open Positions</span>
            <h2 className="section-title">Current Job Openings</h2>
            <p className="section-subtitle">
              Choose a role that matches your strengths and apply directly below.
            </p>
          </div>

          <div className="jobs-grid">
            {jobs.map((job) => (
              <article
                key={job.id}
                className="job-card spotlight-card"
                onPointerMove={handleCardPointerMove}
              >
                <div className="job-card__top">
                  <div className="job-card__icon">
                    <BriefcaseIcon size={20} />
                  </div>
                  <div className="job-card__tags">
                    <span className="job-tag">{job.employmentType}</span>
                    <span className="job-tag job-tag--muted">{job.experience}</span>
                  </div>
                </div>

                <span className="job-card__dept">{job.department}</span>
                <h3 className="job-card__title">{job.title}</h3>
                <p className="job-card__location">
                  <MapPinIcon size={15} />
                  <span>{job.location}</span>
                </p>

                <p className="job-card__desc">{job.description}</p>

                <div className="job-card__skills-wrap">
                  <span className="job-card__skills-label">Required Skills</span>
                  <ul className="job-card__skills">
                    {job.skills.map((skill) => (
                      <li key={skill}>
                        <CheckCircleIcon size={15} />
                        <span>{skill}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  className="btn btn--outline-navy job-card__apply-btn"
                  onClick={() => handleSelectJob(job.title)}
                >
                  <span>Apply for Position</span>
                  <ArrowRightIcon size={16} />
                </button>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Candidate Application Form */}
      <section ref={formSectionRef} id="career-apply-form" className="section section--alt">
        <div className="container careers-apply-wrap">
          <div className="careers-apply-card">
            {submittedApp ? (
              <div className="careers-success" role="status" aria-live="polite">
                <div className="careers-success__icon">
                  <CheckCircleIcon size={34} />
                </div>
                <h2 className="careers-success__title">Application Submitted</h2>
                <p className="careers-success__text">
                  Thank you, <strong>{submittedApp.fullName}</strong>. Your application for{' '}
                  <strong>{submittedApp.position}</strong> has been received (Reference ID:{' '}
                  <strong>{submittedApp.id}</strong>).
                </p>
                <div className="careers-success__meta">
                  <div>
                    <span>Email</span>
                    <strong>{submittedApp.email}</strong>
                  </div>
                  <div>
                    <span>Mobile</span>
                    <strong>{submittedApp.phone}</strong>
                  </div>
                  <div>
                    <span>Uploaded Resume</span>
                    <strong>{submittedApp.resumeOriginalName}</strong>
                  </div>
                </div>
                <button type="button" className="btn btn--gold" onClick={handleReset}>
                  Apply for Another Role
                </button>
              </div>
            ) : (
              <form className="careers-form" onSubmit={handleSubmit} noValidate>
                <div className="careers-form__header">
                  <span className="section-eyebrow">Job Application</span>
                  <h2 className="careers-form__title">Apply for a Role</h2>
                  <p>Fill out your details and upload your latest resume.</p>
                </div>

                {submitError && (
                  <div className="enquiry-form__error-banner" role="alert">
                    {submitError}
                  </div>
                )}

                <div className="form-grid">
                  <div className="form-field">
                    <label htmlFor="career-name">
                      Full Name <span className="required-mark">*</span>
                    </label>
                    <input
                      id="career-name"
                      type="text"
                      placeholder="Your full name"
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: '' }));
                      }}
                      className={errors.fullName ? 'input--error' : ''}
                      required
                    />
                    {errors.fullName && <span className="field-error">{errors.fullName}</span>}
                  </div>

                  <div className="form-field">
                    <label htmlFor="career-email">
                      Email <span className="required-mark">*</span>
                    </label>
                    <input
                      id="career-email"
                      type="email"
                      placeholder="Enter your email address"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
                      }}
                      className={errors.email ? 'input--error' : ''}
                      required
                    />
                    {errors.email && <span className="field-error">{errors.email}</span>}
                  </div>

                  <div className="form-field">
                    <label htmlFor="career-phone">
                      Mobile Number <span className="required-mark">*</span>
                    </label>
                    <input
                      id="career-phone"
                      type="tel"
                      inputMode="numeric"
                      maxLength={14}
                      placeholder="10-digit mobile number"
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        if (errors.phone) setErrors((prev) => ({ ...prev, phone: '' }));
                      }}
                      className={errors.phone ? 'input--error' : ''}
                      required
                    />
                    {errors.phone && <span className="field-error">{errors.phone}</span>}
                  </div>

                  <div className="form-field">
                    <label htmlFor="career-position">
                      Applying Position <span className="required-mark">*</span>
                    </label>
                    <select
                      id="career-position"
                      value={position}
                      onChange={(e) => {
                        setPosition(e.target.value);
                        if (errors.position) setErrors((prev) => ({ ...prev, position: '' }));
                      }}
                      className={errors.position ? 'input--error' : ''}
                      required
                    >
                      {jobs.map((job) => (
                        <option key={job.id} value={job.title}>
                          {job.title}
                        </option>
                      ))}
                    </select>
                    {errors.position && <span className="field-error">{errors.position}</span>}
                  </div>

                  <div className="form-field form-field--full">
                    <label htmlFor="career-resume">
                      Resume Upload (PDF, DOC, DOCX · Max 5 MB){' '}
                      <span className="required-mark">*</span>
                    </label>
                    <div className={`resume-upload-box ${errors.resume ? 'input--error' : ''}`}>
                      <input
                        ref={fileInputRef}
                        id="career-resume"
                        type="file"
                        accept=".pdf,.doc,.docx"
                        onChange={handleFileChange}
                        required
                      />
                      {resumeFile && (
                        <span className="resume-file-meta">
                          Selected: <strong>{resumeFile.name}</strong> (
                          {Math.max(1, Math.round(resumeFile.size / 1024))} KB)
                        </span>
                      )}
                    </div>
                    {errors.resume && <span className="field-error">{errors.resume}</span>}
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn--gold careers-form__submit"
                  disabled={submitting}
                >
                  <span>{submitting ? 'Submitting Application...' : 'Submit Application'}</span>
                  <ArrowRightIcon size={17} />
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
