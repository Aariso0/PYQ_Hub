import { FormEvent, useEffect, useRef, useState } from 'react';
import { formatBytes } from '../services/resourceService';
import {
  ALLOWED_EXTENSIONS,
  DEPARTMENTS,
  Department,
  MAX_FILE_SIZE_BYTES,
  RESOURCE_TYPES,
  ResourceItem,
  ResourceType,
  ResourceUpdatePayload,
  UploadPayload,
} from '../types/resource';

interface UploadModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: UploadPayload, onProgress: (p: number) => void) => Promise<void>;
  initialResource?: ResourceItem | null;
  onSaveEdit?: (
    item: ResourceItem,
    payload: ResourceUpdatePayload,
    onProgress: (p: number) => void
  ) => Promise<void>;
}

const DEPT_OPTIONS = DEPARTMENTS.filter((d): d is Department => d !== 'ALL');
const TYPE_OPTIONS = RESOURCE_TYPES.filter((t): t is ResourceType => t !== 'ALL');

export function UploadModal({
  open,
  onClose,
  onSubmit,
  initialResource = null,
  onSaveEdit,
}: UploadModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [title, setTitle] = useState('');
  const [subjectCode, setSubjectCode] = useState('');
  const [subjectName, setSubjectName] = useState('');
  const [department, setDepartment] = useState<Department>('CSE');
  const [semester, setSemester] = useState(3);
  const [resourceType, setResourceType] = useState<ResourceType>('PYQ');
  const [examYear, setExamYear] = useState('2024');
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState<number | null>(null);

  const editing = Boolean(initialResource && onSaveEdit);

  useEffect(() => {
    if (!open) return;
    if (initialResource) {
      setTitle(initialResource.title);
      setSubjectCode(initialResource.subjectCode);
      setSubjectName(initialResource.subjectName);
      setDepartment(initialResource.department);
      setSemester(initialResource.semester);
      setResourceType(initialResource.resourceType);
      setExamYear(initialResource.examYear ? String(initialResource.examYear) : '');
    } else {
      setTitle('');
      setSubjectCode('');
      setSubjectName('');
      setDepartment('CSE');
      setSemester(3);
      setResourceType('PYQ');
      setExamYear('2024');
    }
    setFile(null);
    setError('');
    setProgress(null);
  }, [open, initialResource]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && progress === null) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose, progress]);

  const validateAndSetFile = (candidate: File | null) => {
    setError('');
    if (!candidate) return;
    const ext = candidate.name.split('.').pop()?.toLowerCase() ?? '';
    if (!ALLOWED_EXTENSIONS.includes(ext as (typeof ALLOWED_EXTENSIONS)[number])) {
      setError(`Unsupported file type ".${ext}". Allowed: ${ALLOWED_EXTENSIONS.join(', ')}`);
      return;
    }
    if (candidate.size > MAX_FILE_SIZE_BYTES) {
      setError('File exceeds the 20 MB maximum size limit.');
      return;
    }
    setFile(candidate);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (progress !== null) return;
    if (!initialResource && !file) {
      setError('Select a PDF, note, or document file to upload.');
      return;
    }

    const parsedYear =
      resourceType === 'PYQ' && examYear.trim() ? Number(examYear.trim()) : undefined;

    setProgress(0.08);
    try {
      if (initialResource && onSaveEdit) {
        await onSaveEdit(
          initialResource,
          {
            title,
            subjectCode,
            subjectName,
            department,
            semester,
            resourceType,
            examYear: parsedYear,
            file: file ?? undefined,
          },
          (p) => setProgress(p)
        );
      } else if (file) {
        await onSubmit(
          {
            title,
            subjectCode,
            subjectName,
            department,
            semester,
            resourceType,
            examYear: parsedYear,
            file,
          },
          (p) => setProgress(p)
        );
      }
      setTitle('');
      setSubjectCode('');
      setSubjectName('');
      setFile(null);
      setProgress(null);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : initialResource
            ? 'Could not save changes. Please try again.'
            : 'Upload failed. Please try again.'
      );
      setProgress(null);
    }
  };

  return (
    <div
      className={`modal-backdrop ${open ? 'is-open' : ''}`.trim()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && progress === null) onClose();
      }}
    >
      <div className="modal-panel">
        <div className="modal-header">
          <span className="text-label">{editing ? '[ EDIT RESOURCE ]' : '[ UPLOAD RESOURCE ]'}</span>
          <button
            type="button"
            className="text-label modal-close-btn"
            onClick={onClose}
            disabled={progress !== null}
          >
            CLOSE [ × ]
          </button>
        </div>

        <h3 id="upload-modal-title" className="modal-title">
          {editing ? 'Edit Uploaded Resource' : 'Share PYQ or Handwritten Notes'}
        </h3>

        <form onSubmit={(e) => void handleSubmit(e)}>
          <div className="field-group">
            <label htmlFor="up-title" className="text-label">
              Resource Title
            </label>
            <input
              id="up-title"
              type="text"
              maxLength={160}
              className="field-input"
              placeholder="CS-502 Operating Systems End Sem 2024"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="field-grid-2">
            <div className="field-group">
              <label htmlFor="up-code" className="text-label">
                Subject Code
              </label>
              <input
                id="up-code"
                type="text"
                maxLength={24}
                className="field-input"
                placeholder="CS-502"
                value={subjectCode}
                onChange={(e) => setSubjectCode(e.target.value)}
                required
              />
            </div>
            <div className="field-group">
              <label htmlFor="up-name" className="text-label">
                Subject Name
              </label>
              <input
                id="up-name"
                type="text"
                maxLength={120}
                className="field-input"
                placeholder="Operating Systems"
                value={subjectName}
                onChange={(e) => setSubjectName(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="field-grid-2">
            <div className="field-group">
              <label htmlFor="up-dept" className="text-label">
                Department
              </label>
              <select
                id="up-dept"
                className="field-input"
                value={department}
                onChange={(e) => setDepartment(e.target.value as Department)}
              >
                {DEPT_OPTIONS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div className="field-group">
              <label htmlFor="up-sem" className="text-label">
                Semester
              </label>
              <select
                id="up-sem"
                className="field-input"
                value={semester}
                onChange={(e) => setSemester(Number(e.target.value))}
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                  <option key={s} value={s}>
                    Semester {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="field-grid-2">
            <div className="field-group">
              <label htmlFor="up-type" className="text-label">
                Resource Type
              </label>
              <select
                id="up-type"
                className="field-input"
                value={resourceType}
                onChange={(e) => setResourceType(e.target.value as ResourceType)}
              >
                {TYPE_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            {resourceType === 'PYQ' && (
              <div className="field-group">
                <label htmlFor="up-year" className="text-label">
                  Exam Year
                </label>
                <input
                  id="up-year"
                  type="number"
                  min={2010}
                  max={2030}
                  className="field-input tabular-nums"
                  value={examYear}
                  onChange={(e) => setExamYear(e.target.value)}
                />
              </div>
            )}
          </div>

          <div
            className={`dropzone ${dragging ? 'is-dragging' : ''}`.trim()}
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              validateAndSetFile(e.dataTransfer.files?.[0] ?? null);
            }}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
          >
            <input
              ref={fileInputRef}
              type="file"
              hidden
              accept={ALLOWED_EXTENSIONS.map((ext) => `.${ext}`).join(',')}
              onChange={(e) => validateAndSetFile(e.target.files?.[0] ?? null)}
            />
            <div className="dropzone-title">
              {file
                ? `${file.name} (${formatBytes(file.size)})`
                : editing && initialResource
                  ? `Current file: ${initialResource.fileName}`
                  : 'Drop file here or click to browse'}
            </div>
            <div className="dropzone-hint">
              {editing ? 'Drop a new file to replace the current upload · ' : ''}
              PDF, DOC, PPT, PNG, JPG, MD, TXT · Max 20 MB
            </div>
          </div>

          <p className="field-error" role="alert">
            {error}
          </p>

          <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'center' }}>
            <button
              type="submit"
              className={`progress-btn ${progress !== null ? 'is-loading' : ''}`.trim()}
              style={{ minWidth: '185px', height: '42px' }}
              disabled={progress !== null}
            >
              <span
                className="progress-btn-fill"
                style={{ transform: `scaleX(${progress ?? 0})` }}
                aria-hidden="true"
              />
              <span className="progress-btn-text">
                {progress !== null
                  ? `${editing ? 'Saving' : 'Uploading'} ${Math.round(progress * 100)}%`
                  : editing
                    ? 'Save Changes'
                    : 'Upload Resource'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
