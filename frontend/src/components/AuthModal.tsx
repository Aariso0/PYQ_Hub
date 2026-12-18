import { FormEvent, useEffect, useState } from 'react';
import { isValidSgsitsEmail, resourceService } from '../services/resourceService';
import { UserSession } from '../types/resource';
import { MagneticButton } from './MagneticButton';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (session: UserSession) => void;
}

export function AuthModal({ open, onClose, onSuccess }: AuthModalProps) {
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [userId, setUserId] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) {
      setStep('email');
      setCode('');
      setError('');
      setBusy(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const handleRequestOtp = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!isValidSgsitsEmail(email)) {
      setError('Enter a valid @sgsits.ac.in college email address.');
      return;
    }
    setBusy(true);
    try {
      const res = await resourceService.requestEmailOtp(email);
      setUserId(res.userId);
      setStep('code');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send OTP.');
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const session = await resourceService.verifyEmailOtp(userId, email, code);
      onSuccess(session);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className={`modal-backdrop ${open ? 'is-open' : ''}`.trim()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="otp-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel">
        <div className="modal-header">
          <span className="text-label">[ @SGSITS.AC.IN OTP ]</span>
          <button type="button" className="text-label modal-close-btn" onClick={onClose}>
            CLOSE [ × ]
          </button>
        </div>

        <h3 id="otp-modal-title" className="modal-title">
          Verify your college email
        </h3>
        <p className="modal-desc">
          Required to upload resources or cast thumbs-up / thumbs-down ratings. Sessions persist
          and reset after 14 days of inactivity.
        </p>

        {step === 'email' ? (
          <form onSubmit={(e) => void handleRequestOtp(e)}>
            <div className="field-group">
              <label htmlFor="otp-email-input" className="text-label">
                College Email
              </label>
              <input
                id="otp-email-input"
                type="email"
                className="field-input"
                placeholder="rollno@sgsits.ac.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoFocus={open}
              />
            </div>
            <p className="field-error" role="alert">
              {error}
            </p>
            <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'flex-end' }}>
              <MagneticButton type="submit" solid disabled={busy}>
                {busy ? 'Sending…' : 'Send OTP'}
              </MagneticButton>
            </div>
          </form>
        ) : (
          <form onSubmit={(e) => void handleVerifyOtp(e)}>
            <div className="field-group">
              <label htmlFor="otp-code-input" className="text-label">
                6-Digit OTP sent to {email}
              </label>
              <input
                id="otp-code-input"
                type="text"
                inputMode="numeric"
                maxLength={6}
                className="field-input tabular-nums"
                placeholder="123456"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                required
                autoFocus
              />
            </div>
            {resourceService.mode === 'demo' && (
              <p style={{ fontSize: '0.8rem', color: 'var(--fg-60)', marginTop: '0.45rem' }}>
                Demo mode: enter any 6 digits to verify locally.
              </p>
            )}
            <p className="field-error" role="alert">
              {error}
            </p>
            <div
              style={{
                marginTop: '1rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <button
                type="button"
                className="text-label modal-close-btn"
                onClick={() => {
                  setStep('email');
                  setError('');
                }}
              >
                [ ← Back ]
              </button>
              <MagneticButton type="submit" solid disabled={busy}>
                {busy ? 'Verifying…' : 'Verify Device'}
              </MagneticButton>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
