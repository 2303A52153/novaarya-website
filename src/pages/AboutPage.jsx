import { Link } from 'react-router-dom';
import { ArrowRightIcon, CheckCircleIcon, ShieldCheckIcon } from '../components/Icons';
import PageHero from '../components/PageHero';
import RegionalCoverage from '../components/RegionalCoverage';
import { DIRECTORS, WHY_CHOOSE_PILLARS } from '../data/siteData';
import { handleCardPointerMove } from '../utils/cardSpotlight';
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
    detail: 'Headquartered in Manikonda, Hyderabad',
  },
];

export default function AboutPage() {
  return (
    <>
      <PageHero
        eyebrow="About Us"
        title="Simple, Honest Loan Guidance"
        subtitle="Helping individuals and businesses across Pan India with clear, friendly support."
        breadcrumb="About Us"
      />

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
            <h2 className="section-title">Loans Made Easy to Understand</h2>
            <p className="section-subtitle about-intro-lead">
              We listen to your goals and guide you step by step in plain, simple words — with
              support across India from our Hyderabad office.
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
              onPointerMove={handleCardPointerMove}
            >
              <strong className="about-stat-card__value">{item.value}</strong>
              <span className="about-stat-card__label">{item.label}</span>
              <p className="about-stat-card__detail">{item.detail}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Our Managing Directors (Text Only — No Directors' Photos) */}
      <section className="section section--alt">
        <div className="container">
          <div className="section-header section-header--center">
            <span className="section-eyebrow">Leadership</span>
            <h2 className="section-title">Our Managing Directors</h2>
            <p className="section-subtitle">
              Dedicated to clear advice and friendly service for every customer.
            </p>
          </div>

          <div className="directors-grid">
            {DIRECTORS.map((director) => (
              <article
                key={director.name}
                className="director-card spotlight-card"
                onPointerMove={handleCardPointerMove}
              >
                <div className="director-card__body">
                  <span className="director-card__role">{director.role}</span>
                  <h3 className="director-card__name">{director.name}</h3>
                  <p className="director-card__bio">{director.bio}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Why Choose Novaarya */}
      <section className="section">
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
                onPointerMove={handleCardPointerMove}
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
