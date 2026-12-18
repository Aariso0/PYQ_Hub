import { ButtonHTMLAttributes, ReactNode, useRef } from 'react';

interface MagneticButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  solid?: boolean;
  children: ReactNode;
}

export function MagneticButton({
  solid = false,
  className = '',
  children,
  onPointerMove,
  onPointerLeave,
  ...rest
}: MagneticButtonProps) {
  const btnRef = useRef<HTMLButtonElement | null>(null);

  const handleMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const el = btnRef.current;
    if (el && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const rect = el.getBoundingClientRect();
      const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.22;
      const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.22;
      el.style.setProperty('--mag-x', `${dx.toFixed(2)}px`);
      el.style.setProperty('--mag-y', `${dy.toFixed(2)}px`);
    }
    onPointerMove?.(e);
  };

  const handleLeave = (e: React.PointerEvent<HTMLButtonElement>) => {
    const el = btnRef.current;
    if (el) {
      el.style.setProperty('--mag-x', '0px');
      el.style.setProperty('--mag-y', '0px');
    }
    onPointerLeave?.(e);
  };

  return (
    <button
      ref={btnRef}
      type={rest.type ?? 'button'}
      className={`magnetic-btn ${solid ? 'magnetic-btn-solid' : ''} ${className}`.trim()}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      {...rest}
    >
      <span className="magnetic-btn-label">{children}</span>
    </button>
  );
}
