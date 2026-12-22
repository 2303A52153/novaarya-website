import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { COMPANY_INFO, NAV_LINKS } from '../data/siteData';
import { ArrowRightIcon, ChevronDownIcon, CloseIcon, MailIcon, MenuIcon, PhoneIcon } from './Icons';
import './Header.css';

const LOGIN_DROPDOWN_OPTIONS = [
  { key: 'employee', label: 'Employee Login', to: '/employee-login?type=employee' },
  { key: 'admin', label: 'Super Admin Login', to: '/employee-login?type=admin' },
  { key: 'partner', label: 'Partner Login', to: '/employee-login?type=partner' },
];

export default function Header() {
  const { pathname, search } = useLocation();
  const routeKey = `${pathname}${search}`;
  const [openForPath, setOpenForPath] = useState(null);
  const [loginMenuRouteKey, setLoginMenuRouteKey] = useState(null);
  const [mobileLoginRouteKey, setMobileLoginRouteKey] = useState(null);
  const [scrolled, setScrolled] = useState(false);
  const loginDropdownRef = useRef(null);
  const menuOpen = openForPath === pathname;
  const loginMenuOpen = loginMenuRouteKey === routeKey;
  const mobileLoginOpen = mobileLoginRouteKey === routeKey;

  const isLoginRouteActive =
    pathname === '/employee-login' ||
    pathname === '/partner-login' ||
    pathname === '/admin-login' ||
    pathname === '/employee-dashboard';

  const activeLoginType = (() => {
    if (pathname === '/partner-login') return 'partner';
    if (pathname === '/admin-login') return 'admin';
    const typeParam = new URLSearchParams(search).get('type');
    if (typeParam === 'partner' || typeParam === 'admin' || typeParam === 'employee') {
      return typeParam;
    }
    return pathname === '/employee-login' ? 'employee' : '';
  })();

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
        setLoginMenuRouteKey(null);
      }
    };
    const handleClickOutside = (event) => {
      if (loginDropdownRef.current && !loginDropdownRef.current.contains(event.target)) {
        setLoginMenuRouteKey(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const closeMenu = () => {
    setOpenForPath(null);
    setMobileLoginRouteKey(null);
  };
  const toggleMenu = () => setOpenForPath((prev) => (prev === pathname ? null : pathname));
  const toggleLoginMenu = () =>
    setLoginMenuRouteKey((prev) => (prev === routeKey ? null : routeKey));
  const toggleMobileLoginMenu = () =>
    setMobileLoginRouteKey((prev) => (prev === routeKey ? null : routeKey));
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
              <div className="nav-login-dropdown" ref={loginDropdownRef}>
                <button
                  type="button"
                  className={`btn btn--outline-navy nav-emp-btn nav-login-trigger ${
                    isLoginRouteActive || loginMenuOpen ? 'nav-emp-btn--active' : ''
                  }`}
                  aria-haspopup="menu"
                  aria-expanded={loginMenuOpen}
                  aria-controls="desktop-login-menu"
                  onClick={toggleLoginMenu}
                >
                  <span>Login</span>
                  <ChevronDownIcon
                    size={15}
                    className={`nav-login-chevron ${loginMenuOpen ? 'nav-login-chevron--open' : ''}`}
                  />
                </button>

                {loginMenuOpen && (
                  <div
                    id="desktop-login-menu"
                    className="nav-login-menu"
                    role="menu"
                    aria-label="Login Portal Options"
                  >
                    {LOGIN_DROPDOWN_OPTIONS.map((option) => (
                      <Link
                        key={option.key}
                        to={option.to}
                        role="menuitem"
                        className={`nav-login-menu__item ${
                          activeLoginType === option.key ? 'nav-login-menu__item--active' : ''
                        }`}
                        onClick={() => setLoginMenuRouteKey(null)}
                      >
                        <span>{option.label}</span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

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

                <div className="mobile-login-dropdown">
                  <button
                    type="button"
                    className={`btn btn--outline-navy mobile-drawer__cta mobile-login-trigger ${
                      isLoginRouteActive || mobileLoginOpen ? 'nav-emp-btn--active' : ''
                    }`}
                    aria-expanded={mobileLoginOpen}
                    onClick={toggleMobileLoginMenu}
                    tabIndex={menuOpen ? 0 : -1}
                  >
                    <span>Login</span>
                    <ChevronDownIcon
                      size={16}
                      className={`nav-login-chevron ${mobileLoginOpen ? 'nav-login-chevron--open' : ''}`}
                    />
                  </button>

                  {mobileLoginOpen && (
                    <div className="mobile-login-submenu" role="menu" aria-label="Mobile Login Options">
                      {LOGIN_DROPDOWN_OPTIONS.map((option) => (
                        <Link
                          key={option.key}
                          to={option.to}
                          role="menuitem"
                          className={`mobile-login-submenu__item ${
                            activeLoginType === option.key ? 'mobile-login-submenu__item--active' : ''
                          }`}
                          onClick={closeMenu}
                          tabIndex={menuOpen ? 0 : -1}
                        >
                          <span>{option.label}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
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
