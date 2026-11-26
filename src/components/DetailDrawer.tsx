import { useEffect } from 'react';
import {
  Check,
  ExternalLink,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  DEAL_STAGES,
  type Activity,
  type Company,
  type Contact,
  type Deal,
  type DealStage,
} from '../types/crm.ts';
import { getSafeExternalUrl, isOverdue } from '../lib/format.ts';
import { useLanguage } from '../context/LanguageContext.tsx';

export type SelectedEntity =
  | { kind: 'company'; id: number }
  | { kind: 'contact'; id: number }
  | { kind: 'deal'; id: number };

interface DetailDrawerProps {
  selected: SelectedEntity | null;
  companies: Company[];
  contacts: Contact[];
  deals: Deal[];
  activities: Activity[];
  onClose: () => void;
  onSelectEntity: (entity: SelectedEntity) => void;
  onEditCompany: (company: Company) => void;
  onDeleteCompany: (company: Company) => void;
  onEditContact: (contact: Contact) => void;
  onDeleteContact: (contact: Contact) => void;
  onEditDeal: (deal: Deal) => void;
  onDeleteDeal: (deal: Deal) => void;
  onMoveDealStage: (deal: Deal, stage: DealStage) => void;
  onToggleActivity: (activity: Activity) => void;
  onAddLinkedActivity: (links: {
    companyId?: number | null;
    contactId?: number | null;
    dealId?: number | null;
  }) => void;
  onAddLinkedDeal: (links: {
    companyId?: number | null;
    contactId?: number | null;
  }) => void;
  onAddLinkedContact: (companyId: number) => void;
}

