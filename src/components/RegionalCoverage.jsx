import { COVERAGE_REGIONS } from '../data/siteData';
import { MapPinIcon } from './Icons';
import './RegionalCoverage.css';

export default function RegionalCoverage() {
  return (
    <section className="section section--navy coverage-section">
      <div className="container">
        <div className="coverage-header">
          <div className="coverage-header__text">
            <span className="section-eyebrow section-eyebrow--light">Service Coverage</span>
            <h2 className="section-title section-title--light">
              Serving All Pan India
            </h2>
            <p className="section-subtitle section-subtitle--light">
              Head Office is in Hyderabad, Telangana — supporting loan enquiries across India.
            </p>
          </div>

          <div className="coverage-hq-badge">
            <div className="coverage-hq-badge__icon">
              <MapPinIcon size={22} />
            </div>
            <div>
              <span className="coverage-hq-badge__label">Head Office</span>
              <strong className="coverage-hq-badge__city">Hyderabad, Telangana</strong>
            </div>
          </div>
        </div>

        <div className="coverage-grid">
          {COVERAGE_REGIONS.map((region) => (
            <article key={region.state} className="region-card">
              <div className="region-card__top">
                <span className="region-card__tag">{region.tag}</span>
                <h3 className="region-card__title">{region.state}</h3>
                <p className="region-card__description">{region.description}</p>
              </div>

              <div className="region-card__cities-wrap">
                <span className="region-card__cities-label">Main Cities Covered</span>
                <ul className="region-card__cities">
                  {region.cities.map((city) => (
                    <li key={city} className="region-city-chip">
                      <MapPinIcon size={14} />
                      <span>{city}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
