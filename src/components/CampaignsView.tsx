import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Code2,
  Eye,
  FileCode2,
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
  type EmailTemplate,
} from '../types/crm.ts';
import {
  buildTemplateContextFromRecords,
  extractTemplateTokens,
  renderDynamicTemplate,
  TEMPLATE_VARIABLES,
} from '../lib/templateEngine.ts';
import { getSafeExternalUrl } from '../lib/format.ts';
import { useLanguage } from '../context/LanguageContext.tsx';
import { TemplatesTab } from './TemplatesTab.tsx';

interface CampaignsViewProps {
  companies: Company[];
  contacts: Contact[];
  onNotify: (message: string) => void;
  onRefreshContacts: () => Promise<void>;
}

type SubTab = 'list' | 'templates' | 'editor' | 'settings';
type ComposerTargetField = 'subject' | 'headline' | 'previewText' | 'body' | 'ctaLabel';

function toLocalDatetimeInputValue(iso: string | null | undefined): string {
  const date = iso ? new Date(iso) : new Date(Date.now() + 60 * 60 * 1000);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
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
  const { t, language, formatDateTime, getIndustryLabel } = useLanguage();

  const [subTab, setSubTab] = useState<SubTab>('list');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [smtpConfigured, setSmtpConfigured] = useState(false);
  const [settings, setSettings] = useState<EmailSettings | null>(null);
  const [campaigns, setCampaigns] = useState<EmailCampaign[]>([]);
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);

  const [statusFilter, setStatusFilter] = useState<
    'todas' | 'borrador' | 'programada' | 'enviada'
  >('todas');

  // Editor state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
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
  const [activeComposerField, setActiveComposerField] =
    useState<ComposerTargetField>('body');
  const [previewContactId, setPreviewContactId] = useState<string>('auto');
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
      setTemplates(data.templates || []);
      hydrateSettingsForm(data.settings);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t.campaigns.loadError);
    } finally {
      setLoading(false);
    }
  }, [hydrateSettingsForm, t.campaigns.loadError]);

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
    setSelectedTemplateId('');
    setName('');
    setSubject(t.campaigns.defaultNewSubject);
    setPreviewText(t.campaigns.defaultNewPreview);
    setHeadline(t.campaigns.defaultNewHeadline);
    setBody(t.campaigns.defaultNewBody);
    setCtaLabel(t.campaigns.defaultNewCta);
    setCtaUrl('');
    setTemplateStyle(settings?.defaultTemplate || 'editorial');
    setAudienceFilter('clientes');
    setIndustryFilter('todas');
    setDeliveryPlan('schedule');
    setScheduledLocal(toLocalDatetimeInputValue(null));
    setActiveComposerField('body');
    setPreviewContactId('auto');
    setEditorError(null);
    setSubTab('editor');
  };

  const openCampaignFromTemplate = (tpl: EmailTemplate) => {
    setEditingId(null);
    setSelectedTemplateId(String(tpl.id));
    setName(tpl.name);
    setSubject(tpl.subject);
    setPreviewText(tpl.previewText || '');
    setHeadline(tpl.headline);
    setBody(tpl.body);
    setCtaLabel(tpl.ctaLabel || '');
    setCtaUrl(tpl.ctaUrl || '');
    setTemplateStyle(tpl.templateStyle);
    setAudienceFilter(
      tpl.category === 'consolidacion' || tpl.category === 'expansion'
        ? 'clientes'
        : tpl.category === 'prospeccion' || tpl.category === 'nuevos_canales'
          ? 'calificados'
          : 'todos'
    );
    setIndustryFilter('todas');
    setDeliveryPlan('schedule');
    setScheduledLocal(toLocalDatetimeInputValue(null));
    setActiveComposerField('body');
    setPreviewContactId('auto');
    setEditorError(null);
    setSubTab('editor');
    onNotify(t.campaigns.templateAppliedToast(tpl.name));
  };

  const applyTemplateInComposer = (templateIdRaw: string) => {
    setSelectedTemplateId(templateIdRaw);
    if (!templateIdRaw) return;
    const tpl = templates.find((item) => String(item.id) === templateIdRaw);
    if (!tpl) return;
    if (!name.trim()) setName(tpl.name);
    setSubject(tpl.subject);
    setPreviewText(tpl.previewText || '');
    setHeadline(tpl.headline);
    setBody(tpl.body);
    setCtaLabel(tpl.ctaLabel || '');
    setCtaUrl(tpl.ctaUrl || '');
    setTemplateStyle(tpl.templateStyle);
    onNotify(t.campaigns.templateAppliedToast(tpl.name));
  };

  const openEditCampaign = (campaign: EmailCampaign) => {
    setEditingId(campaign.id);
    setSelectedTemplateId('');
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
    setActiveComposerField('body');
    setPreviewContactId('auto');
    setEditorError(null);
    setSubTab('editor');
  };

  const insertVariable = (token: string) => {
    const append = (prev: string) =>
      `${prev}${prev === '' || prev.endsWith(' ') || prev.endsWith('\n') ? '' : ' '}${token}`;
    if (activeComposerField === 'subject') setSubject(append);
    else if (activeComposerField === 'headline') setHeadline(append);
    else if (activeComposerField === 'previewText') setPreviewText(append);
    else if (activeComposerField === 'ctaLabel') setCtaLabel(append);
    else setBody(append);
  };

  const handleSaveCampaign = async (e: FormEvent) => {
    e.preventDefault();
    setEditorError(null);

    if (deliveryPlan === 'now' && matchedEditorRecipients.length === 0) {
      setEditorError(t.campaigns.valNoValidContacts);
      return;
    }

    let scheduledAtIso: string | null = null;
    if (deliveryPlan === 'schedule') {
      if (!scheduledLocal) {
        setEditorError(t.campaigns.valSelectDate);
        return;
      }
      const parsedDate = new Date(scheduledLocal);
      if (Number.isNaN(parsedDate.getTime())) {
        setEditorError(t.campaigns.valInvalidDate);
        return;
      }
      if (parsedDate.getTime() < Date.now()) {
        setEditorError(t.campaigns.valFutureDate);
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
            ? t.campaigns.toastSentSmtp(saved.sentCount)
            : t.campaigns.toastSentTest(saved.sentCount)
        );
        void onRefreshContacts();
      } else if (deliveryPlan === 'schedule') {
        onNotify(t.campaigns.toastScheduled(formatDateTime(saved.scheduledAt)));
      } else {
        onNotify(t.campaigns.toastDraftSaved);
      }

      setSubTab('list');
      setEditingId(null);
    } catch (err: unknown) {
      setEditorError(
        err instanceof Error ? err.message : t.campaigns.toastSaveError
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
          ? t.campaigns.toastSentSmtp(updated.sentCount)
          : t.campaigns.toastSentTest(updated.sentCount)
      );
      void onRefreshContacts();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t.campaigns.toastSendError);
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
      onNotify(t.campaigns.toastScheduleCancelled);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t.campaigns.toastCancelError);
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
      setError(err instanceof Error ? err.message : t.campaigns.toastReportError);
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
      onNotify(t.campaigns.toastDeleted);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : t.campaigns.toastDeleteError);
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
      onNotify(t.campaigns.toastSettingsSaved);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : t.campaigns.toastSettingsError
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

  const previewContact = useMemo(() => {
    if (previewContactId === 'sample') return null;
    if (previewContactId !== 'auto') {
      const explicit = contacts.find((c) => String(c.id) === previewContactId);
      if (explicit) return explicit;
    }
    return matchedEditorRecipients[0] || contacts[0] || null;
  }, [previewContactId, contacts, matchedEditorRecipients]);

  const previewContext = useMemo(() => {
    const comp = previewContact?.companyId
      ? companyMap.get(previewContact.companyId)
      : null;
    return buildTemplateContextFromRecords(previewContact, comp);
  }, [previewContact, companyMap]);

  const detectedComposerTokens = useMemo(
    () => extractTemplateTokens(subject, previewText, headline, body, ctaLabel),
    [subject, previewText, headline, body, ctaLabel]
  );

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
    if (status === 'parcial' || status === 'enviando')
      return 'text-amber-700 font-medium';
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
          aria-label={t.campaigns.sectionsAria}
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
            <span>{t.campaigns.tabList}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'templates'}
            onClick={() => setSubTab('templates')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              subTab === 'templates'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileCode2 className="w-3.5 h-3.5" />
            <span>{t.campaigns.tabTemplates}</span>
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
            <span>
              {editingId ? t.campaigns.tabEdit : t.campaigns.tabCompose}
            </span>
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
            <span>{t.campaigns.tabSettings}</span>
          </button>
        </div>

        {subTab !== 'editor' && subTab !== 'templates' && (
          <button
            type="button"
            onClick={openNewCampaign}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t.campaigns.newCampaign}</span>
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
            aria-label={t.campaigns.closeError}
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
              <p className="text-xs font-medium text-slate-500">
                {t.campaigns.kpiTotal}
              </p>
              <p className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-slate-900">
                {metrics.totalCampaigns}
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs font-medium text-slate-500">
                {t.campaigns.kpiScheduled}
              </p>
              <p className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-blue-700">
                {metrics.scheduledCount}
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs font-medium text-slate-500">
                {t.campaigns.kpiProcessed}
              </p>
              <p className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-emerald-700">
                {metrics.deliveredTotal}
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs font-medium text-slate-500">
                {t.campaigns.kpiReachableClients}
              </p>
              <p className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-slate-900">
                {totalReachableClients}
                <span className="text-xs font-sans font-normal text-slate-500 ml-1.5">
                  {t.campaigns.ofContacts(totalReachableAll)}
                </span>
              </p>
            </div>
          </section>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="group"
              aria-label={t.campaigns.filterStatusAria}
              className="inline-flex items-center p-1 bg-slate-200/70 rounded-lg"
            >
              {(
                [
                  { id: 'todas', label: t.campaigns.filterAll },
                  { id: 'borrador', label: t.campaigns.filterDrafts },
                  { id: 'programada', label: t.campaigns.filterScheduled },
                  { id: 'enviada', label: t.campaigns.filterSent },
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
                {t.campaigns.testModeBanner}
              </p>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            {filteredCampaigns.length === 0 ? (
              <div className="p-12 text-center">
                <p className="text-sm text-slate-600 mb-4">
                  {campaigns.length === 0
                    ? t.campaigns.emptyNone
                    : t.campaigns.emptyCategory}
                </p>
                <button
                  type="button"
                  onClick={openNewCampaign}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t.campaigns.createFirst}</span>
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                      <th className="py-3 px-4">
                        {t.campaigns.colCampaignSubject}
                      </th>
                      <th className="py-3 px-4">{t.campaigns.colAudience}</th>
                      <th className="py-3 px-4">{t.campaigns.colStatus}</th>
                      <th className="py-3 px-4">
                        {t.campaigns.colScheduleSend}
                      </th>
                      <th className="py-3 px-4 text-right">
                        {t.campaigns.colRecipients}
                      </th>
                      <th className="py-3 px-4 text-right">
                        {t.campaigns.colActions}
                      </th>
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
                            <span>
                              {t.enums.campaignAudience[camp.audienceFilter]}
                            </span>
                            {camp.industryFilter &&
                              camp.industryFilter !== 'todas' && (
                                <span className="block text-slate-400 mt-0.5">
                                  {t.campaigns.industryPrefix}{' '}
                                  {getIndustryLabel(camp.industryFilter)}
                                </span>
                              )}
                          </td>
                          <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                            <span className={statusTone(camp.status)}>
                              {t.enums.campaignStatus[camp.status]}
                            </span>
                            {camp.deliveryMode === 'simulado' &&
                              camp.status === 'enviada' && (
                                <span className="block text-[11px] text-slate-400 mt-0.5">
                                  {t.campaigns.testRecordBadge}
                                </span>
                              )}
                          </td>
                          <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-slate-600 whitespace-nowrap">
                            {camp.sentAt
                              ? formatDateTime(camp.sentAt)
                              : camp.scheduledAt
                                ? formatDateTime(camp.scheduledAt)
                                : t.campaigns.unscheduled}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                            {camp.sentAt ? (
                              <span>
                                {camp.sentCount}/{camp.totalRecipients}
                                {camp.failedCount > 0 && (
                                  <span className="text-red-700 ml-1">
                                    ({camp.failedCount} {t.campaigns.errShort})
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
                                  title={t.campaigns.sendNowTitle}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-blue-700 hover:bg-blue-50 rounded cursor-pointer disabled:opacity-50"
                                >
                                  <Send className="w-3.5 h-3.5" />
                                  <span>
                                    {sendingId === camp.id
                                      ? t.campaigns.sending
                                      : t.campaigns.send}
                                  </span>
                                </button>
                              )}
                              {camp.status === 'programada' && (
                                <button
                                  type="button"
                                  onClick={() => handleCancelSchedule(camp)}
                                  className="px-2 py-1 text-xs text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded cursor-pointer"
                                >
                                  {t.campaigns.pause}
                                </button>
                              )}
                              {hasLog && (
                                <button
                                  type="button"
                                  onClick={() => handleOpenReport(camp)}
                                  title={t.campaigns.reportTitle}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded cursor-pointer"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>{t.campaigns.report}</span>
                                </button>
                              )}
                              {canEdit && (
                                <button
                                  type="button"
                                  onClick={() => openEditCampaign(camp)}
                                  aria-label={t.campaigns.editAria(camp.name)}
                                  className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(camp)}
                                aria-label={t.campaigns.deleteAria(camp.name)}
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

      {/* SUB-TAB 2: DYNAMIC EMAIL TEMPLATES */}
      {subTab === 'templates' && (
        <TemplatesTab
          templates={templates}
          contacts={contacts}
          companies={companies}
          settings={settings}
          onTemplatesChange={setTemplates}
          onUseTemplate={openCampaignFromTemplate}
          onNotify={onNotify}
        />
      )}

      {/* SUB-TAB 3: COMPOSER & SCHEDULER WITH LIVE PREVIEW */}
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
                  {editingId
                    ? t.campaigns.editorEditTitle
                    : t.campaigns.editorNewTitle}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {t.campaigns.editorSubtitle}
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
                {t.campaigns.backToList}
              </button>
            </div>

            {editorError && (
              <div className="p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-md">
                {editorError}
              </div>
            )}

            {/* Quick Dynamic Template Selector */}
            {templates.length > 0 && (
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-md flex flex-col sm:flex-row sm:items-center gap-3">
                <label
                  htmlFor="composer-template-select"
                  className="text-xs font-medium text-slate-700 whitespace-nowrap flex items-center gap-1.5"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-blue-700" />
                  <span>{t.campaigns.loadTemplateLabel}</span>
                </label>
                <select
                  id="composer-template-select"
                  value={selectedTemplateId}
                  onChange={(e) => applyTemplateInComposer(e.target.value)}
                  className="flex-1 px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
                >
                  <option value="">{t.campaigns.loadTemplatePlaceholder}</option>
                  {templates.map((tpl) => (
                    <option key={tpl.id} value={String(tpl.id)}>
                      [{t.enums.templateCategory[tpl.category]}] {tpl.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>
                  {t.campaigns.internalNameLabel}
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t.campaigns.internalNamePlaceholder}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>
                  {t.campaigns.templateStyleLabel}
                </label>
                <select
                  value={templateStyle}
                  onChange={(e) =>
                    setTemplateStyle(e.target.value as CampaignTemplateStyle)
                  }
                  className={inputCls}
                >
                  {(
                    Object.keys(
                      CAMPAIGN_TEMPLATE_LABELS
                    ) as CampaignTemplateStyle[]
                  ).map((tpl) => (
                    <option key={tpl} value={tpl}>
                      {t.enums.campaignTemplate[tpl]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Audience Segmentation */}
            <div className="pt-4 border-t border-slate-200 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-slate-900">
                  {t.campaigns.recipientsHeading}
                </h3>
                <span className="text-xs font-mono tabular-nums text-blue-700 font-medium">
                  {matchedEditorRecipients.length}{' '}
                  {matchedEditorRecipients.length === 1
                    ? t.campaigns.validRecipientSingular
                    : t.campaigns.validRecipientPlural}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>{t.campaigns.segmentLabel}</label>
                  <select
                    value={audienceFilter}
                    onChange={(e) =>
                      setAudienceFilter(e.target.value as CampaignAudience)
                    }
                    className={inputCls}
                  >
                    {(
                      Object.keys(CAMPAIGN_AUDIENCE_LABELS) as CampaignAudience[]
                    ).map((aud) => (
                      <option key={aud} value={aud}>
                        {t.enums.campaignAudience[aud]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>{t.campaigns.industryLabel}</label>
                  <select
                    value={industryFilter}
                    onChange={(e) => setIndustryFilter(e.target.value)}
                    className={inputCls}
                  >
                    <option value="todas">{t.campaigns.allIndustries}</option>
                    {INDUSTRIES.map((ind) => (
                      <option key={ind} value={ind}>
                        {getIndustryLabel(ind)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {matchedEditorRecipients.length > 0 ? (
                <p className="text-xs text-slate-500 truncate">
                  {t.campaigns.includesPrefix}{' '}
                  {matchedEditorRecipients
                    .slice(0, 4)
                    .map((c) => `${c.firstName} ${c.lastName} (${c.email})`)
                    .join(' · ')}
                  {matchedEditorRecipients.length > 4
                    ? t.campaigns.andMore(matchedEditorRecipients.length - 4)
                    : ''}
                </p>
              ) : (
                <p className="text-xs text-amber-700">
                  {t.campaigns.noSegmentContacts}
                </p>
              )}
            </div>

            {/* Email Content */}
            <div className="pt-4 border-t border-slate-200 space-y-4">
              {/* Dynamic Regex Variables Toolbar */}
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-md space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                    <Code2 className="w-3.5 h-3.5 text-blue-700" />
                    <span>{t.campaigns.templates.variablesPanelTitle}</span>
                  </span>
                  <span className="text-[11px] text-slate-500">
                    {t.campaigns.insertIntoFieldHint(
                      activeComposerField === 'subject'
                        ? t.campaigns.templates.fieldSubject
                        : activeComposerField === 'headline'
                          ? t.campaigns.templates.fieldHeadline
                          : activeComposerField === 'previewText'
                            ? t.campaigns.templates.fieldPreview
                            : activeComposerField === 'ctaLabel'
                              ? t.campaigns.templates.fieldCta
                              : t.campaigns.templates.fieldBody
                    )}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {TEMPLATE_VARIABLES.map((v) => (
                    <button
                      key={v.canonicalKey}
                      type="button"
                      onClick={() => insertVariable(v.token)}
                      title={language === 'en' ? v.labelEn : v.labelEs}
                      className="px-2 py-0.5 text-[11px] font-mono text-slate-700 bg-white border border-slate-200 hover:border-blue-700 hover:text-blue-700 rounded cursor-pointer transition-colors"
                    >
                      +{v.token}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-slate-500">
                  {t.campaigns.templates.fallbackSyntaxTip}
                </p>
              </div>

              <div>
                <label className={labelCls}>{t.campaigns.subjectLabel}</label>
                <input
                  type="text"
                  required
                  value={subject}
                  onFocus={() => setActiveComposerField('subject')}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder={t.campaigns.subjectPlaceholder}
                  className={inputCls}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>{t.campaigns.headlineLabel}</label>
                  <input
                    type="text"
                    required
                    value={headline}
                    onFocus={() => setActiveComposerField('headline')}
                    onChange={(e) => setHeadline(e.target.value)}
                    placeholder={t.campaigns.headlinePlaceholder}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>
                    {t.campaigns.previewTextLabel}
                  </label>
                  <input
                    type="text"
                    value={previewText}
                    onFocus={() => setActiveComposerField('previewText')}
                    onChange={(e) => setPreviewText(e.target.value)}
                    placeholder={t.campaigns.previewTextPlaceholder}
                    className={inputCls}
                  />
                </div>
              </div>

              <div>
                <label className={labelCls}>{t.campaigns.bodyLabel}</label>
                <textarea
                  rows={7}
                  required
                  value={body}
                  onFocus={() => setActiveComposerField('body')}
                  onChange={(e) => setBody(e.target.value)}
                  className={inputCls}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>
                    {t.campaigns.ctaLabelField}
                  </label>
                  <input
                    type="text"
                    value={ctaLabel}
                    onFocus={() => setActiveComposerField('ctaLabel')}
                    onChange={(e) => setCtaLabel(e.target.value)}
                    placeholder={t.campaigns.ctaLabelPlaceholder}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>{t.campaigns.ctaUrlField}</label>
                  <input
                    type="text"
                    value={ctaUrl}
                    onChange={(e) => setCtaUrl(e.target.value)}
                    placeholder={t.campaigns.ctaUrlPlaceholder}
                    className={inputCls}
                  />
                </div>
              </div>
            </div>

            {/* Scheduling & Dispatch Mode */}
            <div className="pt-4 border-t border-slate-200 space-y-4">
              <h3 className="text-xs font-semibold text-slate-900">
                {t.campaigns.scheduleHeading}
              </h3>

              <div
                role="group"
                aria-label={t.campaigns.whenToSendAria}
                className="grid grid-cols-1 sm:grid-cols-3 gap-2.5"
              >
                {(
                  [
                    {
                      id: 'schedule',
                      label: t.campaigns.planScheduleTitle,
                      desc: t.campaigns.planScheduleDesc,
                    },
                    {
                      id: 'now',
                      label: t.campaigns.planNowTitle,
                      desc: t.campaigns.planNowDesc,
                    },
                    {
                      id: 'draft',
                      label: t.campaigns.planDraftTitle,
                      desc: t.campaigns.planDraftDesc,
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
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {option.desc}
                    </p>
                  </button>
                ))}
              </div>

              {deliveryPlan === 'schedule' && (
                <div className="max-w-xs">
                  <label className={labelCls}>
                    {t.campaigns.scheduledDateLabel}
                  </label>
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
                {t.common.cancel}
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
                    ? t.campaigns.processing
                    : deliveryPlan === 'now'
                      ? t.campaigns.sendToCount(matchedEditorRecipients.length)
                      : deliveryPlan === 'schedule'
                        ? t.campaigns.scheduleSendBtn
                        : t.campaigns.saveDraftBtn}
                </span>
              </button>
            </div>
          </div>

          {/* Right: Real-Time Safe JSX Email Preview & Regex Check */}
          <div className="xl:col-span-5 space-y-4 sticky top-20">
            {detectedComposerTokens.length > 0 && (
              <div className="bg-white border border-slate-200 rounded-lg px-4 py-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-900">
                    {t.campaigns.templates.inspectorTitle}
                  </p>
                  <span className="text-[11px] font-mono text-slate-500">
                    {t.campaigns.templates.variablesDetected(
                      detectedComposerTokens.length
                    )}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {detectedComposerTokens.map((tok) => (
                    <span
                      key={tok.raw}
                      title={
                        tok.isKnown
                          ? `${t.campaigns.templates.inspectorKnown}: ${renderDynamicTemplate(tok.raw, previewContext)}`
                          : t.campaigns.templates.inspectorUnknown
                      }
                      className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-mono rounded border ${
                        tok.isKnown
                          ? 'bg-emerald-50/70 text-emerald-800 border-emerald-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}
                    >
                      {tok.isKnown ? (
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      ) : (
                        <AlertTriangle className="w-3 h-3 text-amber-600" />
                      )}
                      {tok.raw}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/80 flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-900 shrink-0">
                  {t.campaigns.previewTitle}
                </p>
                <select
                  aria-label={t.campaigns.previewContactAria}
                  value={previewContactId}
                  onChange={(e) => setPreviewContactId(e.target.value)}
                  className="text-xs bg-white border border-slate-300 rounded px-2 py-1 text-slate-700 max-w-[210px] truncate focus:outline-none focus:border-blue-700"
                >
                  <option value="auto">
                    {previewContact
                      ? `${previewContact.firstName} ${previewContact.lastName}`
                      : t.campaigns.previewSample}
                  </option>
                  {contacts.map((c) => {
                    const comp = c.companyId ? companyMap.get(c.companyId) : null;
                    return (
                      <option key={c.id} value={String(c.id)}>
                        {c.firstName} {c.lastName}
                        {comp ? ` · ${comp.name}` : ''}
                      </option>
                    );
                  })}
                  <option value="sample">{t.campaigns.previewSampleContact}</option>
                </select>
              </div>

              <div className="px-5 py-3 border-b border-slate-200 text-xs space-y-1 bg-white">
                <p className="text-slate-500 truncate">
                  <span className="font-medium text-slate-700">
                    {t.campaigns.previewFrom}
                  </span>{' '}
                  {settings?.senderName || t.campaigns.previewDefaultSender}
                  {settings?.replyTo ? ` <${settings.replyTo}>` : ''}
                </p>
                <p className="text-slate-500 truncate">
                  <span className="font-medium text-slate-700">
                    {t.campaigns.previewSubject}
                  </span>{' '}
                  <span className="text-slate-900 font-medium">
                    {renderDynamicTemplate(
                      subject || t.campaigns.previewNoSubject,
                      previewContext
                    )}
                  </span>
                </p>
                {previewText && (
                  <p className="text-slate-400 truncate">
                    {renderDynamicTemplate(previewText, previewContext)}
                  </p>
                )}
              </div>

              <div className="p-5 bg-slate-50">
                <div className="bg-white border border-slate-200 rounded-md overflow-hidden">
                  <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-900 font-display">
                      {settings?.senderName || t.campaigns.previewDefaultSender}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {t.enums.campaignTemplate[templateStyle]}
                    </span>
                  </div>

                  <div className="p-6 space-y-4">
                    <h3 className="text-lg font-semibold text-slate-900 leading-snug">
                      {renderDynamicTemplate(
                        headline || t.campaigns.previewDefaultHeadline,
                        previewContext
                      )}
                    </h3>

                    <div className="text-sm text-slate-600 leading-relaxed space-y-3 whitespace-pre-line">
                      {renderDynamicTemplate(
                        body || t.campaigns.previewDefaultBody,
                        previewContext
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
                            {renderDynamicTemplate(ctaLabel, previewContext)}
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
                            {renderDynamicTemplate(ctaLabel, previewContext)}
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
                        t.campaigns.previewDefaultUnsubscribe}
                    </p>
                  </div>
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
                {t.campaigns.settingsTitle}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {t.campaigns.settingsSubtitle}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>{t.campaigns.senderNameLabel}</label>
                <input
                  type="text"
                  required
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder={t.campaigns.senderNamePlaceholder}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>{t.campaigns.replyToLabel}</label>
                <input
                  type="email"
                  value={replyTo}
                  onChange={(e) => setReplyTo(e.target.value)}
                  placeholder={t.campaigns.replyToPlaceholder}
                  className={inputCls}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>
                  {t.campaigns.defaultTemplateLabel}
                </label>
                <select
                  value={defaultTemplate}
                  onChange={(e) =>
                    setDefaultTemplate(e.target.value as CampaignTemplateStyle)
                  }
                  className={inputCls}
                >
                  {(
                    Object.keys(
                      CAMPAIGN_TEMPLATE_LABELS
                    ) as CampaignTemplateStyle[]
                  ).map((tpl) => (
                    <option key={tpl} value={tpl}>
                      {t.enums.campaignTemplate[tpl]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>{t.campaigns.batchSizeLabel}</label>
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
              <label className={labelCls}>{t.campaigns.signatureLabel}</label>
              <textarea
                rows={3}
                value={companySignature}
                onChange={(e) => setCompanySignature(e.target.value)}
                placeholder={t.campaigns.signaturePlaceholder}
                className={inputCls}
              />
            </div>

            <div>
              <label className={labelCls}>
                {t.campaigns.footerAddressLabel}
              </label>
              <input
                type="text"
                value={footerAddress}
                onChange={(e) => setFooterAddress(e.target.value)}
                placeholder={t.campaigns.footerAddressPlaceholder}
                className={inputCls}
              />
            </div>

            <div>
              <label className={labelCls}>{t.campaigns.unsubscribeLabel}</label>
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
                {savingSettings ? t.common.saving : t.campaigns.saveSettingsBtn}
              </button>
            </div>
          </form>

          <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-6 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900">
              {t.campaigns.smtpSidebarTitle}
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {smtpConfigured
                ? t.campaigns.smtpConfiguredDesc
                : t.campaigns.smtpUnconfiguredDesc}
            </p>
            <div className="pt-3 border-t border-slate-200 text-xs space-y-1.5">
              <p className="font-medium text-slate-800">
                {t.campaigns.smtpSecretsHeading}
              </p>
              <p className="font-mono text-[11px] text-slate-600 leading-relaxed">
                SMTP_HOST · SMTP_PORT · SMTP_SECURE · SMTP_USER · SMTP_PASS ·
                SMTP_FROM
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
                  {t.campaigns.reportModalTitle(reportCampaign.name)}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                  {t.campaigns.reportProcessedSummary(
                    reportCampaign.sentCount,
                    reportCampaign.totalRecipients,
                    reportCampaign.deliveryMode === 'smtp'
                      ? t.campaigns.deliveryModeSmtp
                      : t.campaigns.deliveryModeTest
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReportCampaign(null)}
                aria-label={t.campaigns.closeReportAria}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto">
              {loadingReport ? (
                <p className="p-8 text-center text-xs text-slate-500">
                  {t.campaigns.loadingReport}
                </p>
              ) : reportRecipients.length === 0 ? (
                <p className="p-8 text-center text-xs text-slate-500">
                  {t.campaigns.noDeliveryLogs}
                </p>
              ) : (
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                      <th className="py-2.5 px-4 font-medium">
                        {t.campaigns.reportColRecipient}
                      </th>
                      <th className="py-2.5 px-4 font-medium">
                        {t.campaigns.reportColEmail}
                      </th>
                      <th className="py-2.5 px-4 font-medium">
                        {t.campaigns.reportColStatus}
                      </th>
                      <th className="py-2.5 px-4 font-medium text-right">
                        {t.campaigns.reportColDate}
                      </th>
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
                            {r.status === 'error'
                              ? r.errorMessage || t.enums.recipientStatus.error
                              : t.enums.recipientStatus[r.status]}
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
              {t.campaigns.deleteModalTitle}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed mb-6">
              {t.campaigns.deleteModalMessage(deleteTarget.name)}
            </p>
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteCampaign}
                className="px-4 py-2 text-xs font-medium text-white bg-red-700 hover:bg-red-800 disabled:bg-red-400 rounded-md cursor-pointer"
              >
                {deleting ? t.common.deleting : t.common.delete}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
