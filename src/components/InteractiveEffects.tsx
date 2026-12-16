import React, { useEffect, useRef, useState } from 'react';

/**
 * Ultra-lightweight 2px top scroll progress bar using direct DOM transform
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

interface RevealOnScrollProps {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
}

/**
 * Compositor-only IntersectionObserver scroll reveal (opacity + translateY).
 * Immediately visible if prefers-reduced-motion or already in viewport.
 */
export const RevealOnScroll: React.FC<RevealOnScrollProps> = ({
  children,
  className = '',
  delayMs = 0,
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
      className={`${visible ? 'reveal-visible' : 'reveal-hidden'} ${className}`}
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
  className?: string;
}

/**
 * Tactile dark surface card that casts a subtle radial color glow under the cursor.
 */
export const SpotlightCard: React.FC<SpotlightCardProps> = ({
  children,
  tone,
  accent,
  className = '',
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const resolvedTone: SpotlightTone = tone ?? accent ?? 'blue';

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--spot-x', `${e.clientX - rect.left}px`);
    el.style.setProperty('--spot-y', `${e.clientY - rect.top}px`);
  };

  return (
    <div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      style={{ '--spot-color': SPOTLIGHT_RGBA[resolvedTone] } as React.CSSProperties}
      className={`spotlight-card ${className}`}
    >
      {children}
    </div>
  );
};
