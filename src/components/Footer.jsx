import { Link } from 'react-router-dom';
import { COMPANY_INFO, LOAN_CATEGORIES, NAV_LINKS } from '../data/siteData';
import { MailIcon, MapPinIcon, PhoneIcon } from './Icons';
import './Footer.css';

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const featuredCategories = LOAN_CATEGORIES.slice(0, 6);

  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        {/* Column 1: Company Info */}
        <div className="footer-brand">
          <Link
            to="/"
            className="footer-logo-badge"
            aria-label="Novaarya Capital Private Limited Home"
          >
            <img
              src={COMPANY_INFO.headerLogoPath}
              alt="Novaarya Capital Private Limited logo"
              className="footer-logo-badge__img"
            />
          </Link>
          <p className="footer-brand__description">
            Simple guidance for personal, business, home, property, and specialised loans across
            Pan India.
          </p>
          <span className="footer-brand__tagline">{COMPANY_INFO.tagline}</span>
        </div>

        {/* Column 2: Quick Navigation */}
        <div className="footer-col">
          <h3 className="footer-col__heading">Pages</h3>
          <ul className="footer-links">
            {NAV_LINKS.map((link) => (
              <li key={link.path}>
                <Link to={link.path} className="footer-link">
                  {link.label}
                </Link>
              </li>
            ))}
            <li>
              <Link to="/employee-login" className="footer-link">
                Employee Portal
              </Link>
            </li>
          </ul>
        </div>

        {/* Column 3: Loan Categories */}
        <div className="footer-col">
          <h3 className="footer-col__heading">Loan Categories</h3>
          <ul className="footer-links">
            {featuredCategories.map((category) => (
              <li key={category.id}>
                <Link
                  to={`/services?category=${encodeURIComponent(category.id)}`}
                  className="footer-link"
                >
                  {category.shortTitle}
                </Link>
              </li>
            ))}
            <li>
              <Link to="/services" className="footer-link">
                All Loan Categories →
              </Link>
            </li>
          </ul>
        </div>

        {/* Column 4: Contact Details */}
        <div className="footer-col">
          <h3 className="footer-col__heading">Contact Details</h3>
          <ul className="footer-contact-list">
            {COMPANY_INFO.phones.map((item) => (
              <li key={item.number}>
                <PhoneIcon size={16} />
                <a href={item.href} className="footer-link">
                  {item.number}
                </a>
              </li>
            ))}
            <li>
              <MailIcon size={16} />
              <a href={COMPANY_INFO.emailHref} className="footer-link">
                {COMPANY_INFO.email}
              </a>
            </li>
            <li>
              <MapPinIcon size={16} />
              <span className="footer-address">{COMPANY_INFO.address}</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="footer-bottom">
        <div className="container footer-bottom__inner">
          <p>
            &copy; {currentYear} {COMPANY_INFO.name}. All rights reserved.
          </p>
          <p className="footer-bottom__note">
            Serving All Pan India · All enquiries follow document checks and lender rules.
          </p>
        </div>
      </div>
    </footer>
  );
}
