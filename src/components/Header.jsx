import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { COMPANY_INFO, NAV_LINKS } from '../data/siteData';
import { ArrowRightIcon, CloseIcon, MailIcon, MenuIcon, PhoneIcon } from './Icons';
import './Header.css';

export default function Header() {
  const { pathname } = useLocation();
  const [openForPath, setOpenForPath] = useState(null);
  const [scrolled, setScrolled] = useState(false);
  const menuOpen = openForPath === pathname;

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 18);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpenForPath(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const closeMenu = () => setOpenForPath(null);
  const toggleMenu = () => setOpenForPath((prev) => (prev === pathname ? null : pathname));
  const standardLinks = NAV_LINKS.filter((item) => item.path !== '/apply');

  return (
    <header className={`site-header ${scrolled ? 'site-header--scrolled' : ''}`}>
      <div className="main-nav-wrapper">
        <div className="container main-nav">
          <Link
            to="/"
            className="brand-logo"
            aria-label="Novaarya Capital Private Limited Home"
          >
            <img
              src={COMPANY_INFO.headerLogoPath}
              alt="Novaarya Capital Private Limited logo"
              className="brand-logo__img"
            />
          </Link>

          <nav className="desktop-nav" aria-label="Primary Navigation">
            <ul className="desktop-nav__list">
              {standardLinks.map((link) => (
                <li key={link.path}>
                  <NavLink
                    to={link.path}
                    end={link.path === '/'}
                    className={({ isActive }) =>
                      `desktop-nav__link ${isActive ? 'desktop-nav__link--active' : ''}`
                    }
                  >
                    {link.label}
                  </NavLink>
                </li>
              ))}
            </ul>

            <div className="desktop-nav__actions">
              <NavLink
                to="/employee-login"
                className={({ isActive }) =>
                  `btn btn--outline-navy nav-emp-btn ${isActive ? 'nav-emp-btn--active' : ''}`
                }
              >
                <span>Employee Login</span>
              </NavLink>

              <NavLink
                to="/apply"
                className={({ isActive }) =>
                  `btn btn--gold nav-apply-btn ${isActive ? 'nav-apply-btn--active' : ''}`
                }
              >
                <span>Apply for Loan</span>
                <ArrowRightIcon size={16} />
              </NavLink>
            </div>
          </nav>

          <button
            type="button"
            className="mobile-menu-toggle"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation-drawer"
            onClick={toggleMenu}
          >
            {menuOpen ? <CloseIcon size={24} /> : <MenuIcon size={24} />}
          </button>
        </div>

        {/* Responsive Mobile Drawer */}
        <div
          id="mobile-navigation-drawer"
          className={`mobile-drawer ${menuOpen ? 'mobile-drawer--open' : ''}`}
          aria-hidden={!menuOpen}
        >
          <div className="container mobile-drawer__inner">
            <nav aria-label="Mobile Navigation">
              <ul className="mobile-drawer__list">
                {standardLinks.map((link) => (
                  <li key={link.path}>
                    <NavLink
                      to={link.path}
                      end={link.path === '/'}
                      className={({ isActive }) =>
                        `mobile-drawer__link ${isActive ? 'mobile-drawer__link--active' : ''}`
                      }
                      onClick={closeMenu}
                      tabIndex={menuOpen ? 0 : -1}
                    >
                      {link.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
              <div className="mobile-drawer__actions">
                <NavLink
                  to="/apply"
                  className="btn btn--gold mobile-drawer__cta"
                  onClick={closeMenu}
                  tabIndex={menuOpen ? 0 : -1}
                >
                  <span>Apply for Loan</span>
                  <ArrowRightIcon size={16} />
                </NavLink>
                <NavLink
                  to="/employee-login"
                  className="btn btn--outline-navy mobile-drawer__cta"
                  onClick={closeMenu}
                  tabIndex={menuOpen ? 0 : -1}
                >
                  <span>Employee Login</span>
                </NavLink>
              </div>
            </nav>

            <div className="mobile-drawer__contact">
              {COMPANY_INFO.phones.map((item) => (
                <a
                  key={item.number}
                  href={item.href}
                  className="mobile-contact-pill"
                  tabIndex={menuOpen ? 0 : -1}
                >
                  <PhoneIcon size={15} />
                  <span>{item.number}</span>
                </a>
              ))}
              <a
                href={COMPANY_INFO.emailHref}
                className="mobile-contact-pill"
                tabIndex={menuOpen ? 0 : -1}
              >
                <MailIcon size={15} />
                <span>{COMPANY_INFO.email}</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
