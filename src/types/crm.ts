export type CompanyStatus = 'prospecto' | 'cliente' | 'socio' | 'inactivo';
export type ContactStatus = 'nuevo' | 'contactado' | 'calificado' | 'cliente' | 'inactivo';
export type ContactSource = 'web' | 'referido' | 'linkedin' | 'evento' | 'llamada_fria' | 'otro';
export type DealStage =
  | 'prospeccion'
  | 'calificacion'
  | 'propuesta'
  | 'negociacion'
  | 'ganada'
  | 'perdida';
export type DealPriority = 'baja' | 'media' | 'alta';
export type ActivityType = 'llamada' | 'correo' | 'reunion' | 'tarea' | 'nota';

export interface Company {
  id: number;
  userId: number;
  name: string;
  industry: string;
  website: string | null;
  phone: string | null;
  city: string | null;
  country: string | null;
  employees: number | null;
  annualRevenue: number | null;
  status: CompanyStatus;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Contact {
  id: number;
  userId: number;
  companyId: number | null;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  jobTitle: string | null;
  status: ContactStatus;
  source: ContactSource;
  notes: string | null;
  lastContactedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Deal {
  id: number;
  userId: number;
  companyId: number | null;
  contactId: number | null;
  title: string;
  value: number;
  currency: string;
  stage: DealStage;
  probability: number;
  expectedCloseDate: string | null;
  priority: DealPriority;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Activity {
  id: number;
  userId: number;
  companyId: number | null;
  contactId: number | null;
  dealId: number | null;
  type: ActivityType;
  subject: string;
  description: string | null;
  dueDate: string | null;
  dueTime: string | null;
  completed: boolean;
  completedAt: string | null;
  createdAt: string;
}

export interface WorkspaceData {
  companies: Company[];
  contacts: Contact[];
  deals: Deal[];
  activities: Activity[];
}

export interface BulkContactImportResult {
  importedCount: number;
  skippedCount: number;
  companiesCreatedCount: number;
  contacts: Contact[];
  companies: Company[];
}

export interface BulkCompanyImportResult {
  importedCount: number;
  skippedCount: number;
  companies: Company[];
}

export const DEAL_STAGES: {
  id: DealStage;
  label: string;
  defaultProbability: number;
}[] = [
  { id: 'prospeccion', label: 'Prospección', defaultProbability: 15 },
  { id: 'calificacion', label: 'Calificación', defaultProbability: 35 },
  { id: 'propuesta', label: 'Propuesta', defaultProbability: 60 },
  { id: 'negociacion', label: 'Negociación', defaultProbability: 80 },
  { id: 'ganada', label: 'Ganada', defaultProbability: 100 },
  { id: 'perdida', label: 'Perdida', defaultProbability: 0 },
];

export const COMPANY_STATUS_LABELS: Record<CompanyStatus, string> = {
  prospecto: 'Prospecto',
  cliente: 'Cliente',
  socio: 'Socio',
  inactivo: 'Inactivo',
};

export const CONTACT_STATUS_LABELS: Record<ContactStatus, string> = {
  nuevo: 'Nuevo',
  contactado: 'Contactado',
  calificado: 'Calificado',
  cliente: 'Cliente',
  inactivo: 'Inactivo',
};

export const CONTACT_SOURCE_LABELS: Record<ContactSource, string> = {
  web: 'Sitio web',
  referido: 'Referido',
  linkedin: 'LinkedIn',
  evento: 'Evento',
  llamada_fria: 'Prospección directa',
  otro: 'Otro',
};

export const DEAL_PRIORITY_LABELS: Record<DealPriority, string> = {
  baja: 'Baja',
  media: 'Media',
  alta: 'Alta',
};

export const ACTIVITY_TYPE_LABELS: Record<ActivityType, string> = {
  llamada: 'Llamada',
  correo: 'Correo',
  reunion: 'Reunión',
  tarea: 'Tarea',
  nota: 'Nota',
};

export const INDUSTRIES = [
  'Tecnología',
  'Logística y Transporte',
  'Energía y Sostenibilidad',
  'Salud y Biotecnología',
  'Manufactura Industrial',
  'Servicios Financieros',
  'Construcción e Infraestructura',
  'Consultoría y Servicios',
  'Comercio Minorista',
  'Educación',
] as const;

export type CampaignTemplateStyle = 'editorial' | 'corporativo' | 'promocion';
export type CampaignAudience =
  | 'todos'
  | 'clientes'
  | 'calificados'
  | 'contactados'
  | 'nuevos';
export type CampaignStatus =
  | 'borrador'
  | 'programada'
  | 'enviando'
  | 'enviada'
  | 'parcial'
  | 'fallida'
  | 'cancelada';

export interface EmailSettings {
  id: number;
  userId: number;
  senderName: string;
  replyTo: string | null;
  companySignature: string | null;
  footerAddress: string | null;
  unsubscribeText: string;
  defaultTemplate: CampaignTemplateStyle;
  batchSize: number;
  updatedAt: string;
}

export interface EmailCampaign {
  id: number;
  userId: number;
  name: string;
  subject: string;
  previewText: string | null;
  headline: string;
  body: string;
  ctaLabel: string | null;
  ctaUrl: string | null;
  templateStyle: CampaignTemplateStyle;
  audienceFilter: CampaignAudience;
  industryFilter: string;
  status: CampaignStatus;
  scheduledAt: string | null;
  sentAt: string | null;
  totalRecipients: number;
  sentCount: number;
  failedCount: number;
  deliveryMode: 'smtp' | 'simulado' | null;
  createdAt: string;
  updatedAt: string;
}

export interface CampaignRecipient {
  id: number;
  userId: number;
  campaignId: number;
  contactId: number | null;
  recipientEmail: string;
  recipientName: string;
  companyName: string | null;
  status: 'pendiente' | 'enviado' | 'simulado' | 'error';
  errorMessage: string | null;
  sentAt: string | null;
  createdAt: string;
}

export type TemplateCategory =
  | 'prospeccion'
  | 'consolidacion'
  | 'nuevos_canales'
  | 'expansion'
  | 'reactivacion';

export interface EmailTemplate {
  id: number;
  userId: number;
  name: string;
  category: TemplateCategory;
  description: string | null;
  subject: string;
  previewText: string | null;
  headline: string;
  body: string;
  ctaLabel: string | null;
  ctaUrl: string | null;
  templateStyle: CampaignTemplateStyle;
  isSystemPreset: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CampaignsOverviewResponse {
  smtpConfigured: boolean;
  settings: EmailSettings;
  campaigns: EmailCampaign[];
  templates: EmailTemplate[];
}

export const TEMPLATE_CATEGORY_LABELS: Record<TemplateCategory, string> = {
  prospeccion: 'Prospección y captación',
  consolidacion: 'Consolidación y fidelización',
  nuevos_canales: 'Nuevos canales y alianzas',
  expansion: 'Expansión y venta cruzada',
  reactivacion: 'Reactivación y seguimiento',
};

export const CAMPAIGN_AUDIENCE_LABELS: Record<CampaignAudience, string> = {
  clientes: 'Todos los clientes',
  todos: 'Todos los contactos con correo',
  calificados: 'Prospectos calificados',
  contactados: 'Contactos en seguimiento',
  nuevos: 'Nuevos contactos',
};

export const CAMPAIGN_TEMPLATE_LABELS: Record<CampaignTemplateStyle, string> = {
  editorial: 'Editorial limpio',
  corporativo: 'Corporativo sobrio',
  promocion: 'Promoción destacada',
};

export const CAMPAIGN_STATUS_LABELS: Record<CampaignStatus, string> = {
  borrador: 'Borrador',
  programada: 'Programada',
  enviando: 'Enviando',
  enviada: 'Enviada',
  parcial: 'Envío parcial',
  fallida: 'Fallida',
  cancelada: 'Cancelada',
};
