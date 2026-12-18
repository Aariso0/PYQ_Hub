import { useRef, useState } from 'react';

interface ThemeToggleProps {
  mode: 'light' | 'dark';
  onToggle: () => void;
}

export function ThemeToggle({ mode, onToggle }: ThemeToggleProps) {
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const [squashing, setSquashing] = useState(false);

  const handleClick = () => {
    const btn = btnRef.current;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!reducedMotion) {
      setSquashing(true);
      window.setTimeout(() => setSquashing(false), 180);
    }

    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { finished: Promise<void> };
    };

    if (!doc.startViewTransition || reducedMotion || !btn) {
      onToggle();
      return;
    }

    const rect = btn.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const r = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const root = document.documentElement;
    root.style.setProperty('--reveal-x', `${x}px`);
    root.style.setProperty('--reveal-y', `${y}px`);
    root.style.setProperty('--reveal-r', `${r}px`);
    root.classList.add('mode-switching');

    const transition = doc.startViewTransition(() => {
      onToggle();
    });
    transition.finished.finally(() => {
      root.classList.remove('mode-switching');
    });
  };

  return (
    <button
      ref={btnRef}
      type="button"
      role="switch"
      aria-checked={mode === 'dark'}
      aria-label="Toggle dark mode"
      className={`theme-toggle ${squashing ? 'is-squashing' : ''}`.trim()}
      onClick={handleClick}
    >
      <span className="theme-toggle-knob" aria-hidden="true">
        <svg
          className="icon-sun"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        >
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" />
        </svg>
        <svg className="icon-moon" viewBox="0 0 24 24" fill="currentColor">
          <path d="M20.5 14.6A8.5 8.5 0 0 1 9.4 3.5a8.5 8.5 0 1 0 11.1 11.1Z" />
        </svg>
      </span>
    </button>
  );
}
