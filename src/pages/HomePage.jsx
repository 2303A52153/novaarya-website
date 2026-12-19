import { Link } from 'react-router-dom';
import Hero from '../components/Hero';
import {
  ArrowRightIcon,
  MapPinIcon,
  ShieldCheckIcon,
} from '../components/Icons';
import LoanCarousel from '../components/LoanCarousel';
import { handleCardPointerMove } from '../utils/cardSpotlight';
import './HomePage.css';

export default function HomePage() {
  return (
    <>
      <Hero />

      {/* Wallpaper Carousel of Featured Loans */}
      <LoanCarousel />

      {/* Short Preview: About Us & Pan-India Coverage */}
      <section className="section">
        <div className="container home-info-grid">
          <article
            className="home-info-card spotlight-card"
            onPointerMove={handleCardPointerMove}
          >
            <div className="home-info-card__icon">
              <ShieldCheckIcon size={22} />
            </div>
            <span className="home-info-card__eyebrow">About Novaarya</span>
            <h2 className="home-info-card__title">Clear Advice You Can Trust</h2>
            <p className="home-info-card__text">
              Step-by-step loan help explained in simple, everyday words.
            </p>
            <Link to="/about" className="btn btn--outline-navy home-info-card__btn">
              <span>Learn More</span>
              <ArrowRightIcon size={16} />
            </Link>
          </article>

          <article
            className="home-info-card home-info-card--accent spotlight-card"
            onPointerMove={handleCardPointerMove}
          >
            <div className="home-info-card__icon home-info-card__icon--gold">
              <MapPinIcon size={22} />
            </div>
            <span className="home-info-card__eyebrow home-info-card__eyebrow--gold">
              Service Coverage
            </span>
            <h2 className="home-info-card__title">Serving All Pan India</h2>
            <p className="home-info-card__text">
              Based in Hyderabad, helping customers across all states and cities in India.
            </p>
            <Link to="/contact" className="btn btn--gold home-info-card__btn">
              <span>Contact Us</span>
              <ArrowRightIcon size={16} />
            </Link>
          </article>
        </div>
      </section>
    </>
  );
}
