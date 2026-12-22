import { useEffect, useState } from 'react';
import { COMPANY_INFO } from '../data/siteData';
import './Welcome3DOverlay.css';

const STORAGE_KEY = 'novaarya_welcome_3d_seen';

export default function Welcome3DOverlay() {
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return false;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return false;
    return !window.sessionStorage.getItem(STORAGE_KEY);
  });
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (!visible) return undefined;

    const exitTimer = window.setTimeout(() => {
      setExiting(true);
    }, 2600);

    const hideTimer = window.setTimeout(() => {
      window.sessionStorage.setItem(STORAGE_KEY, '1');
      setVisible(false);
    }, 3250);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(hideTimer);
    };
  }, [visible]);

  const handleDismiss = () => {
    window.sessionStorage.setItem(STORAGE_KEY, '1');
    setExiting(true);
    window.setTimeout(() => {
      setVisible(false);
    }, 520);
  };

  if (!visible) return null;

  return (
    <div
      className={`welcome-3d ${exiting ? 'welcome-3d--exiting' : ''}`}
      role="dialog"
      aria-label="Welcome to Novaarya Capital Private Limited"
    >
      <div className="welcome-3d__backdrop" aria-hidden="true">
        <div className="welcome-3d__grid" />
        <div className="welcome-3d__glow" />
      </div>

      <div className="welcome-3d__scene">
        {/* Orbiting 3D Rings */}
        <div className="welcome-3d__ring welcome-3d__ring--outer" aria-hidden="true" />
        <div className="welcome-3d__ring welcome-3d__ring--inner" aria-hidden="true" />

        {/* 3D Floating Original Logo Card */}
        <div className="welcome-3d__card" onClick={handleDismiss}>
          <div className="welcome-3d__logo-wrap">
            <img
              src={COMPANY_INFO.headerLogoPath}
              alt="Novaarya Capital Private Limited"
              className="welcome-3d__logo"
            />
          </div>

          <div className="welcome-3d__init" role="status" aria-live="polite">
            <span className="welcome-3d__init-dot" aria-hidden="true" />
            <span>Initializing...</span>
          </div>

          <div className="welcome-3d__progress" aria-hidden="true">
            <span className="welcome-3d__progress-bar" />
          </div>
        </div>
      </div>
    </div>
  );
}
