import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const REVEAL_SELECTOR = [
  '.section-header',
  '.home-info-card',
  '.about-intro-media',
  '.about-intro-content',
  '.about-stat-card',
  '.about-pillar-card',
  '.region-card',
  '.job-card',
  '.careers-apply-card',
  '.contact-card',
  '.contact-cta-box',
  '.enquiry-step',
  '.enquiry-direct-box',
  '.enquiry-card',
  '.catalogue-toolbar',
  '.dark-loan-card',
  '.catalogue-disclaimer',
].join(', ');

export default function ScrollRevealObserver() {
  const { pathname } = useLocation();

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const elements = Array.from(document.querySelectorAll(REVEAL_SELECTOR));

    if (reducedMotion || typeof window.IntersectionObserver === 'undefined') {
      elements.forEach((el) => el.classList.add('is-revealed'));
      return undefined;
    }

    elements.forEach((el, idx) => {
      el.classList.add('reveal-item');
      el.classList.remove('is-revealed');
      el.style.setProperty('--reveal-delay', `${(idx % 6) * 55}ms`);
    });

    const observer = new window.IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );

    elements.forEach((el) => observer.observe(el));

    // Safety fallback so nothing ever stays invisible on short viewports
    const safetyTimer = window.setTimeout(() => {
      elements.forEach((el) => el.classList.add('is-revealed'));
    }, 900);

    return () => {
      observer.disconnect();
      window.clearTimeout(safetyTimer);
    };
  }, [pathname]);

  return null;
}
