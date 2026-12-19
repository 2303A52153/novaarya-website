import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CAROUSEL_LOANS } from '../data/siteData';
import {
  ArrowRightIcon,
  CheckCircleIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ServiceCategoryIcon,
} from './Icons';
import './LoanCarousel.css';

export default function LoanCarousel() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const stageRef = useRef(null);

  useEffect(() => {
    if (isPaused) return undefined;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % CAROUSEL_LOANS.length);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [isPaused]);

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + CAROUSEL_LOANS.length) % CAROUSEL_LOANS.length);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % CAROUSEL_LOANS.length);
  };

  const handleMouseMove = (event) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    const y = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    el.style.setProperty('--cx', x.toFixed(3));
    el.style.setProperty('--cy', y.toFixed(3));
  };

  const handleMouseLeave = () => {
    setIsPaused(false);
    const el = stageRef.current;
    if (!el) return;
    el.style.setProperty('--cx', '0');
    el.style.setProperty('--cy', '0');
  };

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

        <div
          ref={stageRef}
          className="wallpaper-carousel"
          onMouseEnter={() => setIsPaused(true)}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
        >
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

          {/* Prev / Next Controls */}
          <div className="wallpaper-carousel__controls">
            <button
              type="button"
              className="carousel-arrow-btn"
              onClick={handlePrev}
              aria-label="Previous loan slide"
            >
              <ChevronLeftIcon size={20} />
            </button>
            <button
              type="button"
              className="carousel-arrow-btn"
              onClick={handleNext}
              aria-label="Next loan slide"
            >
              <ChevronRightIcon size={20} />
            </button>
          </div>
        </div>

        {/* Slide Selector Strip */}
        <div className="carousel-tabs" role="tablist" aria-label="Select loan slide">
          {CAROUSEL_LOANS.map((loan, index) => (
            <button
              key={loan.id}
              type="button"
              role="tab"
              aria-selected={index === activeIndex}
              className={`carousel-tab-pill ${
                index === activeIndex ? 'carousel-tab-pill--active' : ''
              }`}
              onClick={() => setActiveIndex(index)}
            >
              <ServiceCategoryIcon id={loan.categoryId} size={16} />
              <span>{loan.badge}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
