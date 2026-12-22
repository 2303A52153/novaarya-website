import { useEffect, useRef } from 'react';
import './CursorEffects.css';

const INTERACTIVE_SELECTOR =
  'a, button, input, select, textarea, [role="button"], .spotlight-card';

export default function CursorEffects() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!finePointer.matches || reducedMotion.matches) return undefined;

    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const trail = [];
    const particles = [];
    const ripples = [];
    let pointerX = -200;
    let pointerY = -200;
    let lastSpawnX = -200;
    let lastSpawnY = -200;
    let isHovering = false;
    let pointerActive = false;
    let rafId = null;

    const wakeLoop = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    const spawnParticle = (x, y, speed) => {
      if (particles.length > 44) particles.shift();
      const angle = Math.random() * Math.PI * 2;
      const drift = 0.25 + Math.min(speed * 0.03, 1.1);
      const isGold = isHovering || Math.random() > 0.42;
      particles.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y + (Math.random() - 0.5) * 10,
        vx: Math.cos(angle) * drift,
        vy: Math.sin(angle) * drift - 0.22,
        radius: 1.5 + Math.random() * 2.1,
        alpha: 0.78,
        decay: 0.02 + Math.random() * 0.014,
        sparkle: Math.random() > 0.45,
        color: isGold ? '245, 158, 11' : '0, 91, 181',
      });
    };

    const handleMouseMove = (event) => {
      pointerX = event.clientX;
      pointerY = event.clientY;
      pointerActive = true;
      isHovering = Boolean(event.target?.closest?.(INTERACTIVE_SELECTOR));

      const dx = pointerX - lastSpawnX;
      const dy = pointerY - lastSpawnY;
      const dist = Math.hypot(dx, dy);

      trail.push({
        x: pointerX,
        y: pointerY,
        life: 1,
        hover: isHovering,
      });
      if (trail.length > 22) trail.shift();

      if (dist > 10) {
        spawnParticle(pointerX, pointerY, dist);
        lastSpawnX = pointerX;
        lastSpawnY = pointerY;
      }

      wakeLoop();
    };

    const handleMouseDown = (event) => {
      ripples.push({
        x: event.clientX,
        y: event.clientY,
        radius: 4,
        maxRadius: isHovering ? 46 : 36,
        alpha: 0.7,
        silver: isHovering,
      });
      for (let i = 0; i < 6; i += 1) {
        spawnParticle(event.clientX, event.clientY, 18);
      }
      wakeLoop();
    };

    const handleMouseLeave = () => {
      pointerActive = false;
    };

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      // Subtle blue-gold cursor aura when moving over page background
      if (pointerActive && !isHovering) {
        const auraRadius = 85;
        const grad = ctx.createRadialGradient(
          pointerX,
          pointerY,
          0,
          pointerX,
          pointerY,
          auraRadius
        );
        grad.addColorStop(0, 'rgba(0, 91, 181, 0.09)');
        grad.addColorStop(0.5, 'rgba(224, 142, 0, 0.04)');
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(pointerX, pointerY, auraRadius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Smooth tapering royal-blue & gold comet ribbon
      for (let i = trail.length - 1; i >= 0; i -= 1) {
        trail[i].life -= 0.055;
        if (trail[i].life <= 0) {
          trail.splice(i, 1);
        }
      }

      if (trail.length > 1) {
        for (let i = 1; i < trail.length; i += 1) {
          const prev = trail[i - 1];
          const curr = trail[i];
          const progress = i / trail.length;
          const alpha = Math.max(0, curr.life * progress * 0.45);
          ctx.strokeStyle = curr.hover
            ? `rgba(224, 142, 0, ${alpha})`
            : `rgba(0, 91, 181, ${alpha})`;
          ctx.lineWidth = Math.max(1, progress * 3.6);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(curr.x, curr.y);
          ctx.stroke();
        }
      }

      // Blue & gold micro-sparkles + 4-point diamond stars
      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= p.decay;
        if (p.alpha <= 0) {
          particles.splice(i, 1);
          continue;
        }
        ctx.fillStyle = `rgba(${p.color}, ${p.alpha})`;
        if (p.sparkle) {
          const s = p.radius * 1.9;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y - s);
          ctx.quadraticCurveTo(p.x, p.y, p.x + s, p.y);
          ctx.quadraticCurveTo(p.x, p.y, p.x, p.y + s);
          ctx.quadraticCurveTo(p.x, p.y, p.x - s, p.y);
          ctx.quadraticCurveTo(p.x, p.y, p.x, p.y - s);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Click ripple pulse
      for (let i = ripples.length - 1; i >= 0; i -= 1) {
        const r = ripples[i];
        r.radius += (r.maxRadius - r.radius) * 0.16;
        r.alpha -= 0.035;
        if (r.alpha <= 0) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = `rgba(224, 142, 0, ${r.alpha})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (pointerActive || trail.length > 0 || particles.length > 0 || ripples.length > 0) {
        rafId = window.requestAnimationFrame(render);
      } else {
        rafId = null;
      }
    };

    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('mousedown', handleMouseDown, { passive: true });
    document.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, []);

  return <canvas ref={canvasRef} className="cursor-canvas" aria-hidden="true" />;
}
