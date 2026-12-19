import { useEffect, useRef, useState } from 'react';
import { COMPANY_INFO } from '../data/siteData';
import { ArrowRightIcon } from './Icons';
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
  const stageRef = useRef(null);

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

  const handleMouseMove = (event) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const rx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    const ry = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    el.style.setProperty('--rx', rx.toFixed(3));
    el.style.setProperty('--ry', ry.toFixed(3));
  };

  if (!visible) return null;

  return (
    <div
      ref={stageRef}
      className={`welcome-3d ${exiting ? 'welcome-3d--exiting' : ''}`}
      onMouseMove={handleMouseMove}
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

        {/* 3D Floating Content Card */}
        <div className="welcome-3d__card">
          <div className="welcome-3d__logo-wrap">
            <img
              src={COMPANY_INFO.logoPath}
              alt="Novaarya Capital Private Limited"
              className="welcome-3d__logo"
            />
          </div>

          <span className="welcome-3d__kicker">WELCOME TO</span>

          <h2 className="welcome-3d__title" aria-label="Novaarya Capital Private Limited">
            NOVAARYA CAPITAL
            <span>PRIVATE LIMITED</span>
          </h2>

          <div className="welcome-3d__progress" aria-hidden="true">
            <span className="welcome-3d__progress-bar" />
          </div>

          <button type="button" className="btn btn--gold welcome-3d__skip" onClick={handleDismiss}>
            <span>Enter Website</span>
            <ArrowRightIcon size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
