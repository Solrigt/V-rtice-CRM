import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Code2,
  Copy,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { crmApi } from '../lib/api.ts';
import {
  CAMPAIGN_TEMPLATE_LABELS,
  TEMPLATE_CATEGORY_LABELS,
  type CampaignTemplateStyle,
  type Company,
  type Contact,
  type EmailSettings,
  type EmailTemplate,
  type TemplateCategory,
} from '../types/crm.ts';
import {
  buildTemplateContextFromRecords,
  extractTemplateTokens,
  renderDynamicTemplate,
  TEMPLATE_VARIABLES,
} from '../lib/templateEngine.ts';
import { getSafeExternalUrl } from '../lib/format.ts';
import { useLanguage } from '../context/LanguageContext.tsx';

interface TemplatesTabProps {
  templates: EmailTemplate[];
  contacts: Contact[];
  companies: Company[];
  settings: EmailSettings | null;
  onTemplatesChange: (next: EmailTemplate[]) => void;
  onUseTemplate: (template: EmailTemplate) => void;
  onNotify: (message: string) => void;
}

type ActiveTargetField = 'subject' | 'headline' | 'previewText' | 'body' | 'ctaLabel';

const CATEGORY_ORDER: TemplateCategory[] = [
  'prospeccion',
  'consolidacion',
  'nuevos_canales',
  'expansion',
  'reactivacion',
];

const CATEGORY_ACCENT: Record<TemplateCategory, string> = {
  prospeccion: 'text-blue-700',
  consolidacion: 'text-emerald-700',
  nuevos_canales: 'text-indigo-700',
  expansion: 'text-amber-700',
  reactivacion: 'text-slate-700',
};

const inputCls =
  'w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700';
const labelCls = 'block text-xs font-medium text-slate-700 mb-1';

