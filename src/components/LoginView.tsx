import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckSquare,
  Eye,
  EyeOff,
  Kanban,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { FIREBASE_PROJECT_ID } from '../lib/firebase.ts';
import { USER_PROFILE_LIMITS } from '../lib/userProfile.ts';
import { LanguageToggleButton } from './LanguageToggleButton.tsx';

const HERO_IMAGE = '/src/assets/images/crm_login_architecture_1795698692745.jpg';

type AuthMode = 'signin' | 'register' | 'reset';

export function LoginView() {
  const {
    loginWithGoogle,
    loginWithEmail,
    registerWithEmail,
    sendPasswordReset,
    signingIn,
    signingInMethod,
    authError,
    authNotice,
    emailAuthNotEnabled,
    clearAuthFeedback,
  } = useAuth();
  const { t } = useLanguage();

  const [imgError, setImgError] = useState(false);
  const [mode, setMode] = useState<AuthMode>('signin');
  const [showPassword, setShowPassword] = useState(false);

  const [displayName, setDisplayName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [localValidationError, setLocalValidationError] = useState<string | null>(
    null
  );

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setLocalValidationError(null);
    clearAuthFeedback();
  };

  const handleSignInSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalValidationError(null);
    const trimmedEmail = email.trim();
    if (!USER_PROFILE_LIMITS.EMAIL_REGEX.test(trimmedEmail)) {
      setLocalValidationError(t.auth.emailRequired);
      return;
    }
    if (password.length < 6) {
      setLocalValidationError(t.auth.invalidCredentials);
      return;
    }
    await loginWithEmail(trimmedEmail, password);
  };

  const handleRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalValidationError(null);

    const trimmedName = displayName.trim();
    const trimmedEmail = email.trim();
    if (!trimmedName) {
      setLocalValidationError(t.auth.nameRequired);
      return;
    }
    if (!USER_PROFILE_LIMITS.EMAIL_REGEX.test(trimmedEmail)) {
      setLocalValidationError(t.auth.emailRequired);
      return;
    }
    if (password.length < 8) {
      setLocalValidationError(t.auth.passwordTooShort);
      return;
    }
    if (password !== confirmPassword) {
      setLocalValidationError(t.auth.passwordsMismatch);
      return;
    }

    await registerWithEmail({
      displayName: trimmedName,
      companyName: companyName.trim(),
      email: trimmedEmail,
      password,
    });
  };

  const handleResetSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalValidationError(null);
    const trimmedEmail = email.trim();
    if (!USER_PROFILE_LIMITS.EMAIL_REGEX.test(trimmedEmail)) {
      setLocalValidationError(t.auth.emailRequired);
      return;
    }
    await sendPasswordReset(trimmedEmail);
  };

  const displayedError = localValidationError || authError;

  return (
    <div className="min-h-screen bg-slate-50 grid grid-cols-1 lg:grid-cols-12">
      {/* Left column: Brand + Local & Google Sign-in */}
      <div className="lg:col-span-6 xl:col-span-5 flex flex-col justify-between px-6 py-8 sm:px-12 lg:px-14 bg-white border-r border-slate-200">
        <div className="flex items-center justify-between gap-4">
          <span className="text-xl font-bold tracking-tight text-slate-900 font-display">
            {t.appName}
          </span>
          <LanguageToggleButton />
        </div>

        <div className="my-8 max-w-md w-full mx-auto lg:mx-0">
          <p className="text-xs font-medium text-slate-500 mb-2">
            {t.login.eyebrow}
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 leading-tight mb-2.5">
            {t.login.headline}
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed mb-6">
            {t.login.subtitle}
          </p>

          {mode !== 'reset' ? (
            <>
              {/* Segmented mode switch: Sign In / Create Account */}
              <div
                role="tablist"
                aria-label={t.login.tabSignIn}
                className="grid grid-cols-2 p-1 bg-slate-100 rounded-lg border border-slate-200 mb-5"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'signin'}
                  onClick={() => switchMode('signin')}
                  className={`py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    mode === 'signin'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.login.tabSignIn}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'register'}
                  onClick={() => switchMode('register')}
                  className={`py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    mode === 'register'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.login.tabRegister}
                </button>
              </div>

              {mode === 'signin' ? (
                <form onSubmit={handleSignInSubmit} className="space-y-3.5" noValidate>
                  <div>
                    <label
                      htmlFor="login-email"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      {t.login.emailLabel}
                    </label>
                    <input
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      required
                      maxLength={USER_PROFILE_LIMITS.EMAIL_MAX}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={t.login.emailPlaceholder}
                      className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label
                        htmlFor="login-password"
                        className="block text-xs font-medium text-slate-700"
                      >
                        {t.login.passwordLabel}
                      </label>
                      <button
                        type="button"
                        onClick={() => switchMode('reset')}
                        className="text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
                      >
                        {t.login.forgotPassword}
                      </button>
                    </div>
                    <div className="relative">
                      <input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={t.login.passwordPlaceholder}
                        className="w-full pl-3.5 pr-10 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={
                          showPassword ? t.login.hidePassword : t.login.showPassword
                        }
                        className="absolute inset-y-0 right-0 px-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={signingIn}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 text-white text-sm font-medium rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2"
                  >
                    <span>
                      {signingInMethod === 'password'
                        ? t.login.signingIn
                        : t.login.signInSubmit}
                    </span>
                    {signingInMethod !== 'password' && (
                      <ArrowRight className="w-4 h-4 shrink-0" />
                    )}
                  </button>
                </form>
              ) : (
                <form
                  onSubmit={handleRegisterSubmit}
                  className="space-y-3"
                  noValidate
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="register-name"
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        {t.login.fullNameLabel}
                      </label>
                      <input
                        id="register-name"
                        type="text"
                        autoComplete="name"
                        required
                        maxLength={USER_PROFILE_LIMITS.DISPLAY_NAME_MAX}
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder={t.login.fullNamePlaceholder}
                        className="w-full px-3.5 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="register-company"
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        {t.login.companyLabel}
                      </label>
                      <input
                        id="register-company"
                        type="text"
                        autoComplete="organization"
                        maxLength={USER_PROFILE_LIMITS.COMPANY_NAME_MAX}
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder={t.login.companyPlaceholder}
                        className="w-full px-3.5 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="register-email"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      {t.login.emailLabel}
                    </label>
                    <input
                      id="register-email"
                      type="email"
                      autoComplete="email"
                      required
                      maxLength={USER_PROFILE_LIMITS.EMAIL_MAX}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={t.login.emailPlaceholder}
                      className="w-full px-3.5 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="register-password"
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        {t.login.passwordLabel}
                      </label>
                      <div className="relative">
                        <input
                          id="register-password"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          required
                          minLength={8}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder={t.login.passwordPlaceholder}
                          className="w-full pl-3.5 pr-9 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={
                            showPassword
                              ? t.login.hidePassword
                              : t.login.showPassword
                          }
                          className="absolute inset-y-0 right-0 px-2.5 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                        >
                          {showPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label
                        htmlFor="register-confirm-password"
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        {t.login.confirmPasswordLabel}
                      </label>
                      <input
                        id="register-confirm-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        required
                        minLength={8}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder={t.login.confirmPasswordPlaceholder}
                        className="w-full px-3.5 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                      />
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-500">
                    {t.login.passwordHint}
                  </p>

                  <button
                    type="submit"
                    disabled={signingIn}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 text-white text-sm font-medium rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2"
                  >
                    <span>
                      {signingInMethod === 'register'
                        ? t.login.registering
                        : t.login.registerSubmit}
                    </span>
                    {signingInMethod !== 'register' && (
                      <ArrowRight className="w-4 h-4 shrink-0" />
                    )}
                  </button>
                </form>
              )}

              {/* Divider */}
              <div className="my-5 flex items-center gap-3">
                <div className="h-px flex-1 bg-slate-200" />
                <span className="text-xs text-slate-400">
                  {t.login.orContinueWith}
                </span>
                <div className="h-px flex-1 bg-slate-200" />
              </div>

              {/* Google Sign-In button */}
              <button
                type="button"
                onClick={loginWithGoogle}
                disabled={signingIn}
                className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-2.5 bg-white hover:bg-slate-50 disabled:bg-slate-100 text-slate-800 text-sm font-medium border border-slate-300 rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2 whitespace-nowrap"
              >
                <svg
                  className="w-4 h-4 shrink-0 text-slate-700"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    fill="currentColor"
                    d="M21.35 11.1h-9.18v2.92h5.27c-.23 1.48-1.69 4.35-5.27 4.35-3.17 0-5.76-2.62-5.76-5.87s2.59-5.87 5.76-5.87c1.81 0 3.01.77 3.7 1.43l2.52-2.44C16.77 4.1 14.68 3.2 12.17 3.2 7.21 3.2 3.2 7.21 3.2 12.5s4.01 9.3 8.97 9.3c5.18 0 8.61-3.64 8.61-8.77 0-.59-.07-1.04-.15-1.93z"
                  />
                </svg>
                <span>
                  {signingInMethod === 'google'
                    ? t.login.connectingGoogle
                    : t.login.continueGoogle}
                </span>
              </button>
            </>
          ) : (
            <div className="p-5 bg-slate-50 border border-slate-200 rounded-lg">
              <button
                type="button"
                onClick={() => switchMode('signin')}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 mb-3 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{t.login.backToSignIn}</span>
              </button>
              <h2 className="text-base font-semibold text-slate-900">
                {t.login.resetTitle}
              </h2>
              <p className="text-xs text-slate-600 mt-1 mb-4 leading-relaxed">
                {t.login.resetSubtitle}
              </p>
              <form onSubmit={handleResetSubmit} className="space-y-3" noValidate>
                <div>
                  <label
                    htmlFor="reset-email"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    {t.login.emailLabel}
                  </label>
                  <input
                    id="reset-email"
                    type="email"
                    autoComplete="email"
                    required
                    maxLength={USER_PROFILE_LIMITS.EMAIL_MAX}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t.login.emailPlaceholder}
                    className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                  />
                </div>
                <button
                  type="submit"
                  disabled={signingIn}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 text-white text-sm font-medium rounded-lg transition-colors cursor-pointer"
                >
                  <span>
                    {signingInMethod === 'reset'
                      ? t.login.sendingReset
                      : t.login.resetSubmit}
                  </span>
                </button>
              </form>
            </div>
          )}

          {authNotice && (
            <div
              role="status"
              className="mt-4 p-3.5 text-xs text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg leading-relaxed"
            >
              {authNotice}
            </div>
          )}

          {displayedError && (
            <div
              role="alert"
              className="mt-4 p-3.5 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg leading-relaxed space-y-1.5"
            >
              <p>{displayedError}</p>
              {emailAuthNotEnabled && (
                <p className="text-[11px] text-red-700">
                  {t.auth.operationNotAllowedHint}{' '}
                  <a
                    href={`https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/authentication/providers`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline font-medium hover:text-red-900"
                  >
                    Firebase Console
                  </a>
                </p>
              )}
            </div>
          )}

          <div className="mt-8 pt-6 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex items-start gap-2.5">
              <Kanban className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-medium text-slate-900">
                  {t.login.feature1Title}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                  {t.login.feature1Desc}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Building2 className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-medium text-slate-900">
                  {t.login.feature2Title}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                  {t.login.feature2Desc}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Users className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-medium text-slate-900">
                  {t.login.feature3Title}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                  {t.login.feature3Desc}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <CheckSquare className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-medium text-slate-900">
                  {t.login.feature4Title}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                  {t.login.feature4Desc}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="text-xs text-slate-500">{t.login.footerNote}</div>
      </div>

      {/* Right column: Architectural visual */}
      <div className="hidden lg:block lg:col-span-6 xl:col-span-7 relative bg-slate-900 overflow-hidden">
        {!imgError ? (
          <img
            src={HERO_IMAGE}
            alt={t.login.heroAlt}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/25 to-transparent flex flex-col justify-end p-12 xl:p-16">
          <div className="max-w-lg">
            <p className="text-lg xl:text-xl font-medium text-white leading-snug">
              {t.login.heroQuote}
            </p>
            <div className="mt-4 flex items-center gap-3 text-xs text-slate-300">
              <span>{t.login.heroTag1}</span>
              <span aria-hidden="true">·</span>
              <span>{t.login.heroTag2}</span>
              <span aria-hidden="true">·</span>
              <span>{t.login.heroTag3}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
