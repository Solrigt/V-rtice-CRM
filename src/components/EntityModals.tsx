import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { X } from 'lucide-react';
import {
  ACTIVITY_TYPE_LABELS,
  COMPANY_STATUS_LABELS,
  CONTACT_SOURCE_LABELS,
  CONTACT_STATUS_LABELS,
  DEAL_PRIORITY_LABELS,
  DEAL_STAGES,
  INDUSTRIES,
  type Activity,
  type ActivityType,
  type Company,
  type CompanyStatus,
  type Contact,
  type ContactSource,
  type ContactStatus,
  type Deal,
  type DealPriority,
  type DealStage,
} from '../types/crm.ts';
import { useLanguage } from '../context/LanguageContext.tsx';

function ModalFrame({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const { t } = useLanguage();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-[1px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        className="w-full max-w-lg bg-white border border-slate-200 rounded-lg shadow-xl overflow-hidden max-h-[90vh] flex flex-col"
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <h2 id="modal-title" className="text-base font-semibold text-slate-900">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.closeWindow}
            className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

const inputCls =
  'w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700';
const labelCls = 'block text-xs font-medium text-slate-700 mb-1';

// 1. Company Modal
export function CompanyModal({
  initial,
  saving,
  error,
  onClose,
  onSubmit,
}: {
  initial?: Company | null;
  saving: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (payload: Record<string, unknown>) => Promise<void>;
}) {
  const { t, getIndustryLabel } = useLanguage();
  const [name, setName] = useState(initial?.name || '');
  const [industry, setIndustry] = useState(initial?.industry || INDUSTRIES[0]);
  const [status, setStatus] = useState<CompanyStatus>(
    initial?.status || 'prospecto'
  );
  const [website, setWebsite] = useState(initial?.website || '');
  const [phone, setPhone] = useState(initial?.phone || '');
  const [city, setCity] = useState(initial?.city || '');
  const [country, setCountry] = useState(
    initial?.country || t.modals.defaultCountry
  );
  const [employees, setEmployees] = useState(
    initial?.employees != null ? String(initial.employees) : ''
  );
  const [annualRevenue, setAnnualRevenue] = useState(
    initial?.annualRevenue != null ? String(initial.annualRevenue) : ''
  );
  const [notes, setNotes] = useState(initial?.notes || '');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await onSubmit({
      name,
      industry,
      status,
      website: website || null,
      phone: phone || null,
      city: city || null,
      country: country || null,
      employees: employees ? Number(employees) : null,
      annualRevenue: annualRevenue ? Number(annualRevenue) : null,
      notes: notes || null,
    });
  };

  return (
    <ModalFrame
      title={initial ? t.modals.editCompany : t.modals.newCompany}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-md">
            {error}
          </div>
        )}

        <div>
          <label className={labelCls}>{t.modals.companyNameLabel}</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t.modals.companyNamePlaceholder}
            className={inputCls}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>{t.modals.industryLabel}</label>
            <select
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              className={inputCls}
            >
              {INDUSTRIES.map((ind) => (
                <option key={ind} value={ind}>
                  {getIndustryLabel(ind)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>{t.modals.statusLabel}</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as CompanyStatus)}
              className={inputCls}
            >
              {(Object.keys(COMPANY_STATUS_LABELS) as CompanyStatus[]).map(
                (st) => (
                  <option key={st} value={st}>
                    {t.enums.companyStatus[st]}
                  </option>
                )
              )}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>{t.modals.websiteLabel}</label>
            <input
              type="text"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              placeholder={t.modals.websitePlaceholder}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>{t.modals.phoneLabel}</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={t.modals.phoneCompanyPlaceholder}
              className={inputCls}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>{t.modals.cityLabel}</label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder={t.modals.cityPlaceholder}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>{t.modals.countryLabel}</label>
            <input
              type="text"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              placeholder={t.modals.countryPlaceholder}
              className={inputCls}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>{t.modals.employeesLabel}</label>
            <input
              type="number"
              min={0}
              value={employees}
              onChange={(e) => setEmployees(e.target.value)}
              placeholder="150"
              className={`${inputCls} font-mono tabular-nums`}
            />
          </div>
          <div>
            <label className={labelCls}>{t.modals.annualRevenueLabel}</label>
            <input
              type="number"
              min={0}
              value={annualRevenue}
              onChange={(e) => setAnnualRevenue(e.target.value)}
              placeholder="5000000"
              className={`${inputCls} font-mono tabular-nums`}
            />
          </div>
        </div>

        <div>
          <label className={labelCls}>{t.common.notes}</label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={t.modals.companyNotesPlaceholder}
            className={inputCls}
          />
        </div>

        <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
          >
            {t.common.cancel}
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 rounded-md cursor-pointer"
          >
            {saving
              ? t.common.saving
              : initial
                ? t.common.saveChanges
                : t.modals.createCompanyBtn}
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}

// 2. Contact Modal
export function ContactModal({
  initial,
  defaultCompanyId,
  companies,
  saving,
  error,
  onClose,
  onSubmit,
}: {
  initial?: Contact | null;
  defaultCompanyId?: number | null;
  companies: Company[];
  saving: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (payload: Record<string, unknown>) => Promise<void>;
}) {
  const { t } = useLanguage();
  const [firstName, setFirstName] = useState(initial?.firstName || '');
  const [lastName, setLastName] = useState(initial?.lastName || '');
  const [companyId, setCompanyId] = useState(
    initial?.companyId
      ? String(initial.companyId)
      : defaultCompanyId
        ? String(defaultCompanyId)
        : ''
  );
  const [jobTitle, setJobTitle] = useState(initial?.jobTitle || '');
  const [email, setEmail] = useState(initial?.email || '');
  const [phone, setPhone] = useState(initial?.phone || '');
  const [status, setStatus] = useState<ContactStatus>(initial?.status || 'nuevo');
  const [source, setSource] = useState<ContactSource>(initial?.source || 'web');
  const [notes, setNotes] = useState(initial?.notes || '');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await onSubmit({
      firstName,
      lastName,
      companyId: companyId ? Number(companyId) : null,
      jobTitle: jobTitle || null,
      email: email || null,
      phone: phone || null,
      status,
      source,
      notes: notes || null,
    });
  };

  return (
    <ModalFrame
      title={initial ? t.modals.editContact : t.modals.newContact}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-md">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>{t.modals.firstNameLabel}</label>
            <input
              type="text"
              required
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="Elena"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>{t.modals.lastNameLabel}</label>
            <input
              type="text"
              required
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="Morales Serrano"
              className={inputCls}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>{t.modals.companyLabel}</label>
            <select
              value={companyId}
              onChange={(e) => setCompanyId(e.target.value)}
              className={inputCls}
            >
              <option value="">{t.modals.noAssignedCompany}</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>{t.modals.jobTitleLabel}</label>
            <input
              type="text"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder={t.modals.jobTitlePlaceholder}
              className={inputCls}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>{t.modals.emailLabel}</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t.modals.emailPlaceholder}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>{t.modals.phoneLabel}</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+34 600 000 000"
              className={inputCls}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>{t.modals.statusLabel}</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ContactStatus)}
              className={inputCls}
            >
              {(Object.keys(CONTACT_STATUS_LABELS) as ContactStatus[]).map(
                (st) => (
                  <option key={st} value={st}>
                    {t.enums.contactStatus[st]}
                  </option>
                )
              )}
            </select>
          </div>
          <div>
            <label className={labelCls}>{t.modals.sourceLabel}</label>
            <select
              value={source}
              onChange={(e) => setSource(e.target.value as ContactSource)}
              className={inputCls}
            >
              {(Object.keys(CONTACT_SOURCE_LABELS) as ContactSource[]).map(
                (src) => (
                  <option key={src} value={src}>
                    {t.enums.contactSource[src]}
                  </option>
                )
              )}
            </select>
          </div>
        </div>

        <div>
          <label className={labelCls}>{t.common.notes}</label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={t.modals.contactNotesPlaceholder}
            className={inputCls}
          />
        </div>

        <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
          >
            {t.common.cancel}
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 rounded-md cursor-pointer"
          >
            {saving
              ? t.common.saving
              : initial
                ? t.common.saveChanges
                : t.modals.createContactBtn}
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}

