import { useLanguage } from '../context/LanguageContext.tsx';

function SpainFlag() {
  return (
    <svg
      viewBox="0 0 24 16"
      className="w-[18px] h-[12px] rounded-[2px] shrink-0 ring-1 ring-black/10"
      aria-hidden="true"
    >
      <rect width="24" height="16" fill="#AA151B" />
      <rect y="4" width="24" height="8" fill="#F1BF00" />
      <rect x="5" y="6.2" width="2.4" height="3.6" rx="0.4" fill="#AA151B" />
    </svg>
  );
}

function UkFlag() {
  return (
    <svg
      viewBox="0 0 24 16"
      className="w-[18px] h-[12px] rounded-[2px] shrink-0 ring-1 ring-black/10"
      aria-hidden="true"
    >
      <clipPath id="uk-flag-clip">
        <rect width="24" height="16" />
      </clipPath>
      <g clipPath="url(#uk-flag-clip)">
        <rect width="24" height="16" fill="#012169" />
        <path d="M0 0L24 16M24 0L0 16" stroke="#FFFFFF" strokeWidth="3.2" />
        <path d="M0 0L24 16M24 0L0 16" stroke="#C8102E" strokeWidth="1.4" />
        <path d="M12 0V16M0 8H24" stroke="#FFFFFF" strokeWidth="5.2" />
        <path d="M12 0V16M0 8H24" stroke="#C8102E" strokeWidth="3" />
      </g>
    </svg>
  );
}

export function LanguageToggleButton() {
  const { language, t, toggleLanguage } = useLanguage();

  return (
    <button
      type="button"
      onClick={toggleLanguage}
      aria-label={t.toggleAriaLabel}
      title={t.toggleTitle}
      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700/30"
    >
      {language === 'es' ? <SpainFlag /> : <UkFlag />}
      <span className="font-mono tracking-wide">{t.isoCode}</span>
    </button>
  );
}
