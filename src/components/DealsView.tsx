import { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Download,
  Kanban,
  List,
  Plus,
  Search,
} from 'lucide-react';
import {
  DEAL_PRIORITY_LABELS,
  DEAL_STAGES,
  type Company,
  type Contact,
  type Deal,
  type DealPriority,
  type DealStage,
} from '../types/crm.ts';
import { exportToCsv, formatCurrency, formatDate } from '../lib/format.ts';

interface DealsViewProps {
  deals: Deal[];
  companies: Company[];
  contacts: Contact[];
  onSelectDeal: (deal: Deal) => void;
  onMoveStage: (deal: Deal, stage: DealStage) => void;
  onOpenNewDeal: (defaultStage?: DealStage) => void;
}

type SortKey = 'title' | 'value' | 'stage' | 'probability' | 'expectedCloseDate';

export function DealsView({
  deals,
  companies,
  contacts,
  onSelectDeal,
  onMoveStage,
  onOpenNewDeal,
}: DealsViewProps) {
  const [viewMode, setViewMode] = useState<'board' | 'table'>('board');
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<'todas' | DealPriority>('todas');
  const [sortKey, setSortKey] = useState<SortKey>('value');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [draggedDealId, setDraggedDealId] = useState<number | null>(null);
  const [dropTargetStage, setDropTargetStage] = useState<DealStage | null>(null);

  const companyMap = useMemo(
    () => new Map(companies.map((c) => [c.id, c])),
    [companies]
  );
  const contactMap = useMemo(
    () => new Map(contacts.map((c) => [c.id, c])),
    [contacts]
  );

  const filteredDeals = useMemo(() => {
    const q = search.trim().toLowerCase();
    return deals.filter((deal) => {
      if (priorityFilter !== 'todas' && deal.priority !== priorityFilter) {
        return false;
      }
      if (!q) return true;
      const companyName = deal.companyId
        ? companyMap.get(deal.companyId)?.name.toLowerCase() || ''
        : '';
      const contact = deal.contactId ? contactMap.get(deal.contactId) : null;
      const contactName = contact
        ? `${contact.firstName} ${contact.lastName}`.toLowerCase()
        : '';
      return (
        deal.title.toLowerCase().includes(q) ||
        companyName.includes(q) ||
        contactName.includes(q)
      );
    });
  }, [deals, search, priorityFilter, companyMap, contactMap]);

  const sortedDeals = useMemo(() => {
    return [...filteredDeals].sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'title') cmp = a.title.localeCompare(b.title);
      else if (sortKey === 'value') cmp = a.value - b.value;
      else if (sortKey === 'probability') cmp = a.probability - b.probability;
      else if (sortKey === 'stage') cmp = a.stage.localeCompare(b.stage);
      else if (sortKey === 'expectedCloseDate') {
        cmp = (a.expectedCloseDate || '9999-12-31').localeCompare(
          b.expectedCloseDate || '9999-12-31'
        );
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [filteredDeals, sortKey, sortDir]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'value' || key === 'probability' ? 'desc' : 'asc');
    }
  };

  const handleExport = () => {
    const headers = [
      'Oportunidad',
      'Empresa',
      'Contacto',
      'Importe',
      'Moneda',
      'Etapa',
      'Probabilidad (%)',
      'Prioridad',
      'Cierre previsto',
    ];
    const rows = sortedDeals.map((d) => {
      const company = d.companyId ? companyMap.get(d.companyId)?.name || '' : '';
      const contact = d.contactId ? contactMap.get(d.contactId) : null;
      const contactName = contact ? `${contact.firstName} ${contact.lastName}` : '';
      const stageLabel = DEAL_STAGES.find((s) => s.id === d.stage)?.label || d.stage;
      return [
        d.title,
        company,
        contactName,
        d.value,
        d.currency,
        stageLabel,
        d.probability,
        DEAL_PRIORITY_LABELS[d.priority],
        d.expectedCloseDate || '',
      ];
    });
    exportToCsv('vertice_oportunidades.csv', headers, rows);
  };

  return (
    <div className="space-y-5">
      {/* Controls Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar oportunidad, empresa o contacto..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
            />
          </div>

          <div
            role="group"
            aria-label="Filtrar por prioridad"
            className="inline-flex items-center p-1 bg-slate-200/70 rounded-lg"
          >
            {(['todas', 'alta', 'media', 'baja'] as const).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setPriorityFilter(level)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  priorityFilter === level
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {level === 'todas' ? 'Todas' : DEAL_PRIORITY_LABELS[level]}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <div
            role="group"
            aria-label="Cambiar vista"
            className="inline-flex items-center p-1 bg-slate-200/70 rounded-lg"
          >
            <button
              type="button"
              onClick={() => setViewMode('board')}
              className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                viewMode === 'board'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Kanban className="w-3.5 h-3.5" />
              <span>Tablero</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                viewMode === 'table'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>Tabla</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleExport}
            disabled={sortedDeals.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-40 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exportar CSV</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenNewDeal()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nueva oportunidad</span>
          </button>
        </div>
      </div>

      {/* Board View */}
      {viewMode === 'board' ? (
        <div className="overflow-x-auto pb-4">
          <div className="grid grid-cols-6 gap-4 min-w-[1260px]">
            {DEAL_STAGES.map((stage) => {
              const stageDeals = filteredDeals.filter((d) => d.stage === stage.id);
              const stageSum = stageDeals.reduce((sum, d) => sum + d.value, 0);
              const isDropActive = dropTargetStage === stage.id;

              return (
                <div
                  key={stage.id}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dropTargetStage !== stage.id) setDropTargetStage(stage.id);
                  }}
                  onDragLeave={() => {
                    if (dropTargetStage === stage.id) setDropTargetStage(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDropTargetStage(null);
                    if (draggedDealId !== null) {
                      const deal = deals.find((d) => d.id === draggedDealId);
                      if (deal && deal.stage !== stage.id) {
                        onMoveStage(deal, stage.id);
                      }
                      setDraggedDealId(null);
                    }
                  }}
                  className={`flex flex-col rounded-lg border transition-colors min-h-[480px] ${
                    isDropActive
                      ? 'bg-blue-50/70 border-blue-400'
                      : 'bg-slate-100/70 border-slate-200'
                  }`}
                >
                  {/* Column header */}
                  <div className="px-3.5 py-3 border-b border-slate-200 bg-white rounded-t-lg flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h3 className="text-xs font-semibold text-slate-900 truncate">
                          {stage.label}
                        </h3>
                        <span className="text-xs text-slate-400 font-mono tabular-nums">
                          {stageDeals.length}
                        </span>
                      </div>
                      <p className="text-xs font-mono tabular-nums text-slate-500 mt-0.5">
                        {formatCurrency(stageSum)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenNewDeal(stage.id)}
                      aria-label={`Añadir oportunidad en ${stage.label}`}
                      className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded cursor-pointer shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Deal cards */}
                  <div className="p-2.5 space-y-2.5 flex-1">
                    {stageDeals.length === 0 ? (
                      <p className="text-xs text-slate-400 text-center py-8 px-2">
                        Sin oportunidades
                      </p>
                    ) : (
                      stageDeals.map((deal) => {
                        const company = deal.companyId
                          ? companyMap.get(deal.companyId)
                          : null;
                        return (
                          <div
                            key={deal.id}
                            draggable
                            onDragStart={() => setDraggedDealId(deal.id)}
                            onDragEnd={() => {
                              setDraggedDealId(null);
                              setDropTargetStage(null);
                            }}
                            onClick={() => onSelectDeal(deal)}
                            className="bg-white border border-slate-200 hover:border-slate-300 rounded-md p-3 cursor-pointer transition-colors"
                          >
                            <p className="text-sm font-medium text-slate-900 leading-snug line-clamp-2">
                              {deal.title}
                            </p>
                            <p className="text-xs text-slate-500 mt-1 truncate">
                              {company ? company.name : 'Cuenta sin asignar'}
                            </p>

                            <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-baseline justify-between gap-2">
                              <span className="text-sm font-semibold font-mono tabular-nums text-slate-900">
                                {formatCurrency(deal.value, deal.currency)}
                              </span>
                              <span className="text-xs font-mono tabular-nums text-slate-500">
                                {deal.probability}%
                              </span>
                            </div>

                            <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-slate-500">
                              <span
                                className={
                                  deal.priority === 'alta'
                                    ? 'text-red-700 font-medium'
                                    : deal.priority === 'media'
                                      ? 'text-amber-700'
                                      : 'text-slate-500'
                                }
                              >
                                {DEAL_PRIORITY_LABELS[deal.priority]}
                              </span>
                              <span className="font-mono tabular-nums">
                                {formatDate(deal.expectedCloseDate)}
                              </span>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* Table View */
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          {sortedDeals.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-sm text-slate-600 mb-4">
                No se encontraron oportunidades con los filtros actuales.
              </p>
              <button
                type="button"
                onClick={() => onOpenNewDeal()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nueva oportunidad</span>
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                    <th className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => handleSort('title')}
                        className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                      >
                        <span>Oportunidad</span>
                        <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-3 px-4">Empresa</th>
                    <th className="py-3 px-4">Etapa</th>
                    <th className="py-3 px-4">Prioridad</th>
                    <th className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleSort('value')}
                        className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer ml-auto"
                      >
                        <span>Importe</span>
                        <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleSort('probability')}
                        className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer ml-auto"
                      >
                        <span>Prob.</span>
                        <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleSort('expectedCloseDate')}
                        className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer ml-auto"
                      >
                        <span>Cierre</span>
                        <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {sortedDeals.map((deal) => {
                    const company = deal.companyId
                      ? companyMap.get(deal.companyId)
                      : null;
                    return (
                      <tr
                        key={deal.id}
                        onClick={() => onSelectDeal(deal)}
                        className="hover:bg-slate-50 transition-colors cursor-pointer"
                      >
                        <td className="py-3 px-4 font-medium text-slate-900 max-w-xs truncate">
                          {deal.title}
                        </td>
                        <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                          {company ? company.name : '—'}
                        </td>
                        <td
                          className="py-3 px-4 whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <select
                            value={deal.stage}
                            onChange={(e) =>
                              onMoveStage(deal, e.target.value as DealStage)
                            }
                            aria-label={`Cambiar etapa de ${deal.title}`}
                            className={`text-xs font-medium bg-transparent border border-slate-200 rounded px-2 py-1 focus:outline-none focus:border-blue-700 cursor-pointer ${
                              deal.stage === 'ganada'
                                ? 'text-emerald-700'
                                : deal.stage === 'perdida'
                                  ? 'text-red-700'
                                  : 'text-slate-800'
                            }`}
                          >
                            {DEAL_STAGES.map((st) => (
                              <option key={st.id} value={st.id}>
                                {st.label}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3 px-4 text-xs whitespace-nowrap">
                          <span
                            className={
                              deal.priority === 'alta'
                                ? 'text-red-700 font-medium'
                                : deal.priority === 'media'
                                  ? 'text-amber-700'
                                  : 'text-slate-600'
                            }
                          >
                            {DEAL_PRIORITY_LABELS[deal.priority]}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap">
                          {formatCurrency(deal.value, deal.currency)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                          {deal.probability}%
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-500 whitespace-nowrap">
                          {formatDate(deal.expectedCloseDate)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
