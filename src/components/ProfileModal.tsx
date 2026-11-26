import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { USER_PROFILE_LIMITS } from '../lib/userProfile.ts';

interface ProfileModalProps {
  onClose: () => void;
  onSaved: (message: string) => void;
}

export function ProfileModal({ onClose, onSaved }: ProfileModalProps) {
  const { user, profile, updateProfileInfo } = useAuth();
  const { t, formatDateTime } = useLanguage();

  const [displayName, setDisplayName] = useState(
    profile?.displayName || user?.displayName || ''
  );
  const [companyName, setCompanyName] = useState(profile?.companyName || '');
  const [jobTitle, setJobTitle] = useState(profile?.jobTitle || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = displayName.trim();
    if (!trimmedName) {
      setError(t.profile.nameRequired);
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await updateProfileInfo({
        displayName: trimmedName,
        companyName: companyName.trim(),
        jobTitle: jobTitle.trim(),
      });
      onSaved(t.profile.savedSuccess);
      onClose();
    } catch {
      setError(t.profile.saveError);
    } finally {
      setSaving(false);
    }
  };

  const providerLabel =
    profile?.authProvider === 'google'
      ? t.profile.providerGoogle
      : t.profile.providerLocal;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-modal-title"
        className="w-full max-w-md bg-white border border-slate-200 rounded-lg shadow-xl overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2
              id="profile-modal-title"
              className="text-base font-semibold text-slate-900"
            >
              {t.profile.title}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {t.profile.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.closeWindow}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500">{t.profile.emailLabel}</span>
              <span className="font-medium text-slate-900 truncate">
                {profile?.email || user?.email}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-slate-500">{t.profile.authMethodLabel}</span>
              <span className="font-medium text-slate-700">{providerLabel}</span>
            </div>
            {profile?.createdAt && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">{t.profile.memberSinceLabel}</span>
                <span className="text-slate-700 font-mono">
                  {formatDateTime(profile.createdAt)}
                </span>
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor="profile-display-name"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              {t.profile.displayNameLabel}
            </label>
            <input
              id="profile-display-name"
              type="text"
              required
              maxLength={USER_PROFILE_LIMITS.DISPLAY_NAME_MAX}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
            />
          </div>

          <div>
            <label
              htmlFor="profile-company-name"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              {t.profile.companyNameLabel}
            </label>
            <input
              id="profile-company-name"
              type="text"
              maxLength={USER_PROFILE_LIMITS.COMPANY_NAME_MAX}
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder={t.profile.companyNamePlaceholder}
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
            />
          </div>

          <div>
            <label
              htmlFor="profile-job-title"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              {t.profile.jobTitleLabel}
            </label>
            <input
              id="profile-job-title"
              type="text"
              maxLength={USER_PROFILE_LIMITS.JOB_TITLE_MAX}
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder={t.profile.jobTitlePlaceholder}
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg"
            >
              {error}
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 rounded-lg transition-colors cursor-pointer"
            >
              {saving ? t.common.saving : t.common.saveChanges}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
