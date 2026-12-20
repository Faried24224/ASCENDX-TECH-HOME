import React, { useEffect, useState } from 'react';
import {
  Check,
  Home,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Package,
  Phone,
  RefreshCw,
  ShieldAlert,
  User,
  X,
} from 'lucide-react';
import { NIGERIAN_STATES, useAuth } from '../context/AuthContext';
import { useCurrency } from '../context/CurrencyContext';
import { BrandLogo } from './BrandLogo';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onToast?: (message: string) => void;
}

function friendlyAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  const msg = err instanceof Error ? err.message : '';
  if (code === 'auth/popup-closed-by-user') return 'Google sign-in window was closed.';
  if (code === 'auth/operation-not-allowed') {
    return 'Email/Password sign-in is not yet enabled in Firebase Console. Use Continue with Google now, or enable Email/Password under Authentication → Sign-in method.';
  }
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Incorrect email or password.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'An account with this email already exists. Try signing in instead.';
  }
  if (code === 'auth/weak-password') {
    return 'Please choose a password with at least 6 characters.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Network error. Please check your connection and try again.';
  }
  return msg || 'Authentication failed. Please try again.';
}

export const AuthModal: React.FC<AuthModalProps> = ({ open, onClose, onToast }) => {
  const {
    user,
    profile,
    orders,
    emailVerified,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    resendVerification,
    refreshVerification,
    updateUserProfile,
    loadOrders,
    signOut,
  } = useAuth();
  const { formatRawNaira } = useCurrency();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [accountTab, setAccountTab] = useState<'profile' | 'orders'>('profile');

  // Auth form fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [state, setState] = useState('Lagos');
  const [password, setPassword] = useState('');

  // Editable profile fields
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editState, setEditState] = useState('Lagos');
  const [editAddress, setEditAddress] = useState('');

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (open) {
      window.addEventListener('keydown', onKey);
      setError(null);
      setStatusMsg(null);
    }
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (profile) {
      setEditName(profile.fullName);
      setEditPhone(profile.phone);
      setEditState(profile.deliveryState || 'Lagos');
      setEditAddress(profile.address);
    }
  }, [profile]);

  useEffect(() => {
    if (open && user && emailVerified && accountTab === 'orders') {
      void loadOrders();
    }
  }, [open, user, emailVerified, accountTab, loadOrders]);

  if (!open) return null;

  const handleGoogle = async () => {
    setError(null);
    setStatusMsg(null);
    setBusy(true);
    try {
      await signInWithGoogle();
      onToast?.('Signed in with Google');
      onClose();
    } catch (err) {
      setError(friendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);
    setBusy(true);
    try {
      if (mode === 'signin') {
        await signInWithEmail(email, password);
        onToast?.('Signed in successfully');
        onClose();
      } else {
        const res = await signUpWithEmail({
          fullName,
          email,
          phone,
          deliveryState: state,
          password,
        });
        if (res.needsVerification) {
          setStatusMsg(
            'Account created! Check your inbox for a verification link to enable cloud profile, wishlist, and order sync.'
          );
        } else {
          onToast?.('Welcome to AscendX+ Tech Home');
          onClose();
        }
      }
    } catch (err) {
      setError(friendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);
    setBusy(true);
    try {
      await updateUserProfile({
        fullName: editName,
        phone: editPhone,
        deliveryState: editState,
        address: editAddress,
      });
      setStatusMsg('Profile and delivery details saved.');
      onToast?.('Profile updated');
    } catch (err) {
      setError(friendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
    try {
      await signOut();
      onToast?.('Signed out');
      onClose();
    } finally {
      setBusy(false);
    }
  };

  const handleResend = async () => {
    setError(null);
    setBusy(true);
    try {
      await resendVerification();
      setStatusMsg('Verification email resent. Check your inbox or spam folder.');
    } catch (err) {
      setError(friendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleRefreshVerified = async () => {
    setError(null);
    setBusy(true);
    try {
      const ok = await refreshVerification();
      if (ok) {
        setStatusMsg('Email verified! Cloud sync is now active.');
        onToast?.('Email verified');
      } else {
        setError('Not verified yet. Open the link in your email first, then click refresh.');
      }
    } catch (err) {
      setError(friendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={user ? 'Your AscendX+ account' : mode === 'signin' ? 'Sign in to AscendX+ Tech Home' : 'Create AscendX+ Tech Home account'}
    >
      <div
        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative w-full max-w-[470px] rounded-3xl border border-[#00F0FF]/28 bg-[#0C0F1D] p-6 sm:p-7 shadow-[0_0_80px_-20px_rgba(0,240,255,0.35)] max-h-[92vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close account modal"
          className="absolute top-4 right-4 p-2 rounded-full border border-white/12 bg-[#070914] text-[#C8D4F0] hover:text-white hover:border-[#00F0FF] cursor-pointer"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>

        <div className="mb-5">
          <BrandLogo size="sm" />
          {!user ? (
            <>
              <h2 className="mt-4 text-[22px] font-bold text-white tracking-tight">
                {mode === 'signin' ? 'Welcome back' : 'Create your account'}
              </h2>
              <p className="mt-1 text-[13px] text-[#A6B2CF]">
                {mode === 'signin'
                  ? 'Sign in to sync your saved devices, bag, orders, and Nigerian delivery details.'
                  : 'Save your delivery info, wishlist, and order receipts across devices.'}
              </p>
            </>
          ) : (
            <>
              <h2 className="mt-4 text-[21px] font-bold text-white tracking-tight truncate pr-8">
                {profile?.fullName || user.displayName || user.email}
              </h2>
              <p className="text-[12.5px] text-[#98A6C7] truncate">{user.email}</p>
            </>
          )}
        </div>

        {/* SIGNED-IN VIEW */}
        {user ? (
          emailVerified ? (
            <div>
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#070914] border border-white/8 mb-5">
                <button
                  type="button"
                  onClick={() => setAccountTab('profile')}
                  aria-pressed={accountTab === 'profile'}
                  className={`py-2 rounded-lg text-[13px] font-semibold transition-colors cursor-pointer ${
                    accountTab === 'profile'
                      ? 'bg-[#00F0FF] text-[#05070D]'
                      : 'text-[#A6B2CF] hover:text-white'
                  }`}
                >
                  Delivery Profile
                </button>
                <button
                  type="button"
                  onClick={() => setAccountTab('orders')}
                  aria-pressed={accountTab === 'orders'}
                  className={`py-2 rounded-lg text-[13px] font-semibold transition-colors cursor-pointer ${
                    accountTab === 'orders'
                      ? 'bg-[#00F0FF] text-[#05070D]'
                      : 'text-[#A6B2CF] hover:text-white'
                  }`}
                >
                  Orders
                </button>
              </div>

              {accountTab === 'profile' ? (
                <form onSubmit={handleSaveProfile} className="space-y-3.5">
                  <label className="block">
                    <span className="text-[12px] font-medium text-[#C8D4F0] mb-1.5 block">
                      Full Name
                    </span>
                    <div className="relative">
                      <User className="w-4 h-4 text-[#8B98B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                      <input
                        type="text"
                        required
                        maxLength={100}
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-[#070914] border border-white/12 text-[13.5px] text-white"
                      />
                    </div>
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="block">
                      <span className="text-[12px] font-medium text-[#C8D4F0] mb-1.5 block">
                        Phone Number
                      </span>
                      <div className="relative">
                        <Phone className="w-4 h-4 text-[#8B98B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                        <input
                          type="tel"
                          maxLength={32}
                          value={editPhone}
                          onChange={(e) => setEditPhone(e.target.value)}
                          placeholder="+234 800 000 0000"
                          className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-[#070914] border border-white/12 text-[13.5px] text-white placeholder-[#6D7A9C]"
                        />
                      </div>
                    </label>

                    <label className="block">
                      <span className="text-[12px] font-medium text-[#C8D4F0] mb-1.5 block">
                        Delivery State
                      </span>
                      <div className="relative">
                        <MapPin className="w-4 h-4 text-[#8B98B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                        <select
                          value={editState}
                          onChange={(e) => setEditState(e.target.value)}
                          className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#070914] border border-white/12 text-[13.5px] text-white cursor-pointer"
                        >
                          {NIGERIAN_STATES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </div>
                    </label>
                  </div>

                  <label className="block">
                    <span className="text-[12px] font-medium text-[#C8D4F0] mb-1.5 block">
                      Street Delivery Address
                    </span>
                    <div className="relative">
                      <Home className="w-4 h-4 text-[#8B98B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                      <input
                        type="text"
                        maxLength={200}
                        value={editAddress}
                        onChange={(e) => setEditAddress(e.target.value)}
                        placeholder="14 Admiralty Way, Lekki Phase 1"
                        className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-[#070914] border border-white/12 text-[13.5px] text-white placeholder-[#6D7A9C]"
                      />
                    </div>
                  </label>

                  {error && (
                    <div className="rounded-xl border border-[#FF2E93]/40 bg-[#FF2E93]/10 p-3 flex items-start gap-2.5 text-[12.5px] text-[#FFD3E8]">
                      <ShieldAlert className="w-4 h-4 text-[#FF2E93] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{error}</span>
                    </div>
                  )}
                  {statusMsg && (
                    <div className="rounded-xl border border-[#00F0FF]/35 bg-[#00F0FF]/10 p-3 flex items-start gap-2.5 text-[12.5px] text-[#E6FAFF]">
                      <Check className="w-4 h-4 text-[#00F0FF] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{statusMsg}</span>
                    </div>
                  )}

                  <div className="flex items-center gap-3 pt-1">
                    <button
                      type="submit"
                      disabled={busy}
                      className="flex-1 py-2.5 rounded-xl text-[13.5px] font-bold text-[#05070D] bg-[#00F0FF] hover:bg-[#52F5FF] disabled:opacity-60 cursor-pointer min-h-[44px] neon-glow-btn"
                    >
                      {busy ? 'Saving...' : 'Save Details'}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleSignOut}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-white/14 bg-[#101426] text-[13px] font-semibold text-[#D8E2F8] hover:border-[#FF2E93] hover:text-[#FF8DC2] cursor-pointer min-h-[44px]"
                    >
                      <LogOut className="w-4 h-4" aria-hidden="true" />
                      Sign Out
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-3">
                  {orders.length === 0 ? (
                    <div className="rounded-2xl border border-white/8 bg-[#070914] p-8 text-center text-[#A6B2CF]">
                      <Package className="w-7 h-7 opacity-40 mx-auto mb-2" aria-hidden="true" />
                      <p className="text-[14px] font-semibold text-white">No orders yet</p>
                      <p className="text-[12.5px] mt-1">
                        Orders you place while signed in will appear here automatically.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                      {orders.map((ord) => (
                        <div
                          key={ord.orderId}
                          className="rounded-2xl border border-white/10 bg-[#070914] p-4 text-[12.5px]"
                        >
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <span className="font-mono font-bold text-[#00F0FF]">{ord.orderNo}</span>
                            <span className="text-[11px] uppercase tracking-wider font-semibold text-[#FF8DC2]">
                              {ord.status}
                            </span>
                          </div>
                          <p className="text-[#E9EFFD] line-clamp-2">{ord.itemsSummary}</p>
                          <div className="mt-2.5 pt-2 border-t border-white/8 flex items-center justify-between gap-2 text-[#98A6C7]">
                            <span>{ord.createdAtLabel} · {ord.deliveryLabel}</span>
                            <span className="font-mono tabular-nums font-bold text-white">
                              {formatRawNaira(ord.totalNgn)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleSignOut}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl border border-white/14 bg-[#101426] text-[13px] font-semibold text-[#D8E2F8] hover:border-[#FF2E93] hover:text-[#FF8DC2] cursor-pointer min-h-[42px]"
                  >
                    <LogOut className="w-4 h-4" aria-hidden="true" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[#00F0FF]/35 bg-[#00F0FF]/10 p-4 text-[13px] text-[#E6FAFF]">
                <p className="font-semibold text-white mb-1">Verify your email to enable cloud sync</p>
                <p className="text-[#CFE9F0]">
                  We sent a verification link to <span className="font-mono">{user.email}</span>.
                  Open it, then click refresh below.
                </p>
              </div>
              {error && (
                <div className="rounded-xl border border-[#FF2E93]/40 bg-[#FF2E93]/10 p-3 text-[12.5px] text-[#FFD3E8]">
                  {error}
                </div>
              )}
              {statusMsg && (
                <div className="rounded-xl border border-[#00F0FF]/35 bg-[#00F0FF]/10 p-3 text-[12.5px] text-[#E6FAFF]">
                  {statusMsg}
                </div>
              )}
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleRefreshVerified}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#00F0FF] text-[#05070D] text-[13px] font-bold cursor-pointer min-h-[44px] neon-glow-btn"
                >
                  <RefreshCw className={`w-4 h-4 ${busy ? 'animate-spin' : ''}`} aria-hidden="true" />
                  I&apos;ve Verified
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleResend}
                  className="px-4 py-2.5 rounded-xl border border-white/14 bg-[#101426] text-[13px] font-semibold text-white cursor-pointer min-h-[44px]"
                >
                  Resend
                </button>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={handleSignOut}
                className="w-full py-2.5 rounded-xl border border-white/12 text-[13px] text-[#A6B2CF] hover:text-white cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          )
        ) : (
          /* SIGNED-OUT VIEW */
          <div>
            {/* Primary 1-Click Google Sign-In */}
            <button
              type="button"
              disabled={busy}
              onClick={handleGoogle}
              className="w-full flex items-center justify-center gap-2.5 py-3 px-4 rounded-xl bg-white text-[#0A0D1B] text-[13.5px] font-bold hover:bg-[#EAF1FF] transition-colors cursor-pointer disabled:opacity-60 min-h-[46px]"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.27 14.29A7.18 7.18 0 0 1 4.89 12c0-.79.14-1.57.38-2.29V6.62H1.29A11.96 11.96 0 0 0 0 12c0 1.94.46 3.77 1.29 5.38l3.98-3.09z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                />
              </svg>
              Continue with Google
            </button>

            <div className="my-4 flex items-center gap-3 text-[11.5px] text-[#7D8AAD]">
              <div className="flex-1 h-px bg-white/10" />
              <span>or with email</span>
              <div className="flex-1 h-px bg-white/10" />
            </div>

            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#070914] border border-white/8 mb-4">
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setError(null);
                  setStatusMsg(null);
                }}
                aria-pressed={mode === 'signin'}
                className={`py-2 rounded-lg text-[13px] font-semibold transition-colors cursor-pointer ${
                  mode === 'signin'
                    ? 'bg-[#00F0FF] text-[#05070D]'
                    : 'text-[#A6B2CF] hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError(null);
                  setStatusMsg(null);
                }}
                aria-pressed={mode === 'signup'}
                className={`py-2 rounded-lg text-[13px] font-semibold transition-colors cursor-pointer ${
                  mode === 'signup'
                    ? 'bg-[#00F0FF] text-[#05070D]'
                    : 'text-[#A6B2CF] hover:text-white'
                }`}
              >
                Sign Up
              </button>
            </div>

            <form onSubmit={handleEmailSubmit} className="space-y-3.5">
              {mode === 'signup' && (
                <label className="block">
                  <span className="text-[12px] font-medium text-[#C8D4F0] mb-1.5 block">
                    Full Name
                  </span>
                  <div className="relative">
                    <User
                      className="w-4 h-4 text-[#8B98B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      required
                      maxLength={100}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Chidi Okafor"
                      className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-[#070914] border border-white/12 text-[13.5px] text-white placeholder-[#6D7A9C]"
                    />
                  </div>
                </label>
              )}

              <label className="block">
                <span className="text-[12px] font-medium text-[#C8D4F0] mb-1.5 block">
                  Email Address
                </span>
                <div className="relative">
                  <Mail
                    className="w-4 h-4 text-[#8B98B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="email"
                    required
                    maxLength={150}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-[#070914] border border-white/12 text-[13.5px] text-white placeholder-[#6D7A9C]"
                  />
                </div>
              </label>

              {mode === 'signup' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-[12px] font-medium text-[#C8D4F0] mb-1.5 block">
                      Phone Number
                    </span>
                    <div className="relative">
                      <Phone
                        className="w-4 h-4 text-[#8B98B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        type="tel"
                        required
                        maxLength={32}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+234 800 000 0000"
                        className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-[#070914] border border-white/12 text-[13.5px] text-white placeholder-[#6D7A9C]"
                      />
                    </div>
                  </label>

                  <label className="block">
                    <span className="text-[12px] font-medium text-[#C8D4F0] mb-1.5 block">
                      Delivery State
                    </span>
                    <div className="relative">
                      <MapPin
                        className="w-4 h-4 text-[#8B98B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <select
                        value={state}
                        onChange={(e) => setState(e.target.value)}
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#070914] border border-white/12 text-[13.5px] text-white cursor-pointer"
                      >
                        {NIGERIAN_STATES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                  </label>
                </div>
              )}

              <label className="block">
                <span className="text-[12px] font-medium text-[#C8D4F0] mb-1.5 block">
                  Password
                </span>
                <div className="relative">
                  <Lock
                    className="w-4 h-4 text-[#8B98B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-[#070914] border border-white/12 text-[13.5px] text-white placeholder-[#6D7A9C]"
                  />
                </div>
              </label>

              {error && (
                <div className="rounded-xl border border-[#FF2E93]/40 bg-[#FF2E93]/10 p-3 flex items-start gap-2.5 text-[12.5px] text-[#FFD3E8]">
                  <ShieldAlert className="w-4 h-4 text-[#FF2E93] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              {statusMsg && (
                <div className="rounded-xl border border-[#00F0FF]/35 bg-[#00F0FF]/10 p-3 flex items-start gap-2.5 text-[12.5px] text-[#E6FAFF]">
                  <Check className="w-4 h-4 text-[#00F0FF] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{statusMsg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full py-3 rounded-xl text-[14px] font-bold text-[#05070D] bg-[#00F0FF] hover:bg-[#52F5FF] transition-colors cursor-pointer disabled:opacity-60 min-h-[46px] neon-glow-btn"
              >
                {busy
                  ? 'Please wait...'
                  : mode === 'signin'
                  ? 'Sign In'
                  : 'Create Account'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
