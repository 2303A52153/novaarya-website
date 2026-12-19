import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { COMPANY_INFO } from '../data/siteData';
import { ArrowRightIcon, CheckCircleIcon } from './Icons';
import './Hero.css';

const LOGO_MASK_STYLE = {
  WebkitMaskImage: `url("${COMPANY_INFO.watermarkLogoPath}")`,
  maskImage: `url("${COMPANY_INFO.watermarkLogoPath}")`,
};

export default function Hero() {
  const sectionRef = useRef(null);

  const handleMouseMove = (event) => {
    const el = sectionRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    const py = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    el.style.setProperty('--px', px.toFixed(3));
    el.style.setProperty('--py', py.toFixed(3));
  };

  const handleMouseLeave = () => {
    const el = sectionRef.current;
    if (!el) return;
    el.style.setProperty('--px', '0');
    el.style.setProperty('--py', '0');
  };

  return (
    <section
      ref={sectionRef}
      className="hero-section"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      {/* Obsidian dark gradient, subtle grid, cursor-parallax glows & white NA emblem */}
      <div className="hero-section__backdrop" aria-hidden="true">
        <div className="hero-glow hero-glow--top" />
        <div className="hero-glow hero-glow--bottom" />
        <div className="hero-grid-pattern" />
        <div className="hero-bg-logo" style={LOGO_MASK_STYLE} />
      </div>

      <div className="container hero-container">
        <div className="hero-content reveal-up">
          {/* Interactive 3D Welcome Emblem & Brand Heading */}
          <div className="hero-3d-stage">
            <span className="hero-welcome-label">WELCOME TO</span>
            <div className="hero-eyebrow hero-eyebrow--3d">
              <span>NOVAARYA CAPITAL PRIVATE LIMITED</span>
            </div>
          </div>

          <h1 className="hero-title">
            Your Financial Goals, <span className="hero-title__accent">Our Commitment.</span>
          </h1>

          <p className="hero-description">
            Simple loan guidance for personal, business, home, property, and specialised needs.
          </p>

          <div className="hero-actions">
            <Link to="/apply" className="btn btn--gold hero-btn">
              <span>Apply Now</span>
              <ArrowRightIcon size={18} />
            </Link>

            <Link to="/services" className="btn btn--outline-light hero-btn">
              <span>Explore All Loans</span>
            </Link>
          </div>

          <div className="hero-highlights" aria-label="Key Service Highlights">
            <div className="hero-highlight-item">
              <CheckCircleIcon size={17} />
              <span>Loan Categories</span>
            </div>
            <div className="hero-highlight-item">
              <CheckCircleIcon size={17} />
              <span>Clear &amp; Honest Guidance</span>
            </div>
            <div className="hero-highlight-item">
              <CheckCircleIcon size={17} />
              <span>Serving All Pan India</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
