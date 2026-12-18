import { MagneticButton } from '../components/MagneticButton';

interface AboutPageProps {
  onNavigateArchive: () => void;
}

export function AboutPage({ onNavigateArchive }: AboutPageProps) {
  return (
    <section className="about-section">
      <div className="archive-container">
        <div className="text-label" style={{ marginBottom: '0.6rem' }}>
          [ ABOUT PYQ_HUB ]
        </div>
        <h1 className="text-display-l" style={{ maxWidth: '18ch' }}>
          Open academic archive built for SGSITS Indore.
        </h1>
        <p className="hero-lead" style={{ marginTop: '1.25rem' }}>
          PYQ_Hub collects previous year question papers, handwritten senior notes, lab manuals, and
          syllabi in a single fast, zero-friction repository. Anyone can browse, preview, and
          download files publicly; students with an{' '}
          <span style={{ color: 'var(--lbl-100)' }}>@sgsits.ac.in</span> email can verify via OTP to
          upload and rate resources.
        </p>

        <div className="hero-cta-row" style={{ marginTop: '2rem' }}>
          <a
            href="https://github.com/Aariso0/PYQ_Hub"
            target="_blank"
            rel="noopener noreferrer"
            className="magnetic-btn magnetic-btn-solid"
          >
            <span className="magnetic-btn-label">View on GitHub [ ↗ ]</span>
          </a>
          <MagneticButton onClick={onNavigateArchive}>Browse Archive</MagneticButton>
        </div>

        <dl className="hero-stats" style={{ marginTop: '3.25rem' }}>
          <div className="stat-item">
            <dt className="text-label">Source Repository</dt>
            <dd>github.com/Aariso0/PYQ_Hub · Apache 2.0 License</dd>
          </div>
          <div className="stat-item">
            <dt className="text-label">Frontend Stack</dt>
            <dd>Vite, React, TypeScript, GSAP, Mystimer Motion System</dd>
          </div>
          <div className="stat-item">
            <dt className="text-label">Backend &amp; Hosting</dt>
            <dd>GitHub Pages static SPA + Appwrite Auth, Databases &amp; Storage</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
