import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  CalendarClock,
  Eye,
  Mail,
  Pencil,
  Plus,
  Send,
  Settings,
  Trash2,
  X,
} from 'lucide-react';
import { crmApi } from '../lib/api.ts';
import {
  CAMPAIGN_AUDIENCE_LABELS,
  CAMPAIGN_STATUS_LABELS,
  CAMPAIGN_TEMPLATE_LABELS,
  INDUSTRIES,
  type CampaignAudience,
  type CampaignRecipient,
  type CampaignStatus,
  type CampaignTemplateStyle,
  type Company,
  type Contact,
  type EmailCampaign,
  type EmailSettings,
} from '../types/crm.ts';
import { getSafeExternalUrl } from '../lib/format.ts';

interface CampaignsViewProps {
  companies: Company[];
  contacts: Contact[];
  onNotify: (message: string) => void;
  onRefreshContacts: () => Promise<void>;
}

type SubTab = 'list' | 'editor' | 'settings';

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('es-ES', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function toLocalDatetimeInputValue(iso: string | null | undefined): string {
  const date = iso ? new Date(iso) : new Date(Date.now() + 60 * 60 * 1000);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function interpolatePreview(
  template: string,
  contact: Contact | null,
  companyName: string
): string {
  const firstName = contact?.firstName || 'Elena';
  const lastName = contact?.lastName || 'Morales';
  const jobTitle = contact?.jobTitle || 'Directora de Operaciones';
  const company = companyName || 'Grupo Altamira';

  return template
    .replace(/\{\{\s*nombre\s*\}\}/gi, firstName)
    .replace(/\{\{\s*apellidos\s*\}\}/gi, lastName)
    .replace(/\{\{\s*empresa\s*\}\}/gi, company)
    .replace(/\{\{\s*cargo\s*\}\}/gi, jobTitle);
}

const inputCls =
  'w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700';
const labelCls = 'block text-xs font-medium text-slate-700 mb-1';

export function CampaignsView({
  companies,
  contacts,
  onNotify,
  onRefreshContacts,
}: CampaignsViewProps) {
  const [subTab, setSubTab] = useState<SubTab>('list');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [smtpConfigured, setSmtpConfigured] = useState(false);
  const [settings, setSettings] = useState<EmailSettings | null>(null);
  const [campaigns, setCampaigns] = useState<EmailCampaign[]>([]);

  const [statusFilter, setStatusFilter] = useState<
    'todas' | 'borrador' | 'programada' | 'enviada'
  >('todas');

  // Editor state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [subject, setSubject] = useState('');
  const [previewText, setPreviewText] = useState('');
  const [headline, setHeadline] = useState('');
  const [body, setBody] = useState('');
  const [ctaLabel, setCtaLabel] = useState('');
  const [ctaUrl, setCtaUrl] = useState('');
  const [templateStyle, setTemplateStyle] =
    useState<CampaignTemplateStyle>('editorial');
  const [audienceFilter, setAudienceFilter] =
    useState<CampaignAudience>('clientes');
  const [industryFilter, setIndustryFilter] = useState<string>('todas');
  const [deliveryPlan, setDeliveryPlan] = useState<'draft' | 'now' | 'schedule'>(
    'schedule'
  );
  const [scheduledLocal, setScheduledLocal] = useState(() =>
    toLocalDatetimeInputValue(null)
  );
  const [savingCampaign, setSavingCampaign] = useState(false);
  const [editorError, setEditorError] = useState<string | null>(null);

  // Settings form state
  const [senderName, setSenderName] = useState('');
  const [replyTo, setReplyTo] = useState('');
  const [companySignature, setCompanySignature] = useState('');
  const [footerAddress, setFooterAddress] = useState('');
  const [unsubscribeText, setUnsubscribeText] = useState('');
  const [defaultTemplate, setDefaultTemplate] =
    useState<CampaignTemplateStyle>('editorial');
  const [batchSize, setBatchSize] = useState('25');
  const [savingSettings, setSavingSettings] = useState(false);

  // Delivery report drawer / modal
  const [reportCampaign, setReportCampaign] = useState<EmailCampaign | null>(null);
  const [reportRecipients, setReportRecipients] = useState<CampaignRecipient[]>([]);
  const [loadingReport, setLoadingReport] = useState(false);

  // Inline action confirmation / busy state
  const [sendingId, setSendingId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EmailCampaign | null>(null);
  const [deleting, setDeleting] = useState(false);

  const companyMap = useMemo(
    () => new Map(companies.map((c) => [c.id, c])),
    [companies]
  );

  const hydrateSettingsForm = useCallback((s: EmailSettings) => {
    setSenderName(s.senderName);
    setReplyTo(s.replyTo || '');
    setCompanySignature(s.companySignature || '');
    setFooterAddress(s.footerAddress || '');
    setUnsubscribeText(s.unsubscribeText);
    setDefaultTemplate(s.defaultTemplate);
    setBatchSize(String(s.batchSize));
  }, []);

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await crmApi.getCampaignsOverview();
      setSmtpConfigured(data.smtpConfigured);
      setSettings(data.settings);
      setCampaigns(data.campaigns);
      hydrateSettingsForm(data.settings);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudieron cargar las campañas de correo.'
      );
    } finally {
      setLoading(false);
    }
  }, [hydrateSettingsForm]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  // Periodically check if any scheduled campaign became due while user is viewing Campaigns
  useEffect(() => {
    const hasScheduled = campaigns.some((c) => c.status === 'programada');
    if (!hasScheduled) return;
    const interval = window.setInterval(() => {
      const anyDue = campaigns.some(
        (c) =>
          c.status === 'programada' &&
          c.scheduledAt &&
          new Date(c.scheduledAt).getTime() <= Date.now()
      );
      if (anyDue) {
        void fetchOverview();
      }
    }, 15_000);
    return () => window.clearInterval(interval);
  }, [campaigns, fetchOverview]);

  const computeAudienceContacts = useCallback(
    (audience: CampaignAudience, industry: string) => {
      const statusMap: Record<CampaignAudience, string | null> = {
        todos: null,
        clientes: 'cliente',
        calificados: 'calificado',
        contactados: 'contactado',
        nuevos: 'nuevo',
      };
      const requiredStatus = statusMap[audience];
      return contacts.filter((c) => {
        const email = c.email?.trim();
        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return false;
        if (c.status === 'inactivo') return false;
        if (requiredStatus && c.status !== requiredStatus) return false;
        if (industry !== 'todas') {
          const comp = c.companyId ? companyMap.get(c.companyId) : null;
          if (!comp || comp.industry !== industry) return false;
        }
        return true;
      });
    },
    [contacts, companyMap]
  );

  const matchedEditorRecipients = useMemo(
    () => computeAudienceContacts(audienceFilter, industryFilter),
    [computeAudienceContacts, audienceFilter, industryFilter]
  );

  const totalReachableClients = useMemo(
    () => computeAudienceContacts('clientes', 'todas').length,
    [computeAudienceContacts]
  );

  const totalReachableAll = useMemo(
    () => computeAudienceContacts('todos', 'todas').length,
    [computeAudienceContacts]
  );

  const openNewCampaign = () => {
    setEditingId(null);
    setName('');
    setSubject('Condiciones preferentes para {{empresa}} este trimestre');
    setPreviewText('Promoción exclusiva para clientes activos.');
    setHeadline('Hola {{nombre}}, tenemos una propuesta pensada para {{empresa}}');
    setBody(
      'Gracias por confiar en nuestro equipo durante este año.\n\nDurante los próximos 15 días hemos activado una promoción exclusiva para nuestros clientes con condiciones preferentes en ampliación de licencias y servicios adicionales.\n\nSi deseas revisar cómo aplicarla en {{empresa}}, responde directamente a este correo o accede al enlace inferior.'
    );
    setCtaLabel('Consultar promoción');
    setCtaUrl('');
    setTemplateStyle(settings?.defaultTemplate || 'editorial');
    setAudienceFilter('clientes');
    setIndustryFilter('todas');
    setDeliveryPlan('schedule');
    setScheduledLocal(toLocalDatetimeInputValue(null));
    setEditorError(null);
    setSubTab('editor');
  };

  const openEditCampaign = (campaign: EmailCampaign) => {
    setEditingId(campaign.id);
    setName(campaign.name);
    setSubject(campaign.subject);
    setPreviewText(campaign.previewText || '');
    setHeadline(campaign.headline);
    setBody(campaign.body);
    setCtaLabel(campaign.ctaLabel || '');
    setCtaUrl(campaign.ctaUrl || '');
    setTemplateStyle(campaign.templateStyle);
    setAudienceFilter(campaign.audienceFilter);
    setIndustryFilter(campaign.industryFilter || 'todas');
    if (campaign.status === 'programada' && campaign.scheduledAt) {
      setDeliveryPlan('schedule');
      setScheduledLocal(toLocalDatetimeInputValue(campaign.scheduledAt));
    } else {
      setDeliveryPlan('draft');
      setScheduledLocal(toLocalDatetimeInputValue(null));
    }
    setEditorError(null);
    setSubTab('editor');
  };

  const insertVariable = (token: string) => {
    setBody((prev) => `${prev}${prev.endsWith(' ') || prev === '' ? '' : ' '}${token}`);
  };

  const handleSaveCampaign = async (e: FormEvent) => {
    e.preventDefault();
    setEditorError(null);

    if (deliveryPlan === 'now' && matchedEditorRecipients.length === 0) {
      setEditorError(
        'No hay contactos con correo electrónico válido en el segmento seleccionado.'
      );
      return;
    }

    let scheduledAtIso: string | null = null;
    if (deliveryPlan === 'schedule') {
      if (!scheduledLocal) {
        setEditorError('Selecciona la fecha y hora para programar el envío.');
        return;
      }
      const parsedDate = new Date(scheduledLocal);
      if (Number.isNaN(parsedDate.getTime())) {
        setEditorError('La fecha y hora programada no es válida.');
        return;
      }
      if (parsedDate.getTime() < Date.now()) {
        setEditorError('La fecha programada debe ser posterior al momento actual.');
        return;
      }
      scheduledAtIso = parsedDate.toISOString();
    }

    setSavingCampaign(true);
    try {
      const payload = {
        name,
        subject,
        previewText: previewText || null,
        headline,
        body,
        ctaLabel: ctaLabel || null,
        ctaUrl: ctaUrl || null,
        templateStyle,
        audienceFilter,
        industryFilter,
        status: deliveryPlan === 'schedule' ? 'programada' : 'borrador',
        scheduledAt: scheduledAtIso,
        sendNow: deliveryPlan === 'now',
      };

      const saved = editingId
        ? await crmApi.updateCampaign(editingId, payload)
        : await crmApi.createCampaign(payload);

      setCampaigns((curr) =>
        editingId
          ? curr.map((c) => (c.id === saved.id ? saved : c))
          : [saved, ...curr]
      );

      if (deliveryPlan === 'now') {
        onNotify(
          saved.deliveryMode === 'smtp'
            ? `Campaña enviada a ${saved.sentCount} destinatarios.`
            : `Campaña registrada en modo prueba (${saved.sentCount} destinatarios).`
        );
        void onRefreshContacts();
      } else if (deliveryPlan === 'schedule') {
        onNotify(`Envío programado para el ${formatDateTime(saved.scheduledAt)}.`);
      } else {
        onNotify('Borrador de campaña guardado.');
      }

      setSubTab('list');
      setEditingId(null);
    } catch (err: unknown) {
      setEditorError(
        err instanceof Error ? err.message : 'No se pudo guardar la campaña.'
      );
    } finally {
      setSavingCampaign(false);
    }
  };

  const handleSendNowFromList = async (campaign: EmailCampaign) => {
    setSendingId(campaign.id);
    setError(null);
    try {
      const updated = await crmApi.sendCampaignNow(campaign.id);
      setCampaigns((curr) =>
        curr.map((c) => (c.id === updated.id ? updated : c))
      );
      onNotify(
        updated.deliveryMode === 'smtp'
          ? `Campaña enviada a ${updated.sentCount} destinatarios.`
          : `Campaña ejecutada en modo prueba (${updated.sentCount} destinatarios).`
      );
      void onRefreshContacts();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'No se pudo enviar la campaña.'
      );
    } finally {
      setSendingId(null);
    }
  };

  const handleCancelSchedule = async (campaign: EmailCampaign) => {
    setError(null);
    try {
      const updated = await crmApi.updateCampaign(campaign.id, {
        status: 'borrador',
        scheduledAt: null,
      });
      setCampaigns((curr) =>
        curr.map((c) => (c.id === updated.id ? updated : c))
      );
      onNotify('Programación cancelada. La campaña volvió a estado borrador.');
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'No se pudo cancelar la programación.'
      );
    }
  };

  const handleOpenReport = async (campaign: EmailCampaign) => {
    setReportCampaign(campaign);
    setReportRecipients([]);
    setLoadingReport(true);
    try {
      const rows = await crmApi.getCampaignRecipients(campaign.id);
      setReportRecipients(rows);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'No se pudo cargar el informe de envío.'
      );
    } finally {
      setLoadingReport(false);
    }
  };

  const handleDeleteCampaign = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await crmApi.deleteCampaign(deleteTarget.id);
      setCampaigns((curr) => curr.filter((c) => c.id !== deleteTarget.id));
      if (reportCampaign?.id === deleteTarget.id) {
        setReportCampaign(null);
      }
      setDeleteTarget(null);
      onNotify('Campaña eliminada.');
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'No se pudo eliminar la campaña.'
      );
    } finally {
      setDeleting(false);
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setError(null);
    try {
      const saved = await crmApi.saveEmailSettings({
        senderName,
        replyTo: replyTo || null,
        companySignature: companySignature || null,
        footerAddress: footerAddress || null,
        unsubscribeText,
        defaultTemplate,
        batchSize: Math.max(1, Math.min(100, Number(batchSize) || 25)),
      });
      setSettings(saved);
      hydrateSettingsForm(saved);
      onNotify('Configuración de envío guardada.');
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'No se pudo guardar la configuración.'
      );
    } finally {
      setSavingSettings(false);
    }
  };

  const filteredCampaigns = useMemo(() => {
    return campaigns.filter((c) => {
      if (statusFilter === 'todas') return true;
      if (statusFilter === 'enviada') {
        return c.status === 'enviada' || c.status === 'parcial';
      }
      return c.status === statusFilter;
    });
  }, [campaigns, statusFilter]);

  const metrics = useMemo(() => {
    const scheduledCount = campaigns.filter((c) => c.status === 'programada').length;
    const deliveredTotal = campaigns.reduce((sum, c) => sum + c.sentCount, 0);
    return {
      totalCampaigns: campaigns.length,
      scheduledCount,
      deliveredTotal,
    };
  }, [campaigns]);

  const previewContact = matchedEditorRecipients[0] || contacts[0] || null;
  const previewCompanyName = previewContact?.companyId
    ? companyMap.get(previewContact.companyId)?.name || ''
    : '';
  const safePreviewCtaUrl = getSafeExternalUrl(
    ctaUrl
      ? /^https?:\/\//i.test(ctaUrl)
        ? ctaUrl
        : `https://${ctaUrl}`
      : null
  );

  const statusTone = (status: CampaignStatus) => {
    if (status === 'enviada') return 'text-emerald-700 font-medium';
    if (status === 'programada') return 'text-blue-700 font-medium';
    if (status === 'parcial' || status === 'enviando') return 'text-amber-700 font-medium';
    if (status === 'fallida') return 'text-red-700 font-medium';
    return 'text-slate-600';
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-24 bg-white border border-slate-200 rounded-lg"
            />
          ))}
        </div>
        <div className="h-64 bg-white border border-slate-200 rounded-lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Sub-Navigation & Primary Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Secciones de campañas"
          className="inline-flex items-center p-1 bg-slate-200/70 rounded-lg self-start"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'list'}
            onClick={() => setSubTab('list')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              subTab === 'list'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Campañas</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'editor'}
            onClick={() => {
              if (subTab !== 'editor') openNewCampaign();
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              subTab === 'editor'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <CalendarClock className="w-3.5 h-3.5" />
            <span>{editingId ? 'Editar campaña' : 'Redactar y programar'}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'settings'}
            onClick={() => setSubTab('settings')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              subTab === 'settings'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Configuración</span>
          </button>
        </div>

        {subTab !== 'editor' && (
          <button
            type="button"
            onClick={openNewCampaign}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nueva campaña</span>
          </button>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="px-4 py-3 bg-red-50 border border-red-200 rounded-lg flex items-center justify-between gap-4 text-sm text-red-800"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            aria-label="Cerrar error"
            className="text-red-600 hover:text-red-900 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* SUB-TAB 1: CAMPAIGNS LIST */}
      {subTab === 'list' && (
        <>
          <section className="bg-white border border-slate-200 rounded-lg grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
            <div className="p-5">
              <p className="text-xs font-medium text-slate-500">Campañas totales</p>
              <p className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-slate-900">
                {metrics.totalCampaigns}
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs font-medium text-slate-500">Envíos programados</p>
              <p className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-blue-700">
                {metrics.scheduledCount}
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs font-medium text-slate-500">Correos procesados</p>
              <p className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-emerald-700">
                {metrics.deliveredTotal}
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs font-medium text-slate-500">
                Clientes con correo activo
              </p>
              <p className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-slate-900">
                {totalReachableClients}
                <span className="text-xs font-sans font-normal text-slate-500 ml-1.5">
                  de {totalReachableAll} contactos
                </span>
              </p>
            </div>
          </section>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="group"
              aria-label="Filtrar campañas por estado"
              className="inline-flex items-center p-1 bg-slate-200/70 rounded-lg"
            >
              {(
                [
                  { id: 'todas', label: 'Todas' },
                  { id: 'borrador', label: 'Borradores' },
                  { id: 'programada', label: 'Programadas' },
                  { id: 'enviada', label: 'Enviadas' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setStatusFilter(item.id)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    statusFilter === item.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {!smtpConfigured && (
              <p className="text-xs text-slate-500">
                Modo prueba activo · Configura variables SMTP en Secrets para envío externo real
              </p>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            {filteredCampaigns.length === 0 ? (
              <div className="p-12 text-center">
                <p className="text-sm text-slate-600 mb-4">
                  {campaigns.length === 0
                    ? 'Aún no has creado ninguna campaña promocional de correo.'
                    : 'No hay campañas en esta categoría.'}
                </p>
                <button
                  type="button"
                  onClick={openNewCampaign}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Crear primera campaña</span>
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                      <th className="py-3 px-4">Campaña y asunto</th>
                      <th className="py-3 px-4">Audiencia</th>
                      <th className="py-3 px-4">Estado</th>
                      <th className="py-3 px-4">Programación / Envío</th>
                      <th className="py-3 px-4 text-right">Destinatarios</th>
                      <th className="py-3 px-4 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm">
                    {filteredCampaigns.map((camp) => {
                      const canEdit =
                        camp.status === 'borrador' ||
                        camp.status === 'programada' ||
                        camp.status === 'fallida';
                      const canSend =
                        camp.status === 'borrador' ||
                        camp.status === 'programada' ||
                        camp.status === 'fallida';
                      const hasLog =
                        camp.status === 'enviada' ||
                        camp.status === 'parcial' ||
                        camp.status === 'fallida';

                      return (
                        <tr
                          key={camp.id}
                          className="hover:bg-slate-50/70 transition-colors"
                        >
                          <td className="py-3.5 px-4 max-w-xs">
                            <p className="font-medium text-slate-900 truncate">
                              {camp.name}
                            </p>
                            <p className="text-xs text-slate-500 truncate mt-0.5">
                              {camp.subject}
                            </p>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                            <span>{CAMPAIGN_AUDIENCE_LABELS[camp.audienceFilter]}</span>
                            {camp.industryFilter &&
                              camp.industryFilter !== 'todas' && (
                                <span className="block text-slate-400 mt-0.5">
                                  Sector: {camp.industryFilter}
                                </span>
                              )}
                          </td>
                          <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                            <span className={statusTone(camp.status)}>
                              {CAMPAIGN_STATUS_LABELS[camp.status]}
                            </span>
                            {camp.deliveryMode === 'simulado' &&
                              camp.status === 'enviada' && (
                                <span className="block text-[11px] text-slate-400 mt-0.5">
                                  Registro en prueba
                                </span>
                              )}
                          </td>
                          <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-slate-600 whitespace-nowrap">
                            {camp.sentAt
                              ? formatDateTime(camp.sentAt)
                              : camp.scheduledAt
                                ? formatDateTime(camp.scheduledAt)
                                : 'Sin programar'}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                            {camp.sentAt ? (
                              <span>
                                {camp.sentCount}/{camp.totalRecipients}
                                {camp.failedCount > 0 && (
                                  <span className="text-red-700 ml-1">
                                    ({camp.failedCount} err.)
                                  </span>
                                )}
                              </span>
                            ) : (
                              <span>{camp.totalRecipients}</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              {canSend && (
                                <button
                                  type="button"
                                  disabled={sendingId === camp.id}
                                  onClick={() => handleSendNowFromList(camp)}
                                  title="Enviar ahora"
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-blue-700 hover:bg-blue-50 rounded cursor-pointer disabled:opacity-50"
                                >
                                  <Send className="w-3.5 h-3.5" />
                                  <span>
                                    {sendingId === camp.id ? 'Enviando...' : 'Enviar'}
                                  </span>
                                </button>
                              )}
                              {camp.status === 'programada' && (
                                <button
                                  type="button"
                                  onClick={() => handleCancelSchedule(camp)}
                                  className="px-2 py-1 text-xs text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded cursor-pointer"
                                >
                                  Pausar
                                </button>
                              )}
                              {hasLog && (
                                <button
                                  type="button"
                                  onClick={() => handleOpenReport(camp)}
                                  title="Ver informe de destinatarios"
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded cursor-pointer"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>Informe</span>
                                </button>
                              )}
                              {canEdit && (
                                <button
                                  type="button"
                                  onClick={() => openEditCampaign(camp)}
                                  aria-label={`Editar campaña ${camp.name}`}
                                  className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(camp)}
                                aria-label={`Eliminar campaña ${camp.name}`}
                                className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* SUB-TAB 2: COMPOSER & SCHEDULER WITH LIVE PREVIEW */}
      {subTab === 'editor' && (
        <form
          onSubmit={handleSaveCampaign}
          className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start"
        >
          {/* Left: Campaign Configuration & Content */}
          <div className="xl:col-span-7 bg-white border border-slate-200 rounded-lg p-6 space-y-5">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  {editingId ? 'Editar campaña promocional' : 'Nueva campaña promocional'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Personaliza el mensaje, segmenta los clientes y define la fecha de envío
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSubTab('list');
                  setEditingId(null);
                }}
                className="text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                Volver al listado
              </button>
            </div>

            {editorError && (
              <div className="p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-md">
                {editorError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Nombre interno de la campaña *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej. Promoción Renovación Q4"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Diseño de plantilla</label>
                <select
                  value={templateStyle}
                  onChange={(e) =>
                    setTemplateStyle(e.target.value as CampaignTemplateStyle)
                  }
                  className={inputCls}
                >
                  {(
                    Object.keys(CAMPAIGN_TEMPLATE_LABELS) as CampaignTemplateStyle[]
                  ).map((tpl) => (
                    <option key={tpl} value={tpl}>
                      {CAMPAIGN_TEMPLATE_LABELS[tpl]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Audience Segmentation */}
            <div className="pt-4 border-t border-slate-200 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-slate-900">
                  Destinatarios
                </h3>
                <span className="text-xs font-mono tabular-nums text-blue-700 font-medium">
                  {matchedEditorRecipients.length}{' '}
                  {matchedEditorRecipients.length === 1
                    ? 'destinatario válido'
                    : 'destinatarios válidos'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Segmento de clientes</label>
                  <select
                    value={audienceFilter}
                    onChange={(e) =>
                      setAudienceFilter(e.target.value as CampaignAudience)
                    }
                    className={inputCls}
                  >
                    {(Object.keys(CAMPAIGN_AUDIENCE_LABELS) as CampaignAudience[]).map(
                      (aud) => (
                        <option key={aud} value={aud}>
                          {CAMPAIGN_AUDIENCE_LABELS[aud]}
                        </option>
                      )
                    )}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Sector de empresa</label>
                  <select
                    value={industryFilter}
                    onChange={(e) => setIndustryFilter(e.target.value)}
                    className={inputCls}
                  >
                    <option value="todas">Todos los sectores</option>
                    {INDUSTRIES.map((ind) => (
                      <option key={ind} value={ind}>
                        {ind}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {matchedEditorRecipients.length > 0 ? (
                <p className="text-xs text-slate-500 truncate">
                  Incluye:{' '}
                  {matchedEditorRecipients
                    .slice(0, 4)
                    .map((c) => `${c.firstName} ${c.lastName} (${c.email})`)
                    .join(' · ')}
                  {matchedEditorRecipients.length > 4
                    ? ` · y ${matchedEditorRecipients.length - 4} más`
                    : ''}
                </p>
              ) : (
                <p className="text-xs text-amber-700">
                  No hay contactos activos con dirección de correo en este segmento.
                </p>
              )}
            </div>

            {/* Email Content */}
            <div className="pt-4 border-t border-slate-200 space-y-4">
              <div>
                <label className={labelCls}>Asunto del correo *</label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Oferta exclusiva para {{empresa}}"
                  className={inputCls}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Titular principal *</label>
                  <input
                    type="text"
                    required
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    placeholder="Hola {{nombre}}, descubre nuestra promoción"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Texto de preencabezado</label>
                  <input
                    type="text"
                    value={previewText}
                    onChange={(e) => setPreviewText(e.target.value)}
                    placeholder="Resumen breve visible en la bandeja de entrada"
                    className={inputCls}
                  />
                </div>
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label className="text-xs font-medium text-slate-700">
                    Contenido promocional *
                  </label>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {['{{nombre}}', '{{apellidos}}', '{{empresa}}', '{{cargo}}'].map(
                      (token) => (
                        <button
                          key={token}
                          type="button"
                          onClick={() => insertVariable(token)}
                          className="px-2 py-0.5 text-[11px] font-mono text-slate-600 bg-slate-100 hover:bg-slate-200 rounded cursor-pointer"
                        >
                          +{token}
                        </button>
                      )
                    )}
                  </div>
                </div>
                <textarea
                  rows={6}
                  required
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  className={inputCls}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Texto del botón (opcional)</label>
                  <input
                    type="text"
                    value={ctaLabel}
                    onChange={(e) => setCtaLabel(e.target.value)}
                    placeholder="Ej. Ver condiciones"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Enlace del botón (https://...)</label>
                  <input
                    type="text"
                    value={ctaUrl}
                    onChange={(e) => setCtaUrl(e.target.value)}
                    placeholder="https://tuempresa.es/promocion"
                    className={inputCls}
                  />
                </div>
              </div>
            </div>

            {/* Scheduling & Dispatch Mode */}
            <div className="pt-4 border-t border-slate-200 space-y-4">
              <h3 className="text-xs font-semibold text-slate-900">
                Programación del envío
              </h3>

              <div
                role="group"
                aria-label="Cuándo enviar la campaña"
                className="grid grid-cols-1 sm:grid-cols-3 gap-2.5"
              >
                {(
                  [
                    {
                      id: 'schedule',
                      label: 'Programar fecha',
                      desc: 'Envío automático en la fecha elegida',
                    },
                    {
                      id: 'now',
                      label: 'Enviar ahora',
                      desc: 'Despacho inmediato al guardar',
                    },
                    {
                      id: 'draft',
                      label: 'Guardar borrador',
                      desc: 'Revisar antes de enviar',
                    },
                  ] as const
                ).map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setDeliveryPlan(option.id)}
                    className={`p-3 text-left rounded-md border transition-colors cursor-pointer ${
                      deliveryPlan === option.id
                        ? 'border-blue-700 bg-blue-50/50 text-slate-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <p className="text-xs font-semibold">{option.label}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{option.desc}</p>
                  </button>
                ))}
              </div>

              {deliveryPlan === 'schedule' && (
                <div className="max-w-xs">
                  <label className={labelCls}>Fecha y hora programada *</label>
                  <input
                    type="datetime-local"
                    required
                    value={scheduledLocal}
                    onChange={(e) => setScheduledLocal(e.target.value)}
                    className={`${inputCls} font-mono tabular-nums`}
                  />
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setSubTab('list');
                  setEditingId(null);
                }}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={savingCampaign}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 rounded-md cursor-pointer"
              >
                {deliveryPlan === 'now' ? (
                  <Send className="w-3.5 h-3.5" />
                ) : (
                  <CalendarClock className="w-3.5 h-3.5" />
                )}
                <span>
                  {savingCampaign
                    ? 'Procesando...'
                    : deliveryPlan === 'now'
                      ? `Enviar a ${matchedEditorRecipients.length} destinatarios`
                      : deliveryPlan === 'schedule'
                        ? 'Programar envío'
                        : 'Guardar borrador'}
                </span>
              </button>
            </div>
          </div>

          {/* Right: Real-Time Safe JSX Email Preview */}
          <div className="xl:col-span-5 bg-white border border-slate-200 rounded-lg overflow-hidden sticky top-20">
            <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/80 flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-900">
                Vista previa personalizada
              </p>
              <span className="text-[11px] text-slate-500 truncate max-w-[200px]">
                {previewContact
                  ? `${previewContact.firstName} ${previewContact.lastName}`
                  : 'Ejemplo'}
              </span>
            </div>

            <div className="px-5 py-3 border-b border-slate-200 text-xs space-y-1 bg-white">
              <p className="text-slate-500 truncate">
                <span className="font-medium text-slate-700">De:</span>{' '}
                {settings?.senderName || 'Equipo Comercial'}
                {settings?.replyTo ? ` <${settings.replyTo}>` : ''}
              </p>
              <p className="text-slate-500 truncate">
                <span className="font-medium text-slate-700">Asunto:</span>{' '}
                <span className="text-slate-900 font-medium">
                  {interpolatePreview(
                    subject || 'Sin asunto',
                    previewContact,
                    previewCompanyName
                  )}
                </span>
              </p>
              {previewText && (
                <p className="text-slate-400 truncate">{previewText}</p>
              )}
            </div>

            <div className="p-5 bg-slate-50">
              <div className="bg-white border border-slate-200 rounded-md overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-900 font-display">
                    {settings?.senderName || 'Equipo Comercial'}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {CAMPAIGN_TEMPLATE_LABELS[templateStyle]}
                  </span>
                </div>

                <div className="p-6 space-y-4">
                  <h3 className="text-lg font-semibold text-slate-900 leading-snug">
                    {interpolatePreview(
                      headline || 'Titular de la promoción',
                      previewContact,
                      previewCompanyName
                    )}
                  </h3>

                  <div className="text-sm text-slate-600 leading-relaxed space-y-3 whitespace-pre-line">
                    {interpolatePreview(
                      body || 'Escribe aquí el contenido promocional...',
                      previewContact,
                      previewCompanyName
                    )}
                  </div>

                  {ctaLabel && (
                    <div className="pt-2">
                      {safePreviewCtaUrl ? (
                        <a
                          href={safePreviewCtaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`inline-block px-4 py-2.5 text-xs font-semibold text-white rounded-md ${
                            templateStyle === 'promocion'
                              ? 'bg-emerald-700'
                              : templateStyle === 'corporativo'
                                ? 'bg-slate-900'
                                : 'bg-blue-700'
                          }`}
                        >
                          {ctaLabel}
                        </a>
                      ) : (
                        <span
                          className={`inline-block px-4 py-2.5 text-xs font-semibold text-white rounded-md ${
                            templateStyle === 'promocion'
                              ? 'bg-emerald-700'
                              : templateStyle === 'corporativo'
                                ? 'bg-slate-900'
                                : 'bg-blue-700'
                          }`}
                        >
                          {ctaLabel}
                        </span>
                      )}
                    </div>
                  )}

                  {settings?.companySignature && (
                    <p className="pt-4 border-t border-slate-200 text-xs text-slate-500 whitespace-pre-line">
                      {settings.companySignature}
                    </p>
                  )}
                </div>

                <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-500 space-y-1">
                  {settings?.footerAddress && <p>{settings.footerAddress}</p>}
                  <p>
                    {settings?.unsubscribeText ||
                      'Si no deseas recibir más promociones comerciales, responde indicando tu baja.'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </form>
      )}

      {/* SUB-TAB 3: CONFIGURABLE SENDER & DELIVERY SETTINGS */}
      {subTab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSaveSettings}
            className="lg:col-span-8 bg-white border border-slate-200 rounded-lg p-6 space-y-5"
          >
            <div className="pb-4 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900">
                Configuración de envíos masivos
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Define la identidad del remitente, firma corporativa, plantilla base y tamaño de lote
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Nombre del remitente *</label>
                <input
                  type="text"
                  required
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="Equipo Comercial Vértice"
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Correo de respuesta (Reply-To)</label>
                <input
                  type="email"
                  value={replyTo}
                  onChange={(e) => setReplyTo(e.target.value)}
                  placeholder="comercial@tuempresa.es"
                  className={inputCls}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Plantilla predeterminada</label>
                <select
                  value={defaultTemplate}
                  onChange={(e) =>
                    setDefaultTemplate(e.target.value as CampaignTemplateStyle)
                  }
                  className={inputCls}
                >
                  {(
                    Object.keys(CAMPAIGN_TEMPLATE_LABELS) as CampaignTemplateStyle[]
                  ).map((tpl) => (
                    <option key={tpl} value={tpl}>
                      {CAMPAIGN_TEMPLATE_LABELS[tpl]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>
                  Destinatarios por lote (1–100)
                </label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  required
                  value={batchSize}
                  onChange={(e) => setBatchSize(e.target.value)}
                  className={`${inputCls} font-mono tabular-nums`}
                />
              </div>
            </div>

            <div>
              <label className={labelCls}>Firma corporativa</label>
              <textarea
                rows={3}
                value={companySignature}
                onChange={(e) => setCompanySignature(e.target.value)}
                placeholder={'Dirección Comercial\nTeléfono: +34 910 000 000'}
                className={inputCls}
              />
            </div>

            <div>
              <label className={labelCls}>Dirección o pie de empresa</label>
              <input
                type="text"
                value={footerAddress}
                onChange={(e) => setFooterAddress(e.target.value)}
                placeholder="Calle Serrano 45, 28001 Madrid, España"
                className={inputCls}
              />
            </div>

            <div>
              <label className={labelCls}>Aviso legal y opción de baja *</label>
              <textarea
                rows={2}
                required
                value={unsubscribeText}
                onChange={(e) => setUnsubscribeText(e.target.value)}
                className={inputCls}
              />
            </div>

            <div className="pt-4 border-t border-slate-200 flex justify-end">
              <button
                type="submit"
                disabled={savingSettings}
                className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 rounded-md cursor-pointer"
              >
                {savingSettings ? 'Guardando...' : 'Guardar configuración'}
              </button>
            </div>
          </form>

          <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-6 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900">
              Servidor de salida SMTP
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {smtpConfigured
                ? 'El servidor SMTP está configurado en las variables de entorno del servidor. Las campañas inmediatas y programadas se entregan directamente a los buzones de los destinatarios.'
                : 'Las credenciales SMTP se gestionan de forma segura únicamente en el servidor. Mientras no estén definidas, las campañas se ejecutan en modo prueba y guardan el registro completo de destinatarios.'}
            </p>
            <div className="pt-3 border-t border-slate-200 text-xs space-y-1.5">
              <p className="font-medium text-slate-800">
                Variables en Settings → Secrets:
              </p>
              <p className="font-mono text-[11px] text-slate-600 leading-relaxed">
                SMTP_HOST · SMTP_PORT · SMTP_SECURE · SMTP_USER · SMTP_PASS · SMTP_FROM
              </p>
            </div>
          </aside>
        </div>
      )}

      {/* Delivery Report Modal */}
      {reportCampaign && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setReportCampaign(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-2xl bg-white border border-slate-200 rounded-lg shadow-xl overflow-hidden max-h-[85vh] flex flex-col"
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-slate-900 truncate">
                  Informe de envío · {reportCampaign.name}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                  {reportCampaign.sentCount} procesados de{' '}
                  {reportCampaign.totalRecipients} ·{' '}
                  {reportCampaign.deliveryMode === 'smtp'
                    ? 'Entrega SMTP'
                    : 'Modo prueba'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReportCampaign(null)}
                aria-label="Cerrar informe"
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto">
              {loadingReport ? (
                <p className="p-8 text-center text-xs text-slate-500">
                  Cargando detalle de destinatarios...
                </p>
              ) : reportRecipients.length === 0 ? (
                <p className="p-8 text-center text-xs text-slate-500">
                  Sin registros de entrega disponibles.
                </p>
              ) : (
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                      <th className="py-2.5 px-4 font-medium">Destinatario</th>
                      <th className="py-2.5 px-4 font-medium">Correo</th>
                      <th className="py-2.5 px-4 font-medium">Estado</th>
                      <th className="py-2.5 px-4 font-medium text-right">Fecha</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {reportRecipients.map((r) => (
                      <tr key={r.id}>
                        <td className="py-2.5 px-4">
                          <p className="font-medium text-slate-900">
                            {r.recipientName}
                          </p>
                          {r.companyName && (
                            <p className="text-[11px] text-slate-500">
                              {r.companyName}
                            </p>
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-slate-600">
                          {r.recipientEmail}
                        </td>
                        <td className="py-2.5 px-4">
                          <span
                            className={
                              r.status === 'enviado'
                                ? 'text-emerald-700 font-medium'
                                : r.status === 'simulado'
                                  ? 'text-blue-700 font-medium'
                                  : r.status === 'error'
                                    ? 'text-red-700 font-medium'
                                    : 'text-slate-500'
                            }
                          >
                            {r.status === 'enviado'
                              ? 'Enviado'
                              : r.status === 'simulado'
                                ? 'Registrado (prueba)'
                                : r.status === 'error'
                                  ? r.errorMessage || 'Error'
                                  : 'Pendiente'}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-500 whitespace-nowrap">
                          {formatDateTime(r.sentAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setDeleteTarget(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md bg-white border border-slate-200 rounded-lg shadow-xl p-6"
          >
            <h2 className="text-base font-semibold text-slate-900 mb-2">
              Eliminar campaña
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed mb-6">
              ¿Deseas eliminar la campaña &ldquo;{deleteTarget.name}&rdquo; y su historial de entregas? Esta acción no se puede deshacer.
            </p>
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteCampaign}
                className="px-4 py-2 text-xs font-medium text-white bg-red-700 hover:bg-red-800 disabled:bg-red-400 rounded-md cursor-pointer"
              >
                {deleting ? 'Eliminando...' : 'Eliminar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
