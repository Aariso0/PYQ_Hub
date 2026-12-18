import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useEffect, useRef, useState } from 'react';
import { MagneticButton } from '../components/MagneticButton';
import { OrbitalSun } from '../components/OrbitalSun';

interface HomePageProps {
  mode: 'light' | 'dark';
  hasSession: boolean;
  query: string;
  onQueryChange: (value: string) => void;
  onNavigateArchive: () => void;
  onOpenUploadOrAuth: () => void;
}

export function HomePage({
  mode,
  hasSession,
  query,
  onQueryChange,
  onNavigateArchive,
  onOpenUploadOrAuth,
}: HomePageProps) {
  const pageRef = useRef<HTMLElement | null>(null);
  const searchWrapRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);

  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      gsap.from('.gs-hero', {
        y: 22,
        opacity: 0,
        duration: 0.7,
        stagger: 0.09,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    },
    { scope: pageRef }
  );

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node) && !query.trim()) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('click', handleOutside);
    return () => document.removeEventListener('click', handleOutside);
  }, [query]);

  return (
    <section ref={pageRef} className="hero-section">
      <div className="hero-container">
        <div className="hero-grid">
          <div>
            <h1 className="text-display-xl gs-hero" style={{ maxWidth: '14.5em' }}>
              PYQ_Hub keeps every paper and handwritten note within reach.
            </h1>

            <p className="hero-lead gs-hero">
              An open academic archive for SGSITS Indore. Browse and download previous year
              question papers, handwritten notes, lab manuals, and syllabi without an account — or
              verify your <span style={{ color: 'var(--lbl-100)' }}>@sgsits.ac.in</span> email to
              upload and rate.
            </p>

            <div className="hero-cta-row gs-hero">
              <MagneticButton solid onClick={onNavigateArchive}>
                Browse Archive [ → ]
              </MagneticButton>
              <MagneticButton onClick={onOpenUploadOrAuth}>
                {hasSession ? 'Upload PYQ / Notes' : 'Upload PYQ / Notes'}
              </MagneticButton>
              <div
                ref={searchWrapRef}
                className={`search-wrap ${searchOpen ? 'is-open' : ''}`.trim()}
              >
                <button
                  type="button"
                  className="search-trigger"
                  aria-label="Search archive"
                  onClick={() => {
                    setSearchOpen(true);
                    searchInputRef.current?.focus();
                  }}
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                  >
                    <circle cx="11" cy="11" r="7" />
                    <path d="m20 20-3.5-3.5" />
                  </svg>
                  <span>Search</span>
                </button>
                <input
                  ref={searchInputRef}
                  type="search"
                  className="search-input"
                  placeholder="Press Enter to search..."
                  aria-label="Search papers and redirect to archive"
                  value={query}
                  onChange={(e) => onQueryChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      onNavigateArchive();
                    }
                  }}
                />
              </div>
            </div>
          </div>

          <OrbitalSun mode={mode} />
        </div>

        <dl className="hero-stats gs-hero">
          <div className="stat-item">
            <dt className="text-label">Public Access</dt>
            <dd>Zero sign-up required to search, preview, and download PDFs</dd>
          </div>
          <div className="stat-item">
            <dt className="text-label">Verified Uploads</dt>
            <dd>Restricted to @sgsits.ac.in via 6-digit Email OTP</dd>
          </div>
          <div className="stat-item">
            <dt className="text-label">Device Trust</dt>
            <dd>Sessions persist and reset after 14 days of inactivity</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
