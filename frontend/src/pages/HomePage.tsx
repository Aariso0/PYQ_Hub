import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useRef } from 'react';
import { MagneticButton } from '../components/MagneticButton';
import { OrbitalSun } from '../components/OrbitalSun';

interface HomePageProps {
  mode: 'light' | 'dark';
  onNavigateArchive: () => void;
  onOpenUploadOrAuth: () => void;
}

export function HomePage({
  mode,
  onNavigateArchive,
  onOpenUploadOrAuth,
}: HomePageProps) {
  const pageRef = useRef<HTMLElement | null>(null);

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
              <MagneticButton onClick={onOpenUploadOrAuth}>Upload PYQ / Notes</MagneticButton>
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
