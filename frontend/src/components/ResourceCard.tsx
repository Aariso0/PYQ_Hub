import { useRef, useState } from 'react';
import { formatBytes } from '../services/resourceService';
import { ResourceItem } from '../types/resource';

interface ResourceCardProps {
  item: ResourceItem;
  isOwner: boolean;
  onVote: (item: ResourceItem, value: -1 | 1) => Promise<void>;
  onDownload: (item: ResourceItem, onProgress: (p: number) => void) => Promise<void>;
  onPreview: (item: ResourceItem) => void;
  onDelete: (item: ResourceItem) => Promise<void>;
  onEdit: (item: ResourceItem) => void;
}

export function ResourceCard({
  item,
  isOwner,
  onVote,
  onDownload,
  onPreview,
  onDelete,
  onEdit,
}: ResourceCardProps) {
  const cardRef = useRef<HTMLElement | null>(null);
  const lastPointerX = useRef<number | null>(null);
  const holdTimerRef = useRef<number | null>(null);

  const [sloshTarget, setSloshTarget] = useState<-1 | 1 | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<number | null>(null);
  const [downloadDone, setDownloadDone] = useState(false);
  const [holdingDelete, setHoldingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const el = cardRef.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (lastPointerX.current === null) {
      lastPointerX.current = e.clientX;
      return;
    }
    const vx = e.clientX - lastPointerX.current;
    lastPointerX.current = e.clientX;
    const tilt = Math.max(-12, Math.min(12, vx * 0.45));
    el.style.transform = `perspective(900px) rotateY(${tilt.toFixed(2)}deg) translateY(-2px)`;
  };

  const handlePointerLeave = () => {
    lastPointerX.current = null;
    if (cardRef.current) {
      cardRef.current.style.transform = '';
    }
  };

  const handleCardClick = (e: React.MouseEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    onPreview(item);
  };

  const handleVoteClick = async (value: -1 | 1) => {
    setSloshTarget(value);
    window.setTimeout(() => setSloshTarget(null), 260);
    await onVote(item, value);
  };

  const handleDownloadClick = async () => {
    if (downloadProgress !== null) return;
    setDownloadProgress(0.08);
    try {
      await onDownload(item, (p) => setDownloadProgress(p));
      setDownloadDone(true);
      window.setTimeout(() => {
        setDownloadDone(false);
        setDownloadProgress(null);
      }, 900);
    } catch {
      setDownloadProgress(null);
    }
  };

  const startHold = () => {
    if (deleting) return;
    setHoldingDelete(true);
    holdTimerRef.current = window.setTimeout(async () => {
      setHoldingDelete(false);
      setDeleting(true);
      try {
        await onDelete(item);
      } finally {
        setDeleting(false);
      }
    }, 3400);
  };

  const cancelHold = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setHoldingDelete(false);
  };

  return (
    <article
      ref={cardRef}
      className="resource-card"
      onClick={handleCardClick}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <div>
        <div className="card-top">
          <div className="card-badges">
            <span className="chip-tag chip-tag-accent">{item.department}</span>
            <span className="chip-tag">SEM {item.semester}</span>
            <span className="chip-tag">{item.resourceType}</span>
            {item.examYear && <span className="chip-tag tabular-nums">{item.examYear}</span>}
          </div>

          {isOwner && (
            <div className="card-owner-actions">
              <button
                type="button"
                className="icon-btn"
                onClick={() => onEdit(item)}
                aria-label={`Edit ${item.title}`}
                title="Edit"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 20h9" />
                  <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
                </svg>
              </button>

              <button
                type="button"
                className={`hold-delete-btn ${holdingDelete ? 'is-holding' : ''}`.trim()}
                onPointerDown={startHold}
                onPointerUp={cancelHold}
                onPointerLeave={cancelHold}
                onPointerCancel={cancelHold}
                onKeyDown={(e) => {
                  if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
                    e.preventDefault();
                    startHold();
                  }
                }}
                onKeyUp={cancelHold}
                disabled={deleting}
                aria-label={`Hold to delete ${item.title}`}
              >
                <span className="hold-delete-fill" aria-hidden="true" />
                <span className="hold-delete-label">
                  {deleting ? 'Deleting…' : 'Hold to Delete'}
                </span>
              </button>
            </div>
          )}
        </div>

        <h3 className="card-title">{item.title}</h3>
        <p className="card-subtitle">
          {item.subjectCode} · {item.subjectName}
        </p>
        <div className="card-meta tabular-nums">
          by {item.uploaderHandle} · {formatBytes(item.fileSize)}
        </div>
      </div>

      <div className="card-actions">
        <div className="vote-group">
          <button
            type="button"
            data-type="up"
            className={`liquid-vote-btn ${item.userVote === 1 ? 'is-voted' : ''} ${
              sloshTarget === 1 ? 'is-sloshing' : ''
            }`.trim()}
            onClick={() => void handleVoteClick(1)}
            aria-label={`Upvote ${item.title}`}
            aria-pressed={item.userVote === 1}
          >
            <span className="liquid-fill" aria-hidden="true" />
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M7 10v12" />
              <path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z" />
            </svg>
            <span>{item.upvotes}</span>
          </button>

          <button
            type="button"
            data-type="down"
            className={`liquid-vote-btn ${item.userVote === -1 ? 'is-voted' : ''} ${
              sloshTarget === -1 ? 'is-sloshing' : ''
            }`.trim()}
            onClick={() => void handleVoteClick(-1)}
            aria-label={`Downvote ${item.title}`}
            aria-pressed={item.userVote === -1}
          >
            <span className="liquid-fill" aria-hidden="true" />
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M17 14V2" />
              <path d="M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z" />
            </svg>
            <span>{item.downvotes}</span>
          </button>
        </div>

        <div className="card-action-group">
          <button
            type="button"
            className="icon-btn"
            onClick={() => onPreview(item)}
            aria-label={`Preview ${item.title}`}
            title="Preview"
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          </button>

          <button
            type="button"
            className={`progress-btn ${downloadProgress !== null ? 'is-loading' : ''}`.trim()}
            onClick={() => void handleDownloadClick()}
          >
            <span
              className="progress-btn-fill"
              style={{ transform: `scaleX(${downloadProgress ?? 0})` }}
              aria-hidden="true"
            />
            <span className="progress-btn-text">
              {downloadDone
                ? 'Saved'
                : downloadProgress !== null
                  ? `${Math.round(downloadProgress * 100)}%`
                  : 'Download'}
            </span>
          </button>
        </div>
      </div>
    </article>
  );
}
