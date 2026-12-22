import { useState } from 'react';
import { COMPANY_INFO, LOAN_CATEGORIES } from '../data/siteData';
import { ArrowRightIcon, CheckCircleIcon, MailIcon, PhoneIcon } from './Icons';
import { parseJsonResponse } from '../utils/api';
import './LoanEnquiry.css';

const INITIAL_ERRORS = {};

const INDIAN_STATES = [
  'Telangana',
  'Andhra Pradesh',
  'Andaman and Nicobar Islands',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chandigarh',
  'Chhattisgarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Ladakh',
  'Lakshadweep',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
];

const ENQUIRY_STEPS = [
  {
    step: '01',
    title: 'Share Your Details',
    text: 'Pick a loan type and enter your name and phone number.',
  },
  {
    step: '02',
    title: 'Get a Friendly Call',
    text: 'Our team contacts you with clear next steps.',
  },
  {
    step: '03',
    title: 'Move Forward Easily',
    text: 'We help keep your process smooth and simple.',
  },
];

export default function LoanEnquiry({ selectedService, onServiceChange }) {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [stateName, setStateName] = useState('Telangana');
  const [city, setCity] = useState('');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState(INITIAL_ERRORS);
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedData, setSubmittedData] = useState(null);

  const validate = () => {
    const nextErrors = {};
    const trimmedName = fullName.trim();
    const cleanedPhone = phone.replace(/\D/g, '');
    const trimmedEmail = email.trim();
    const trimmedCity = city.trim();

    if (trimmedName.length < 2) {
      nextErrors.fullName = 'Please enter your full name.';
    }

    if (cleanedPhone.length !== 10) {
      nextErrors.phone = 'Please enter a valid 10-digit phone number.';
    }

    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.email = 'Please enter a valid email address.';
    }

    if (!selectedService) {
      nextErrors.service = 'Please pick a loan service.';
    }

    if (trimmedCity.length < 2) {
      nextErrors.city = 'Please enter your city or town.';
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
      const response = await fetch('/api/loan-applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          phone: phone.replace(/\D/g, ''),
          email: email.trim(),
          service: selectedService,
          stateName,
          city: city.trim(),
          notes: notes.trim(),
        }),
      });

      const payload = await parseJsonResponse(response, 'Could not submit your loan enquiry.');
      if (!response.ok) {
        throw new Error(payload.error || 'Could not submit your loan enquiry.');
      }

      setSubmittedData(payload.application);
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
    setPhone('');
    setEmail('');
    setCity('');
    setNotes('');
    setErrors(INITIAL_ERRORS);
    setSubmitError('');
    setSubmittedData(null);
  };

  const buildMailtoHref = (data) => {
    const subject = encodeURIComponent(
      `Loan Enquiry (${data.id}): ${data.service} - ${data.fullName}`
    );
    const body = encodeURIComponent(
      [
        `Reference ID: ${data.id}`,
        `Name: ${data.fullName}`,
        `Phone: ${data.phone}`,
        data.email ? `Email: ${data.email}` : null,
        `Loan Service: ${data.service}`,
        `Location: ${data.city}, ${data.stateName}`,
        data.notes ? `Message: ${data.notes}` : null,
      ]
        .filter(Boolean)
        .join('\n')
    );
    return `mailto:${COMPANY_INFO.email}?subject=${subject}&body=${body}`;
  };

  return (
    <section className="section section--alt">
      <div className="container enquiry-layout">
        <div className="enquiry-info">
          <span className="section-eyebrow">What Happens Next</span>
          <h2 className="section-title">Simple &amp; Clear Enquiry Steps</h2>
          <p className="section-subtitle enquiry-info__lead">
            Fill out this quick form and we will reach out with clear answers and next steps.
          </p>

          <ol className="enquiry-steps">
            {ENQUIRY_STEPS.map((item) => (
              <li key={item.step} className="enquiry-step">
                <span className="enquiry-step__num">{item.step}</span>
                <div>
                  <h3 className="enquiry-step__title">{item.title}</h3>
                  <p className="enquiry-step__text">{item.text}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="enquiry-direct-box">
            <span className="enquiry-direct-box__heading">Need to talk right away?</span>
            <div className="enquiry-direct-box__links">
              {COMPANY_INFO.phones.map((item) => (
                <a key={item.number} href={item.href} className="enquiry-direct-link">
                  <PhoneIcon size={16} />
                  <span>{item.number}</span>
                </a>
              ))}
              <a href={COMPANY_INFO.emailHref} className="enquiry-direct-link">
                <MailIcon size={16} />
                <span>{COMPANY_INFO.email}</span>
              </a>
            </div>
          </div>
        </div>

        <div className="enquiry-card">
          {submittedData ? (
            <div className="enquiry-success" role="status" aria-live="polite">
              <div className="enquiry-success__icon">
                <CheckCircleIcon size={34} />
              </div>
              <h3 className="enquiry-success__title">Application Submitted</h3>
              <p className="enquiry-success__text">
                Thank you, <strong>{submittedData.fullName}</strong>. Your{' '}
                <strong>{submittedData.service}</strong> enquiry has been saved with Reference ID{' '}
                <strong>{submittedData.id}</strong> (Status: <strong>{submittedData.status}</strong>
                ).
              </p>

              <div className="enquiry-success__summary">
                <div>
                  <span>Reference ID</span>
                  <strong>{submittedData.id}</strong>
                </div>
                <div>
                  <span>Loan Type</span>
                  <strong>{submittedData.service}</strong>
                </div>
                <div>
                  <span>Place</span>
                  <strong>
                    {submittedData.city}, {submittedData.stateName}
                  </strong>
                </div>
              </div>

              <p className="enquiry-success__note">
                Our team will contact you shortly. You can also call{' '}
                <a href={COMPANY_INFO.phoneHref}>{COMPANY_INFO.phone}</a> /{' '}
                <a href={COMPANY_INFO.secondaryPhoneHref}>{COMPANY_INFO.secondaryPhone}</a>.
              </p>

              <div className="enquiry-success__actions">
                <a href={buildMailtoHref(submittedData)} className="btn btn--gold">
                  <MailIcon size={17} />
                  <span>Send Copy via Email</span>
                </a>
                <button type="button" className="btn btn--outline-navy" onClick={handleReset}>
                  New Enquiry
                </button>
              </div>
            </div>
          ) : (
            <form className="enquiry-form" onSubmit={handleSubmit} noValidate>
              <div className="enquiry-form__header">
                <h3>Loan Enquiry Form</h3>
                <p>Enter your details below for a callback from our team.</p>
              </div>

              {submitError && (
                <div className="enquiry-form__error-banner" role="alert">
                  {submitError}
                </div>
              )}

              <div className="form-grid">
                <div className="form-field">
                  <label htmlFor="enquiry-name">
                    Full Name <span className="required-mark">*</span>
                  </label>
                  <input
                    id="enquiry-name"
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
                  <label htmlFor="enquiry-phone">
                    Phone Number <span className="required-mark">*</span>
                  </label>
                  <input
                    id="enquiry-phone"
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
                  <label htmlFor="enquiry-email">Email Address (Optional)</label>
                  <input
                    id="enquiry-email"
                    type="email"
                    placeholder="Enter your email address"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
                    }}
                    className={errors.email ? 'input--error' : ''}
                  />
                  {errors.email && <span className="field-error">{errors.email}</span>}
                </div>

                <div className="form-field">
                  <label htmlFor="enquiry-service">
                    Type of Loan <span className="required-mark">*</span>
                  </label>
                  <select
                    id="enquiry-service"
                    value={selectedService}
                    onChange={(e) => {
                      onServiceChange(e.target.value);
                      if (errors.service) setErrors((prev) => ({ ...prev, service: '' }));
                    }}
                    className={errors.service ? 'input--error' : ''}
                    required
                  >
                    {LOAN_CATEGORIES.map((category) => (
                      <optgroup key={category.id} label={category.title}>
                        {category.loans.map((loan) => (
                          <option key={`${category.id}-${loan.name}`} value={loan.name}>
                            {loan.name}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                  {errors.service && <span className="field-error">{errors.service}</span>}
                </div>

                <div className="form-field">
                  <label htmlFor="enquiry-state">
                    State <span className="required-mark">*</span>
                  </label>
                  <select
                    id="enquiry-state"
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                  >
                    {INDIAN_STATES.map((state) => (
                      <option key={state} value={state}>
                        {state}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-field">
                  <label htmlFor="enquiry-city">
                    City or Town <span className="required-mark">*</span>
                  </label>
                  <input
                    id="enquiry-city"
                    type="text"
                    placeholder="e.g., Hyderabad, Vijayawada"
                    value={city}
                    onChange={(e) => {
                      setCity(e.target.value);
                      if (errors.city) setErrors((prev) => ({ ...prev, city: '' }));
                    }}
                    className={errors.city ? 'input--error' : ''}
                    required
                  />
                  {errors.city && <span className="field-error">{errors.city}</span>}
                </div>

                <div className="form-field form-field--full">
                  <label htmlFor="enquiry-notes">Message (Optional)</label>
                  <textarea
                    id="enquiry-notes"
                    rows={3}
                    placeholder="Tell us briefly what loan help you need or the best time to call"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>
              </div>

              <p className="enquiry-form__disclaimer">
                All loan enquiries depend on document checks and relevant lender eligibility rules.
              </p>

              <button
                type="submit"
                className="btn btn--gold enquiry-form__submit"
                disabled={submitting}
              >
                <span>{submitting ? 'Submitting...' : 'Apply Now'}</span>
                <ArrowRightIcon size={17} />
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
