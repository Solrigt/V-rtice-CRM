import type { CampaignTemplateStyle, Company, Contact, TemplateCategory } from '../types/crm.ts';

export interface ContactTemplateContext {
  firstName?: string | null;
  lastName?: string | null;
  fullName?: string | null;
  email?: string | null;
  phone?: string | null;
  jobTitle?: string | null;
  status?: string | null;
  source?: string | null;
  notes?: string | null;
  companyName?: string | null;
  industry?: string | null;
  city?: string | null;
  country?: string | null;
  website?: string | null;
  companyPhone?: string | null;
  employees?: number | null;
  annualRevenue?: number | null;
  companyStatus?: string | null;
}

export interface TemplateVariableSpec {
  canonicalKey: string;
  token: string;
  group: 'contact' | 'company';
  labelEs: string;
  labelEn: string;
  aliases: string[];
  defaultWhenEmpty?: string;
}

export interface ExtractedTemplateToken {
  raw: string;
  key: string;
  normalizedKey: string;
  canonicalKey: string | null;
  fallback: string | null;
  isKnown: boolean;
}

/**
 * Linear-time, ReDoS-safe regular expression matching dynamic placeholders:
 * - {{nombre}}
 * - {{contacto.correo}}
 * - {{empresa|su organización}}
 */
export const TEMPLATE_TOKEN_REGEX =
  /\{\{\s*([a-zA-Z0-9_.\u00C0-\u017F]{1,64})(?:\s*\|\s*([^}]{0,120}))?\s*\}\}/g;

export const TEMPLATE_VARIABLES: TemplateVariableSpec[] = [
  // Contact fields
  {
    canonicalKey: 'nombre',
    token: '{{nombre}}',
    group: 'contact',
    labelEs: 'Nombre',
    labelEn: 'First name',
    aliases: ['nombre', 'first_name', 'firstname', 'contacto.nombre', 'contact.first_name'],
  },
  {
    canonicalKey: 'apellidos',
    token: '{{apellidos}}',
    group: 'contact',
    labelEs: 'Apellidos',
    labelEn: 'Last name',
    aliases: ['apellidos', 'apellido', 'last_name', 'lastname', 'contacto.apellidos', 'contact.last_name'],
  },
  {
    canonicalKey: 'nombre_completo',
    token: '{{nombre_completo}}',
    group: 'contact',
    labelEs: 'Nombre completo',
    labelEn: 'Full name',
    aliases: ['nombre_completo', 'full_name', 'fullname', 'contacto.nombre_completo', 'contact.full_name'],
  },
  {
    canonicalKey: 'correo',
    token: '{{correo}}',
    group: 'contact',
    labelEs: 'Correo electrónico',
    labelEn: 'Email',
    aliases: ['correo', 'email', 'mail', 'correo_electronico', 'contacto.correo', 'contacto.email', 'contact.email'],
  },
  {
    canonicalKey: 'telefono',
    token: '{{telefono}}',
    group: 'contact',
    labelEs: 'Teléfono',
    labelEn: 'Phone',
    aliases: ['telefono', 'tel', 'phone', 'movil', 'contacto.telefono', 'contact.phone'],
  },
  {
    canonicalKey: 'cargo',
    token: '{{cargo}}',
    group: 'contact',
    labelEs: 'Cargo',
    labelEn: 'Job title',
    aliases: ['cargo', 'puesto', 'job_title', 'jobtitle', 'role', 'contacto.cargo', 'contact.job_title'],
  },
  {
    canonicalKey: 'estado',
    token: '{{estado}}',
    group: 'contact',
    labelEs: 'Estado del contacto',
    labelEn: 'Contact status',
    aliases: ['estado', 'status', 'estado_contacto', 'contacto.estado', 'contact.status'],
  },
  {
    canonicalKey: 'origen',
    token: '{{origen}}',
    group: 'contact',
    labelEs: 'Origen',
    labelEn: 'Lead source',
    aliases: ['origen', 'source', 'canal', 'contacto.origen', 'contact.source'],
  },
  {
    canonicalKey: 'notas',
    token: '{{notas}}',
    group: 'contact',
    labelEs: 'Notas',
    labelEn: 'Notes',
    aliases: ['notas', 'notes', 'contacto.notas', 'contact.notes'],
  },
  // Linked company fields
  {
    canonicalKey: 'empresa',
    token: '{{empresa}}',
    group: 'company',
    labelEs: 'Empresa',
    labelEn: 'Company',
    aliases: ['empresa', 'compania', 'company', 'company_name', 'empresa.nombre', 'company.name'],
    defaultWhenEmpty: 'su empresa',
  },
  {
    canonicalKey: 'sector',
    token: '{{sector}}',
    group: 'company',
    labelEs: 'Sector',
    labelEn: 'Industry',
    aliases: ['sector', 'industria', 'industry', 'empresa.sector', 'company.industry'],
    defaultWhenEmpty: 'su sector',
  },
  {
    canonicalKey: 'ciudad',
    token: '{{ciudad}}',
    group: 'company',
    labelEs: 'Ciudad',
    labelEn: 'City',
    aliases: ['ciudad', 'city', 'localidad', 'empresa.ciudad', 'company.city'],
  },
  {
    canonicalKey: 'pais',
    token: '{{pais}}',
    group: 'company',
    labelEs: 'País',
    labelEn: 'Country',
    aliases: ['pais', 'country', 'empresa.pais', 'company.country'],
  },
  {
    canonicalKey: 'web',
    token: '{{web}}',
    group: 'company',
    labelEs: 'Sitio web',
    labelEn: 'Website',
    aliases: ['web', 'website', 'sitio_web', 'url', 'empresa.web', 'company.website'],
  },
  {
    canonicalKey: 'telefono_empresa',
    token: '{{telefono_empresa}}',
    group: 'company',
    labelEs: 'Tel. empresa',
    labelEn: 'Company phone',
    aliases: ['telefono_empresa', 'company_phone', 'empresa.telefono', 'company.phone'],
  },
  {
    canonicalKey: 'empleados',
    token: '{{empleados}}',
    group: 'company',
    labelEs: 'Empleados',
    labelEn: 'Employees',
    aliases: ['empleados', 'employees', 'plantilla', 'empresa.empleados', 'company.employees'],
  },
  {
    canonicalKey: 'facturacion',
    token: '{{facturacion}}',
    group: 'company',
    labelEs: 'Facturación anual',
    labelEn: 'Annual revenue',
    aliases: ['facturacion', 'annual_revenue', 'revenue', 'ingresos', 'empresa.facturacion', 'company.revenue'],
  },
];

