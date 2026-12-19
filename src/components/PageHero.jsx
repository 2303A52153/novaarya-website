import { Link } from 'react-router-dom';
import './PageHero.css';

export default function PageHero({ eyebrow, title, subtitle, breadcrumb, compact = false }) {
  return (
    <section className={`page-hero ${compact ? 'page-hero--compact' : ''}`}>
      <div className="page-hero__glow" aria-hidden="true" />
      <div className="container page-hero__inner">
        {breadcrumb && (
          <nav className="page-breadcrumb" aria-label="Breadcrumb">
            <Link to="/" className="page-breadcrumb__link">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <span className="page-breadcrumb__current">{breadcrumb}</span>
          </nav>
        )}

        {eyebrow && <span className="section-eyebrow section-eyebrow--light">{eyebrow}</span>}
        <h1 className={`page-hero__title ${!subtitle ? 'page-hero__title--only' : ''}`}>
          {title}
        </h1>
        {subtitle && <p className="page-hero__subtitle">{subtitle}</p>}
      </div>
    </section>
  );
}
