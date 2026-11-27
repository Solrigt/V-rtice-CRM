import { useMemo, useState } from 'react';
import { ArrowUpDown, Download, ExternalLink, Plus, Upload } from 'lucide-react';
import type {
  BulkCompanyImportResult,
  Company,
  CompanyStatus,
  Contact,
  Deal,
} from '../types/crm.ts';
import { exportToCsv, getSafeExternalUrl } from '../lib/format.ts';
import { HighlightText, normalizeText, SearchBar } from './SearchBar.tsx';
import { ImportCompaniesModal } from './ImportCompaniesModal.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';

interface CompaniesViewProps {
  companies: Company[];
  contacts: Contact[];
  deals: Deal[];
  onSelectCompany: (company: Company) => void;
  onOpenNewCompany: () => void;
  onBulkImported: (result: BulkCompanyImportResult) => void;
}

type SortKey = 'name' | 'industry' | 'status' | 'pipeline' | 'annualRevenue';

export function CompaniesView({
  companies,
  contacts,
  deals,
  onSelectCompany,
  onOpenNewCompany,
  onBulkImported,
}: CompaniesViewProps) {
  const { t, formatCurrency, formatCompactCurrency, getIndustryLabel } =
    useLanguage();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'todas' | CompanyStatus>('todas');
  const [sortKey, setSortKey] = useState<SortKey>('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [importModalOpen, setImportModalOpen] = useState(false);

  const statsByCompany = useMemo(() => {
    const map = new Map<number, { contactsCount: number; openPipeline: number }>();
    for (const c of companies) {
      map.set(c.id, { contactsCount: 0, openPipeline: 0 });
    }
    for (const contact of contacts) {
      if (contact.companyId && map.has(contact.companyId)) {
        map.get(contact.companyId)!.contactsCount += 1;
      }
    }
    for (const deal of deals) {
      if (
        deal.companyId &&
        map.has(deal.companyId) &&
        deal.stage !== 'perdida'
      ) {
        map.get(deal.companyId)!.openPipeline += deal.value;
      }
    }
    return map;
  }, [companies, contacts, deals]);

  const filteredCompanies = useMemo(() => {
    const q = normalizeText(search.trim());
    return companies.filter((c) => {
      if (statusFilter !== 'todas' && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        normalizeText(c.name).includes(q) ||
        normalizeText(c.industry).includes(q) ||
        normalizeText(getIndustryLabel(c.industry)).includes(q) ||
        normalizeText(c.city || '').includes(q) ||
        normalizeText(c.country || '').includes(q)
      );
    });
  }, [companies, search, statusFilter, getIndustryLabel]);

  const sortedCompanies = useMemo(() => {
    return [...filteredCompanies].sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'name') cmp = a.name.localeCompare(b.name);
      else if (sortKey === 'industry') {
        cmp = getIndustryLabel(a.industry).localeCompare(
          getIndustryLabel(b.industry)
        );
      } else if (sortKey === 'status') cmp = a.status.localeCompare(b.status);
      else if (sortKey === 'annualRevenue') {
        cmp = (a.annualRevenue || 0) - (b.annualRevenue || 0);
      } else if (sortKey === 'pipeline') {
        const pa = statsByCompany.get(a.id)?.openPipeline || 0;
        const pb = statsByCompany.get(b.id)?.openPipeline || 0;
        cmp = pa - pb;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [filteredCompanies, sortKey, sortDir, statsByCompany, getIndustryLabel]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'pipeline' || key === 'annualRevenue' ? 'desc' : 'asc');
    }
  };

  const handleExport = () => {
    const rows = sortedCompanies.map((c) => [
      c.name,
      getIndustryLabel(c.industry),
      t.enums.companyStatus[c.status],
      c.city || '',
      c.country || '',
      c.phone || '',
      c.website || '',
      c.employees ?? '',
      c.annualRevenue ?? '',
      statsByCompany.get(c.id)?.openPipeline || 0,
    ]);
    exportToCsv(t.companies.csvFilename, t.companies.csvHeaders, rows);
  };

  const statusColor = (status: CompanyStatus) => {
    if (status === 'cliente') return 'text-emerald-700 font-medium';
    if (status === 'socio') return 'text-blue-700 font-medium';
    if (status === 'inactivo') return 'text-slate-400';
    return 'text-slate-700';
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder={t.companies.searchPlaceholder}
            ariaLabel={t.companies.searchAria}
            totalCount={companies.length}
            filteredCount={sortedCompanies.length}
            entityLabel={t.companies.entityLabel}
          />

          <div
            role="group"
            aria-label={t.companies.filterStatusAria}
            className="inline-flex items-center p-1 bg-slate-200/70 rounded-lg"
          >
            {(['todas', 'prospecto', 'cliente', 'socio', 'inactivo'] as const).map(
              (st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    statusFilter === st
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {st === 'todas' ? t.common.allFem : t.enums.companyStatus[st]}
                </button>
              )
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setImportModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{t.companies.importCsvBtn}</span>
          </button>

          <button
            type="button"
            onClick={handleExport}
            disabled={sortedCompanies.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-40 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t.common.exportCsv}</span>
          </button>

          <button
            type="button"
            onClick={onOpenNewCompany}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t.companies.newCompany}</span>
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {sortedCompanies.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm text-slate-600 mb-4">
              {companies.length === 0
                ? t.companies.emptyDatabase
                : t.companies.noMatches(
                    search.trim() ||
                      t.enums.companyStatus[statusFilter as CompanyStatus]
                  )}
            </p>
            <div className="flex items-center justify-center gap-2.5">
              {(search.trim() || statusFilter !== 'todas') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setStatusFilter('todas');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
                >
                  {t.common.clearFilters}
                </button>
              )}
              <button
                type="button"
                onClick={() => setImportModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{t.companies.importCsvBtn}</span>
              </button>
              <button
                type="button"
                onClick={onOpenNewCompany}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t.companies.newCompany}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => handleSort('name')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                    >
                      <span>{t.companies.colCompany}</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => handleSort('industry')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                    >
                      <span>{t.companies.colIndustry}</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-4">{t.companies.colLocation}</th>
                  <th className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => handleSort('status')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                    >
                      <span>{t.companies.colStatus}</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-4 text-right">
                    {t.companies.colContacts}
                  </th>
                  <th className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('pipeline')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer ml-auto"
                    >
                      <span>{t.companies.colPipeline}</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('annualRevenue')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer ml-auto"
                    >
                      <span>{t.companies.colRevenue}</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {sortedCompanies.map((company) => {
                  const stats = statsByCompany.get(company.id) || {
                    contactsCount: 0,
                    openPipeline: 0,
                  };
                  const safeUrl = getSafeExternalUrl(company.website);
                  return (
                    <tr
                      key={company.id}
                      onClick={() => onSelectCompany(company)}
                      className="hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-4">
                        <p className="font-medium text-slate-900">
                          <HighlightText text={company.name} query={search} />
                        </p>
                        {safeUrl && (
                          <a
                            href={safeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-blue-700 mt-0.5"
                          >
                            <span>{safeUrl.replace(/^https?:\/\//, '')}</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {getIndustryLabel(company.industry)}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {[company.city, company.country].filter(Boolean).join(', ') ||
                          '—'}
                      </td>
                      <td className="py-3 px-4 text-xs whitespace-nowrap">
                        <span className={statusColor(company.status)}>
                          {t.enums.companyStatus[company.status]}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">
                        {stats.contactsCount}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap">
                        {stats.openPipeline > 0
                          ? formatCurrency(stats.openPipeline)
                          : '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                        {company.annualRevenue
                          ? formatCompactCurrency(company.annualRevenue)
                          : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {importModalOpen && (
        <ImportCompaniesModal
          existingCompanies={companies}
          onClose={() => setImportModalOpen(false)}
          onImported={(result) => {
            onBulkImported(result);
            setImportModalOpen(false);
          }}
        />
      )}
    </div>
  );
}
