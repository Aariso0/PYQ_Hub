import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AuthModal } from './components/AuthModal';
import { MagneticButton } from './components/MagneticButton';
import { Navbar } from './components/Navbar';
import { OrbitalSun } from './components/OrbitalSun';
import { ParticleField } from './components/ParticleField';
import { PreviewModal } from './components/PreviewModal';
import { ResourceCard } from './components/ResourceCard';
import { TabStrip } from './components/TabStrip';
import { UploadModal } from './components/UploadModal';
import { resourceService, SessionExpiredError } from './services/resourceService';
import {
  DEPARTMENTS,
  DepartmentFilter,
  RESOURCE_TYPES,
  ResourceItem,
  ResourceTypeFilter,
  SEMESTERS,
  SemesterFilter,
  SortOption,
  UploadPayload,
  UserSession,
} from './types/resource';

gsap.registerPlugin(useGSAP, ScrollTrigger);

const SORT_LABELS: Record<SortOption, string> = {
  newest: 'Newest',
  top: 'Top Rated',
  downloads: 'Most Downloaded',
};

export function App() {
  const appRef = useRef<HTMLDivElement | null>(null);
  const searchWrapRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const semAnchorRef = useRef<HTMLDivElement | null>(null);
  const sortAnchorRef = useRef<HTMLDivElement | null>(null);

  const [mode, setMode] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('pyq_hub_theme');
    return saved === 'dark' ? 'dark' : 'light';
  });

  const [session, setSession] = useState<UserSession | null>(null);
  const [resources, setResources] = useState<ResourceItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [dept, setDept] = useState<DepartmentFilter>('ALL');
  const [resourceType, setResourceType] = useState<ResourceTypeFilter>('ALL');
  const [semester, setSemester] = useState<SemesterFilter>('ALL');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [query, setQuery] = useState('');

  const [searchOpen, setSearchOpen] = useState(false);
  const [heroSearchOpen, setHeroSearchOpen] = useState(false);
  const heroSearchWrapRef = useRef<HTMLDivElement | null>(null);
  const heroSearchInputRef = useRef<HTMLInputElement | null>(null);
  const [semMenuOpen, setSemMenuOpen] = useState(false);
  const [sortMenuOpen, setSortMenuOpen] = useState(false);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [previewItem, setPreviewItem] = useState<ResourceItem | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3200);
  };

  useEffect(() => {
    document.documentElement.setAttribute('data-mode', mode);
    localStorage.setItem('pyq_hub_theme', mode);
  }, [mode]);

  useEffect(() => {
    let active = true;
    const bootstrap = async () => {
      setLoading(true);
      const currentSession = await resourceService.getCurrentSession();
      if (!active) return;
      setSession(currentSession);
      const list = await resourceService.listResources(currentSession?.userId);
      if (!active) return;
      setResources(list);
      window.setTimeout(() => {
        if (active) setLoading(false);
      }, 420);
    };
    void bootstrap();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (semAnchorRef.current && !semAnchorRef.current.contains(target)) {
        setSemMenuOpen(false);
      }
      if (sortAnchorRef.current && !sortAnchorRef.current.contains(target)) {
        setSortMenuOpen(false);
      }
      if (searchWrapRef.current && !searchWrapRef.current.contains(target) && !query.trim()) {
        setSearchOpen(false);
      }
      if (
        heroSearchWrapRef.current &&
        !heroSearchWrapRef.current.contains(target) &&
        !query.trim()
      ) {
        setHeroSearchOpen(false);
      }
    };
    document.addEventListener('click', handleOutside);
    return () => document.removeEventListener('click', handleOutside);
  }, [query]);

  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      gsap.from('.gs-hero', {
        y: 24,
        opacity: 0,
        duration: 0.72,
        stagger: 0.1,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
      gsap.from('.gs-reveal', {
        y: 24,
        opacity: 0,
        duration: 0.65,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.gs-reveal',
          start: 'top 86%',
          once: true,
        },
      });
    },
    { scope: appRef }
  );

  const filteredResources = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = resources.filter((item) => {
      if (dept !== 'ALL' && item.department !== dept) return false;
      if (resourceType !== 'ALL' && item.resourceType !== resourceType) return false;
      if (semester !== 'ALL' && String(item.semester) !== semester) return false;
      if (q) {
        const hay = `${item.title} ${item.subjectCode} ${item.subjectName} ${item.department} ${item.uploaderHandle}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'top') {
        return b.upvotes - b.downvotes - (a.upvotes - a.downvotes);
      }
      if (sortBy === 'downloads') {
        return b.downloads - a.downloads;
      }
      return Date.parse(b.createdAt) - Date.parse(a.createdAt);
    });
  }, [resources, dept, resourceType, semester, sortBy, query]);

  const handleReplaySkeleton = () => {
    setLoading(true);
    window.setTimeout(() => setLoading(false), 700);
  };

  const handleSessionExpired = async () => {
    await resourceService.signOut();
    setSession(null);
    setAuthModalOpen(true);
    showToast('Session expired after 14 days of inactivity. Re-verify @sgsits.ac.in.');
  };

  const handleVote = async (item: ResourceItem, value: -1 | 1) => {
    if (!session) {
      setAuthModalOpen(true);
      return;
    }
    try {
      const updated = await resourceService.castVote(item, value, session);
      setResources((prev) =>
        prev.map((entry) => (entry.id === item.id ? { ...entry, ...updated } : entry))
      );
    } catch (err) {
      if (err instanceof SessionExpiredError) {
        await handleSessionExpired();
      } else {
        showToast(err instanceof Error ? err.message : 'Unable to save vote.');
      }
    }
  };

  const handleUpload = async (payload: UploadPayload, onProgress: (p: number) => void) => {
    if (!session) {
      setAuthModalOpen(true);
      return;
    }
    try {
      const created = await resourceService.uploadResource(payload, session, onProgress);
      setResources((prev) => [created, ...prev]);
      showToast(`Uploaded ${created.subjectCode}`);
    } catch (err) {
      if (err instanceof SessionExpiredError) {
        await handleSessionExpired();
      }
      throw err;
    }
  };

  const handleDelete = async (item: ResourceItem) => {
    try {
      await resourceService.deleteResource(item);
      setResources((prev) => prev.filter((entry) => entry.id !== item.id));
      showToast(`Deleted ${item.subjectCode}`);
    } catch (err) {
      if (err instanceof SessionExpiredError) {
        await handleSessionExpired();
      } else {
        showToast(err instanceof Error ? err.message : 'Could not delete resource.');
      }
    }
  };

  const handleDownload = async (item: ResourceItem, onProgress?: (p: number) => void) => {
    await resourceService.downloadResource(item, onProgress);
    setResources((prev) =>
      prev.map((entry) =>
        entry.id === item.id ? { ...entry, downloads: entry.downloads + 1 } : entry
      )
    );
  };

  const handleSignOut = async () => {
    await resourceService.signOut();
    setSession(null);
    showToast('Signed out');
  };

  const handleAuthSuccess = async (newSession: UserSession) => {
    setSession(newSession);
    const refreshed = await resourceService.listResources(newSession.userId);
    setResources(refreshed);
    showToast(`Verified ${newSession.handle}@sgsits.ac.in`);
  };

  return (
    <div ref={appRef}>
      <ParticleField />

      <Navbar
        mode={mode}
        onToggleMode={() => setMode((prev) => (prev === 'light' ? 'dark' : 'light'))}
        session={session}
        adapterMode={resourceService.mode}
        onOpenAuth={() => setAuthModalOpen(true)}
        onOpenUpload={() => setUploadModalOpen(true)}
        onSimulate401={() => void handleSessionExpired()}
        onSignOut={() => void handleSignOut()}
      />

      <main id="top">
        <section className="hero-section">
          <div className="hero-container">
            <div className="hero-grid">
              <div>
                <h1 className="text-display-xl gs-hero" style={{ maxWidth: '14.5em' }}>
                  PYQ_Hub keeps every paper and handwritten note within reach.
                </h1>

                <p className="hero-lead gs-hero">
                  An open academic archive for SGSITS Indore. Browse and download previous year
                  question papers, handwritten notes, lab manuals, and syllabi without an account —
                  or verify your <span style={{ color: 'var(--lbl-100)' }}>@sgsits.ac.in</span>{' '}
                  email to upload and rate.
                </p>

                <div className="hero-cta-row gs-hero">
                  <a href="#archive" className="magnetic-btn magnetic-btn-solid">
                    <span className="magnetic-btn-label">Browse Archive [ ↓ ]</span>
                  </a>
                  <MagneticButton
                    onClick={() => (session ? setUploadModalOpen(true) : setAuthModalOpen(true))}
                  >
                    Upload PYQ / Notes
                  </MagneticButton>
                  <div
                    ref={heroSearchWrapRef}
                    className={`search-wrap ${heroSearchOpen ? 'is-open' : ''}`.trim()}
                  >
                    <button
                      type="button"
                      className="search-trigger"
                      aria-label="Quick search archive"
                      onClick={() => {
                        setHeroSearchOpen(true);
                        heroSearchInputRef.current?.focus();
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
                      ref={heroSearchInputRef}
                      type="search"
                      className="search-input"
                      placeholder="CS-301, DSA, 2024..."
                      aria-label="Quick search papers and notes"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          document.getElementById('archive')?.scrollIntoView({ behavior: 'smooth' });
                        }
                      }}
                    />
                  </div>
                </div>

                <div className="hero-quick-bar gs-hero">
                  <TabStrip
                    items={['ALL', 'CSE', 'IT', 'ECE', 'EE', 'ME', 'CE'] as const}
                    value={
                      (['ALL', 'CSE', 'IT', 'ECE', 'EE', 'ME', 'CE'].includes(dept)
                        ? dept
                        : 'ALL') as 'ALL' | 'CSE' | 'IT' | 'ECE' | 'EE' | 'ME' | 'CE'
                    }
                    onChange={(selected) => {
                      setDept(selected);
                      document.getElementById('archive')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    ariaLabel="Quick department jump"
                  />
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

        <section id="archive" className="archive-section">
          <div className="archive-container">
            <div className="archive-header gs-reveal">
              <h2 className="text-display-l">
                Papers, handwritten notes, and lab manuals.
              </h2>
              <div className="archive-header-actions">
                <MagneticButton onClick={handleReplaySkeleton}>
                  Replay Skeleton Handoff
                </MagneticButton>
                <MagneticButton
                  solid
                  onClick={() => (session ? setUploadModalOpen(true) : setAuthModalOpen(true))}
                >
                  + Upload Resource
                </MagneticButton>
              </div>
            </div>

            <div className="toolbar">
              <div className="toolbar-row">
                <TabStrip
                  items={DEPARTMENTS}
                  value={dept}
                  onChange={setDept}
                  ariaLabel="Department filter"
                />

                <div className="toolbar-right">
                  <div
                    ref={searchWrapRef}
                    className={`search-wrap ${searchOpen ? 'is-open' : ''}`.trim()}
                  >
                    <button
                      type="button"
                      className="search-trigger"
                      aria-label="Open search"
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
                      placeholder="CS-301, DSA, 2024..."
                      aria-label="Search papers and notes"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                    />
                  </div>

                  <div ref={semAnchorRef} className="menu-anchor">
                    <button
                      type="button"
                      className="menu-trigger"
                      aria-expanded={semMenuOpen}
                      onClick={() => setSemMenuOpen((prev) => !prev)}
                    >
                      <span>{semester === 'ALL' ? 'SEM: ALL' : `SEM: ${semester}`}</span>
                      <span aria-hidden="true">▾</span>
                    </button>
                    <div
                      className={`origin-menu ${semMenuOpen ? 'is-open' : ''}`.trim()}
                      role="menu"
                      aria-label="Semester filter"
                    >
                      {SEMESTERS.map((s) => (
                        <button
                          key={s}
                          type="button"
                          className={`menu-item ${semester === s ? 'is-selected' : ''}`.trim()}
                          onClick={() => {
                            setSemester(s);
                            setSemMenuOpen(false);
                          }}
                        >
                          <span>{s === 'ALL' ? 'All Semesters' : `Semester ${s}`}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div ref={sortAnchorRef} className="menu-anchor">
                    <button
                      type="button"
                      className="menu-trigger"
                      aria-expanded={sortMenuOpen}
                      onClick={() => setSortMenuOpen((prev) => !prev)}
                    >
                      <span>SORT: {SORT_LABELS[sortBy]}</span>
                      <span aria-hidden="true">▾</span>
                    </button>
                    <div
                      className={`origin-menu ${sortMenuOpen ? 'is-open' : ''}`.trim()}
                      role="menu"
                      aria-label="Sort resources"
                    >
                      {(['newest', 'top', 'downloads'] as SortOption[]).map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          className={`menu-item ${sortBy === opt ? 'is-selected' : ''}`.trim()}
                          onClick={() => {
                            setSortBy(opt);
                            setSortMenuOpen(false);
                          }}
                        >
                          <span>{SORT_LABELS[opt]}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="toolbar-row">
                <TabStrip
                  items={RESOURCE_TYPES}
                  value={resourceType}
                  onChange={setResourceType}
                  ariaLabel="Resource type filter"
                />
              </div>
            </div>

            <div className="results-meta tabular-nums">
              <span>
                Showing {filteredResources.length} of {resources.length} resources
              </span>
              <span>
                {resourceService.mode === 'appwrite'
                  ? 'Appwrite Live Backend'
                  : 'Local Demo Mode · GitHub Pages Preview'}
              </span>
            </div>

            {loading ? (
              <div className="skeleton-grid" aria-hidden="true">
                <div className="skeleton-card" />
                <div className="skeleton-card" />
                <div className="skeleton-card" />
                <div className="skeleton-card" />
              </div>
            ) : filteredResources.length === 0 ? (
              <div className="empty-state">
                <h3>No matching papers or notes</h3>
                <p>
                  Try clearing your department, semester, or search filters — or upload the first
                  resource for this subject.
                </p>
                <MagneticButton
                  onClick={() => {
                    setDept('ALL');
                    setResourceType('ALL');
                    setSemester('ALL');
                    setQuery('');
                  }}
                >
                  Reset All Filters
                </MagneticButton>
              </div>
            ) : (
              <div className="cards-grid">
                {filteredResources.map((item) => (
                  <ResourceCard
                    key={item.id}
                    item={item}
                    isOwner={Boolean(session && item.uploaderId === session.userId)}
                    onVote={handleVote}
                    onDownload={handleDownload}
                    onPreview={setPreviewItem}
                    onDelete={handleDelete}
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      </main>

      <footer id="about" className="site-footer">
        <div className="footer-inner">
          <div>
            <div className="brand-mark" style={{ marginBottom: '0.4rem' }}>
              [ PYQ_Hub ]
            </div>
            <div className="footer-meta">
              Open student archive for SGSITS · Hosted on GitHub Pages &amp; Appwrite · Apache 2.0
            </div>
          </div>
          <div className="text-label">
            {session ? `Signed in · ${session.email}` : 'Guest Mode · Public Download Open'}
          </div>
        </div>
      </footer>

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={(s) => void handleAuthSuccess(s)}
      />

      <UploadModal
        open={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
        onSubmit={handleUpload}
      />

      <PreviewModal
        item={previewItem}
        onClose={() => setPreviewItem(null)}
        onDownload={(item) => handleDownload(item)}
      />

      {toast && (
        <div className="toast-region" role="status" aria-live="polite">
          <div className="toast-pill">{toast}</div>
        </div>
      )}
    </div>
  );
}

export default App;
