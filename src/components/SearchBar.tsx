import { Search, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.tsx';

export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function HighlightText({
  text,
  query,
}: {
  text: string;
  query: string;
}) {
  const trimmed = query.trim();
  if (!trimmed) return <>{text}</>;

  const normalizedText = normalizeText(text);
  const normalizedQuery = normalizeText(trimmed);
  const matchIndex = normalizedText.indexOf(normalizedQuery);

  if (matchIndex === -1) return <>{text}</>;

  const before = text.slice(0, matchIndex);
  const match = text.slice(matchIndex, matchIndex + normalizedQuery.length);
  const after = text.slice(matchIndex + normalizedQuery.length);

  return (
    <>
      {before}
      <mark className="bg-blue-100 text-slate-900 rounded-[2px] px-0.5">
        {match}
      </mark>
      {after}
    </>
  );
}

interface SearchBarProps {
  value: string;
  onChange: (next: string) => void;
  placeholder: string;
  ariaLabel: string;
  totalCount: number;
  filteredCount: number;
  entityLabel: string;
}

export function SearchBar({
  value,
  onChange,
  placeholder,
  ariaLabel,
  totalCount,
  filteredCount,
  entityLabel,
}: SearchBarProps) {
  const { t } = useLanguage();
  const hasQuery = value.trim().length > 0;

  return (
    <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
      <div className="relative w-full sm:w-80">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && value) {
              onChange('');
            }
          }}
          aria-label={ariaLabel}
          placeholder={placeholder}
          autoComplete="off"
          className="w-full pl-9 pr-8 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
        />
        {hasQuery && (
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label={t.common.clearSearch}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {hasQuery && (
        <span className="text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap">
          {filteredCount} {t.common.ofWord} {totalCount} {entityLabel}
        </span>
      )}
    </div>
  );
}
