import { useState } from 'react';
import { Phone, ShieldCheck, X } from 'lucide-react';
import type { ConfirmationResult } from 'firebase/auth';
import { useAuth } from '../contexts/AuthContext';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
}

export function AuthModal({
  isOpen,
  onClose,
  title = 'Sign in to Nanban Atho Kadai',
}: AuthModalProps) {
  const { signInWithGoogle, sendPhoneOtp } = useAuth();
  const [phoneDigits, setPhoneDigits] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [confirmation, setConfirmation] = useState<ConfirmationResult | null>(
    null
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleaned = phoneDigits.replace(/\D/g, '');
    if (cleaned.length !== 10) {
      setError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }

    setLoading(true);
    try {
      const result = await sendPhoneOtp(
        `+91${cleaned}`,
        'nak-recaptcha-container'
      );
      setConfirmation(result);
    } catch (err: unknown) {
      const fbErr =
        typeof err === 'object' && err !== null
          ? (err as { code?: unknown; message?: unknown })
          : null;
      const errorCode =
        fbErr && typeof fbErr.code === 'string' ? fbErr.code : 'unknown-error';
      const errorMessage =
        fbErr && typeof fbErr.message === 'string'
          ? fbErr.message
          : err instanceof Error
            ? err.message
            : String(err);

      console.log('Send OTP failed:', {
        code: errorCode,
        message: errorMessage,
        error: err,
      });
      setError(`${errorCode}: ${errorMessage}`);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmation) return;
    setError(null);
    if (otpCode.trim().length < 6) {
      setError('Enter the 6-digit OTP sent to your mobile.');
      return;
    }
    setLoading(true);
    try {
      await confirmation.confirm(otpCode.trim());
      setConfirmation(null);
      setOtpCode('');
      onClose();
    } catch {
      setError('Invalid or expired OTP code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      await signInWithGoogle();
      onClose();
    } catch {
      setError('Google sign-in was cancelled or blocked. Please allow popups and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B192C]/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md bg-white rounded-2xl border border-[#0B192C]/12 shadow-2xl overflow-hidden">
        <div className="px-6 py-4 bg-[#0B192C] text-white flex items-center justify-between">
          <div>
            <p className="font-tamil text-xs text-[#FFB703]">
              நண்பன் அத்தோ கடை
            </p>
            <h2 id="auth-modal-title" className="font-display text-lg font-bold">
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-white/75 hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {error && (
            <div
              role="alert"
              className="text-xs font-medium text-amber-950 bg-amber-50 border border-amber-300 rounded-lg px-3.5 py-2.5 leading-relaxed break-words"
            >
              {error}
            </div>
          )}

          {/* Phone Number & OTP Flow */}
          {!confirmation ? (
            <form onSubmit={handleSendOtp} className="space-y-3">
              <label
                htmlFor="auth-phone-input"
                className="block text-xs font-semibold uppercase tracking-wider text-[#0B192C]/70"
              >
                Mobile Number OTP Login
              </label>
              <div className="flex rounded-xl border border-[#0B192C]/20 overflow-hidden focus-within:border-[#E85D04]">
                <span className="px-3.5 py-2.5 bg-[#FAF8F5] text-sm font-semibold text-[#0B192C] border-r border-[#0B192C]/15 tabular-nums">
                  +91
                </span>
                <input
                  id="auth-phone-input"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={phoneDigits}
                  onChange={(e) =>
                    setPhoneDigits(e.target.value.replace(/\D/g, ''))
                  }
                  placeholder="Enter 10-digit mobile number"
                  className="flex-1 px-3.5 py-2.5 text-sm text-[#0B192C] focus:outline-none tabular-nums"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-xl bg-[#E85D04] hover:bg-[#D94E00] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
              >
                <Phone className="w-4 h-4" aria-hidden="true" />
                <span>{loading ? 'Sending OTP...' : 'Send OTP'}</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-3">
              <label
                htmlFor="auth-otp-input"
                className="block text-xs font-semibold uppercase tracking-wider text-[#0B192C]/70"
              >
                Enter 6-Digit OTP (+91 {phoneDigits})
              </label>
              <input
                id="auth-otp-input"
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                placeholder="6-digit OTP"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#0B192C]/20 text-sm text-[#0B192C] focus:outline-none focus:border-[#E85D04] tabular-nums"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmation(null);
                    setOtpCode('');
                  }}
                  className="px-4 py-2.5 rounded-xl border border-[#0B192C]/15 text-xs font-semibold text-[#0B192C] hover:bg-[#FAF8F5] cursor-pointer"
                >
                  Change Number
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 py-2.5 rounded-xl bg-[#E85D04] hover:bg-[#D94E00] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
                >
                  {loading ? 'Verifying...' : 'Verify & Continue'}
                </button>
              </div>
            </form>
          )}

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-[#0B192C]/12" />
            <span className="shrink mx-3 text-xs font-medium text-[#0B192C]/50">
              or continue with
            </span>
            <div className="flex-grow border-t border-[#0B192C]/12" />
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={() => void handleGoogleSignIn()}
            className="w-full py-2.5 px-4 rounded-xl border border-[#0B192C]/20 bg-white hover:bg-[#FAF8F5] text-sm font-semibold text-[#0B192C] inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-60"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            <span>Continue with Google</span>
          </button>

          <p className="text-[11px] text-[#0B192C]/60 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
            <span>
              Your profile, saved delivery addresses, and order history stay
              private to your account.
            </span>
          </p>
        </div>

        <div id="nak-recaptcha-container" />
      </div>
    </div>
  );
}
