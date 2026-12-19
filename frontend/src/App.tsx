import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useEffect, useRef, useState } from 'react';
import { AuthModal } from './components/AuthModal';
import { ActiveRoute, Navbar } from './components/Navbar';
import { ParticleField } from './components/ParticleField';

import { UploadModal } from './components/UploadModal';
import { AboutPage } from './pages/AboutPage';
import { ArchivePage } from './pages/ArchivePage';
import { HomePage } from './pages/HomePage';
import { resourceService, SessionExpiredError } from './services/resourceService';
import {
  DEPARTMENTS,
  DepartmentFilter,
  ResourceItem,
  ResourceUpdatePayload,
  UploadPayload,
  UserSession,
} from './types/resource';

gsap.registerPlugin(useGSAP);

function parseHashRoute(): ActiveRoute {
  const raw = window.location.hash.replace(/^#/, '');
  if (raw === '/about') {
    return { page: 'about' };
  }
  if (raw.startsWith('/archive/')) {
    const candidate = raw.slice('/archive/'.length).toUpperCase() as DepartmentFilter;
    if (DEPARTMENTS.includes(candidate)) {
      return { page: 'archive', dept: candidate };
    }
    return { page: 'archive', dept: 'ALL' };
  }
  return { page: 'home' };
}

export function App() {
  const pageStageRef = useRef<HTMLElement | null>(null);

  const [mode, setMode] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('pyq_hub_theme');
    return saved === 'dark' ? 'dark' : 'light';
  });

  const [route, setRoute] = useState<ActiveRoute>(() => parseHashRoute());
  const [session, setSession] = useState<UserSession | null>(null);
  const [resources, setResources] = useState<ResourceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [editingResource, setEditingResource] = useState<ResourceItem | null>(null);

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
    const onHashChange = () => {
      setRoute(parseHashRoute());
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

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
      }, 360);
    };
    void bootstrap();
    return () => {
      active = false;
    };
  }, []);

  const routeKey = route.page === 'archive' ? `archive-${route.dept}` : route.page;

  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      if (!pageStageRef.current) return;
      gsap.fromTo(
        pageStageRef.current,
        { x: 52, opacity: 0 },
        { x: 0, opacity: 1, duration: 0.46, ease: 'back.out(1.6)', clearProps: 'transform,opacity' }
      );
    },
    { dependencies: [routeKey] }
  );

  const navigateHome = () => {
    window.location.hash = '/';
  };

  const navigateArchive = (dept: DepartmentFilter) => {
    window.location.hash = `/archive/${dept}`;
  };

  const navigateAbout = () => {
    window.location.hash = '/about';
  };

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

  const openUploadModal = () => {
    setEditingResource(null);
    setUploadModalOpen(true);
  };

  const openEditModal = (item: ResourceItem) => {
    setEditingResource(item);
    setUploadModalOpen(true);
  };

  const closeResourceModal = () => {
    setUploadModalOpen(false);
    setEditingResource(null);
  };

  const handleUpdate = async (
    item: ResourceItem,
    payload: ResourceUpdatePayload,
    onProgress: (p: number) => void
  ) => {
    if (!session) {
      setAuthModalOpen(true);
      return;
    }
    try {
      const updated = await resourceService.updateResource(item, payload, session, onProgress);
      setResources((prev) => prev.map((entry) => (entry.id === item.id ? updated : entry)));
      showToast(`Updated ${updated.subjectCode}`);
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
  };

  const handlePreview = (item: ResourceItem) => {
    const url = resourceService.getPreviewUrl(item);
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer');
      return;
    }
    if (item.demoContent) {
      const blob = new Blob([item.demoContent], { type: item.mimeType || 'text/markdown' });
      const blobUrl = URL.createObjectURL(blob);
      window.open(blobUrl, '_blank', 'noopener,noreferrer');
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 30000);
    }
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

  const gridMode =
    route.page === 'archive' ? 'grid' : route.page === 'about' ? 'grid45' : 'none';

  return (
    <div>
      <ParticleField gridMode={gridMode} routeKey={routeKey} />

      <Navbar
        mode={mode}
        onToggleMode={() => setMode((prev) => (prev === 'light' ? 'dark' : 'light'))}
        route={route}
        onNavigateHome={navigateHome}
        onNavigateArchive={navigateArchive}
        onNavigateAbout={navigateAbout}
        session={session}
        adapterMode={resourceService.mode}
        onOpenAuth={() => setAuthModalOpen(true)}
        onOpenUpload={openUploadModal}
        onSimulate401={() => void handleSessionExpired()}
        onSignOut={() => void handleSignOut()}
      />

      <main
        ref={pageStageRef}
        id="top"
        className={`page-stage ${route.page === 'home' ? 'is-home' : ''}`.trim()}
      >
        {route.page === 'home' && (
          <HomePage
            mode={mode}
            onNavigateArchive={() => navigateArchive('ALL')}
            onOpenUploadOrAuth={() => (session ? openUploadModal() : setAuthModalOpen(true))}
          />
        )}

        {route.page === 'archive' && (
          <ArchivePage
            dept={route.dept}
            resources={resources}
            loading={loading}
            session={session}
            query={query}
            onQueryChange={setQuery}
            onReplaySkeleton={handleReplaySkeleton}
            onOpenUploadOrAuth={() => (session ? openUploadModal() : setAuthModalOpen(true))}
            onVote={handleVote}
            onDownload={handleDownload}
            onPreview={handlePreview}
            onDelete={handleDelete}
            onEdit={openEditModal}
            onResetBranch={() => navigateArchive('ALL')}
          />
        )}

        {route.page === 'about' && (
          <AboutPage onNavigateArchive={() => navigateArchive('ALL')} />
        )}
      </main>

      <footer className="site-footer">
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
        onClose={closeResourceModal}
        onSubmit={handleUpload}
        initialResource={editingResource}
        onSaveEdit={handleUpdate}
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
