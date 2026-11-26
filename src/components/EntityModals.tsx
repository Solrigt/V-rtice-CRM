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

function ModalFrame({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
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
            aria-label="Cerrar ventana"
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
  const [name, setName] = useState(initial?.name || '');
  const [industry, setIndustry] = useState(initial?.industry || INDUSTRIES[0]);
  const [status, setStatus] = useState<CompanyStatus>(initial?.status || 'prospecto');
  const [website, setWebsite] = useState(initial?.website || '');
  const [phone, setPhone] = useState(initial?.phone || '');
  const [city, setCity] = useState(initial?.city || '');
  const [country, setCountry] = useState(initial?.country || 'España');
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
      title={initial ? 'Editar empresa' : 'Nueva empresa'}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-md">
            {error}
          </div>
        )}

        <div>
          <label className={labelCls}>Nombre de la empresa *</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ej. Grupo Altamira Logística"
            className={inputCls}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Sector</label>
            <select
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              className={inputCls}
            >
              {INDUSTRIES.map((ind) => (
                <option key={ind} value={ind}>
                  {ind}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Estado</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as CompanyStatus)}
              className={inputCls}
            >
              {(Object.keys(COMPANY_STATUS_LABELS) as CompanyStatus[]).map((st) => (
                <option key={st} value={st}>
                  {COMPANY_STATUS_LABELS[st]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Sitio web</label>
            <input
              type="text"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              placeholder="https://empresa.es"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Teléfono</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+34 910 000 000"
              className={inputCls}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Ciudad</label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Madrid"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>País</label>
            <input
              type="text"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              placeholder="España"
              className={inputCls}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Empleados</label>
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
            <label className={labelCls}>Facturación anual (EUR)</label>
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
          <label className={labelCls}>Notas</label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Contexto comercial, acuerdos vigentes o estructura de decisión..."
            className={inputCls}
          />
        </div>

        <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 rounded-md cursor-pointer"
          >
            {saving ? 'Guardando...' : initial ? 'Guardar cambios' : 'Crear empresa'}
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
      title={initial ? 'Editar contacto' : 'Nuevo contacto'}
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
            <label className={labelCls}>Nombre *</label>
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
            <label className={labelCls}>Apellidos *</label>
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
            <label className={labelCls}>Empresa</label>
            <select
              value={companyId}
              onChange={(e) => setCompanyId(e.target.value)}
              className={inputCls}
            >
              <option value="">Sin empresa asignada</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Cargo</label>
            <input
              type="text"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="Directora de Operaciones"
              className={inputCls}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Correo electrónico</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="contacto@empresa.es"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Teléfono</label>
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
            <label className={labelCls}>Estado</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ContactStatus)}
              className={inputCls}
            >
              {(Object.keys(CONTACT_STATUS_LABELS) as ContactStatus[]).map((st) => (
                <option key={st} value={st}>
                  {CONTACT_STATUS_LABELS[st]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Origen</label>
            <select
              value={source}
              onChange={(e) => setSource(e.target.value as ContactSource)}
              className={inputCls}
            >
              {(Object.keys(CONTACT_SOURCE_LABELS) as ContactSource[]).map((src) => (
                <option key={src} value={src}>
                  {CONTACT_SOURCE_LABELS[src]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className={labelCls}>Notas</label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Preferencias de comunicación, intereses o contexto..."
            className={inputCls}
          />
        </div>

        <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 rounded-md cursor-pointer"
          >
            {saving ? 'Guardando...' : initial ? 'Guardar cambios' : 'Crear contacto'}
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
    initial?.probability != null ? String(initial.probability) : String(defaultProb)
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
      title={initial ? 'Editar oportunidad' : 'Nueva oportunidad'}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-md">
            {error}
          </div>
        )}

        <div>
          <label className={labelCls}>Título de la oportunidad *</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ej. Implantación de plataforma comercial Q3"
            className={inputCls}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Empresa</label>
            <select
              value={companyId}
              onChange={(e) => setCompanyId(e.target.value)}
              className={inputCls}
            >
              <option value="">Sin empresa</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Contacto principal</label>
            <select
              value={contactId}
              onChange={(e) => setContactId(e.target.value)}
              className={inputCls}
            >
              <option value="">Sin contacto</option>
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
            <label className={labelCls}>Importe *</label>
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
            <label className={labelCls}>Moneda</label>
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
            <label className={labelCls}>Probabilidad (%)</label>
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
            <label className={labelCls}>Etapa</label>
            <select
              value={stage}
              onChange={(e) => handleStageChange(e.target.value as DealStage)}
              className={inputCls}
            >
              {DEAL_STAGES.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Prioridad</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as DealPriority)}
              className={inputCls}
            >
              {(Object.keys(DEAL_PRIORITY_LABELS) as DealPriority[]).map((p) => (
                <option key={p} value={p}>
                  {DEAL_PRIORITY_LABELS[p]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Cierre previsto</label>
            <input
              type="date"
              value={expectedCloseDate}
              onChange={(e) => setExpectedCloseDate(e.target.value)}
              className={`${inputCls} font-mono tabular-nums`}
            />
          </div>
        </div>

        <div>
          <label className={labelCls}>Notas de negociación</label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Próximos hitos, competidores o condiciones clave..."
            className={inputCls}
          />
        </div>

        <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 rounded-md cursor-pointer"
          >
            {saving ? 'Guardando...' : initial ? 'Guardar cambios' : 'Crear oportunidad'}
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
      title={initial ? 'Editar actividad' : 'Nueva actividad'}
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
            <label className={labelCls}>Tipo</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as ActivityType)}
              className={inputCls}
            >
              {(Object.keys(ACTIVITY_TYPE_LABELS) as ActivityType[]).map((t) => (
                <option key={t} value={t}>
                  {ACTIVITY_TYPE_LABELS[t]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Fecha</label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className={`${inputCls} font-mono tabular-nums`}
            />
          </div>
          <div>
            <label className={labelCls}>Hora</label>
            <input
              type="time"
              value={dueTime}
              onChange={(e) => setDueTime(e.target.value)}
              className={`${inputCls} font-mono tabular-nums`}
            />
          </div>
        </div>

        <div>
          <label className={labelCls}>Asunto *</label>
          <input
            type="text"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Ej. Llamada de seguimiento de propuesta económica"
            className={inputCls}
          />
        </div>

        <div>
          <label className={labelCls}>Descripción</label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Detalles de la conversación, acuerdos o puntos pendientes..."
            className={inputCls}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className={labelCls}>Empresa</label>
            <select
              value={companyId}
              onChange={(e) => setCompanyId(e.target.value)}
              className={inputCls}
            >
              <option value="">Ninguna</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Contacto</label>
            <select
              value={contactId}
              onChange={(e) => setContactId(e.target.value)}
              className={inputCls}
            >
              <option value="">Ninguno</option>
              {contacts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.firstName} {c.lastName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Oportunidad</label>
            <select
              value={dealId}
              onChange={(e) => setDealId(e.target.value)}
              className={inputCls}
            >
              <option value="">Ninguna</option>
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
          <span>Marcar como completada</span>
        </label>

        <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 rounded-md cursor-pointer"
          >
            {saving ? 'Guardando...' : initial ? 'Guardar cambios' : 'Guardar actividad'}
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
          Cancelar
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={deleting}
          className="px-4 py-2 text-xs font-medium text-white bg-red-700 hover:bg-red-800 disabled:bg-red-400 rounded-md cursor-pointer"
        >
          {deleting ? 'Eliminando...' : 'Eliminar'}
        </button>
      </div>
    </ModalFrame>
  );
}