const ALIAS_TO_SPEC = new Map<string, TemplateVariableSpec>();

export function normalizeTemplateKey(rawKey: string): string {
  return rawKey
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

for (const spec of TEMPLATE_VARIABLES) {
  for (const alias of spec.aliases) {
    ALIAS_TO_SPEC.set(normalizeTemplateKey(alias), spec);
  }
}

const CONTACT_STATUS_DISPLAY: Record<string, string> = {
  nuevo: 'Nuevo',
  contactado: 'Contactado',
  calificado: 'Calificado',
  cliente: 'Cliente',
  inactivo: 'Inactivo',
};

const CONTACT_SOURCE_DISPLAY: Record<string, string> = {
  web: 'Sitio web',
  referido: 'Referido',
  linkedin: 'LinkedIn',
  evento: 'Evento',
  llamada_fria: 'Prospección directa',
  otro: 'Otro',
};

function buildFieldValueMap(context: ContactTemplateContext): Map<string, string> {
  const firstName = (context.firstName ?? '').trim();
  const lastName = (context.lastName ?? '').trim();
  const fullName =
    (context.fullName ?? '').trim() || `${firstName} ${lastName}`.trim();

  const statusKey = (context.status ?? '').trim().toLowerCase();
  const sourceKey = (context.source ?? '').trim().toLowerCase();

  const employeesText =
    typeof context.employees === 'number' && Number.isFinite(context.employees)
      ? context.employees.toLocaleString('es-ES')
      : '';

  const revenueText =
    typeof context.annualRevenue === 'number' &&
    Number.isFinite(context.annualRevenue)
      ? `${context.annualRevenue.toLocaleString('es-ES')} €`
      : '';

  const values = new Map<string, string>();
  values.set('nombre', firstName);
  values.set('apellidos', lastName);
  values.set('nombre_completo', fullName);
  values.set('correo', (context.email ?? '').trim());
  values.set('telefono', (context.phone ?? '').trim());
  values.set('cargo', (context.jobTitle ?? '').trim());
  values.set(
    'estado',
    (Object.prototype.hasOwnProperty.call(CONTACT_STATUS_DISPLAY, statusKey)
      ? CONTACT_STATUS_DISPLAY[statusKey]
      : (context.status ?? '').trim())
  );
  values.set(
    'origen',
    (Object.prototype.hasOwnProperty.call(CONTACT_SOURCE_DISPLAY, sourceKey)
      ? CONTACT_SOURCE_DISPLAY[sourceKey]
      : (context.source ?? '').trim())
  );
  values.set('notas', (context.notes ?? '').trim());
  values.set('empresa', (context.companyName ?? '').trim());
  values.set('sector', (context.industry ?? '').trim());
  values.set('ciudad', (context.city ?? '').trim());
  values.set('pais', (context.country ?? '').trim());
  values.set('web', (context.website ?? '').trim());
  values.set('telefono_empresa', (context.companyPhone ?? '').trim());
  values.set('empleados', employeesText);
  values.set('facturacion', revenueText);
  return values;
}

/**
 * Safely interpolates all dynamic placeholders using regex and Map lookup
 * (immune to prototype pollution and ReDoS).
 */
export function renderDynamicTemplate(
  template: string,
  context: ContactTemplateContext
): string {
  if (!template) return '';
  const values = buildFieldValueMap(context);

  return template.replace(
    TEMPLATE_TOKEN_REGEX,
    (match, rawKey: string, rawFallback?: string) => {
      const normalized = normalizeTemplateKey(rawKey);
      const spec = ALIAS_TO_SPEC.get(normalized);
      const fallback = rawFallback !== undefined ? rawFallback.trim() : null;

      if (!spec) {
        return fallback !== null ? fallback : match;
      }

      const resolved = values.get(spec.canonicalKey) ?? '';
      if (resolved) return resolved;
      if (fallback !== null) return fallback;
      return spec.defaultWhenEmpty ?? '';
    }
  );
}

/**
 * Extracts unique dynamic placeholders found across one or more text fields
 * using the template regex, reporting whether each field maps to a known CRM field.
 */
export function extractTemplateTokens(...texts: Array<string | null | undefined>): ExtractedTemplateToken[] {
  const seen = new Set<string>();
  const tokens: ExtractedTemplateToken[] = [];

  for (const text of texts) {
    if (!text) continue;
    const regex = new RegExp(TEMPLATE_TOKEN_REGEX.source, 'g');
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      const raw = match[0];
      const key = match[1];
      const fallback = match[2] !== undefined ? match[2].trim() : null;
      const normalizedKey = normalizeTemplateKey(key);
      const spec = ALIAS_TO_SPEC.get(normalizedKey);
      const dedupeKey = `${normalizedKey}|${fallback ?? ''}`;
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);
      tokens.push({
        raw,
        key,
        normalizedKey,
        canonicalKey: spec ? spec.canonicalKey : null,
        fallback,
        isKnown: Boolean(spec),
      });
    }
  }

  return tokens;
}

