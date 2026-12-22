import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CAROUSEL_LOANS } from '../data/siteData';
import {
  ArrowRightIcon,
  CheckCircleIcon,
  ServiceCategoryIcon,
} from './Icons';
import './LoanCarousel.css';

export default function LoanCarousel() {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % CAROUSEL_LOANS.length);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [activeIndex]);

  const activeLoan = CAROUSEL_LOANS[activeIndex];

  return (
    <section className="section section--alt">
      <div className="container">
        <div className="carousel-header">
          <div>
            <span className="section-eyebrow">Featured Loans</span>
            <h2 className="section-title">Explore Popular Loan Solutions</h2>
          </div>
          <Link to="/services" className="btn btn--outline-navy carousel-all-btn">
            <span>All Loan Categories</span>
            <ArrowRightIcon size={16} />
          </Link>
        </div>

        <div className="wallpaper-carousel">
          {/* Wallpaper Backgrounds */}
          <div className="wallpaper-carousel__media" aria-hidden="true">
            {CAROUSEL_LOANS.map((loan, index) => (
              <img
                key={loan.id}
                src={loan.image}
                alt={loan.imageAlt}
                className={`wallpaper-carousel__bg ${
                  index === activeIndex ? 'wallpaper-carousel__bg--active' : ''
                }`}
              />
            ))}
            <div className="wallpaper-carousel__overlay" />
          </div>

          {/* Active Slide Content */}
          <div className="wallpaper-carousel__content" key={activeLoan.id}>
            <span className="wallpaper-carousel__badge">
              <ServiceCategoryIcon id={activeLoan.categoryId} size={17} />
              <span>{activeLoan.badge}</span>
            </span>

            <h3 className="wallpaper-carousel__title">{activeLoan.title}</h3>
            <p className="wallpaper-carousel__summary">{activeLoan.summary}</p>

            <ul className="wallpaper-carousel__highlights">
              {activeLoan.highlights.map((item) => (
                <li key={item}>
                  <CheckCircleIcon size={16} />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="wallpaper-carousel__actions">
              <Link
                to={`/apply?service=${encodeURIComponent(activeLoan.serviceName)}`}
                className="btn btn--gold"
              >
                <span>Apply Now</span>
                <ArrowRightIcon size={17} />
              </Link>
              <Link
                to={`/services?category=${encodeURIComponent(activeLoan.categoryId)}`}
                className="btn btn--outline-light"
              >
                <span>Learn More</span>
              </Link>
            </div>
          </div>

          {/* Bottom Pagination Dots */}
          <div
            className="wallpaper-carousel__dots"
            role="tablist"
            aria-label="Featured loan slides"
          >
            {CAROUSEL_LOANS.map((loan, index) => (
              <button
                key={loan.id}
                type="button"
                role="tab"
                aria-selected={index === activeIndex}
                aria-label={`Show ${loan.title}`}
                className={`carousel-dot ${
                  index === activeIndex ? 'carousel-dot--active' : ''
                }`}
                onClick={() => setActiveIndex(index)}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
