import React, { useState } from 'react';
import { Eye, EyeOff, KeyRound, Lock, MailCheck, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { publicAssetPath } from '../types/domain';

interface PortalLoginViewProps {
  portalType: 'admin' | 'client';
  onSwitchWorkspace: (target: 'public' | 'admin' | 'client') => void;
  verificationMode?: boolean;
}

type AuthFormMode = 'signin' | 'register' | 'reset';

export const PortalLoginView: React.FC<PortalLoginViewProps> = ({
  portalType,
  onSwitchWorkspace,
  verificationMode = false,
}) => {
  const {
    firebaseUser,
    authError,
    clearAuthError,
    signInWithGoogle,
    signInWithCredentials,
    registerWithCredentials,
    sendPasswordReset,
    resendVerificationEmail,
    refreshAuthSession,
    signOut,
  } = useAuth();

  const [mode, setMode] = useState<AuthFormMode>('signin');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [showConsoleGuide, setShowConsoleGuide] = useState(false);

  const isAdminPortal = portalType === 'admin';

  if (verificationMode && firebaseUser) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-8 space-y-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-lg bg-[#e8f0fe] text-[#0B3D91] flex items-center justify-center shrink-0">
              <MailCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-semibold text-[#0B3D91]">
                {isAdminPortal ? 'admin.futurefusioninfotech.com' : 'client.futurefusioninfotech.com'}
              </div>
              <h1 className="text-xl font-bold text-slate-900">Verify Your Email Address</h1>
            </div>
          </div>

          <p className="text-sm text-slate-600 leading-relaxed">
            You are signed in as <strong>{firebaseUser.email}</strong>. Please click the verification link sent to your inbox so Firestore security rules can unlock your workspace data.
          </p>

          {infoMessage && (
            <div className="p-3 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg">
              {infoMessage}
            </div>
          )}

          {authError && (
            <div className="p-3 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg">
              {authError}
            </div>
          )}

          <div className="space-y-2.5">
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                setInfoMessage(null);
                try {
                  const ok = await refreshAuthSession();
                  if (!ok) {
                    setInfoMessage('Email is not verified yet. Please click the link in your inbox, then click Refresh again.');
                  }
                } finally {
                  setBusy(false);
                }
              }}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-[#0B3D91] text-white text-sm font-semibold rounded-lg hover:bg-[#072863] disabled:opacity-50"
            >
              <RefreshCw className="w-4 h-4" /> I&apos;ve Verified — Continue
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                const res = await resendVerificationEmail();
                setBusy(false);
                if (res.ok) {
                  setInfoMessage(`Verification link resent to ${firebaseUser.email}. Check your inbox or spam folder.`);
                } else if (res.error) {
                  setInfoMessage(res.error);
                }
              }}
              className="w-full py-2.5 px-4 border border-slate-300 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-50"
            >
              Resend Verification Email
            </button>

            <button
              type="button"
              onClick={signInWithGoogle}
              className="w-full py-2.5 px-4 border border-slate-300 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-50"
            >
              Or Sign in with Google
            </button>

            <div className="flex items-center justify-between pt-2 text-xs">
              <button
                type="button"
                onClick={() => onSwitchWorkspace('public')}
                className="font-semibold text-[#0B3D91] hover:underline"
              >
                ← Back to Company Website
              </button>
              <button
                type="button"
                onClick={signOut}
                className="font-semibold text-slate-500 hover:text-slate-800"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setInfoMessage(null);
    setShowConsoleGuide(false);
    setBusy(true);

    try {
      if (mode === 'signin') {
        const res = await signInWithCredentials(identifier, password);
        if (res.providerNotEnabled) setShowConsoleGuide(true);
        if (res.ok) setPassword('');
      } else if (mode === 'register') {
        const res = await registerWithCredentials(identifier, password, displayName);
        if (res.providerNotEnabled) setShowConsoleGuide(true);
        if (res.ok) {
          setPassword('');
          setInfoMessage('Account created. A verification email has been sent to your inbox.');
        }
      } else {
        const res = await sendPasswordReset(identifier);
        if (res.providerNotEnabled) setShowConsoleGuide(true);
        if (res.ok) {
          setInfoMessage('Password reset email sent. Check your inbox to set a new password.');
        }
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-8 space-y-5 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-[#0B3D91] mb-1">
              {isAdminPortal ? 'admin.futurefusioninfotech.com' : 'client.futurefusioninfotech.com'}
            </div>
            <h1 className="text-2xl font-bold text-slate-900">
              {isAdminPortal ? 'Admin CRM Sign In' : 'Client Portal Sign In'}
            </h1>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              {isAdminPortal
                ? 'Sign in with your staff username/email and password or Google Workspace account to manage enquiries, client logins, projects, quotation PDFs, and Razorpay payments.'
                : 'Sign in with your registered username/email and password or Google account to track your projects, Total Value / Advance / Balance, pay via Razorpay, and send feedback.'}
            </p>
          </div>
          <div className="w-10 h-10 rounded-lg bg-[#e8f0fe] text-[#0B3D91] flex items-center justify-center shrink-0">
            {isAdminPortal ? <Lock className="w-5 h-5" /> : <KeyRound className="w-5 h-5" />}
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg text-xs font-semibold">
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              clearAuthError();
              setInfoMessage(null);
            }}
            className={`py-1.5 rounded-md transition-colors ${
              mode === 'signin' ? 'bg-white text-[#0B3D91] shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              clearAuthError();
              setInfoMessage(null);
            }}
            className={`py-1.5 rounded-md transition-colors ${
              mode === 'register' ? 'bg-white text-[#0B3D91] shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Register
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('reset');
              clearAuthError();
              setInfoMessage(null);
            }}
            className={`py-1.5 rounded-md transition-colors ${
              mode === 'reset' ? 'bg-white text-[#0B3D91] shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Reset Password
          </button>
        </div>

        {authError && (
          <div className="p-3 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg">
            {authError}
          </div>
        )}

        {infoMessage && (
          <div className="p-3 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg">
            {infoMessage}
          </div>
        )}

        {showConsoleGuide && (
          <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 space-y-1.5">
            <div className="font-bold">Enable Email/Password in Firebase Console</div>
            <ol className="list-decimal pl-4 space-y-0.5 text-[11px]">
              <li>Open Firebase Console for project <strong>integral-equinox-6klwk</strong>.</li>
              <li>Go to <strong>Authentication → Sign-in method</strong>.</li>
              <li>Click <strong>Add new provider → Email/Password</strong> and turn it <strong>Enable</strong>.</li>
            </ol>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'register' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                placeholder="Enter your name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Username or Email Address
            </label>
            <input
              type="text"
              required
              autoComplete="username"
              placeholder={isAdminPortal ? 'staff@company.com or username' : 'client@company.com or username'}
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
            />
          </div>

          {mode !== 'reset' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  placeholder="Enter password (min 6 characters)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-3.5 pr-10 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full py-2.5 px-4 bg-[#0B3D91] text-white text-sm font-semibold rounded-lg hover:bg-[#072863] transition-colors disabled:opacity-50"
          >
            {busy
              ? 'Processing...'
              : mode === 'signin'
              ? isAdminPortal
                ? 'Sign In to Admin Console'
                : 'Sign In to Client Portal'
              : mode === 'register'
              ? 'Create Account & Send Verification'
              : 'Send Password Reset Link'}
          </button>
        </form>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-slate-200" />
          <span className="shrink mx-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            or continue with
          </span>
          <div className="flex-grow border-t border-slate-200" />
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={signInWithGoogle}
            className="w-full py-2.5 px-4 bg-white text-slate-800 text-xs font-semibold border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
          >
            Sign in with Google
          </button>
          <button
            type="button"
            onClick={() => onSwitchWorkspace(isAdminPortal ? 'client' : 'admin')}
            className="w-full py-2 px-4 bg-slate-50 text-slate-700 text-xs font-semibold border border-slate-200 rounded-lg hover:bg-slate-100"
          >
            {isAdminPortal
              ? 'Open Customer Portal (client.futurefusioninfotech.com)'
              : 'Staff / Admin Console (admin.futurefusioninfotech.com)'}
          </button>
          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={() => onSwitchWorkspace('public')}
              className="text-xs font-semibold text-[#0B3D91] hover:underline"
            >
              ← Back to Company Website
            </button>
            <a
              href={publicAssetPath('demo-share.html')}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-semibold text-slate-500 hover:text-slate-800 hover:underline"
            >
              Share Demo Link
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