export function buildTemplateContextFromRecords(
  contact: Contact | null | undefined,
  company: Company | null | undefined
): ContactTemplateContext {
  if (!contact) {
    return SAMPLE_TEMPLATE_CONTEXT;
  }
  return {
    firstName: contact.firstName,
    lastName: contact.lastName,
    fullName: `${contact.firstName} ${contact.lastName}`.trim(),
    email: contact.email,
    phone: contact.phone,
    jobTitle: contact.jobTitle,
    status: contact.status,
    source: contact.source,
    notes: contact.notes,
    companyName: company?.name ?? null,
    industry: company?.industry ?? null,
    city: company?.city ?? null,
    country: company?.country ?? null,
    website: company?.website ?? null,
    companyPhone: company?.phone ?? null,
    employees: company?.employees ?? null,
    annualRevenue: company?.annualRevenue ?? null,
    companyStatus: company?.status ?? null,
  };
}

export const SAMPLE_TEMPLATE_CONTEXT: ContactTemplateContext = {
  firstName: 'Elena',
  lastName: 'Morales',
  fullName: 'Elena Morales',
  email: 'elena.morales@grupoaltamira.es',
  phone: '+34 612 340 890',
  jobTitle: 'Directora de Operaciones',
  status: 'calificado',
  source: 'linkedin',
  notes: 'Interesada en optimizar la gestión comercial de su equipo.',
  companyName: 'Grupo Altamira Logística',
  industry: 'Logística y Transporte',
  city: 'Madrid',
  country: 'España',
  website: 'https://grupoaltamira.es',
  companyPhone: '+34 910 220 400',
  employees: 145,
  annualRevenue: 12500000,
  companyStatus: 'cliente',
};

