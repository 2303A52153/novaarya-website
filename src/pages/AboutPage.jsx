import { Link } from 'react-router-dom';
import { ArrowRightIcon, CheckCircleIcon, ShieldCheckIcon } from '../components/Icons';
import RegionalCoverage from '../components/RegionalCoverage';
import { WHY_CHOOSE_PILLARS } from '../data/siteData';
import './AboutPage.css';

const ABOUT_HIGHLIGHTS = [
  {
    value: 'Happy Customers',
    label: 'Trusted Loan Guidance',
    detail: 'Serving individuals, families, and businesses with care',
  },
  {
    value: '45+',
    label: 'Centers',
    detail: 'Dedicated service reach across major towns and cities',
  },
  {
    value: '₹2,500 Cr+',
    label: 'Loan Budget',
    detail: 'Capacity across personal, home, LAP, and business solutions',
  },
  {
    value: 'Pan India',
    label: 'Service Coverage',
    detail: 'Head Office is in Hyderabad, Telangana',
  },
];

export default function AboutPage() {
  return (
    <>
      {/* Who We Are */}
      <section className="section">
        <div className="container about-intro-grid">
          <div className="about-intro-media">
            <div className="about-intro-media__card">
              <img
                src="/assets/banners/why-novaarya.jpg"
                alt="Novaarya Capital advisor speaking with a client"
                className="about-intro-media__img"
              />
              <div className="about-intro-media__caption">
                <div className="about-intro-media__badge">
                  <ShieldCheckIcon size={20} />
                </div>
                <div>
                  <strong>Novaarya Capital Private Limited</strong>
                  <span>Serving All Pan India</span>
                </div>
              </div>
            </div>
          </div>

          <div className="about-intro-content">
            <span className="section-eyebrow">Who We Are</span>
            <h1 className="section-title">Loans Made Easy to Understand</h1>
            <p className="section-subtitle about-intro-lead">
              We listen to your goals and guide you step by step in plain, simple words — with
              support across India from our Head Office in Hyderabad, Telangana.
            </p>

            <div className="about-intro-actions">
              <Link to="/services" className="btn btn--navy">
                <span>Explore Services</span>
                <ArrowRightIcon size={17} />
              </Link>
              <Link to="/apply" className="btn btn--gold">
                <span>Apply Now</span>
                <ArrowRightIcon size={17} />
              </Link>
            </div>
          </div>
        </div>

        {/* Key Highlights Strip */}
        <div className="container about-stats-grid">
          {ABOUT_HIGHLIGHTS.map((item) => (
            <article
              key={item.label}
              className="about-stat-card spotlight-card"
            >
              <strong className="about-stat-card__value">{item.value}</strong>
              <span className="about-stat-card__label">{item.label}</span>
              <p className="about-stat-card__detail">{item.detail}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Why Choose Novaarya */}
      <section className="section section--alt">
        <div className="container">
          <div className="section-header section-header--center">
            <span className="section-eyebrow">Why Choose Us</span>
            <h2 className="section-title">Simple, Supportive &amp; Transparent</h2>
          </div>

          <div className="about-pillars-grid">
            {WHY_CHOOSE_PILLARS.map((pillar) => (
              <article
                key={pillar.id}
                className="about-pillar-card spotlight-card"
              >
                <div className="about-pillar-card__icon">
                  <CheckCircleIcon size={20} />
                </div>
                <h3 className="about-pillar-card__title">{pillar.title}</h3>
                <p className="about-pillar-card__text">{pillar.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Pan-India Coverage */}
      <RegionalCoverage />
    </>
  );
}
