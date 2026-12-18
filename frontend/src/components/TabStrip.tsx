import { useEffect, useLayoutEffect, useRef } from 'react';

interface TabStripProps<T extends string> {
  items: readonly T[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
}

export function TabStrip<T extends string>({
  items,
  value,
  onChange,
  ariaLabel,
}: TabStripProps<T>) {
  const stripRef = useRef<HTMLDivElement | null>(null);
  const pillRef = useRef<HTMLDivElement | null>(null);

  const syncPill = () => {
    const strip = stripRef.current;
    const pill = pillRef.current;
    if (!strip || !pill) return;
    const active = strip.querySelector<HTMLButtonElement>('.tab-btn.is-active');
    if (!active) return;
    const x = active.offsetLeft;
    const w = active.offsetWidth;
    pill.style.width = `${w}px`;
    pill.style.transform = `translateX(${x}px)`;
  };

  useLayoutEffect(() => {
    syncPill();
  }, [value, items]);

  useEffect(() => {
    window.addEventListener('resize', syncPill);
    return () => window.removeEventListener('resize', syncPill);
  }, [value]);

  return (
    <div ref={stripRef} className="tab-strip" role="tablist" aria-label={ariaLabel}>
      <div ref={pillRef} className="tab-pill" aria-hidden="true" />
      {items.map((item) => {
        const active = item === value;
        return (
          <button
            key={item}
            type="button"
            role="tab"
            aria-selected={active}
            className={`tab-btn ${active ? 'is-active' : ''}`.trim()}
            onClick={() => onChange(item)}
          >
            {item}
          </button>
        );
      })}
    </div>
  );
}
