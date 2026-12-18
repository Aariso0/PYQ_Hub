import { useEffect, useMemo, useRef, useState } from 'react';
import { MagneticButton } from '../components/MagneticButton';
import { ResourceCard } from '../components/ResourceCard';
import { TabStrip } from '../components/TabStrip';
import { resourceService } from '../services/resourceService';
import {
  DepartmentFilter,
  RESOURCE_TYPES,
  ResourceItem,
  ResourceTypeFilter,
  SEMESTERS,
  SemesterFilter,
  SortOption,
  UserSession,
} from '../types/resource';

interface ArchivePageProps {
  dept: DepartmentFilter;
  resources: ResourceItem[];
  loading: boolean;
  session: UserSession | null;
  query: string;
  onQueryChange: (value: string) => void;
  onReplaySkeleton: () => void;
  onOpenUploadOrAuth: () => void;
  onVote: (item: ResourceItem, value: -1 | 1) => Promise<void>;
  onDownload: (item: ResourceItem, onProgress?: (p: number) => void) => Promise<void>;
  onPreview: (item: ResourceItem) => void;
  onDelete: (item: ResourceItem) => Promise<void>;
  onResetBranch: () => void;
}

const SORT_LABELS: Record<SortOption, string> = {
  newest: 'Newest',
  top: 'Top Rated',
  downloads: 'Most Downloaded',
};

export function ArchivePage({
  dept,
  resources,
  loading,
  session,
  query,
  onQueryChange,
  onReplaySkeleton,
  onOpenUploadOrAuth,
  onVote,
  onDownload,
  onPreview,
  onDelete,
  onResetBranch,
}: ArchivePageProps) {
  const searchWrapRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const semAnchorRef = useRef<HTMLDivElement | null>(null);
  const sortAnchorRef = useRef<HTMLDivElement | null>(null);

  const [resourceType, setResourceType] = useState<ResourceTypeFilter>('ALL');
  const [semester, setSemester] = useState<SemesterFilter>('ALL');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [searchOpen, setSearchOpen] = useState(() => Boolean(query.trim()));
  const [searchFocused, setSearchFocused] = useState(false);
  const [semMenuOpen, setSemMenuOpen] = useState(false);
  const [sortMenuOpen, setSortMenuOpen] = useState(false);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (semAnchorRef.current && !semAnchorRef.current.contains(target)) {
        setSemMenuOpen(false);
      }
      if (sortAnchorRef.current && !sortAnchorRef.current.contains(target)) {
        setSortMenuOpen(false);
      }
      if (searchWrapRef.current && !searchWrapRef.current.contains(target)) {
        setSearchFocused(false);
        if (!query.trim()) {
          setSearchOpen(false);
        }
      }
    };
    document.addEventListener('click', handleOutside);
    return () => document.removeEventListener('click', handleOutside);
  }, [query]);

  const recommendations = useMemo(() => {
    const q = query.trim().toLowerCase();
    const pool = resources.filter((item) => dept === 'ALL' || item.department === dept);
    if (!q) return pool.slice(0, 5);
    return pool
      .filter((item) =>
        `${item.subjectCode} ${item.title} ${item.subjectName}`.toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [resources, dept, query]);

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

  return (
    <section className="archive-section archive-page">
      <div className="archive-container">
        <div className="archive-header">
          <div>
            <div className="text-label" style={{ marginBottom: '0.45rem' }}>
              [ BRANCH · {dept} ]
            </div>
            <h1 className="text-display-l">
              {dept === 'ALL'
                ? 'Papers, handwritten notes, and lab manuals.'
                : `${dept} Department Archive`}
            </h1>
          </div>
          <div className="archive-header-actions">
            <MagneticButton onClick={onReplaySkeleton}>Replay Skeleton Handoff</MagneticButton>
            <MagneticButton solid onClick={onOpenUploadOrAuth}>
              + Upload Resource
            </MagneticButton>
          </div>
        </div>

        <div className="toolbar">
          <div className="toolbar-row">
            <TabStrip
              items={RESOURCE_TYPES}
              value={resourceType}
              onChange={setResourceType}
              ariaLabel="Resource type filter"
            />

            <div className="toolbar-right">
              <div ref={searchWrapRef} className="search-combo">
                <div className={`search-wrap ${searchOpen ? 'is-open' : ''}`.trim()}>
                  <button
                    type="button"
                    className="search-trigger"
                    aria-label="Open archive search"
                    onClick={() => {
                      setSearchOpen(true);
                      setSearchFocused(true);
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
                    onFocus={() => {
                      setSearchOpen(true);
                      setSearchFocused(true);
                    }}
                    onChange={(e) => onQueryChange(e.target.value)}
                  />
                  {searchOpen && searchFocused && (
                    <span className="search-blinker" aria-hidden="true" />
                  )}
                </div>

                {searchOpen && searchFocused && recommendations.length > 0 && (
                  <div className="search-dropdown" role="listbox" aria-label="Search recommendations">
                    {recommendations.map((rec) => (
                      <button
                        key={rec.id}
                        type="button"
                        className="search-rec-item"
                        onClick={() => {
                          onQueryChange(rec.subjectCode);
                          setSearchFocused(false);
                        }}
                      >
                        <span className="text-label">{rec.subjectCode}</span>
                        <span className="search-rec-title">{rec.title}</span>
                      </button>
                    ))}
                  </div>
                )}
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
            <h3>No matching papers or notes in {dept}</h3>
            <p>
              Try clearing your semester, resource type, or search filters — or switch to ALL
              branches.
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <MagneticButton
                onClick={() => {
                  setResourceType('ALL');
                  setSemester('ALL');
                  onQueryChange('');
                }}
              >
                Clear Filters
              </MagneticButton>
              {dept !== 'ALL' && (
                <MagneticButton solid onClick={onResetBranch}>
                  View ALL Branches
                </MagneticButton>
              )}
            </div>
          </div>
        ) : (
          <div className="cards-grid">
            {filteredResources.map((item) => (
              <ResourceCard
                key={item.id}
                item={item}
                isOwner={Boolean(session && item.uploaderId === session.userId)}
                onVote={onVote}
                onDownload={onDownload}
                onPreview={onPreview}
                onDelete={onDelete}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
