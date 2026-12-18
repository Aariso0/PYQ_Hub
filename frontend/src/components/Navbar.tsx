import { useEffect, useRef, useState } from 'react';
import { DEPARTMENTS, DepartmentFilter, UserSession } from '../types/resource';
import { MagneticButton } from './MagneticButton';
import { ThemeToggle } from './ThemeToggle';

export type ActiveRoute =
  | { page: 'home' }
  | { page: 'archive'; dept: DepartmentFilter }
  | { page: 'about' };

interface NavbarProps {
  mode: 'light' | 'dark';
  onToggleMode: () => void;
  route: ActiveRoute;
  onNavigateHome: () => void;
  onNavigateArchive: (dept: DepartmentFilter) => void;
  onNavigateAbout: () => void;
  session: UserSession | null;
  adapterMode: 'appwrite' | 'demo';
  onOpenAuth: () => void;
  onOpenUpload: () => void;
  onSimulate401: () => void;
  onSignOut: () => void;
}

export function Navbar({
  mode,
  onToggleMode,
  route,
  onNavigateHome,
  onNavigateArchive,
  onNavigateAbout,
  session,
  adapterMode,
  onOpenAuth,
  onOpenUpload,
  onSimulate401,
  onSignOut,
}: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const anchorRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (anchorRef.current && !anchorRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('click', handleOutside);
    return () => document.removeEventListener('click', handleOutside);
  }, []);

  return (
    <header className="site-nav">
      <div className="nav-inner">
        <button type="button" className="brand-mark" onClick={onNavigateHome} aria-label="PYQ_Hub home">
          [ PYQ_Hub ]
        </button>

        <nav className="nav-links" aria-label="Primary navigation">
          <button
            type="button"
            className={`nav-link ${route.page === 'archive' ? 'is-current' : ''}`.trim()}
            onClick={() => onNavigateArchive('ALL')}
          >
            Archive
          </button>
          <button
            type="button"
            className="nav-link"
            onClick={() => (session ? onOpenUpload() : onOpenAuth())}
          >
            Upload
          </button>
          <button
            type="button"
            className={`nav-link ${route.page === 'about' ? 'is-current' : ''}`.trim()}
            onClick={onNavigateAbout}
          >
            About
          </button>
        </nav>

        <div className="nav-actions">
          <ThemeToggle mode={mode} onToggle={onToggleMode} />

          <div ref={anchorRef} className="menu-anchor">
            <MagneticButton
              onClick={() => {
                if (!session) {
                  onOpenAuth();
                } else {
                  setMenuOpen((prev) => !prev);
                }
              }}
              aria-expanded={session ? menuOpen : undefined}
            >
              {session ? `${session.handle}@` : 'Sign in (@sgsits)'}
            </MagneticButton>

            {session && (
              <div
                className={`origin-menu ${menuOpen ? 'is-open' : ''}`.trim()}
                role="menu"
                aria-label="Account menu"
              >
                <div
                  style={{
                    padding: '0.5rem 0.75rem',
                    borderBottom: '1px solid var(--line-8)',
                    marginBottom: '0.25rem',
                  }}
                >
                  <div className="text-label" style={{ fontSize: '0.65rem' }}>
                    {session.verified ? 'Verified Session' : 'Pending Verification'}
                  </div>
                  <div
                    style={{
                      fontSize: '0.82rem',
                      color: 'var(--fg-80)',
                      marginTop: '0.15rem',
                      wordBreak: 'break-all',
                    }}
                  >
                    {session.email}
                  </div>
                </div>
                <button
                  type="button"
                  className="menu-item"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenUpload();
                  }}
                >
                  Upload Resource
                </button>
                {adapterMode === 'demo' && (
                  <button
                    type="button"
                    className="menu-item"
                    onClick={() => {
                      setMenuOpen(false);
                      onSimulate401();
                    }}
                  >
                    Simulate 14d Reset (401)
                  </button>
                )}
                <button
                  type="button"
                  className="menu-item"
                  style={{ color: 'var(--diff-del)' }}
                  onClick={() => {
                    setMenuOpen(false);
                    onSignOut();
                  }}
                >
                  Sign Out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {route.page !== 'home' && (
        <div className="branch-bar" role="navigation" aria-label="Branch archive pages">
          <div className="branch-bar-inner">
            {DEPARTMENTS.map((d) => {
              const active = route.page === 'archive' && route.dept === d;
              return (
                <button
                  key={d}
                  type="button"
                  className={`branch-link ${active ? 'is-active' : ''}`.trim()}
                  onClick={() => onNavigateArchive(d)}
                >
                  {d}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}
