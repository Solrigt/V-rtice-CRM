import { useMemo, useState } from 'react';
import { Check, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import {
  ACTIVITY_TYPE_LABELS,
  type Activity,
  type ActivityType,
  type Company,
  type Contact,
  type Deal,
} from '../types/crm.ts';
import { isOverdue } from '../lib/format.ts';
import { useLanguage } from '../context/LanguageContext.tsx';

interface ActivitiesViewProps {
  activities: Activity[];
  companies: Company[];
  contacts: Contact[];
  deals: Deal[];
  onToggleActivity: (activity: Activity) => void;
  onEditActivity: (activity: Activity) => void;
  onDeleteActivity: (activity: Activity) => void;
  onOpenNewActivity: () => void;
}

export function ActivitiesView({
  activities,
  companies,
  contacts,
  deals,
  onToggleActivity,
  onEditActivity,
  onDeleteActivity,
  onOpenNewActivity,
}: ActivitiesViewProps) {
  const { t, formatDate } = useLanguage();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'pendientes' | 'completadas' | 'todas'
  >('pendientes');
  const [typeFilter, setTypeFilter] = useState<'todas' | ActivityType>('todas');

  const companyMap = useMemo(
    () => new Map(companies.map((c) => [c.id, c])),
    [companies]
  );
  const contactMap = useMemo(
    () => new Map(contacts.map((c) => [c.id, c])),
    [contacts]
  );
  const dealMap = useMemo(() => new Map(deals.map((d) => [d.id, d])), [deals]);

  const filteredActivities = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activities
      .filter((a) => {
        if (statusFilter === 'pendientes' && a.completed) return false;
        if (statusFilter === 'completadas' && !a.completed) return false;
        if (typeFilter !== 'todas' && a.type !== typeFilter) return false;
        if (!q) return true;
        const companyName = a.companyId
          ? companyMap.get(a.companyId)?.name.toLowerCase() || ''
          : '';
        const dealTitle = a.dealId
          ? dealMap.get(a.dealId)?.title.toLowerCase() || ''
          : '';
        return (
          a.subject.toLowerCase().includes(q) ||
          (a.description || '').toLowerCase().includes(q) ||
          companyName.includes(q) ||
          dealTitle.includes(q)
        );
      })
      .sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        if (!a.dueDate && !b.dueDate) return b.id - a.id;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return a.dueDate.localeCompare(b.dueDate);
      });
  }, [activities, search, statusFilter, typeFilter, companyMap, dealMap]);

  const statusLabels: Record<'pendientes' | 'completadas' | 'todas', string> = {
    pendientes: t.activities.statusPending,
    completadas: t.activities.statusCompleted,
    todas: t.activities.statusAll,
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.activities.searchPlaceholder}
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
            />
          </div>

          <div
            role="group"
            aria-label={t.activities.filterStatusAria}
            className="inline-flex items-center p-1 bg-slate-200/70 rounded-lg"
          >
            {(['pendientes', 'completadas', 'todas'] as const).map((st) => (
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
                {statusLabels[st]}
              </button>
            ))}
          </div>

          <select
            value={typeFilter}
            onChange={(e) =>
              setTypeFilter(e.target.value as 'todas' | ActivityType)
            }
            aria-label={t.activities.filterTypeAria}
            className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:border-blue-700 cursor-pointer"
          >
            <option value="todas">{t.activities.allTypes}</option>
            {(Object.keys(ACTIVITY_TYPE_LABELS) as ActivityType[]).map((type) => (
              <option key={type} value={type}>
                {t.enums.activityType[type]}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={onOpenNewActivity}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{t.activities.newActivity}</span>
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {filteredActivities.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm text-slate-600 mb-4">
              {t.activities.emptyFiltered}
            </p>
            <button
              type="button"
              onClick={onOpenNewActivity}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t.activities.logActivity}</span>
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-slate-200">
            {filteredActivities.map((act) => {
              const overdue = isOverdue(act.dueDate, act.completed);
              const company = act.companyId ? companyMap.get(act.companyId) : null;
              const contact = act.contactId ? contactMap.get(act.contactId) : null;
              const deal = act.dealId ? dealMap.get(act.dealId) : null;

              return (
                <li
                  key={act.id}
                  className="px-5 py-4 flex items-start justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => onToggleActivity(act)}
                      aria-label={
                        act.completed
                          ? t.activities.reopenAria(act.subject)
                          : t.activities.completeAria(act.subject)
                      }
                      className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                        act.completed
                          ? 'bg-emerald-700 border-emerald-700 text-white'
                          : 'border-slate-300 hover:border-blue-700'
                      }`}
                    >
                      {act.completed && <Check className="w-3 h-3" />}
                    </button>

                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm font-medium ${
                          act.completed
                            ? 'text-slate-400 line-through'
                            : 'text-slate-900'
                        }`}
                      >
                        {act.subject}
                      </p>

                      {act.description && (
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                          {act.description}
                        </p>
                      )}

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                        <span className="font-medium text-slate-700">
                          {t.enums.activityType[act.type]}
                        </span>
                        {company && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{company.name}</span>
                          </>
                        )}
                        {contact && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>
                              {contact.firstName} {contact.lastName}
                            </span>
                          </>
                        )}
                        {deal && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="truncate max-w-xs">{deal.title}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <div className="text-right">
                      <p
                        className={`text-xs font-mono tabular-nums ${
                          overdue ? 'text-red-700 font-medium' : 'text-slate-600'
                        }`}
                      >
                        {formatDate(act.dueDate)}
                        {act.dueTime ? ` · ${act.dueTime}` : ''}
                      </p>
                      {overdue && (
                        <p className="text-[11px] font-medium text-red-700 mt-0.5">
                          {t.common.overdue}
                        </p>
                      )}
                      {act.completed && (
                        <p className="text-[11px] text-emerald-700 mt-0.5">
                          {t.common.completed}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onEditActivity(act)}
                        aria-label={t.activities.editAria(act.subject)}
                        className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteActivity(act)}
                        aria-label={t.activities.deleteAria(act.subject)}
                        className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