// 3. Deal Modal
export function DealModal({
  initial,
  defaultStage,
  defaultCompanyId,
  defaultContactId,
  companies,
  contacts,
  saving,
  error,
  onClose,
  onSubmit,
}: {
  initial?: Deal | null;
  defaultStage?: DealStage;
  defaultCompanyId?: number | null;
  defaultContactId?: number | null;
  companies: Company[];
  contacts: Contact[];
  saving: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (payload: Record<string, unknown>) => Promise<void>;
}) {
  const { t } = useLanguage();
  const initialStage = initial?.stage || defaultStage || 'prospeccion';
  const defaultProb =
    DEAL_STAGES.find((s) => s.id === initialStage)?.defaultProbability ?? 20;

  const [title, setTitle] = useState(initial?.title || '');
  const [companyId, setCompanyId] = useState(
    initial?.companyId
      ? String(initial.companyId)
      : defaultCompanyId
        ? String(defaultCompanyId)
        : ''
  );
  const [contactId, setContactId] = useState(
    initial?.contactId
      ? String(initial.contactId)
      : defaultContactId
        ? String(defaultContactId)
        : ''
  );
  const [value, setValue] = useState(
    initial?.value != null ? String(initial.value) : ''
  );
  const [currency, setCurrency] = useState(initial?.currency || 'EUR');
  const [stage, setStage] = useState<DealStage>(initialStage);
  const [probability, setProbability] = useState(
    initial?.probability != null
      ? String(initial.probability)
      : String(defaultProb)
  );
  const [priority, setPriority] = useState<DealPriority>(
    initial?.priority || 'media'
  );
  const [expectedCloseDate, setExpectedCloseDate] = useState(
    initial?.expectedCloseDate || ''
  );
  const [notes, setNotes] = useState(initial?.notes || '');

  const handleStageChange = (nextStage: DealStage) => {
    setStage(nextStage);
    const meta = DEAL_STAGES.find((s) => s.id === nextStage);
    if (meta) {
      setProbability(String(meta.defaultProbability));
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await onSubmit({
      title,
      companyId: companyId ? Number(companyId) : null,
      contactId: contactId ? Number(contactId) : null,
      value: value ? Math.round(Number(value)) : 0,
      currency,
      stage,
      probability: Math.max(0, Math.min(100, Number(probability) || 0)),
      priority,
      expectedCloseDate: expectedCloseDate || null,
      notes: notes || null,
    });
  };

  return (
    <ModalFrame
      title={initial ? t.modals.editDeal : t.modals.newDeal}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-md">
            {error}
          </div>
        )}

        <div>
          <label className={labelCls}>{t.modals.dealTitleLabel}</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t.modals.dealTitlePlaceholder}
            className={inputCls}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>{t.modals.companyLabel}</label>
            <select
              value={companyId}
              onChange={(e) => setCompanyId(e.target.value)}
              className={inputCls}
            >
              <option value="">{t.modals.noCompanyOption}</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>{t.modals.primaryContactLabel}</label>
            <select
              value={contactId}
              onChange={(e) => setContactId(e.target.value)}
              className={inputCls}
            >
              <option value="">{t.modals.noContactOption}</option>
              {contacts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.firstName} {c.lastName}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <div className="col-span-2 sm:col-span-1">
            <label className={labelCls}>{t.modals.amountLabel}</label>
            <input
              type="number"
              min={0}
              required
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="25000"
              className={`${inputCls} font-mono tabular-nums`}
            />
          </div>
          <div>
            <label className={labelCls}>{t.modals.currencyLabel}</label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className={inputCls}
            >
              <option value="EUR">EUR (€)</option>
              <option value="USD">USD ($)</option>
              <option value="MXN">MXN ($)</option>
              <option value="COP">COP ($)</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>{t.modals.probabilityLabel}</label>
            <input
              type="number"
              min={0}
              max={100}
              value={probability}
              onChange={(e) => setProbability(e.target.value)}
              className={`${inputCls} font-mono tabular-nums`}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className={labelCls}>{t.modals.stageLabel}</label>
            <select
              value={stage}
              onChange={(e) => handleStageChange(e.target.value as DealStage)}
              className={inputCls}
            >
              {DEAL_STAGES.map((st) => (
                <option key={st.id} value={st.id}>
                  {t.enums.dealStages[st.id]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>{t.modals.priorityLabel}</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as DealPriority)}
              className={inputCls}
            >
              {(Object.keys(DEAL_PRIORITY_LABELS) as DealPriority[]).map((p) => (
                <option key={p} value={p}>
                  {t.enums.dealPriority[p]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>{t.modals.expectedCloseLabel}</label>
            <input
              type="date"
              value={expectedCloseDate}
              onChange={(e) => setExpectedCloseDate(e.target.value)}
              className={`${inputCls} font-mono tabular-nums`}
            />
          </div>
        </div>

        <div>
          <label className={labelCls}>{t.modals.dealNotesLabel}</label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={t.modals.dealNotesPlaceholder}
            className={inputCls}
          />
        </div>

        <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
          >
            {t.common.cancel}
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 rounded-md cursor-pointer"
          >
            {saving
              ? t.common.saving
              : initial
                ? t.common.saveChanges
                : t.modals.createDealBtn}
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}

// 4. Activity Modal
export function ActivityModal({
  initial,
  defaultCompanyId,
  defaultContactId,
  defaultDealId,
  companies,
  contacts,
  deals,
  saving,
  error,
  onClose,
  onSubmit,
}: {
  initial?: Activity | null;
  defaultCompanyId?: number | null;
  defaultContactId?: number | null;
  defaultDealId?: number | null;
  companies: Company[];
  contacts: Contact[];
  deals: Deal[];
  saving: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (payload: Record<string, unknown>) => Promise<void>;
}) {
  const { t } = useLanguage();
  const [type, setType] = useState<ActivityType>(initial?.type || 'tarea');
  const [subject, setSubject] = useState(initial?.subject || '');
  const [description, setDescription] = useState(initial?.description || '');
  const [dueDate, setDueDate] = useState(
    initial?.dueDate || new Date().toISOString().slice(0, 10)
  );
  const [dueTime, setDueTime] = useState(initial?.dueTime || '');
  const [companyId, setCompanyId] = useState(
    initial?.companyId
      ? String(initial.companyId)
      : defaultCompanyId
        ? String(defaultCompanyId)
        : ''
  );
  const [contactId, setContactId] = useState(
    initial?.contactId
      ? String(initial.contactId)
      : defaultContactId
        ? String(defaultContactId)
        : ''
  );
  const [dealId, setDealId] = useState(
    initial?.dealId
      ? String(initial.dealId)
      : defaultDealId
        ? String(defaultDealId)
        : ''
  );
  const [completed, setCompleted] = useState(Boolean(initial?.completed));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await onSubmit({
      type,
      subject,
      description: description || null,
      dueDate: dueDate || null,
      dueTime: dueTime || null,
      companyId: companyId ? Number(companyId) : null,
      contactId: contactId ? Number(contactId) : null,
      dealId: dealId ? Number(dealId) : null,
      completed,
    });
  };

  return (
    <ModalFrame
      title={initial ? t.modals.editActivity : t.modals.newActivity}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-md">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className={labelCls}>{t.modals.typeLabel}</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as ActivityType)}
              className={inputCls}
            >
              {(Object.keys(ACTIVITY_TYPE_LABELS) as ActivityType[]).map(
                (actType) => (
                  <option key={actType} value={actType}>
                    {t.enums.activityType[actType]}
                  </option>
                )
              )}
            </select>
          </div>
          <div>
            <label className={labelCls}>{t.modals.dateLabel}</label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className={`${inputCls} font-mono tabular-nums`}
            />
          </div>
          <div>
            <label className={labelCls}>{t.modals.timeLabel}</label>
            <input
              type="time"
              value={dueTime}
              onChange={(e) => setDueTime(e.target.value)}
              className={`${inputCls} font-mono tabular-nums`}
            />
          </div>
        </div>

        <div>
          <label className={labelCls}>{t.modals.subjectLabel}</label>
          <input
            type="text"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder={t.modals.subjectPlaceholder}
            className={inputCls}
          />
        </div>

        <div>
          <label className={labelCls}>{t.modals.descriptionLabel}</label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t.modals.descriptionPlaceholder}
            className={inputCls}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className={labelCls}>{t.modals.companyLabel}</label>
            <select
              value={companyId}
              onChange={(e) => setCompanyId(e.target.value)}
              className={inputCls}
            >
              <option value="">{t.common.none}</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>{t.contacts.colContact}</label>
            <select
              value={contactId}
              onChange={(e) => setContactId(e.target.value)}
              className={inputCls}
            >
              <option value="">{t.common.noneMasc}</option>
              {contacts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.firstName} {c.lastName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>{t.modals.dealLabel}</label>
            <select
              value={dealId}
              onChange={(e) => setDealId(e.target.value)}
              className={inputCls}
            >
              <option value="">{t.common.none}</option>
              {deals.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={completed}
            onChange={(e) => setCompleted(e.target.checked)}
            className="rounded border-slate-300 text-blue-700 focus:ring-blue-700"
          />
          <span>{t.modals.markCompletedLabel}</span>
        </label>

        <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
          >
            {t.common.cancel}
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 rounded-md cursor-pointer"
          >
            {saving
              ? t.common.saving
              : initial
                ? t.common.saveChanges
                : t.modals.saveActivityBtn}
          </button>
        </div>
      </form>
    </ModalFrame>
  );
}

// 5. Delete Confirmation Modal (avoids window.confirm inside iframes)
export function ConfirmDeleteModal({
  title,
  message,
  deleting,
  onClose,
  onConfirm,
}: {
  title: string;
  message: string;
  deleting: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}) {
  const { t } = useLanguage();

  return (
    <ModalFrame title={title} onClose={onClose}>
      <p className="text-sm text-slate-600 leading-relaxed mb-6">{message}</p>
      <div className="flex items-center justify-end gap-2.5">
        <button
          type="button"
          onClick={onClose}
          disabled={deleting}
          className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
        >
          {t.common.cancel}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={deleting}
          className="px-4 py-2 text-xs font-medium text-white bg-red-700 hover:bg-red-800 disabled:bg-red-400 rounded-md cursor-pointer"
        >
          {deleting ? t.common.deleting : t.common.delete}
        </button>
      </div>
    </ModalFrame>
  );
}
