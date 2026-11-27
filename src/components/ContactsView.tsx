import { useMemo, useState } from 'react';
import { ArrowUpDown, Download, Plus, Upload } from 'lucide-react';
import type {
  BulkContactImportResult,
  Company,
  Contact,
  ContactStatus,
} from '../types/crm.ts';
import { exportToCsv, getInitials } from '../lib/format.ts';
import { HighlightText, normalizeText, SearchBar } from './SearchBar.tsx';
import { ImportContactsModal } from './ImportContactsModal.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';

interface ContactsViewProps {
  contacts: Contact[];
  companies: Company[];
  onSelectContact: (contact: Contact) => void;
  onOpenNewContact: () => void;
  onBulkImported: (result: BulkContactImportResult) => void;
}

type SortKey = 'name' | 'company' | 'status' | 'lastContactedAt';

export function ContactsView({
  contacts,
  companies,
  onSelectContact,
  onOpenNewContact,
  onBulkImported,
}: ContactsViewProps) {
  const { t, formatDate } = useLanguage();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'todos' | ContactStatus>('todos');
  const [sortKey, setSortKey] = useState<SortKey>('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [importModalOpen, setImportModalOpen] = useState(false);

  const companyMap = useMemo(
    () => new Map(companies.map((c) => [c.id, c])),
    [companies]
  );

  const filteredContacts = useMemo(() => {
    const q = normalizeText(search.trim());
    return contacts.filter((c) => {
      if (statusFilter !== 'todos' && c.status !== statusFilter) return false;
      if (!q) return true;
      const fullName = normalizeText(`${c.firstName} ${c.lastName}`);
      const companyName = c.companyId
        ? normalizeText(companyMap.get(c.companyId)?.name || '')
        : '';
      return (
        fullName.includes(q) ||
        normalizeText(c.email || '').includes(q) ||
        normalizeText(c.phone || '').includes(q) ||
        normalizeText(c.jobTitle || '').includes(q) ||
        companyName.includes(q)
      );
    });
  }, [contacts, search, statusFilter, companyMap]);

  const sortedContacts = useMemo(() => {
    return [...filteredContacts].sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'name') {
        cmp = `${a.firstName} ${a.lastName}`.localeCompare(
          `${b.firstName} ${b.lastName}`
        );
      } else if (sortKey === 'company') {
        const ca = a.companyId ? companyMap.get(a.companyId)?.name || '' : '';
        const cb = b.companyId ? companyMap.get(b.companyId)?.name || '' : '';
        cmp = ca.localeCompare(cb);
      } else if (sortKey === 'status') {
        cmp = a.status.localeCompare(b.status);
      } else if (sortKey === 'lastContactedAt') {
        cmp = (a.lastContactedAt || '').localeCompare(b.lastContactedAt || '');
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [filteredContacts, sortKey, sortDir, companyMap]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'lastContactedAt' ? 'desc' : 'asc');
    }
  };

  const handleExport = () => {
    const rows = sortedContacts.map((c) => [
      c.firstName,
      c.lastName,
      c.jobTitle || '',
      c.companyId ? companyMap.get(c.companyId)?.name || '' : '',
      c.email || '',
      c.phone || '',
      t.enums.contactStatus[c.status],
      t.enums.contactSource[c.source],
    ]);
    exportToCsv(t.contacts.csvFilename, t.contacts.csvHeaders, rows);
  };

  const statusColor = (status: ContactStatus) => {
    if (status === 'cliente') return 'text-emerald-700 font-medium';
    if (status === 'calificado') return 'text-blue-700 font-medium';
    if (status === 'contactado') return 'text-amber-700';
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
            placeholder={t.contacts.searchPlaceholder}
            ariaLabel={t.contacts.searchAria}
            totalCount={contacts.length}
            filteredCount={sortedContacts.length}
            entityLabel={t.contacts.entityLabel}
          />

          <div
            role="group"
            aria-label={t.contacts.filterStatusAria}
            className="inline-flex items-center p-1 bg-slate-200/70 rounded-lg overflow-x-auto max-w-full"
          >
            {(['todos', 'nuevo', 'contactado', 'calificado', 'cliente'] as const).map(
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
                  {st === 'todos' ? t.common.allMasc : t.enums.contactStatus[st]}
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
            <span>{t.contacts.importCsvBtn}</span>
          </button>

          <button
            type="button"
            onClick={handleExport}
            disabled={sortedContacts.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-40 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t.common.exportCsv}</span>
          </button>

          <button
            type="button"
            onClick={onOpenNewContact}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t.contacts.newContact}</span>
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {sortedContacts.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm text-slate-600 mb-4">
              {contacts.length === 0
                ? t.contacts.emptyDatabase
                : t.contacts.noMatches(
                    search.trim() ||
                      t.enums.contactStatus[statusFilter as ContactStatus]
                  )}
            </p>
            <div className="flex items-center justify-center gap-2.5">
              {(search.trim() || statusFilter !== 'todos') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setStatusFilter('todos');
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
                <span>{t.contacts.importCsvBtn}</span>
              </button>
              <button
                type="button"
                onClick={onOpenNewContact}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t.contacts.newContact}</span>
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
                      <span>{t.contacts.colContact}</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => handleSort('company')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                    >
                      <span>{t.contacts.colCompany}</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-4">{t.contacts.colEmailPhone}</th>
                  <th className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => handleSort('status')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                    >
                      <span>{t.contacts.colStatus}</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-4">{t.contacts.colSource}</th>
                  <th className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('lastContactedAt')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer ml-auto"
                    >
                      <span>{t.contacts.colLastContact}</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {sortedContacts.map((contact) => {
                  const company = contact.companyId
                    ? companyMap.get(contact.companyId)
                    : null;
                  return (
                    <tr
                      key={contact.id}
                      onClick={() => onSelectContact(contact)}
                      className="hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <span className="w-8 h-8 rounded-md bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold flex items-center justify-center shrink-0">
                            {getInitials(contact.firstName, contact.lastName)}
                          </span>
                          <div className="min-w-0">
                            <p className="font-medium text-slate-900 truncate">
                              <HighlightText
                                text={`${contact.firstName} ${contact.lastName}`}
                                query={search}
                              />
                            </p>
                            {contact.jobTitle && (
                              <p className="text-xs text-slate-500 truncate">
                                {contact.jobTitle}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                        {company ? company.name : '—'}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        <p className="truncate max-w-[220px]">
                          {contact.email || '—'}
                        </p>
                        {contact.phone && (
                          <p className="text-slate-500 font-mono tabular-nums mt-0.5">
                            {contact.phone}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs whitespace-nowrap">
                        <span className={statusColor(contact.status)}>
                          {t.enums.contactStatus[contact.status]}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {t.enums.contactSource[contact.source]}
                      </td>
                      <td className="py-3 px-4 text-right text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
                        {formatDate(contact.lastContactedAt)}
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
        <ImportContactsModal
          existingContacts={contacts}
          onClose={() => setImportModalOpen(false)}
          onImported={(result) => {
            setImportModalOpen(false);
            onBulkImported(result);
          }}
        />
      )}
    </div>
  );
}
