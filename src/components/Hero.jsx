import { CheckCircleIcon } from './Icons';
import './Hero.css';

export default function Hero() {
  return (
    <section className="hero-section">
      {/* Subtle readability scrim over the full-screen background */}
      <div className="hero-section__overlay" aria-hidden="true" />

      <div className="container hero-container">
        <div className="hero-content reveal-up">
          <div className="hero-3d-stage">
            <span className="hero-welcome-label">WELCOME TO</span>
            <h1 className="hero-eyebrow hero-eyebrow--3d">
              <span>NOVAARYA CAPITAL PRIVATE LIMITED</span>
            </h1>
          </div>
        </div>

        <div className="hero-highlights" aria-label="Key Service Highlights">
          <div className="hero-highlight-card">
            <CheckCircleIcon size={18} />
            <div>
              <strong>9+ Loan Categories</strong>
              <span>Personal, home, business &amp; car options</span>
            </div>
          </div>
          <div className="hero-highlight-card">
            <CheckCircleIcon size={18} />
            <div>
              <strong>45+ Centers</strong>
              <span>Clear advice and document support</span>
            </div>
          </div>
          <div className="hero-highlight-card">
            <CheckCircleIcon size={18} />
            <div>
              <strong>Serving All Pan India</strong>
              <span>Head Office in Hyderabad, Telangana</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
