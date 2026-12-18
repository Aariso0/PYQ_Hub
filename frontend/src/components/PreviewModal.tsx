import { useEffect } from 'react';
import { formatBytes, resourceService } from '../services/resourceService';
import { ResourceItem } from '../types/resource';
import { MagneticButton } from './MagneticButton';

interface PreviewModalProps {
  item: ResourceItem | null;
  onClose: () => void;
  onDownload: (item: ResourceItem) => Promise<void>;
}

export function PreviewModal({ item, onClose, onDownload }: PreviewModalProps) {
  useEffect(() => {
    if (!item) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [item, onClose]);

  const previewUrl = item ? resourceService.getPreviewUrl(item) : null;
  const isPdf = item?.mimeType.includes('pdf') || item?.fileName.toLowerCase().endsWith('.pdf');
  const isImage = item?.mimeType.startsWith('image/');

  return (
    <div
      className={`modal-backdrop ${item ? 'is-open' : ''}`.trim()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="preview-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel modal-panel-wide">
        <div className="modal-header">
          <span className="text-label">
            {item ? `[ ${item.department} · SEM ${item.semester} · ${item.resourceType} ]` : ''}
          </span>
          <button type="button" className="text-label modal-close-btn" onClick={onClose}>
            CLOSE [ × ]
          </button>
        </div>

        {item && (
          <>
            <h3 id="preview-modal-title" className="modal-title">
              {item.title}
            </h3>
            <p className="modal-desc tabular-nums">
              {item.subjectCode} · {item.subjectName} · {item.fileName} ({formatBytes(item.fileSize)})
            </p>

            <div className="preview-frame">
              {item.demoContent ? (
                <pre className="preview-text">{item.demoContent}</pre>
              ) : previewUrl && isImage ? (
                <img src={previewUrl} alt={item.title} className="preview-image" />
              ) : previewUrl && isPdf ? (
                <iframe src={previewUrl} title={item.title} className="preview-embed" />
              ) : (
                <div className="preview-text">
                  Preview is unavailable for {item.fileName} ({item.mimeType}). Use Download below to
                  open the file locally.
                </div>
              )}
            </div>

            <div
              style={{
                marginTop: '1.15rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '1rem',
              }}
            >
              <span className="text-label" style={{ color: 'var(--fg-50)' }}>
                Uploaded by {item.uploaderHandle}
              </span>
              <MagneticButton solid onClick={() => void onDownload(item)}>
                Download File
              </MagneticButton>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