export function TemplatesTab({
  templates,
  contacts,
  companies,
  settings,
  onTemplatesChange,
  onUseTemplate,
  onNotify,
}: TemplatesTabProps) {
  const { t, language } = useLanguage();
  const tt = t.campaigns.templates;

  const [mode, setMode] = useState<'library' | 'editor'>('library');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'todas' | TemplateCategory>('todas');
  const [seeding, setSeeding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Editor state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<TemplateCategory>('prospeccion');
  const [description, setDescription] = useState('');
  const [templateStyle, setTemplateStyle] = useState<CampaignTemplateStyle>('editorial');
  const [subject, setSubject] = useState('');
  const [previewText, setPreviewText] = useState('');
  const [headline, setHeadline] = useState('');
  const [body, setBody] = useState('');
  const [ctaLabel, setCtaLabel] = useState('');
  const [ctaUrl, setCtaUrl] = useState('');
  const [activeField, setActiveField] = useState<ActiveTargetField>('body');
  const [saving, setSaving] = useState(false);

  // Preview contact selection ('sample' or String(contact.id))
  const [previewContactId, setPreviewContactId] = useState<string>(() =>
    contacts[0] ? String(contacts[0].id) : 'sample'
  );

  // Delete confirmation modal
  const [deleteTarget, setDeleteTarget] = useState<EmailTemplate | null>(null);
  const [deleting, setDeleting] = useState(false);

  const companyMap = useMemo(
    () => new Map(companies.map((c) => [c.id, c])),
    [companies]
  );

  const contactVariables = useMemo(
    () => TEMPLATE_VARIABLES.filter((v) => v.group === 'contact'),
    []
  );
  const companyVariables = useMemo(
    () => TEMPLATE_VARIABLES.filter((v) => v.group === 'company'),
    []
  );

  const filteredTemplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return templates.filter((tpl) => {
      if (categoryFilter !== 'todas' && tpl.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        tpl.name.toLowerCase().includes(q) ||
        (tpl.description || '').toLowerCase().includes(q) ||
        tpl.subject.toLowerCase().includes(q) ||
        tpl.body.toLowerCase().includes(q) ||
        t.enums.templateCategory[tpl.category].toLowerCase().includes(q)
      );
    });
  }, [templates, categoryFilter, searchQuery, t.enums.templateCategory]);

  const selectedPreviewContact = useMemo(() => {
    if (previewContactId === 'sample') return null;
    const found = contacts.find((c) => String(c.id) === previewContactId);
    return found || contacts[0] || null;
  }, [contacts, previewContactId]);

  const previewContext = useMemo(() => {
    const company = selectedPreviewContact?.companyId
      ? companyMap.get(selectedPreviewContact.companyId)
      : null;
    return buildTemplateContextFromRecords(selectedPreviewContact, company);
  }, [selectedPreviewContact, companyMap]);

  const detectedEditorTokens = useMemo(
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

  const activeFieldDisplayName = (field: ActiveTargetField): string => {
    switch (field) {
      case 'subject':
        return tt.fieldSubject;
      case 'headline':
        return tt.fieldHeadline;
      case 'previewText':
        return tt.fieldPreview;
      case 'ctaLabel':
        return tt.fieldCta;
      default:
        return tt.fieldBody;
    }
  };

  const openNewTemplate = () => {
    setEditingId(null);
    setName('');
    setCategory('prospeccion');
    setDescription('');
    setTemplateStyle(settings?.defaultTemplate || 'editorial');
    setSubject('Propuesta personalizada para {{empresa}}');
    setPreviewText('Hola {{nombre}}, una idea pensada para {{empresa}}.');
    setHeadline('Hola {{nombre}}, hablemos sobre {{empresa}}');
    setBody(
      'Hola {{nombre}},\n\nTe escribo a {{correo}} viendo tu rol como {{cargo|responsable del área}} en {{empresa}} ({{sector}}).\n\nMe encantaría compartir contigo cómo ayudamos a equipos en {{ciudad|su región}} a impulsar sus resultados comerciales.\n\n¿Tendrías 15 minutos esta semana para comentarlo?'
    );
    setCtaLabel('Agendar reunión');
    setCtaUrl('');
    setActiveField('body');
    setError(null);
    setMode('editor');
  };

  const openEditTemplate = (tpl: EmailTemplate) => {
    setEditingId(tpl.id);
    setName(tpl.name);
    setCategory(tpl.category);
    setDescription(tpl.description || '');
    setTemplateStyle(tpl.templateStyle);
    setSubject(tpl.subject);
    setPreviewText(tpl.previewText || '');
    setHeadline(tpl.headline);
    setBody(tpl.body);
    setCtaLabel(tpl.ctaLabel || '');
    setCtaUrl(tpl.ctaUrl || '');
    setActiveField('body');
    setError(null);
    setMode('editor');
  };

  const insertTokenIntoActiveField = (token: string) => {
    const append = (prev: string) =>
      `${prev}${prev === '' || prev.endsWith(' ') || prev.endsWith('\n') ? '' : ' '}${token}`;
    if (activeField === 'subject') setSubject(append);
    else if (activeField === 'headline') setHeadline(append);
    else if (activeField === 'previewText') setPreviewText(append);
    else if (activeField === 'ctaLabel') setCtaLabel(append);
    else setBody(append);
  };

  const handleSaveTemplate = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const payload = {
        name,
        category,
        description: description || null,
        templateStyle,
        subject,
        previewText: previewText || null,
        headline,
        body,
        ctaLabel: ctaLabel || null,
        ctaUrl: ctaUrl || null,
      };
      const saved = editingId
        ? await crmApi.updateEmailTemplate(editingId, payload)
        : await crmApi.createEmailTemplate(payload);

      onTemplatesChange(
        editingId
          ? templates.map((item) => (item.id === saved.id ? saved : item))
          : [saved, ...templates]
      );
      onNotify(editingId ? tt.toastUpdated : tt.toastCreated);
      setMode('library');
      setEditingId(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : tt.toastSaveError);
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicateTemplate = async (tpl: EmailTemplate) => {
    setError(null);
    try {
      const created = await crmApi.createEmailTemplate({
        name: `${tpl.name}${tt.copySuffix}`.slice(0, 160),
        category: tpl.category,
        description: tpl.description,
        templateStyle: tpl.templateStyle,
        subject: tpl.subject,
        previewText: tpl.previewText,
        headline: tpl.headline,
        body: tpl.body,
        ctaLabel: tpl.ctaLabel,
        ctaUrl: tpl.ctaUrl,
      });
      onTemplatesChange([created, ...templates]);
      onNotify(tt.toastDuplicated);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : tt.toastSaveError);
    }
  };

  const handleDeleteTemplate = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await crmApi.deleteEmailTemplate(deleteTarget.id);
      onTemplatesChange(templates.filter((item) => item.id !== deleteTarget.id));
      setDeleteTarget(null);
      onNotify(tt.toastDeleted);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : tt.toastDeleteError);
    } finally {
      setDeleting(false);
    }
  };

  const handleSeedExamples = async () => {
    setSeeding(true);
    setError(null);
    try {
      const next = await crmApi.seedEmailTemplates();
      onTemplatesChange(next);
      onNotify(tt.toastSeeded);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : tt.toastSeedError);
    } finally {
      setSeeding(false);
    }
  };

  if (mode === 'editor') {
    return (
      <form
        onSubmit={handleSaveTemplate}
        className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start"
      >
        {/* Left: Template Builder */}
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-lg p-6 space-y-5">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                {editingId ? tt.editorEditTitle : tt.editorNewTitle}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">{tt.editorSubtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setMode('library');
                setEditingId(null);
                setError(null);
              }}
              className="text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer shrink-0"
            >
              {tt.backToLibrary}
            </button>
          </div>

          {error && (
            <div className="p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-md">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
            <div className="sm:col-span-6">
              <label className={labelCls}>{tt.nameLabel}</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={tt.namePlaceholder}
                className={inputCls}
              />
            </div>
            <div className="sm:col-span-3">
              <label className={labelCls}>{tt.categoryLabel}</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as TemplateCategory)}
                className={inputCls}
              >
                {CATEGORY_ORDER.map((cat) => (
                  <option key={cat} value={cat}>
                    {t.enums.templateCategory[cat]}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-3">
              <label className={labelCls}>{t.campaigns.templateStyleLabel}</label>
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
                    {t.enums.campaignTemplate[tpl]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className={labelCls}>{tt.descriptionLabel}</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={tt.descriptionPlaceholder}
              className={inputCls}
            />
          </div>

          {/* Dynamic Regex Variable Insertion Panel */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                  <Code2 className="w-3.5 h-3.5 text-blue-700" />
                  <span>{tt.variablesPanelTitle}</span>
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {tt.variablesPanelHint}
                </p>
              </div>
              <span className="text-[11px] text-slate-600 bg-white border border-slate-200 px-2.5 py-1 rounded">
                {tt.activeFieldLabel}{' '}
                <strong className="text-blue-700">
                  {activeFieldDisplayName(activeField)}
                </strong>
              </span>
            </div>

            <div className="space-y-2.5">
              <div>
                <p className="text-[11px] font-medium text-slate-500 mb-1.5">
                  {tt.groupContact}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {contactVariables.map((v) => (
                    <button
                      key={v.canonicalKey}
                      type="button"
                      onClick={() => insertTokenIntoActiveField(v.token)}
                      title={language === 'en' ? v.labelEn : v.labelEs}
                      className="px-2 py-1 text-[11px] font-mono text-slate-700 bg-white border border-slate-200 hover:border-blue-700 hover:text-blue-700 rounded cursor-pointer transition-colors"
                    >
                      {v.token}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-[11px] font-medium text-slate-500 mb-1.5">
                  {tt.groupCompany}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {companyVariables.map((v) => (
                    <button
                      key={v.canonicalKey}
                      type="button"
                      onClick={() => insertTokenIntoActiveField(v.token)}
                      title={language === 'en' ? v.labelEn : v.labelEs}
                      className="px-2 py-1 text-[11px] font-mono text-slate-700 bg-white border border-slate-200 hover:border-blue-700 hover:text-blue-700 rounded cursor-pointer transition-colors"
                    >
                      {v.token}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <p className="text-[11px] text-slate-500 pt-2 border-t border-slate-200">
              {tt.fallbackSyntaxTip}
            </p>
          </div>

          {/* Email Template Fields */}
          <div className="space-y-4">
            <div>
              <label className={labelCls}>{t.campaigns.subjectLabel}</label>
              <input
                type="text"
                required
                value={subject}
                onFocus={() => setActiveField('subject')}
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
                  onFocus={() => setActiveField('headline')}
                  onChange={(e) => setHeadline(e.target.value)}
                  placeholder={t.campaigns.headlinePlaceholder}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>{t.campaigns.previewTextLabel}</label>
                <input
                  type="text"
                  value={previewText}
                  onFocus={() => setActiveField('previewText')}
                  onChange={(e) => setPreviewText(e.target.value)}
                  placeholder={t.campaigns.previewTextPlaceholder}
                  className={inputCls}
                />
              </div>
            </div>

            <div>
              <label className={labelCls}>{t.campaigns.bodyLabel}</label>
              <textarea
                rows={8}
                required
                value={body}
                onFocus={() => setActiveField('body')}
                onChange={(e) => setBody(e.target.value)}
                className={inputCls}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>{t.campaigns.ctaLabelField}</label>
                <input
                  type="text"
                  value={ctaLabel}
                  onFocus={() => setActiveField('ctaLabel')}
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

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => {
                setMode('library');
                setEditingId(null);
              }}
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
                : editingId
                  ? tt.updateTemplateBtn
                  : tt.saveTemplateBtn}
            </button>
          </div>
        </div>

        {/* Right: Regex Inspector & Live Contact Preview */}
        <div className="xl:col-span-5 space-y-4 sticky top-20">
          {/* Regex Token Inspector */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-200 bg-slate-50/80 flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-900">
                {tt.inspectorTitle}
              </p>
              <span className="text-[11px] font-mono tabular-nums text-slate-500">
                {tt.variablesDetected(detectedEditorTokens.length)}
              </span>
            </div>
            <div className="p-4">
              {detectedEditorTokens.length === 0 ? (
                <p className="text-xs text-slate-500">{tt.inspectorEmpty}</p>
              ) : (
                <div className="space-y-1.5 max-h-44 overflow-y-auto">
                  {detectedEditorTokens.map((tok) => {
                    const resolvedValue = renderDynamicTemplate(tok.raw, previewContext);
                    const isEmpty = !resolvedValue || resolvedValue === tok.raw;
                    return (
                      <div
                        key={tok.raw}
                        className="flex items-center justify-between gap-3 text-xs py-1 px-2 bg-slate-50 border border-slate-200/80 rounded"
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          {tok.isKnown ? (
                            <CheckCircle2
                              className="w-3.5 h-3.5 text-emerald-600 shrink-0"
                              aria-label={tt.inspectorKnown}
                            />
                          ) : (
                            <AlertTriangle
                              className="w-3.5 h-3.5 text-amber-600 shrink-0"
                              aria-label={tt.inspectorUnknown}
                            />
                          )}
                          <code className="font-mono text-[11px] text-slate-800 truncate">
                            {tok.raw}
                          </code>
                        </div>
                        <span
                          className={`text-[11px] truncate max-w-[170px] ${
                            tok.isKnown && !isEmpty
                              ? 'text-slate-700 font-medium'
                              : 'text-amber-700 italic'
                          }`}
                        >
                          {tok.isKnown
                            ? resolvedValue || tt.inspectorResolvedEmpty
                            : tok.fallback || tt.inspectorUnknown}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Live Contact Email Preview */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-200 bg-slate-50/80 flex items-center justify-between gap-3">
              <p className="text-xs font-semibold text-slate-900 shrink-0">
                {t.campaigns.previewTitle}
              </p>
              <select
                aria-label={t.campaigns.previewContactAria}
                value={previewContactId}
                onChange={(e) => setPreviewContactId(e.target.value)}
                className="text-xs bg-white border border-slate-300 rounded px-2 py-1 text-slate-700 max-w-[220px] truncate focus:outline-none focus:border-blue-700"
              >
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

                  <div className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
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
    );
  }

  return (
    <div className="space-y-5">
      {error && (
        <div className="px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800">
          {error}
        </div>
      )}

      {/* Search, Category Filter & Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={tt.searchPlaceholder}
              className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700/20 focus:border-blue-700"
            />
          </div>

          <div className="inline-flex flex-wrap items-center p-1 bg-slate-200/70 rounded-lg">
            <button
              type="button"
              onClick={() => setCategoryFilter('todas')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                categoryFilter === 'todas'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tt.allCategories}
            </button>
            {CATEGORY_ORDER.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  categoryFilter === cat
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.enums.templateCategory[cat]}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={seeding}
            onClick={handleSeedExamples}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer disabled:opacity-50"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{seeding ? tt.restoringExamples : tt.restoreExamples}</span>
          </button>
          <button
            type="button"
            onClick={openNewTemplate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{tt.newTemplate}</span>
          </button>
        </div>
      </div>

      {/* Templates Grid */}
      {filteredTemplates.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-12 text-center space-y-4">
          <p className="text-sm text-slate-600">
            {templates.length === 0 ? tt.emptyTitle : tt.emptyFiltered}
          </p>
          <div className="flex items-center justify-center gap-2.5">
            {templates.length === 0 && (
              <button
                type="button"
                disabled={seeding}
                onClick={handleSeedExamples}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{tt.restoreExamples}</span>
              </button>
            )}
            <button
              type="button"
              onClick={openNewTemplate}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{tt.newTemplate}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredTemplates.map((tpl) => {
            const tokens = extractTemplateTokens(
              tpl.subject,
              tpl.previewText,
              tpl.headline,
              tpl.body,
              tpl.ctaLabel
            );
            return (
              <article
                key={tpl.id}
                className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between gap-4 hover:border-slate-300 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span
                      className={`font-semibold ${
                        CATEGORY_ACCENT[tpl.category] || 'text-slate-700'
                      }`}
                    >
                      {t.enums.templateCategory[tpl.category] ||
                        TEMPLATE_CATEGORY_LABELS[tpl.category]}
                    </span>
                    <div className="flex items-center gap-2 text-[11px] text-slate-400">
                      <span>{t.enums.campaignTemplate[tpl.templateStyle]}</span>
                      <span>·</span>
                      <span>
                        {tpl.isSystemPreset ? tt.presetBadge : tt.customBadge}
                      </span>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      {tpl.name}
                    </h3>
                    {tpl.description && (
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                        {tpl.description}
                      </p>
                    )}
                  </div>

                  <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-md space-y-1.5">
                    <p className="text-xs text-slate-800 font-medium truncate">
                      <span className="text-slate-400 font-normal">
                        {t.campaigns.previewSubject}{' '}
                      </span>
                      {tpl.subject}
                    </p>
                    <p className="text-xs text-slate-600 line-clamp-2 whitespace-pre-line">
                      {tpl.body}
                    </p>
                  </div>

                  {tokens.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {tokens.slice(0, 7).map((tok) => (
                        <code
                          key={tok.raw}
                          className={`px-1.5 py-0.5 text-[11px] font-mono rounded border ${
                            tok.isKnown
                              ? 'bg-slate-50 text-slate-700 border-slate-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {tok.raw}
                        </code>
                      ))}
                      {tokens.length > 7 && (
                        <span className="text-[11px] text-slate-400 font-mono">
                          +{tokens.length - 7}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onUseTemplate(tpl)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md cursor-pointer"
                  >
                    <span>{tt.useInCampaign}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>

                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleDuplicateTemplate(tpl)}
                      title={tt.duplicate}
                      aria-label={`${tt.duplicate} ${tpl.name}`}
                      className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditTemplate(tpl)}
                      title={t.common.edit}
                      aria-label={`${t.common.edit} ${tpl.name}`}
                      className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(tpl)}
                      title={t.common.delete}
                      aria-label={`${t.common.delete} ${tpl.name}`}
                      className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Delete Template Confirmation Modal */}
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
              {tt.deleteModalTitle}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed mb-6">
              {tt.deleteModalMessage(deleteTarget.name)}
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
                onClick={handleDeleteTemplate}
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