export interface SeedTemplateDefinition {
  name: string;
  category: TemplateCategory;
  description: string;
  subject: string;
  previewText: string;
  headline: string;
  body: string;
  ctaLabel: string;
  ctaUrl: string | null;
  templateStyle: CampaignTemplateStyle;
}

export const DEFAULT_COMMERCIAL_TEMPLATES: SeedTemplateDefinition[] = [
  {
    name: 'Prospección B2B — Primer contacto comercial',
    category: 'prospeccion',
    description:
      'Correo de captación en frío personalizado con cargo, sector y empresa del contacto para concertar una primera reunión breve.',
    subject: 'Una idea concreta para optimizar operaciones en {{empresa}}',
    previewText: 'Hola {{nombre}}, hemos visto el trabajo de {{empresa}} en {{sector}}.',
    headline: 'Hola {{nombre}}, ¿cómo gestionan el crecimiento en {{empresa}}?',
    body: `Buenos días {{nombre}},

He seguido de cerca la evolución de {{empresa}} dentro del sector de {{sector}} en {{ciudad|su región}} y, viendo tu rol como {{cargo|responsable del área}}, quería escribirte directamente a {{correo}}.

Actualmente ayudamos a equipos de {{empleados|tamaño similar al vuestro}} personas en {{sector}} a reducir tiempos comerciales y aumentar la conversión de oportunidades sin añadir fricción operativa.

¿Tendrías 15 minutos esta semana para que te comparta dos casos prácticos aplicados a empresas como {{empresa}}? Si te encaja, dime qué horario te viene mejor o respóndeme a este correo.`,
    ctaLabel: 'Agendar llamada de 15 min',
    ctaUrl: null,
    templateStyle: 'editorial',
  },
  {
    name: 'Consolidación de clientes — Revisión trimestral y fidelización',
    category: 'consolidacion',
    description:
      'Plantilla para reforzar relación con clientes activos, compartir resultados y asegurar renovaciones con condiciones preferentes.',
    subject: 'Revisión de resultados y próximos objetivos con {{empresa}}',
    previewText: '{{nombre}}, queremos preparar contigo el próximo trimestre de {{empresa}}.',
    headline: 'Gracias por seguir confiando en nosotros, {{nombre}}',
    body: `Hola {{nombre}},

Queríamos agradecerte personalmente —a ti y a todo el equipo de {{empresa}}— la confianza depositada en nuestra colaboración durante los últimos meses.

Nos gustaría agendar una breve sesión de seguimiento contigo como {{cargo|interlocutor principal}} para revisar los indicadores alcanzados, recoger vuestro feedback y ajustar el plan del próximo trimestre a las prioridades reales de {{empresa}} en {{sector}}.

Además, por ser cliente activo, hemos reservado condiciones preferentes de renovación anticipada válidas durante los próximos 20 días. Podemos comentarlo por correo en {{correo}} o llamándote al {{telefono|tu teléfono habitual}}.`,
    ctaLabel: 'Reservar revisión trimestral',
    ctaUrl: null,
    templateStyle: 'corporativo',
  },
  {
    name: 'Apertura de nuevos canales de venta y alianzas estratégicas',
    category: 'nuevos_canales',
    description:
      'Dirigida a potenciales socios, distribuidores o prescriptores para abrir nuevas vías comerciales conjuntas.',
    subject: 'Propuesta de alianza comercial en {{ciudad|vuestro mercado}} · {{empresa}}',
    previewText: 'Sinergias entre {{empresa}} y nuestro canal de partners en {{sector}}.',
    headline: 'Abramos un nuevo canal de crecimiento conjunto, {{nombre}}',
    body: `Hola {{nombre_completo}},

Estamos ampliando nuestra red de socios y canales indirectos especializados en {{sector}}, y tras revisar la trayectoria de {{empresa}} ({{web|vuestra presencia digital}}), creemos que existe una complementariedad muy clara entre vuestra cartera en {{ciudad|vuestra zona}} y nuestra oferta.

Nuestro programa de partners incluye márgenes recurrentes, soporte preventa dedicado y acciones conjuntas de generación de demanda para clientes de {{sector}}.

¿Podemos mantener una conversación exploratoria de 20 minutos para analizar cómo encajaría esta línea de colaboración dentro de {{empresa}}?`,
    ctaLabel: 'Solicitar dossier de partners',
    ctaUrl: null,
    templateStyle: 'corporativo',
  },
  {
    name: 'Expansión y venta cruzada (Upselling) para clientes',
    category: 'expansion',
    description:
      'Presenta nuevos módulos, líneas de producto o ampliaciones de licencia a contactos de empresas que ya son clientes.',
    subject: 'Nuevo módulo para equipos de {{sector}} · Condiciones para {{empresa}}',
    previewText: 'Ventaja exclusiva para clientes actuales en ampliación de servicios.',
    headline: '{{nombre}}, lleva los resultados de {{empresa}} al siguiente nivel',
    body: `Hola {{nombre}},

Dado que en {{empresa}} ya trabajáis con nuestra solución principal, queríamos darte acceso prioritario a nuestra nueva línea de servicios diseñada específicamente para organizaciones de {{sector}}.

Varios clientes con estructuras similares a {{empresa}} ya están combinando ambos módulos para centralizar su operativa y obtener retorno medible desde el primer mes.

Por formar parte de nuestra cartera activa, tenéis reservado un 20% de bonificación en la activación inicial si la planificamos este mes. Respóndeme a este mensaje y te preparo una estimación a medida para {{empresa}}.`,
    ctaLabel: 'Ver condiciones preferentes',
    ctaUrl: null,
    templateStyle: 'promocion',
  },
  {
    name: 'Seguimiento ágil tras primer contacto o demostración',
    category: 'prospeccion',
    description:
      'Ideal para acelerar oportunidades abiertas después de una llamada, feria o entrada de lead desde web/LinkedIn.',
    subject: 'Resumen y siguientes pasos para {{empresa}}',
    previewText: '{{nombre}}, aquí tienes los puntos clave que comentamos para {{empresa}}.',
    headline: 'Un placer conectar contigo, {{nombre}}',
    body: `Hola {{nombre}},

Gracias por tu tiempo y por compartirnos el contexto actual de {{empresa}} (contacto registrado vía {{origen|nuestro canal comercial}}).

Tal como comentamos, nuestro foco para apoyarte en tu papel de {{cargo|líder del proyecto}} será simplificar los cuellos de botella actuales y ofreceros visibilidad completa en pocas semanas.

Te he dejado preparada una propuesta orientativa adaptada al sector de {{sector}}. ¿Te parece bien si la revisamos juntos el jueves o prefieres que te llame directamente al {{telefono|tu teléfono de contacto}}?`,
    ctaLabel: 'Confirmar siguiente reunión',
    ctaUrl: null,
    templateStyle: 'editorial',
  },
  {
    name: 'Reactivación de contactos y oportunidades en pausa',
    category: 'reactivacion',
    description:
      'Retoma la conversación de forma natural con prospectos fríos o cuentas que pausaron su decisión meses atrás.',
    subject: '¿Retomamos lo que vimos para {{empresa}}, {{nombre}}?',
    previewText: 'Novedades relevantes para {{empresa}} desde nuestra última conversación.',
    headline: 'Hola {{nombre}}, novedades pensadas para {{empresa}}',
    body: `Hola {{nombre}},

Hace tiempo estuvimos en contacto con {{empresa}} y sé que en aquel momento las prioridades estaban enfocadas en otros frentes.

Durante los últimos meses hemos incorporado mejoras muy demandadas por equipos de {{sector}} que reducen considerablemente los tiempos de puesta en marcha. Como tenemos registrado tu correo {{correo}}, quería comprobar si ahora tiene sentido retomar la conversación.

Si ya no está en vuestra hoja de ruta para este trimestre, dímelo con total confianza; y si queréis echar un vistazo rápido de 10 minutos, estaré encantado de enseñarte lo nuevo.`,
    ctaLabel: 'Ver novedades y agendar',
    ctaUrl: null,
    templateStyle: 'promocion',
  },
];
