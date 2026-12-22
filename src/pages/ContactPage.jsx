import { Link } from 'react-router-dom';
import ContactSection from '../components/ContactSection';
import { ArrowRightIcon } from '../components/Icons';
import PageHero from '../components/PageHero';
import RegionalCoverage from '../components/RegionalCoverage';
import './ContactPage.css';

export default function ContactPage() {
  return (
    <>
      <PageHero
        eyebrow="Contact Us"
        title="Get in Touch"
        subtitle="Call, WhatsApp, email, or visit our Hyderabad office."
        breadcrumb="Contact Us"
      />

      <ContactSection />

      <RegionalCoverage />

      <section className="section section--alt">
        <div className="container contact-cta-box">
          <div>
            <h2 className="contact-cta-box__title">Ready to Apply?</h2>
            <p className="contact-cta-box__text">
              Send a quick enquiry and our team will reach out.
            </p>
          </div>
          <div className="contact-cta-box__actions">
            <Link to="/apply" className="btn btn--gold">
              <span>Apply Now</span>
              <ArrowRightIcon size={17} />
            </Link>
            <Link to="/services" className="btn btn--outline-navy">
              <span>Explore Services</span>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
