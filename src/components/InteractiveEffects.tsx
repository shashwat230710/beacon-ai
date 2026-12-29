import React, { useEffect, useRef, useState } from 'react';
import { ArrowUp } from 'lucide-react';

/**
 * Ultra-lightweight 2.5px top scroll progress bar using direct DOM transform
 * via requestAnimationFrame (zero React re-renders during scroll).
 */
export const ScrollProgressBar: React.FC = () => {
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let rafId = 0;

    const update = () => {
      rafId = 0;
      const el = barRef.current;
      if (!el) return;
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const docHeight =
        document.documentElement.scrollHeight - document.documentElement.clientHeight;
      const progress = docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0;
      el.style.transform = `scaleX(${progress})`;
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[2.5px] bg-transparent"
    >
      <div
        ref={barRef}
        style={{ transform: 'scaleX(0)', transformOrigin: '0% 50%' }}
        className="h-full w-full bg-gradient-to-r from-sky-400 via-violet-500 to-emerald-400"
      />
    </div>
  );
};

export type RevealDirection = 'up' | 'left' | 'right' | 'scale';

interface RevealOnScrollProps {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
  direction?: RevealDirection;
}

const HIDDEN_CLASS_BY_DIR: Record<RevealDirection, string> = {
  up: 'reveal-hidden-up',
  left: 'reveal-hidden-left',
  right: 'reveal-hidden-right',
  scale: 'reveal-hidden-scale',
};

/**
 * Compositor-only IntersectionObserver directional scroll reveal.
 * Immediately visible if prefers-reduced-motion or already in viewport.
 */
export const RevealOnScroll: React.FC<RevealOnScrollProps> = ({
  children,
  className = '',
  delayMs = 0,
  direction = 'up',
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    if (
      typeof window === 'undefined' ||
      typeof IntersectionObserver === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setVisible(true);
      return;
    }

    const rect = node.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.96) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={delayMs > 0 && visible ? { transitionDelay: `${delayMs}ms` } : undefined}
      className={`${visible ? 'reveal-visible' : HIDDEN_CLASS_BY_DIR[direction]} ${className}`}
    >
      {children}
    </div>
  );
};

export type SpotlightTone = 'blue' | 'violet' | 'amber' | 'emerald' | 'rose';

const SPOTLIGHT_RGBA: Record<SpotlightTone, string> = {
  blue: 'rgba(56, 189, 248, 0.18)',
  violet: 'rgba(167, 139, 250, 0.20)',
  amber: 'rgba(251, 191, 36, 0.18)',
  emerald: 'rgba(52, 211, 153, 0.18)',
  rose: 'rgba(251, 113, 133, 0.18)',
};

interface SpotlightCardProps {
  children: React.ReactNode;
  tone?: SpotlightTone;
  accent?: SpotlightTone;
  tilt?: boolean;
  className?: string;
}

/**
 * Tactile dark surface card casting a radial cursor spotlight and optional gentle 3D pointer tilt.
 */
export const SpotlightCard: React.FC<SpotlightCardProps> = ({
  children,
  tone,
  accent,
  tilt = false,
  className = '',
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const resolvedTone: SpotlightTone = tone ?? accent ?? 'blue';

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    el.style.setProperty('--spot-x', `${x}px`);
    el.style.setProperty('--spot-y', `${y}px`);

    if (tilt && e.pointerType === 'mouse') {
      const rx = ((y / rect.height) - 0.5) * -4.5;
      const ry = ((x / rect.width) - 0.5) * 4.5;
      el.style.setProperty('--tilt-x', `${rx.toFixed(2)}deg`);
      el.style.setProperty('--tilt-y', `${ry.toFixed(2)}deg`);
      el.style.setProperty('--tilt-lift', '-3px');
    }
  };

  const handlePointerLeave = () => {
    const el = cardRef.current;
    if (!el || !tilt) return;
    el.style.setProperty('--tilt-x', '0deg');
    el.style.setProperty('--tilt-y', '0deg');
    el.style.setProperty('--tilt-lift', '0px');
  };

  return (
    <div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{ '--spot-color': SPOTLIGHT_RGBA[resolvedTone] } as React.CSSProperties}
      className={`spotlight-card ${tilt ? 'tilt-card' : ''} ${className}`}
    >
      {children}
    </div>
  );
};

/**
 * Subtle compositor-only scroll parallax layer for hero backdrop visuals.
 */
export const HeroParallaxLayer: React.FC<{
  children: React.ReactNode;
  speed?: number;
  className?: string;
}> = ({ children, speed = 0.14, className = '' }) => {
  const layerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    let rafId = 0;
    const update = () => {
      rafId = 0;
      const el = layerRef.current;
      if (!el) return;
      const y = Math.min(480, Math.max(0, window.scrollY));
      el.style.transform = `translate3d(0, ${(y * speed).toFixed(1)}px, 0)`;
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
    };
  }, [speed]);

  return (
    <div ref={layerRef} className={`will-change-transform ${className}`}>
      {children}
    </div>
  );
};

/**
 * Responsive floating back-to-top button that appears cleanly after scrolling past the hero.
 */
export const ScrollToTopButton: React.FC = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 460);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Scroll back to top"
      className={`scroll-top-btn btn-tactile fixed right-5 bottom-5 z-40 inline-flex h-11 w-11 items-center justify-center rounded-full border border-slate-700/90 bg-slate-900/90 text-slate-200 shadow-lg backdrop-blur-md hover:border-sky-400/60 hover:text-white ${
        visible ? 'pointer-events-auto translate-y-0 opacity-100' : 'pointer-events-none translate-y-4 opacity-0'
      }`}
    >
      <ArrowUp className="h-4.5 w-4.5" />
    </button>
  );
};
