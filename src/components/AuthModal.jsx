import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Mail,
  ShieldCheck,
  ArrowRight,
  RefreshCw,
  Check,
  Lock,
  Wifi,
} from 'lucide-react';
import { api } from '../lib/api.js';
import { useStore } from '../context/StoreContext.jsx';

export function OtpAuthPanel({ initialMode = 'login', onSuccess, compact = false }) {
  const { completeAuth, toast } = useStore();
  const [mode, setMode] = useState(initialMode); // 'login' | 'register'
  const [authMethod, setAuthMethod] = useState('email'); // 'email' | 'password'
  const [step, setStep] = useState('input'); // 'input' | 'otp'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [sentMessage, setSentMessage] = useState('');
  const [sentTarget, setSentTarget] = useState('');
  const [countdown, setCountdown] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const inputRefs = useRef([]);

  const isLocalhost =
    typeof window !== 'undefined' &&
    ['localhost', '127.0.0.1'].includes(window.location.hostname);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    if (countdown <= 0) return;
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  const sendOtp = async () => {
    setError('');
    setBusy(true);
    try {
      const res = await api.sendOtp({
        email: email.trim(),
        purpose: mode,
        name: name.trim(),
        phone: phone.trim(),
      });
      setSentTarget(res.email);
      setSentMessage(res.message);
      toast('Verification email sent to your Gmail!');
      setDigits(['', '', '', '', '', '']);
      setStep('otp');
      setCountdown(60);
      setTimeout(() => inputRefs.current[0]?.focus(), 80);
    } catch (err) {
      setError(err.message);
      if (err.code === 'USER_NOT_FOUND') {
        setMode('register');
      }
    } finally {
      setBusy(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'register') {
        const res = await api.signUpWithPassword({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          password,
        });
        if (res.needsConfirmation) {
          setSentTarget(email.trim());
          setSentMessage(res.message);
          setAuthMethod('email');
          setStep('otp');
          toast('Check your Gmail inbox to confirm your account!');
          return;
        }
        await completeAuth(res);
        onSuccess?.(res);
      } else {
        const res = await api.signInWithPassword({ email: email.trim(), password });
        await completeAuth(res);
        onSuccess?.(res);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDigitChange = (idx, raw) => {
    const cleaned = raw.replace(/\D/g, '');
    if (!cleaned) {
      const next = [...digits];
      next[idx] = '';
      setDigits(next);
      return;
    }
    if (cleaned.length > 1) {
      const next = ['', '', '', '', '', ''];
      cleaned
        .slice(0, 6)
        .split('')
        .forEach((ch, i) => {
          next[i] = ch;
        });
      setDigits(next);
      inputRefs.current[Math.min(5, cleaned.length - 1)]?.focus();
      return;
    }
    const next = [...digits];
    next[idx] = cleaned;
    setDigits(next);
    if (idx < 5) inputRefs.current[idx + 1]?.focus();
  };

  const handleDigitKeyDown = (idx, e) => {
    if (e.key === 'Backspace' && !digits[idx] && idx > 0) {
      inputRefs.current[idx - 1]?.focus();
    }
  };

  const verifyOtp = async (e) => {
    e?.preventDefault();
    const code = digits.join('');
    if (code.length !== 6) {
      setError('Please enter the complete 6-digit OTP code.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      const res = await api.verifyOtp({ email: sentTarget || email.trim(), otp: code });
      await completeAuth(res);
      onSuccess?.(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const methodTabs = [
    { id: 'email', label: 'Gmail OTP', icon: Mail },
    { id: 'password', label: 'Password', icon: Lock },
  ];

  return (
    <div className={compact ? '' : 'w-full'}>
      {/* Login / Create Account toggle */}
      {step === 'input' && (
        <div className="mb-4 grid grid-cols-2 rounded-full bg-[#f2f3f2] p-1">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`rounded-full py-2 text-sm font-bold transition ${
              mode === 'login' ? 'bg-white text-[#141716] shadow-sm' : 'text-[#646b68]'
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`rounded-full py-2 text-sm font-bold transition ${
              mode === 'register' ? 'bg-white text-[#141716] shadow-sm' : 'text-[#646b68]'
            }`}
          >
            Create Account
          </button>
        </div>
      )}

      {/* Auth Method Pills: Gmail OTP | Password */}
      {step === 'input' && (
        <div className="mb-4 grid grid-cols-2 gap-1.5 rounded-2xl bg-[#f7f7f6] p-1 border border-[#ecece9]">
          {methodTabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setAuthMethod(id);
                setError('');
              }}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2 px-1 text-[11px] sm:text-xs font-bold transition ${
                authMethod === id
                  ? 'bg-[var(--brand)] text-white shadow-xs'
                  : 'text-[#555c58] hover:bg-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          ))}
        </div>
      )}

      {step === 'input' ? (
        <form
          onSubmit={
            authMethod === 'password'
              ? handlePasswordSubmit
              : (e) => {
                  e.preventDefault();
                  sendOtp();
                }
          }
          className="space-y-3.5"
        >
          <div>
            <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#141716]">
              {mode === 'login' ? 'Welcome back!' : 'Join VMarkettt'}
            </h3>
            <p className="mt-1 text-xs sm:text-sm text-[#646b68]">
              {authMethod === 'phone'
                ? 'Get a direct 6-digit SMS OTP on your mobile number — zero localhost links.'
                : authMethod === 'email'
                ? 'Receive a 6-digit OTP code or link on your Gmail / email.'
                : 'Instant login with email & password — works smoothly on phone & laptop.'}
            </p>
          </div>

          {mode === 'register' && (
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#555c58]">
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Vaibhav Patil"
                className="w-full rounded-2xl border border-[#dddedc] bg-[#fafafa] px-4 py-3 text-sm font-medium text-[#141716] outline-none focus:border-[var(--brand)] focus:bg-white transition"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#555c58]">
              Gmail / Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-[#7a817d]" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="yourname@gmail.com"
                className="w-full rounded-2xl border border-[#dddedc] bg-[#fafafa] pl-11 pr-4 py-3 text-sm font-medium text-[#141716] outline-none focus:border-[var(--brand)] focus:bg-white transition"
              />
            </div>
          </div>

          {authMethod === 'password' && (
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#555c58]">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-[#7a817d]" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full rounded-2xl border border-[#dddedc] bg-[#fafafa] pl-11 pr-4 py-3 text-sm font-medium text-[#141716] outline-none focus:border-[var(--brand)] focus:bg-white transition"
                />
              </div>
            </div>
          )}

          {mode === 'register' && (
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[#555c58]">
                Phone Number (Optional)
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full rounded-2xl border border-[#dddedc] bg-[#fafafa] px-4 py-3 text-sm font-medium text-[#141716] outline-none focus:border-[var(--brand)] focus:bg-white transition"
              />
            </div>
          )}

          {authMethod === 'email' && isLocalhost && (
            <div className="flex items-start gap-2 rounded-2xl border border-[#F7B917]/40 bg-[#fff9e8] px-3.5 py-2.5 text-[11px] text-[#6d4f00] leading-snug">
              <Wifi className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                You&apos;re on <strong>localhost</strong> — email magic links won&apos;t open on your phone. Use <strong>Password</strong> login right now, or open the deployed site URL on your phone.
              </span>
            </div>
          )}

          {error && (
            <div className="rounded-2xl border border-[#7A1E34]/25 bg-[#f8ecef] px-4 py-2.5 text-xs font-semibold text-[#7A1E34] leading-snug">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[var(--brand)] py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[var(--brand-deep)] disabled:opacity-60"
          >
            <span>
              {busy
                ? 'Please wait...'
                : authMethod === 'email'
                ? 'Send Gmail OTP'
                : mode === 'register'
                ? 'Create Account'
                : 'Sign In Instantly'}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>

          <p className="flex items-center justify-center gap-1.5 text-[11px] font-medium text-[#727975]">
            <ShieldCheck className="h-3.5 w-3.5 text-[var(--brand)]" />
            Secured by Supabase Auth &amp; Row Level Security
          </p>
        </form>
      ) : (
        <form onSubmit={verifyOtp} className="space-y-4">
          <div>
            <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#141716]">
              {authMethod === 'email' ? 'Check your Gmail' : 'Verify your email'}
            </h3>
            <p className="mt-1 text-sm text-[#646b68]">
              {sentMessage || `Enter the 6-digit code sent to ${sentTarget}.`}
              <button
                type="button"
                onClick={() => {
                  setStep('input');
                  setError('');
                }}
                className="ml-2 text-xs font-bold text-[var(--brand)] hover:underline"
              >
                Change
              </button>
            </p>
          </div>

          <div className="rounded-2xl border border-[#e3e7e5] bg-[#f4f7f5] px-4 py-3 text-xs text-[#25443b] leading-relaxed">
            <strong>Tip:</strong> Received a 6-digit OTP code in Gmail? Enter it below. Received a <strong>sign-in link</strong> instead? Click it on the same device (or use the <strong>Password</strong> tab for instant mobile login).
          </div>

          {/* 6-Box OTP Input */}
          <div className="grid grid-cols-6 gap-2 sm:gap-2.5">
            {digits.map((d, i) => (
              <input
                key={i}
                ref={(el) => {
                  inputRefs.current[i] = el;
                }}
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={d}
                onChange={(e) => handleDigitChange(i, e.target.value)}
                onKeyDown={(e) => handleDigitKeyDown(i, e)}
                aria-label={`OTP digit ${i + 1}`}
                className="h-12 sm:h-14 w-full rounded-2xl border-2 border-[#e0e1df] bg-[#fafafa] text-center font-mono text-lg sm:text-xl font-extrabold text-[#141716] outline-none transition focus:border-[var(--brand)] focus:bg-white"
              />
            ))}
          </div>

          {error && (
            <div className="rounded-2xl border border-[#7A1E34]/25 bg-[#f8ecef] px-4 py-2.5 text-xs font-semibold text-[#7A1E34]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[var(--brand)] py-3.5 text-sm font-bold text-white transition hover:bg-[var(--brand-deep)] disabled:opacity-60"
          >
            <Check className="h-4 w-4" />
            <span>{busy ? 'Verifying...' : 'Verify 6-Digit OTP'}</span>
          </button>

          <div className="flex items-center justify-center pt-1">
            <button
              type="button"
              disabled={countdown > 0 || busy}
              onClick={sendOtp}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#646b68] hover:text-[var(--brand)] disabled:opacity-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {countdown > 0 ? `Resend in ${countdown}s` : 'Resend OTP'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default function AuthModal() {
  const { authModalOpen, setAuthModalOpen, authModalMode } = useStore();

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') setAuthModalOpen(false);
    };
    if (authModalOpen) window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [authModalOpen, setAuthModalOpen]);

  if (!authModalOpen) return null;

  return (
    <div className="fixed inset-0 z-[85] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
        onClick={() => setAuthModalOpen(false)}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="VMarkettt Sign In"
        className="relative w-full max-w-3xl max-h-[92vh] overflow-y-auto animate-fade-up rounded-[30px] bg-white shadow-2xl grid md:grid-cols-5"
      >
        <div className="hidden md:flex md:col-span-2 flex-col justify-between hero-grid-bg bg-[var(--brand)] p-7 text-white relative overflow-hidden">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider">
              VMarkettt Member
            </span>
            <h2 className="mt-5 text-2xl font-extrabold leading-tight">
              Easy login — Gmail OTP or Password.
            </h2>
            <p className="mt-3 text-sm text-white/80 leading-relaxed">
              Save your wishlist, track live orders, unlock WELCOME25, and sell your own products — all synced to Supabase.
            </p>
          </div>
          <div className="rounded-2xl bg-[#7A1E34] p-4 shadow-lg">
            <p className="text-[11px] font-bold uppercase tracking-wider text-white/80">
              First Order Bonus
            </p>
            <p className="mt-1 text-lg font-extrabold">25% OFF with WELCOME25</p>
          </div>
        </div>

        <div className="md:col-span-3 p-5 sm:p-8 pt-12 sm:pt-12 relative">
          <button
            type="button"
            onClick={() => setAuthModalOpen(false)}
            className="absolute right-4 top-3.5 flex h-8 w-8 items-center justify-center rounded-full bg-[#f4f4f2] text-[#141716] hover:bg-[#e7e7e4] transition"
            aria-label="Close login dialog"
          >
            <X className="h-4 w-4" />
          </button>
          <div>
            <OtpAuthPanel initialMode={authModalMode} compact />
          </div>
        </div>
      </div>
    </div>
  );
}
