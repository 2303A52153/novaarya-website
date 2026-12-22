import { COMPANY_INFO } from '../data/siteData';
import { ArrowRightIcon, MailIcon, MapPinIcon, PhoneIcon, WhatsAppIcon } from './Icons';
import './ContactSection.css';

export default function ContactSection() {
  return (
    <section className="section">
      <div className="container">
        <div className="section-header section-header--center">
          <span className="section-eyebrow">Reach Us</span>
          <h2 className="section-title">Contact Novaarya Capital</h2>
          <p className="section-subtitle">
            Friendly loan help by phone, WhatsApp, email, or in person.
          </p>
        </div>

        <div className="contact-cards-grid">
          <article className="contact-card spotlight-card">
            <div className="contact-card__icon">
              <PhoneIcon size={22} />
            </div>
            <h3 className="contact-card__title">Phone</h3>
            <p className="contact-card__subtitle">Call us directly</p>
            <div className="contact-card__phones">
              {COMPANY_INFO.phones.map((item) => (
                <a key={item.number} href={item.href} className="contact-card__value">
                  {item.number}
                </a>
              ))}
            </div>
            <a href={COMPANY_INFO.phoneHref} className="contact-card__action">
              <span>Call Now</span>
              <ArrowRightIcon size={15} />
            </a>
          </article>

          <article className="contact-card spotlight-card">
            <div className="contact-card__icon contact-card__icon--whatsapp">
              <WhatsAppIcon size={22} />
            </div>
            <h3 className="contact-card__title">WhatsApp</h3>
            <p className="contact-card__subtitle">Message us on WhatsApp</p>
            <div className="contact-card__phones">
              {COMPANY_INFO.phones.map((item) => (
                <a
                  key={`wa-${item.number}`}
                  href={item.whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="contact-card__value"
                >
                  +91 {item.number}
                </a>
              ))}
            </div>
            <a
              href={COMPANY_INFO.whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="contact-card__action contact-card__action--whatsapp"
            >
              <span>Chat on WhatsApp</span>
              <ArrowRightIcon size={15} />
            </a>
          </article>

          <article className="contact-card spotlight-card">
            <div className="contact-card__icon">
              <MailIcon size={22} />
            </div>
            <h3 className="contact-card__title">Email</h3>
            <p className="contact-card__subtitle">Write to us anytime</p>
            <a href={COMPANY_INFO.emailHref} className="contact-card__value contact-card__value--email">
              {COMPANY_INFO.email}
            </a>
            <a href={COMPANY_INFO.emailHref} className="contact-card__action">
              <span>Send Email</span>
              <ArrowRightIcon size={15} />
            </a>
          </article>

          <article className="contact-card spotlight-card">
            <div className="contact-card__icon">
              <MapPinIcon size={22} />
            </div>
            <h3 className="contact-card__title">Office Address</h3>
            <p className="contact-card__subtitle">Manikonda, Hyderabad</p>
            <address className="contact-card__address">{COMPANY_INFO.address}</address>
            <a
              href={COMPANY_INFO.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="contact-card__action"
            >
              <span>Open in Google Maps</span>
              <ArrowRightIcon size={15} />
            </a>
          </article>
        </div>
      </div>
    </section>
  );
}
