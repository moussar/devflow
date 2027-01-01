import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import type { Language } from '../lib/i18n';

interface SectionWaypoint {
  id: string;
  label: string;
  ratio: number; // 0..1 position along document scroll height
  top: number;
}

interface ScrollScrubberProps {
  lang: Language;
  /** Pass any key that changes when active view/pillar changes so waypoints re-scan immediately */
  routeKey: string;
}

export function ScrollScrubber({ lang, routeKey }: ScrollScrubberProps) {
  const [scrollRatio, setScrollRatio] = useState(0);
  const [thumbHeightRatio, setThumbHeightRatio] = useState(0.25);
  const [scrollable, setScrollable] = useState(false);
  const [isScrolling, setIsScrolling] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [waypoints, setWaypoints] = useState<SectionWaypoint[]>([]);
  const [hoveredWaypoint, setHoveredWaypoint] = useState<string | null>(null);

  const trackRef = useRef<HTMLDivElement>(null);
  const scrollTimerRef = useRef<number | null>(null);

  const measureScroll = useCallback(() => {
    const doc = document.documentElement;
    const scrollHeight = doc.scrollHeight;
    const clientHeight = window.innerHeight;
    const maxScroll = Math.max(0, scrollHeight - clientHeight);

    if (maxScroll <= 40) {
      setScrollable(false);
      setScrollRatio(0);
      return;
    }

    setScrollable(true);
    const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    setScrollRatio(ratio);
    setThumbHeightRatio(Math.min(0.65, Math.max(0.14, clientHeight / scrollHeight)));
  }, []);

  const scanWaypoints = useCallback(() => {
    const main = document.querySelector('main');
    if (!main) {
      setWaypoints([]);
      return;
    }

    const doc = document.documentElement;
    const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
    if (maxScroll <= 40) {
      setWaypoints([]);
      return;
    }

    const headings = Array.from(main.querySelectorAll('section h2, section h3')) as HTMLElement[];
    const found: SectionWaypoint[] = [];
    const seenLabels = new Set<string>();

    headings.forEach((el, idx) => {
      const label = (el.textContent || '').trim();
      if (!label || label.length > 52 || seenLabels.has(label)) return;
      const rect = el.getBoundingClientRect();
      if (rect.height === 0 && rect.width === 0) return;
      const absoluteTop = Math.max(0, rect.top + window.scrollY - 84);
      const ratio = Math.min(0.98, Math.max(0.02, absoluteTop / maxScroll));

      // Keep markers spaced nicely apart so dots never collide
      if (found.some((item) => Math.abs(item.ratio - ratio) < 0.08)) return;
      seenLabels.add(label);
      found.push({
        id: `wp-${idx}-${label.slice(0, 12)}`,
        label,
        ratio,
        top: absoluteTop,
      });
    });

    setWaypoints(found.slice(0, 7));
  }, []);

  useEffect(() => {
    const onScroll = () => {
      measureScroll();
      setIsScrolling(true);
      if (scrollTimerRef.current) window.clearTimeout(scrollTimerRef.current);
      scrollTimerRef.current = window.setTimeout(() => setIsScrolling(false), 1100);
    };

    const onResize = () => {
      measureScroll();
      scanWaypoints();
    };

    measureScroll();
    const scanTimer = window.setTimeout(() => {
      measureScroll();
      scanWaypoints();
    }, 180);

    const observer = new MutationObserver(() => {
      measureScroll();
      scanWaypoints();
    });

    const main = document.querySelector('main');
    if (main) {
      observer.observe(main, { childList: true, subtree: true });
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      window.clearTimeout(scanTimer);
      if (scrollTimerRef.current) window.clearTimeout(scrollTimerRef.current);
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    };
  }, [measureScroll, scanWaypoints, routeKey]);

  const scrollToClientY = useCallback((clientY: number, behavior: ScrollBehavior = 'auto') => {
    const track = trackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    const clampedRatio = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    window.scrollTo({ top: clampedRatio * maxScroll, behavior });
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    scrollToClientY(e.clientY, 'auto');
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    scrollToClientY(e.clientY, 'auto');
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    e.currentTarget.releasePointerCapture(e.pointerId);
    setIsDragging(false);
  };

  if (!scrollable) return null;

  const active = isHovered || isDragging || isScrolling;
  const pct = Math.round(scrollRatio * 100);
  const topLabel = lang === 'fr' ? 'Haut de page' : 'Back to top';
  const bottomLabel = lang === 'fr' ? 'Bas de page' : 'Jump to bottom';

  // Thumb geometry along the track
  const thumbPercent = thumbHeightRatio * 100;
  const thumbTopPercent = scrollRatio * (100 - thumbPercent);

  return (
    <>
      {/* 1. Precision 2px Top Scroll Progress Beam */}
      <div
        aria-hidden="true"
        className="fixed top-14 left-0 right-0 z-30 h-[2px] pointer-events-none"
      >
        <div
          className="h-full bg-blue-600/80 dark:bg-blue-400/85 origin-left transition-opacity duration-300"
          style={{
            transform: `scaleX(${scrollRatio})`,
            opacity: scrollRatio > 0.01 ? 1 : 0,
          }}
        />
      </div>

      {/* 2. Tactile Floating Right-Edge Precision Scrubber (Desktop md+) */}
      <aside
        aria-label={lang === 'fr' ? 'Navigateur de défilement' : 'Scroll navigator'}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => {
          setIsHovered(false);
          setHoveredWaypoint(null);
        }}
        className={`hidden md:flex fixed right-2.5 top-1/2 -translate-y-1/2 z-30 flex-col items-center gap-2 select-none transition-opacity duration-200 ${
          active ? 'opacity-100' : 'opacity-35 hover:opacity-100'
        }`}
      >
        {/* Quick Jump to Top */}
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          title={topLabel}
          aria-label={topLabel}
          className={`w-6 h-6 rounded-full flex items-center justify-center border transition-all duration-150 ${
            scrollRatio > 0.04
              ? 'border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 text-slate-600 dark:text-slate-300 hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 shadow-xs'
              : 'border-transparent text-slate-300 dark:text-slate-700 pointer-events-none opacity-40'
          }`}
        >
          <ArrowUp className="w-3 h-3" />
        </button>

        {/* Interactive Scrubber Rail with Section Waypoints */}
        <div
          ref={trackRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="relative w-6 h-48 flex items-center justify-center cursor-ns-resize touch-none"
        >
          {/* Central Architectural Hairline */}
          <div className="w-[2px] h-full rounded-full bg-slate-200 dark:bg-slate-800 relative">
            {/* Filled Progress Trail */}
            <div
              className="absolute top-0 left-0 right-0 rounded-full bg-blue-600/35 dark:bg-blue-400/35"
              style={{ height: `${thumbTopPercent + thumbPercent / 2}%` }}
            />
          </div>

          {/* Subtle Quarter Tick Marks (visible when hovered/dragging) */}
          {(isHovered || isDragging) &&
            [0, 25, 50, 75, 100].map((tick) => (
              <span
                key={tick}
                aria-hidden="true"
                style={{ top: `${tick}%` }}
                className="absolute right-0.5 w-1.5 h-px bg-slate-300 dark:bg-slate-700 pointer-events-none"
              />
            ))}

          {/* Auto-Detected Section Waypoint Dots */}
          {waypoints.map((wp) => {
            const isNear = Math.abs(scrollRatio - wp.ratio) < 0.08;
            const showTip = hoveredWaypoint === wp.id || (isHovered && isNear);
            return (
              <div
                key={wp.id}
                style={{ top: `${wp.ratio * 100}%` }}
                className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 z-10"
              >
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onMouseEnter={() => setHoveredWaypoint(wp.id)}
                  onMouseLeave={() => setHoveredWaypoint(null)}
                  onClick={(e) => {
                    e.stopPropagation();
                    window.scrollTo({ top: wp.top, behavior: 'smooth' });
                  }}
                  aria-label={wp.label}
                  className={`block rounded-full transition-all duration-150 ${
                    isNear || hoveredWaypoint === wp.id
                      ? 'w-2 h-2 bg-blue-600 dark:bg-blue-400 ring-2 ring-white dark:ring-slate-900'
                      : 'w-1.5 h-1.5 bg-slate-400/80 dark:bg-slate-600 hover:bg-blue-500'
                  }`}
                />
                {showTip && (
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 px-2 py-1 rounded-md bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-[11px] font-medium whitespace-nowrap shadow-md pointer-events-none">
                    {wp.label}
                  </div>
                )}
              </div>
            );
          })}

          {/* Sleek Draggable Cobalt Thumb */}
          <div
            style={{
              top: `${thumbTopPercent}%`,
              height: `${thumbPercent}%`,
            }}
            className={`absolute left-1/2 -translate-x-1/2 rounded-full transition-[width,background-color] duration-150 pointer-events-none ${
              isDragging
                ? 'w-2 bg-blue-600 dark:bg-blue-400'
                : isHovered
                ? 'w-1.5 bg-blue-600/90 dark:bg-blue-400/90'
                : 'w-1 bg-slate-400 dark:bg-slate-500'
            }`}
          />

          {/* Live Tabular Percentage Readout while Hovering / Dragging */}
          {(isHovered || isDragging) && (
            <div
              style={{ top: `${thumbTopPercent + thumbPercent / 2}%` }}
              className="absolute right-7 -translate-y-1/2 px-1.5 py-0.5 rounded bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 font-mono text-[10px] tabular-nums font-semibold text-slate-700 dark:text-slate-200 shadow-xs pointer-events-none"
            >
              {pct}%
            </div>
          )}
        </div>

        {/* Quick Jump to Bottom */}
        <button
          type="button"
          onClick={() =>
            window.scrollTo({
              top: document.documentElement.scrollHeight,
              behavior: 'smooth',
            })
          }
          title={bottomLabel}
          aria-label={bottomLabel}
          className={`w-6 h-6 rounded-full flex items-center justify-center border transition-all duration-150 ${
            scrollRatio < 0.96
              ? 'border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 text-slate-600 dark:text-slate-300 hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 shadow-xs'
              : 'border-transparent text-slate-300 dark:text-slate-700 pointer-events-none opacity-40'
          }`}
        >
          <ArrowDown className="w-3 h-3" />
        </button>
      </aside>
    </>
  );
}
