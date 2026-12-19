import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRightIcon,
  SearchIcon,
  ServiceCategoryIcon,
  ShieldCheckIcon,
} from '../components/Icons';
import PageHero from '../components/PageHero';
import { LOAN_CATALOGUE_DISCLAIMER, LOAN_CATEGORIES } from '../data/siteData';
import { handleCardPointerMove } from '../utils/cardSpotlight';
import './ServicesPage.css';

export default function ServicesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchQuery, setSearchQuery] = useState('');

  const categoryParam = searchParams.get('category') || 'all';
  const activeCategory = LOAN_CATEGORIES.some((cat) => cat.id === categoryParam)
    ? categoryParam
    : 'all';

  const handleCategoryChange = (categoryId) => {
    if (categoryId === 'all') {
      searchParams.delete('category');
      setSearchParams(searchParams, { replace: true });
    } else {
      setSearchParams({ category: categoryId }, { replace: true });
    }
  };

  const totalLoanCount = useMemo(
    () => LOAN_CATEGORIES.reduce((sum, cat) => sum + cat.loans.length, 0),
    []
  );

  const visibleCategories = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return LOAN_CATEGORIES.filter(
      (cat) => activeCategory === 'all' || cat.id === activeCategory
    )
      .map((cat) => {
        if (!query) return cat;
        const matchedLoans = cat.loans.filter(
          (loan) =>
            loan.name.toLowerCase().includes(query) ||
            loan.summary.toLowerCase().includes(query) ||
            cat.shortTitle.toLowerCase().includes(query)
        );
        return { ...cat, loans: matchedLoans };
      })
      .filter((cat) => cat.loans.length > 0);
  }, [activeCategory, searchQuery]);

  return (
    <>
      <PageHero title="Explore All Loan Categories" compact />

      <section className="section section--alt services-catalogue-section">
        <div className="container">
          {/* Category Filter & Search Controls */}
          <div className="catalogue-toolbar">
            <div className="catalogue-search">
              <SearchIcon size={18} />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search any loan (e.g., Home Loan, LAP, Mudra, Gold, MSME, Single EMI)..."
                aria-label="Search loan types"
              />
            </div>

            <div className="catalogue-pills" role="tablist" aria-label="Filter by loan category">
              <button
                type="button"
                role="tab"
                aria-selected={activeCategory === 'all'}
                className={`catalogue-pill ${
                  activeCategory === 'all' ? 'catalogue-pill--active' : ''
                }`}
                onClick={() => handleCategoryChange('all')}
              >
                <span>All Categories ({totalLoanCount})</span>
              </button>

              {LOAN_CATEGORIES.map((category) => (
                <button
                  key={category.id}
                  type="button"
                  role="tab"
                  aria-selected={activeCategory === category.id}
                  className={`catalogue-pill ${
                    activeCategory === category.id ? 'catalogue-pill--active' : ''
                  }`}
                  onClick={() => handleCategoryChange(category.id)}
                >
                  <ServiceCategoryIcon id={category.id} size={15} />
                  <span>
                    {category.shortTitle} ({category.loans.length})
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Categorized Loan Cards (Dark Reference Style) */}
          {visibleCategories.length === 0 ? (
            <div className="catalogue-empty">
              <h3>No matching loans found</h3>
              <p>Try searching another keyword or reset the category filter.</p>
              <button
                type="button"
                className="btn btn--navy"
                onClick={() => {
                  setSearchQuery('');
                  handleCategoryChange('all');
                }}
              >
                Show All Loans
              </button>
            </div>
          ) : (
            <div className="catalogue-sections">
              {visibleCategories.map((category) => (
                <div key={category.id} className="catalogue-group">
                  <div className="catalogue-group__header">
                    <div className="catalogue-group__title-row">
                      <span
                        className="catalogue-group__badge"
                        style={{
                          backgroundColor: category.accent,
                          color: category.iconColor,
                        }}
                      >
                        <ServiceCategoryIcon id={category.id} size={20} />
                      </span>
                      <div>
                        <span className="catalogue-group__tag">{category.group}</span>
                        <h2 className="catalogue-group__title">{category.title}</h2>
                      </div>
                    </div>
                    <p className="catalogue-group__desc">{category.description}</p>
                  </div>

                  <div className="dark-loans-grid">
                    {category.loans.map((loan) => (
                      <article
                        key={`${category.id}-${loan.name}`}
                        className="dark-loan-card spotlight-card"
                        onPointerMove={handleCardPointerMove}
                      >
                        <div
                          className="dark-loan-card__icon"
                          style={{
                            backgroundColor: category.accent,
                            color: category.iconColor,
                          }}
                        >
                          <ServiceCategoryIcon id={category.id} size={20} />
                        </div>

                        <h3 className="dark-loan-card__title">{loan.name}</h3>
                        <p className="dark-loan-card__summary">{loan.summary}</p>

                        <Link
                          to={`/apply?service=${encodeURIComponent(loan.name)}`}
                          className="dark-loan-card__cta"
                        >
                          <span>Apply Now</span>
                          <ArrowRightIcon size={14} />
                        </Link>
                      </article>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Important Disclaimer from Reference Catalogue */}
          <aside className="catalogue-disclaimer" aria-label="Important Disclaimer">
            <div className="catalogue-disclaimer__icon">
              <ShieldCheckIcon size={22} />
            </div>
            <div>
              <h3>Important Information</h3>
              <p>{LOAN_CATALOGUE_DISCLAIMER}</p>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
