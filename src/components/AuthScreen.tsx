import React, { useState } from 'react';
import { ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { ASSET_IMAGES, DEMO_USER } from '../data/seedData';
import { StoredAccount, UserProfile } from '../types/canecare';
import { generateSalt, hashPassword, loadAccounts, saveAccounts } from '../utils/storage';
import { SafeImage } from './SafeImage';

interface AuthScreenProps {
  initialMode: 'login' | 'signup';
  onBack: () => void;
  onAuthenticated: (user: UserProfile) => void;
}

export function AuthScreen({ initialMode, onBack, onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [name, setName] = useState('');
  const [farmName, setFarmName] = useState('');
  const [acreage, setAcreage] = useState('40');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const resetFormError = () => setError('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError('Enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const accounts = loadAccounts();

      if (mode === 'signup') {
        if (name.trim().length < 2) {
          setError('Enter your full name.');
          setSubmitting(false);
          return;
        }
        if (farmName.trim().length < 2) {
          setError('Enter your farm or estate name.');
          setSubmitting(false);
          return;
        }
        const parsedAcres = Number(acreage);
        if (!Number.isFinite(parsedAcres) || parsedAcres <= 0 || parsedAcres > 50000) {
          setError('Enter a valid acreage between 1 and 50,000.');
          setSubmitting(false);
          return;
        }
        if (password !== confirmPassword) {
          setError('Passwords do not match.');
          setSubmitting(false);
          return;
        }
        if (accounts.some((acc) => acc.email === normalizedEmail)) {
          setError('An account with this email already exists. Switch to Sign In.');
          setSubmitting(false);
          return;
        }

        const salt = generateSalt();
        const passwordHash = await hashPassword(password, salt);
        const account: StoredAccount = {
          id: `usr-${Date.now()}`,
          name: name.trim(),
          email: normalizedEmail,
          farmName: farmName.trim(),
          acreage: Math.round(parsedAcres),
          passwordHash,
          salt,
          createdAt: new Date().toISOString(),
        };

        saveAccounts([...accounts, account]);
        onAuthenticated({
          id: account.id,
          name: account.name,
          email: account.email,
          farmName: account.farmName,
          acreage: account.acreage,
          role: 'Farm Owner',
        });
      } else {
        const account = accounts.find((acc) => acc.email === normalizedEmail);
        if (!account) {
          setError('No local account found for this email. Create an account or try the Demo Farm.');
          setSubmitting(false);
          return;
        }
        const candidateHash = await hashPassword(password, account.salt);
        if (candidateHash !== account.passwordHash) {
          setError('Incorrect password. Please try again.');
          setSubmitting(false);
          return;
        }
        onAuthenticated({
          id: account.id,
          name: account.name,
          email: account.email,
          farmName: account.farmName,
          acreage: account.acreage,
          role: 'Farm Owner',
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F7F4] lg:grid lg:grid-cols-12">
      {/* Left Visual Column */}
      <div className="relative hidden overflow-hidden lg:col-span-5 lg:block">
        <SafeImage
          src={ASSET_IMAGES.authMist}
          alt="Tall sugarcane stalks with morning dew and precision drip line"
          className="h-full w-full object-cover"
          fallbackLabel="CaneCare"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0E1A12]/85 via-[#0E1A12]/35 to-[#0E1A12]/25" />
        <div className="absolute inset-x-0 top-0 p-10">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm font-medium text-white/90 transition-colors hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
            Back to overview
          </button>
        </div>
        <div className="absolute inset-x-0 bottom-0 p-10 text-white">
          <p className="font-display text-2xl font-semibold tracking-tight">CaneCare</p>
          <p className="mt-2 max-w-[38ch] text-sm leading-relaxed text-white/85">
            Monitor soil moisture, control irrigation blocks, review water efficiency, and act on
            rainfall or tank level alerts from one place.
          </p>
        </div>
      </div>

      {/* Right Form Column */}
      <div className="flex min-h-screen flex-col justify-between px-6 py-8 sm:px-10 lg:col-span-7 lg:px-16">
        <div className="flex items-center justify-between lg:hidden">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#4E5F54] hover:text-[#142018]"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
            Back
          </button>
          <span className="font-display text-lg font-bold text-[#142018]">CaneCare</span>
        </div>

        <div className="mx-auto my-auto w-full max-w-[420px] py-10">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#142018]">
            {mode === 'login' ? 'Sign in to your farm' : 'Create your farm account'}
          </h1>
          <p className="mt-2 text-sm text-[#4E5F54]">
            {mode === 'login'
              ? 'Access live probes, drip schedules, and water usage logs.'
              : 'Configure your sugarcane estate to begin tracking soil moisture and water use.'}
          </p>

          {/* Segmented Auth Mode Switch */}
          <div
            role="tablist"
            aria-label="Authentication mode"
            className="mt-6 grid grid-cols-2 gap-1 rounded-lg bg-[#EFF2EC] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => {
                setMode('login');
                resetFormError();
              }}
              className={`min-h-[38px] rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                mode === 'login'
                  ? 'bg-white text-[#142018] shadow-sm'
                  : 'text-[#4E5F54] hover:text-[#142018]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              onClick={() => {
                setMode('signup');
                resetFormError();
              }}
              className={`min-h-[38px] rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                mode === 'signup'
                  ? 'bg-white text-[#142018] shadow-sm'
                  : 'text-[#4E5F54] hover:text-[#142018]'
              }`}
            >
              Sign Up
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            {mode === 'signup' && (
              <>
                <div>
                  <label htmlFor="auth-name" className="block text-sm font-medium text-[#142018]">
                    Full name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ananya Patil"
                    className="mt-1.5 block w-full rounded-lg border border-[#DDE2DA] bg-white px-3.5 py-2.5 text-sm text-[#142018] placeholder:text-[#6A7B70]/70 transition-colors focus:border-[#1A6B3C] focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="auth-farm"
                      className="block text-sm font-medium text-[#142018]"
                    >
                      Farm name
                    </label>
                    <input
                      id="auth-farm"
                      type="text"
                      required
                      value={farmName}
                      onChange={(e) => setFarmName(e.target.value)}
                      placeholder="Riverbend Cane Farm"
                      className="mt-1.5 block w-full rounded-lg border border-[#DDE2DA] bg-white px-3.5 py-2.5 text-sm text-[#142018] placeholder:text-[#6A7B70]/70 transition-colors focus:border-[#1A6B3C] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="auth-acres"
                      className="block text-sm font-medium text-[#142018]"
                    >
                      Acres
                    </label>
                    <input
                      id="auth-acres"
                      type="number"
                      min="1"
                      max="50000"
                      required
                      value={acreage}
                      onChange={(e) => setAcreage(e.target.value)}
                      className="mt-1.5 block w-full rounded-lg border border-[#DDE2DA] bg-white px-3.5 py-2.5 font-mono text-sm text-[#142018] tabular-nums transition-colors focus:border-[#1A6B3C] focus:outline-none"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-sm font-medium text-[#142018]">
                Email address
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@farmestate.com"
                className="mt-1.5 block w-full rounded-lg border border-[#DDE2DA] bg-white px-3.5 py-2.5 text-sm text-[#142018] placeholder:text-[#6A7B70]/70 transition-colors focus:border-[#1A6B3C] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-sm font-medium text-[#142018]">
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="block w-full rounded-lg border border-[#DDE2DA] bg-white px-3.5 py-2.5 pr-10 text-sm text-[#142018] placeholder:text-[#6A7B70]/70 transition-colors focus:border-[#1A6B3C] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-[#6A7B70] hover:text-[#142018]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {mode === 'signup' && (
              <div>
                <label
                  htmlFor="auth-confirm"
                  className="block text-sm font-medium text-[#142018]"
                >
                  Confirm password
                </label>
                <input
                  id="auth-confirm"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="mt-1.5 block w-full rounded-lg border border-[#DDE2DA] bg-white px-3.5 py-2.5 text-sm text-[#142018] placeholder:text-[#6A7B70]/70 transition-colors focus:border-[#1A6B3C] focus:outline-none"
                />
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-[#BE3426]/25 bg-[#FBEAE8] px-3.5 py-2.5 text-sm text-[#962419]"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 min-h-[44px] w-full rounded-lg bg-[#1A6B3C] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#145630] disabled:opacity-60"
            >
              {submitting
                ? mode === 'login'
                  ? 'Signing in…'
                  : 'Creating account…'
                : mode === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
            </button>
          </form>

          <div className="my-6 flex items-center gap-3 text-xs text-[#6A7B70]">
            <span className="h-px flex-1 bg-[#DDE2DA]" />
            <span>or explore immediately</span>
            <span className="h-px flex-1 bg-[#DDE2DA]" />
          </div>

          <button
            type="button"
            onClick={() => onAuthenticated(DEMO_USER)}
            className="min-h-[44px] w-full rounded-lg border border-[#DDE2DA] bg-white px-4 py-2.5 text-sm font-medium text-[#142018] transition-colors hover:bg-[#EFF2EC]"
          >
            Continue as Demo Grower (Greenleaf Estates)
          </button>
        </div>

        <p className="text-center text-xs text-[#6A7B70]">
          Accounts and farm data are saved locally in this browser session.
        </p>
      </div>
    </div>
  );
}