export function DetailDrawer({
  selected,
  companies,
  contacts,
  deals,
  activities,
  onClose,
  onSelectEntity,
  onEditCompany,
  onDeleteCompany,
  onEditContact,
  onDeleteContact,
  onEditDeal,
  onDeleteDeal,
  onMoveDealStage,
  onToggleActivity,
  onAddLinkedActivity,
  onAddLinkedDeal,
  onAddLinkedContact,
}: DetailDrawerProps) {
  const {
    t,
    formatCurrency,
    formatCompactCurrency,
    formatDate,
    formatNumber,
    getIndustryLabel,
  } = useLanguage();

  useEffect(() => {
    if (!selected) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selected, onClose]);

  if (!selected) return null;

  const company =
    selected.kind === 'company'
      ? companies.find((c) => c.id === selected.id) || null
      : null;
  const contact =
    selected.kind === 'contact'
      ? contacts.find((c) => c.id === selected.id) || null
      : null;
  const deal =
    selected.kind === 'deal'
      ? deals.find((d) => d.id === selected.id) || null
      : null;

  if (!company && !contact && !deal) return null;

  const renderActivityList = (
    items: Activity[],
    addLinks: {
      companyId?: number | null;
      contactId?: number | null;
      dealId?: number | null;
    }
  ) => (
    <section className="pt-6 border-t border-slate-200">
      <div className="flex items-center justify-between gap-2 mb-3">
        <h3 className="text-xs font-semibold text-slate-900">
          {t.drawer.historyAndActivities(items.length)}
        </h3>
        <button
          type="button"
          onClick={() => onAddLinkedActivity(addLinks)}
          className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{t.drawer.logAction}</span>
        </button>
      </div>
      {items.length === 0 ? (
        <p className="text-xs text-slate-500">{t.drawer.noActivitiesYet}</p>
      ) : (
        <ul className="divide-y divide-slate-200 border border-slate-200 rounded-md bg-white">
          {items.map((act) => {
            const overdue = isOverdue(act.dueDate, act.completed);
            return (
              <li key={act.id} className="p-3 flex items-start gap-3">
                <button
                  type="button"
                  onClick={() => onToggleActivity(act)}
                  aria-label={t.drawer.toggleActivityAria(act.subject)}
                  className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 cursor-pointer ${
                    act.completed
                      ? 'bg-emerald-700 border-emerald-700 text-white'
                      : 'border-slate-300 hover:border-blue-700'
                  }`}
                >
                  {act.completed && <Check className="w-3 h-3" />}
                </button>
                <div className="min-w-0 flex-1">
                  <p
                    className={`text-xs font-medium ${
                      act.completed
                        ? 'text-slate-400 line-through'
                        : 'text-slate-900'
                    }`}
                  >
                    {act.subject}
                  </p>
                  {act.description && (
                    <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                      {act.description}
                    </p>
                  )}
                  <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-500">
                    <span>{t.enums.activityType[act.type]}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={`font-mono tabular-nums ${
                        overdue ? 'text-red-700 font-medium' : ''
                      }`}
                    >
                      {formatDate(act.dueDate)}
                      {overdue ? ` (${t.common.overdue})` : ''}
                    </span>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-slate-900/30"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        aria-label={t.drawer.recordDetailAria}
        className="w-full max-w-xl bg-white h-full border-l border-slate-200 shadow-xl flex flex-col overflow-hidden"
      >
        {/* Top Drawer Bar */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <p className="text-xs font-medium text-slate-500">
            {company
              ? t.drawer.companySheet
              : contact
                ? t.drawer.contactSheet
                : t.drawer.dealSheet}
          </p>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                if (company) onEditCompany(company);
                else if (contact) onEditContact(contact);
                else if (deal) onEditDeal(deal);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>{t.common.edit}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (company) onDeleteCompany(company);
                else if (contact) onDeleteContact(contact);
                else if (deal) onDeleteDeal(deal);
              }}
              aria-label={t.drawer.deleteRecordAria}
              className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-md cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.drawer.closePanelAria}
              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {/* COMPANY DETAIL */}
          {company &&
            (() => {
              const linkedContacts = contacts.filter(
                (c) => c.companyId === company.id
              );
              const linkedDeals = deals.filter((d) => d.companyId === company.id);
              const linkedActivities = activities.filter(
                (a) => a.companyId === company.id
              );
              const safeUrl = getSafeExternalUrl(company.website);

              return (
                <>
                  <div>
                    <h2 className="text-xl font-semibold text-slate-900">
                      {company.name}
                    </h2>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span>{getIndustryLabel(company.industry)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-slate-800">
                        {t.enums.companyStatus[company.status]}
                      </span>
                      {(company.city || company.country) && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>
                            {[company.city, company.country]
                              .filter(Boolean)
                              .join(', ')}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <dl className="grid grid-cols-2 gap-4 py-4 border-y border-slate-200 text-xs">
                    <div>
                      <dt className="text-slate-500">{t.drawer.phone}</dt>
                      <dd className="mt-1 font-mono tabular-nums text-slate-900">
                        {company.phone || '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">{t.drawer.website}</dt>
                      <dd className="mt-1 text-slate-900 truncate">
                        {safeUrl ? (
                          <a
                            href={safeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-blue-700 hover:underline"
                          >
                            <span>{safeUrl.replace(/^https?:\/\//, '')}</span>
                            <ExternalLink className="w-3 h-3 shrink-0" />
                          </a>
                        ) : (
                          '—'
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">{t.drawer.employees}</dt>
                      <dd className="mt-1 font-mono tabular-nums text-slate-900">
                        {company.employees != null
                          ? formatNumber(company.employees)
                          : '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">{t.drawer.annualRevenue}</dt>
                      <dd className="mt-1 font-mono tabular-nums text-slate-900">
                        {company.annualRevenue != null
                          ? formatCompactCurrency(company.annualRevenue)
                          : '—'}
                      </dd>
                    </div>
                  </dl>

                  {company.notes && (
                    <div>
                      <h3 className="text-xs font-semibold text-slate-900 mb-1.5">
                        {t.common.notes}
                      </h3>
                      <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-wrap">
                        {company.notes}
                      </p>
                    </div>
                  )}

                  <section className="pt-6 border-t border-slate-200">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <h3 className="text-xs font-semibold text-slate-900">
                        {t.drawer.contactsHeading(linkedContacts.length)}
                      </h3>
                      <button
                        type="button"
                        onClick={() => onAddLinkedContact(company.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{t.common.add}</span>
                      </button>
                    </div>
                    {linkedContacts.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        {t.drawer.noLinkedContacts}
                      </p>
                    ) : (
                      <ul className="divide-y divide-slate-200 border border-slate-200 rounded-md">
                        {linkedContacts.map((c) => (
                          <li key={c.id}>
                            <button
                              type="button"
                              onClick={() =>
                                onSelectEntity({ kind: 'contact', id: c.id })
                              }
                              className="w-full px-3.5 py-2.5 text-left hover:bg-slate-50 flex items-center justify-between gap-2 cursor-pointer"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-medium text-slate-900 truncate">
                                  {c.firstName} {c.lastName}
                                </p>
                                <p className="text-[11px] text-slate-500 truncate">
                                  {c.jobTitle || c.email || '—'}
                                </p>
                              </div>
                              <span className="text-[11px] text-slate-500 shrink-0">
                                {t.enums.contactStatus[c.status]}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>

                  <section className="pt-6 border-t border-slate-200">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <h3 className="text-xs font-semibold text-slate-900">
                        {t.drawer.dealsHeading(linkedDeals.length)}
                      </h3>
                      <button
                        type="button"
                        onClick={() => onAddLinkedDeal({ companyId: company.id })}
                        className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{t.drawer.newDeal}</span>
                      </button>
                    </div>
                    {linkedDeals.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        {t.drawer.noLinkedDeals}
                      </p>
                    ) : (
                      <ul className="divide-y divide-slate-200 border border-slate-200 rounded-md">
                        {linkedDeals.map((d) => (
                          <li key={d.id}>
                            <button
                              type="button"
                              onClick={() =>
                                onSelectEntity({ kind: 'deal', id: d.id })
                              }
                              className="w-full px-3.5 py-2.5 text-left hover:bg-slate-50 flex items-center justify-between gap-3 cursor-pointer"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-medium text-slate-900 truncate">
                                  {d.title}
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  {t.enums.dealStages[d.stage]}
                                </p>
                              </div>
                              <span className="text-xs font-mono tabular-nums font-semibold text-slate-900 shrink-0">
                                {formatCurrency(d.value, d.currency)}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>

                  {renderActivityList(linkedActivities, { companyId: company.id })}
                </>
              );
            })()}

          {/* CONTACT DETAIL */}
          {contact &&
            (() => {
              const parentCompany = contact.companyId
                ? companies.find((c) => c.id === contact.companyId) || null
                : null;
              const linkedDeals = deals.filter((d) => d.contactId === contact.id);
              const linkedActivities = activities.filter(
                (a) => a.contactId === contact.id
              );

              return (
                <>
                  <div>
                    <h2 className="text-xl font-semibold text-slate-900">
                      {contact.firstName} {contact.lastName}
                    </h2>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      {contact.jobTitle && <span>{contact.jobTitle}</span>}
                      {contact.jobTitle && parentCompany && (
                        <span aria-hidden="true">·</span>
                      )}
                      {parentCompany && (
                        <button
                          type="button"
                          onClick={() =>
                            onSelectEntity({ kind: 'company', id: parentCompany.id })
                          }
                          className="text-blue-700 hover:underline font-medium cursor-pointer"
                        >
                          {parentCompany.name}
                        </button>
                      )}
                    </div>
                  </div>

                  <dl className="grid grid-cols-2 gap-4 py-4 border-y border-slate-200 text-xs">
                    <div>
                      <dt className="text-slate-500">{t.drawer.email}</dt>
                      <dd className="mt-1 text-slate-900 truncate">
                        {contact.email ? (
                          <a
                            href={`mailto:${contact.email}`}
                            className="text-blue-700 hover:underline"
                          >
                            {contact.email}
                          </a>
                        ) : (
                          '—'
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">{t.drawer.phone}</dt>
                      <dd className="mt-1 font-mono tabular-nums text-slate-900">
                        {contact.phone || '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">{t.drawer.status}</dt>
                      <dd className="mt-1 font-medium text-slate-900">
                        {t.enums.contactStatus[contact.status]}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">{t.drawer.source}</dt>
                      <dd className="mt-1 text-slate-900">
                        {t.enums.contactSource[contact.source]}
                      </dd>
                    </div>
                  </dl>

                  {contact.notes && (
                    <div>
                      <h3 className="text-xs font-semibold text-slate-900 mb-1.5">
                        {t.common.notes}
                      </h3>
                      <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-wrap">
                        {contact.notes}
                      </p>
                    </div>
                  )}

                  <section className="pt-6 border-t border-slate-200">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <h3 className="text-xs font-semibold text-slate-900">
                        {t.drawer.dealsHeading(linkedDeals.length)}
                      </h3>
                      <button
                        type="button"
                        onClick={() =>
                          onAddLinkedDeal({
                            companyId: contact.companyId,
                            contactId: contact.id,
                          })
                        }
                        className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{t.drawer.newDeal}</span>
                      </button>
                    </div>
                    {linkedDeals.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        {t.drawer.noLinkedDeals}
                      </p>
                    ) : (
                      <ul className="divide-y divide-slate-200 border border-slate-200 rounded-md">
                        {linkedDeals.map((d) => (
                          <li key={d.id}>
                            <button
                              type="button"
                              onClick={() =>
                                onSelectEntity({ kind: 'deal', id: d.id })
                              }
                              className="w-full px-3.5 py-2.5 text-left hover:bg-slate-50 flex items-center justify-between gap-3 cursor-pointer"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-medium text-slate-900 truncate">
                                  {d.title}
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  {t.enums.dealStages[d.stage]}
                                </p>
                              </div>
                              <span className="text-xs font-mono tabular-nums font-semibold text-slate-900 shrink-0">
                                {formatCurrency(d.value, d.currency)}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>

                  {renderActivityList(linkedActivities, {
                    companyId: contact.companyId,
                    contactId: contact.id,
                  })}
                </>
              );
            })()}

          {/* DEAL DETAIL */}
          {deal &&
            (() => {
              const parentCompany = deal.companyId
                ? companies.find((c) => c.id === deal.companyId) || null
                : null;
              const parentContact = deal.contactId
                ? contacts.find((c) => c.id === deal.contactId) || null
                : null;
              const linkedActivities = activities.filter(
                (a) => a.dealId === deal.id
              );

              return (
                <>
                  <div>
                    <h2 className="text-xl font-semibold text-slate-900 leading-snug">
                      {deal.title}
                    </h2>
                    <p className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900">
                      {formatCurrency(deal.value, deal.currency)}
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="drawer-deal-stage"
                      className="block text-xs font-medium text-slate-500 mb-1.5"
                    >
                      {t.drawer.pipelineStage}
                    </label>
                    <select
                      id="drawer-deal-stage"
                      value={deal.stage}
                      onChange={(e) =>
                        onMoveDealStage(deal, e.target.value as DealStage)
                      }
                      className="w-full px-3 py-2 text-sm font-medium bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700 cursor-pointer"
                    >
                      {DEAL_STAGES.map((st) => (
                        <option key={st.id} value={st.id}>
                          {t.enums.dealStages[st.id]} ({st.defaultProbability}%)
                        </option>
                      ))}
                    </select>
                  </div>

                  <dl className="grid grid-cols-2 gap-4 py-4 border-y border-slate-200 text-xs">
                    <div>
                      <dt className="text-slate-500">{t.drawer.company}</dt>
                      <dd className="mt-1 text-slate-900">
                        {parentCompany ? (
                          <button
                            type="button"
                            onClick={() =>
                              onSelectEntity({
                                kind: 'company',
                                id: parentCompany.id,
                              })
                            }
                            className="text-blue-700 hover:underline font-medium cursor-pointer text-left"
                          >
                            {parentCompany.name}
                          </button>
                        ) : (
                          '—'
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">{t.drawer.primaryContact}</dt>
                      <dd className="mt-1 text-slate-900">
                        {parentContact ? (
                          <button
                            type="button"
                            onClick={() =>
                              onSelectEntity({
                                kind: 'contact',
                                id: parentContact.id,
                              })
                            }
                            className="text-blue-700 hover:underline font-medium cursor-pointer text-left"
                          >
                            {parentContact.firstName} {parentContact.lastName}
                          </button>
                        ) : (
                          '—'
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">{t.drawer.probability}</dt>
                      <dd className="mt-1 font-mono tabular-nums text-slate-900">
                        {deal.probability}%
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">{t.drawer.expectedClose}</dt>
                      <dd className="mt-1 font-mono tabular-nums text-slate-900">
                        {formatDate(deal.expectedCloseDate)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">{t.drawer.priority}</dt>
                      <dd className="mt-1 font-medium text-slate-900">
                        {t.enums.dealPriority[deal.priority]}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">{t.drawer.weightedValue}</dt>
                      <dd className="mt-1 font-mono tabular-nums text-slate-900">
                        {formatCurrency(
                          Math.round((deal.value * deal.probability) / 100),
                          deal.currency
                        )}
                      </dd>
                    </div>
                  </dl>

                  {deal.notes && (
                    <div>
                      <h3 className="text-xs font-semibold text-slate-900 mb-1.5">
                        {t.drawer.negotiationNotes}
                      </h3>
                      <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-wrap">
                        {deal.notes}
                      </p>
                    </div>
                  )}

                  {renderActivityList(linkedActivities, {
                    companyId: deal.companyId,
                    contactId: deal.contactId,
                    dealId: deal.id,
                  })}
                </>
              );
            })()}
        </div>
      </aside>
    </div>
  );
}
