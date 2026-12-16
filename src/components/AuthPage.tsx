import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Upload } from 'lucide-react';
import { ApiError, loginUser, registerUser } from '../api/client';
import { EDITORIAL_IMAGES } from '../types';
import type { User } from '../types';
import { EditorialImage } from './EditorialImage';
import { UserAvatar } from './UserAvatar';

interface AuthPageProps {
  mode: 'login' | 'signup';
  redirectNotice?: string | null;
  onSwitchMode: (mode: 'login' | 'signup') => void;
  onBackToLanding: () => void;
  onAuthenticated: (user: User, token: string, mode: 'login' | 'signup') => void;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function AuthPage({
  mode,
  redirectNotice,
  onSwitchMode,
  onBackToLanding,
  onAuthenticated,
}: AuthPageProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [avatarImageData, setAvatarImageData] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const avatarFileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setErrorMessage('');
    setFieldErrors({});
    setPassword('');
    setConfirmPassword('');
    if (avatarFileRef.current) {
      avatarFileRef.current.value = '';
    }
  }, [mode]);

  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      e.target.value = '';
      setFieldErrors((prev) => ({
        ...prev,
        avatarUrl: 'Please choose a PNG, JPEG, or WebP image file.',
      }));
      return;
    }
    if (file.size > 1024 * 1024) {
      e.target.value = '';
      setFieldErrors((prev) => ({
        ...prev,
        avatarUrl: 'Avatar image must be 1 MB or smaller.',
      }));
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFieldErrors((prev) => {
          const next = { ...prev };
          delete next.avatarUrl;
          return next;
        });
        setAvatarImageData(reader.result);
      }
    };
    reader.onerror = () => {
      setFieldErrors((prev) => ({
        ...prev,
        avatarUrl: 'Could not read the selected image file.',
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setFieldErrors({});

    const localErrors: Record<string, string> = {};
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (mode === 'signup') {
      if (!trimmedName) {
        localErrors.name = 'Full name is required.';
      } else if (trimmedName.length < 2) {
        localErrors.name = 'Name must be at least 2 characters long.';
      }
    }

    if (!trimmedEmail) {
      localErrors.email = 'Email address is required.';
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      localErrors.email = 'Please enter a valid email address.';
    }

    if (!password) {
      localErrors.password = 'Password is required.';
    } else if (mode === 'signup' && password.length < 8) {
      localErrors.password = 'Password must be at least 8 characters long.';
    }

    if (mode === 'signup') {
      if (!confirmPassword) {
        localErrors.confirmPassword = 'Please confirm your password.';
      } else if (confirmPassword !== password) {
        localErrors.confirmPassword = 'Passwords do not match.';
      }

      const trimmedAvatarUrl = avatarUrl.trim();
      if (!avatarImageData && trimmedAvatarUrl) {
        try {
          const parsedUrl = new URL(trimmedAvatarUrl);
          if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
            localErrors.avatarUrl = 'Avatar URL must use http:// or https://.';
          }
        } catch {
          localErrors.avatarUrl = 'Avatar URL must use http:// or https://.';
        }
      }
    }

    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      setErrorMessage(Object.values(localErrors)[0]);
      return;
    }

    setSubmitting(true);
    try {
      const response =
        mode === 'signup'
          ? await registerUser({
              name: trimmedName,
              email: trimmedEmail,
              password,
              confirmPassword,
              bio: bio.trim(),
              avatarUrl: avatarImageData ? '' : avatarUrl.trim(),
              avatarImageData: avatarImageData || undefined,
            })
          : await loginUser({
              email: trimmedEmail,
              password,
            });

      onAuthenticated(response.user, response.token, mode);
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
        setFieldErrors(err.fieldErrors);
      } else {
        setErrorMessage(
          'Unable to reach the server right now. Please try again.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FEFCE8] text-stone-900">
      <header className="border-b border-stone-200 bg-[#FEFCE8]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={onBackToLanding}
            className="font-display text-2xl font-semibold tracking-tight text-stone-900 whitespace-nowrap shrink-0 hover:opacity-80 transition-opacity"
          >
            Folio &amp; Ink
          </button>
          <button
            type="button"
            onClick={onBackToLanding}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-stone-950 transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Back to home
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Form Column */}
          <div className="lg:col-span-6 w-full max-w-md mx-auto lg:max-w-none bg-white border border-stone-200 rounded-xl shadow-xs p-6 sm:p-8">
            <p className="text-xs uppercase tracking-widest font-medium text-[#1B4332]">
              {mode === 'login' ? 'Member Sign In' : 'New Account'}
            </p>
            <h1 className="mt-2 font-display text-3xl font-semibold text-stone-950">
              {mode === 'login'
                ? 'Log in to Folio & Ink'
                : 'Create your account'}
            </h1>
            <p className="mt-2 text-sm text-stone-600">
              {mode === 'login'
                ? 'Enter your credentials to access the journal, publish essays, and join discussions.'
                : 'Join Folio & Ink to read, publish essays, and comment with the community.'}
            </p>

            {redirectNotice ? (
              <div
                role="status"
                className="mt-4 px-3.5 py-2.5 text-xs sm:text-sm text-stone-800 bg-stone-100 border border-stone-200 rounded-lg"
              >
                {redirectNotice}
              </div>
            ) : null}

            {errorMessage ? (
              <div
                role="alert"
                className="mt-4 px-3.5 py-2.5 text-xs sm:text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg"
              >
                {errorMessage}
              </div>
            ) : null}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              {mode === 'signup' ? (
                <div>
                  <label
                    htmlFor="auth-name"
                    className="block text-xs font-medium text-stone-700 mb-1.5"
                  >
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Elena Rostova"
                    aria-invalid={Boolean(fieldErrors.name)}
                    aria-describedby={
                      fieldErrors.name ? 'auth-name-error' : undefined
                    }
                    className="w-full px-3.5 py-2.5 text-sm text-stone-900 bg-white border border-stone-300 rounded-lg focus:border-[#1B4332] focus:outline-none"
                    required
                  />
                  {fieldErrors.name ? (
                    <p id="auth-name-error" className="mt-1 text-xs text-red-700">
                      {fieldErrors.name}
                    </p>
                  ) : null}
                </div>
              ) : null}

              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-xs font-medium text-stone-700 mb-1.5"
                >
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={
                    fieldErrors.email ? 'auth-email-error' : undefined
                  }
                  className="w-full px-3.5 py-2.5 text-sm text-stone-900 bg-white border border-stone-300 rounded-lg focus:border-[#1B4332] focus:outline-none"
                  required
                />
                {fieldErrors.email ? (
                  <p id="auth-email-error" className="mt-1 text-xs text-red-700">
                    {fieldErrors.email}
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-medium text-stone-700 mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={
                      mode === 'signup' ? 'new-password' : 'current-password'
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      mode === 'signup'
                        ? 'Minimum 8 characters'
                        : 'Enter your password'
                    }
                    aria-invalid={Boolean(fieldErrors.password)}
                    aria-describedby={
                      fieldErrors.password ? 'auth-password-error' : undefined
                    }
                    className="w-full px-3.5 py-2.5 pr-10 text-sm text-stone-900 bg-white border border-stone-300 rounded-lg focus:border-[#1B4332] focus:outline-none"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-stone-400 hover:text-stone-700 rounded"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                {fieldErrors.password ? (
                  <p
                    id="auth-password-error"
                    className="mt-1 text-xs text-red-700"
                  >
                    {fieldErrors.password}
                  </p>
                ) : null}
              </div>

              {mode === 'signup' ? (
                <>
                  <div>
                    <label
                      htmlFor="auth-confirm-password"
                      className="block text-xs font-medium text-stone-700 mb-1.5"
                    >
                      Confirm Password
                    </label>
                    <div className="relative">
                      <input
                        id="auth-confirm-password"
                        type={showConfirmPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter your password"
                        aria-invalid={Boolean(fieldErrors.confirmPassword)}
                        aria-describedby={
                          fieldErrors.confirmPassword
                            ? 'auth-confirm-password-error'
                            : undefined
                        }
                        className="w-full px-3.5 py-2.5 pr-10 text-sm text-stone-900 bg-white border border-stone-300 rounded-lg focus:border-[#1B4332] focus:outline-none"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                        aria-label={
                          showConfirmPassword
                            ? 'Hide confirm password'
                            : 'Show confirm password'
                        }
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-stone-400 hover:text-stone-700 rounded"
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <Eye className="w-4 h-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                    {fieldErrors.confirmPassword ? (
                      <p
                        id="auth-confirm-password-error"
                        className="mt-1 text-xs text-red-700"
                      >
                        {fieldErrors.confirmPassword}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label
                      htmlFor="auth-bio"
                      className="block text-xs font-medium text-stone-700 mb-1.5"
                    >
                      Author Bio{' '}
                      <span className="text-stone-400">(optional)</span>
                    </label>
                    <input
                      id="auth-bio"
                      type="text"
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      placeholder="A brief note about what you write"
                      maxLength={240}
                      className="w-full px-3.5 py-2.5 text-sm text-stone-900 bg-white border border-stone-300 rounded-lg focus:border-[#1B4332] focus:outline-none"
                    />
                    {fieldErrors.bio ? (
                      <p className="mt-1 text-xs text-red-700">
                        {fieldErrors.bio}
                      </p>
                    ) : null}
                  </div>

                  {/* Optional Profile Avatar Upload / URL */}
                  <div className="pt-1">
                    <span className="block text-xs font-medium text-stone-700 mb-2">
                      Profile Avatar{' '}
                      <span className="text-stone-400">
                        (optional — generated fallback if omitted)
                      </span>
                    </span>
                    <div className="flex items-center gap-3.5">
                      <UserAvatar
                        name={name || 'Reader'}
                        avatarUrl={avatarImageData || avatarUrl.trim()}
                        size="md"
                        loading="eager"
                      />
                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <input
                            ref={avatarFileRef}
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={handleAvatarFileChange}
                            className="sr-only"
                            id="signup-avatar-file"
                          />
                          <button
                            type="button"
                            onClick={() => avatarFileRef.current?.click()}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-stone-700 bg-white border border-stone-300 rounded-lg hover:bg-stone-50"
                          >
                            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                            Upload photo
                          </button>
                          {avatarImageData || avatarUrl ? (
                            <button
                              type="button"
                              onClick={() => {
                                setAvatarImageData('');
                                setAvatarUrl('');
                                if (avatarFileRef.current) {
                                  avatarFileRef.current.value = '';
                                }
                              }}
                              className="text-xs text-stone-500 hover:text-stone-900 underline underline-offset-2"
                            >
                              Clear
                            </button>
                          ) : null}
                        </div>
                        <input
                          type="url"
                          value={avatarUrl}
                          onChange={(e) => {
                            setAvatarImageData('');
                            setAvatarUrl(e.target.value);
                          }}
                          aria-label="Optional avatar image URL"
                          placeholder="Or paste an https:// portrait URL..."
                          className="w-full px-3 py-1.5 text-xs text-stone-800 bg-white border border-stone-300 rounded-lg focus:border-[#1B4332] focus:outline-none"
                        />
                      </div>
                    </div>
                    {fieldErrors.avatarUrl ? (
                      <p className="mt-1 text-xs text-red-700">
                        {fieldErrors.avatarUrl}
                      </p>
                    ) : null}
                  </div>
                </>
              ) : null}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#1B4332] rounded-lg hover:bg-[#143326] disabled:opacity-60 transition-colors"
              >
                {submitting
                  ? mode === 'login'
                    ? 'Logging in...'
                    : 'Creating account...'
                  : mode === 'login'
                    ? 'Log in'
                    : 'Sign up'}
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-stone-200 text-center text-sm text-stone-600">
              {mode === 'login' ? (
                <p>
                  New to Folio &amp; Ink?{' '}
                  <button
                    type="button"
                    onClick={() => onSwitchMode('signup')}
                    className="font-medium text-[#1B4332] hover:underline underline-offset-4"
                  >
                    Sign up
                  </button>
                </p>
              ) : (
                <p>
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => onSwitchMode('login')}
                    className="font-medium text-[#1B4332] hover:underline underline-offset-4"
                  >
                    Log in
                  </button>
                </p>
              )}
            </div>
          </div>

          {/* Supporting Editorial Image Column (calm, uncluttered, hidden on very small mobile or neatly scaled) */}
          <div className="lg:col-span-6 hidden md:block">
            <figure className="max-w-md mx-auto">
              <EditorialImage
                src={EDITORIAL_IMAGES.authDesk}
                alt="Sunlit wooden writing desk with an open linen-bound notebook, fountain pen, and coffee cup"
                title="Morning Desk"
                loading="eager"
                aspectClassName="aspect-[3/4]"
                className="rounded-xl border border-stone-200 shadow-xs"
              />
              <figcaption className="mt-3 text-xs italic text-stone-500 text-center">
                A quiet desk awaits — write, revise, and converse with readers.
              </figcaption>
            </figure>
          </div>
        </div>
      </main>
    </div>
  );
}
