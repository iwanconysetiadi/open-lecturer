import { useEffect, useState, type Dispatch, type SetStateAction, type FocusEvent } from 'react';

/** Adds progressive section reveals while honoring reduced motion. */
export function useExperience(sectionIds: readonly string[]): string {
  const [activeSection, setActiveSection] = useState('');
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((entry) => entry.isIntersecting);
        if (visible) setActiveSection(visible.target.id);
      },
      { rootMargin: '-12% 0px -58% 0px', threshold: 0 }
    );
    sectionIds.forEach((id) => {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    });
    return () => observer.disconnect();
  }, [sectionIds]);
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (query.matches || !('IntersectionObserver' in window)) return;
    const root = document.documentElement;
    const sections = document.querySelectorAll<HTMLElement>('[data-reveal]');
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px 30px 0px' }
    );
    root.classList.add('has-reveals');
    sections.forEach((section) => observer.observe(section));
    const onPreferenceChange = (): void => {
      if (query.matches) root.classList.remove('has-reveals');
    };
    query.addEventListener('change', onPreferenceChange);
    return () => {
      observer.disconnect();
      query.removeEventListener('change', onPreferenceChange);
      root.classList.remove('has-reveals');
    };
  }, []);
  return activeSection;
}

type AutoCycle = {
  selected: number;
  setSelected: Dispatch<SetStateAction<number>>;
  paused: boolean;
  events: {
    onMouseEnter: () => void;
    onMouseLeave: () => void;
    onFocusCapture: () => void;
    onBlurCapture: (event: FocusEvent<HTMLElement>) => void;
  };
};

/** Rotate showcase content while respecting interaction and reduced motion. */
export function useAutoCycle(
  count: number,
  delay: number,
  pauseOnInteraction = true,
  manuallyPaused = false
): AutoCycle {
  const [selected, setSelected] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const paused = (pauseOnInteraction && (hovered || focused)) || reduced || manuallyPaused;
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = (): void => setReduced(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  useEffect(() => {
    if (paused || count < 2) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setSelected((index) => (index + 1) % count);
    }, delay);
    return () => window.clearInterval(timer);
  }, [count, delay, paused]);
  return {
    selected,
    setSelected,
    paused,
    events: {
      onMouseEnter: () => setHovered(true),
      onMouseLeave: () => setHovered(false),
      onFocusCapture: () => setFocused(true),
      onBlurCapture: (event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      },
    },
  };
}
