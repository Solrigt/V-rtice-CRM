import type {
  CompanyStatus,
  ContactSource,
  ContactStatus,
} from '../types/crm.ts';
import { exportToCsv } from './format.ts';

export const MAX_CSV_FILE_BYTES = 2 * 1024 * 1024; // 2 MB
export const MAX_CSV_IMPORT_ROWS = 500;

export interface ParsedContactImportRow {
  rowNumber: number;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  jobTitle: string | null;
  companyName: string | null;
  status: ContactStatus;
  source: ContactSource;
  notes: string | null;
}

export interface CsvImportRowError {
  rowNumber: number;
  rawPreview: string;
  reasonCode: 'missing_name' | 'missing_last_name' | 'invalid_email';
}

export interface CsvParseResult {
  delimiter: ',' | ';' | '\t';
  headers: string[];
  mappedFields: string[];
  totalDataRows: number;
  truncatedByLimit: boolean;
  validRows: ParsedContactImportRow[];
  invalidRows: CsvImportRowError[];
}

function normalizeHeader(value: string): string {
  return value
    .replace(/^\uFEFF/, '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\s\-./]+/g, '_');
}

function cleanCellValue(raw: string): string {
  const trimmed = raw.trim();
  // Remove leading single quote used by spreadsheet exports to neutralize formulas (e.g. '+34 600...)
  if (trimmed.length >= 2 && trimmed.startsWith("'") && /^[=+\-@]/.test(trimmed[1])) {
    return trimmed.slice(1).trim();
  }
  return trimmed;
}

function detectDelimiter(text: string): ',' | ';' | '\t' {
  const firstLine = text
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .find((line) => line.trim().length > 0);
  if (!firstLine) return ',';

  let inQuotes = false;
  let commas = 0;
  let semicolons = 0;
  let tabs = 0;

  for (let i = 0; i < firstLine.length; i += 1) {
    const ch = firstLine[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (!inQuotes) {
      if (ch === ',') commas += 1;
      else if (ch === ';') semicolons += 1;
      else if (ch === '\t') tabs += 1;
    }
  }

  if (semicolons > commas && semicolons >= tabs) return ';';
  if (tabs > commas && tabs > semicolons) return '\t';
  return ',';
}

/**
 * RFC-4180 compliant CSV parser supporting quotes, escaped quotes (""),
 * embedded newlines, and auto-detected delimiters (comma, semicolon, tab).
 */
export function parseRawCsv(
  rawText: string
): { delimiter: ',' | ';' | '\t'; rows: string[][] } {
  const text = rawText.replace(/^\uFEFF/, '');
  const delimiter = detectDelimiter(text);
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentCell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentCell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      currentRow.push(currentCell);
      currentCell = '';
    } else if (ch === '\r' && next === '\n') {
      currentRow.push(currentCell);
      rows.push(currentRow);
      currentRow = [];
      currentCell = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      currentRow.push(currentCell);
      rows.push(currentRow);
      currentRow = [];
      currentCell = '';
    } else {
      currentCell += ch;
    }
  }

  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell);
    rows.push(currentRow);
  }

  const nonEmptyRows = rows.filter((row) =>
    row.some((cell) => cell.trim().length > 0)
  );
  return { delimiter, rows: nonEmptyRows };
}

type CanonicalColumn =
  | 'firstName'
  | 'lastName'
  | 'fullName'
  | 'email'
  | 'phone'
  | 'jobTitle'
  | 'companyName'
  | 'status'
  | 'source'
  | 'notes';

const COLUMN_ALIASES: Record<CanonicalColumn, string[]> = {
  firstName: [
    'nombre',
    'first_name',
    'firstname',
    'primer_nombre',
    'given_name',
    'contacto_nombre',
  ],
  lastName: [
    'apellidos',
    'apellido',
    'last_name',
    'lastname',
    'surname',
    'family_name',
    'contacto_apellidos',
  ],
  fullName: [
    'nombre_completo',
    'full_name',
    'fullname',
    'name',
    'contacto',
    'contact',
    'contact_name',
  ],
  email: [
    'correo',
    'correo_electronico',
    'email',
    'e_mail',
    'mail',
    'email_address',
    'work_email',
  ],
  phone: [
    'telefono',
    'tel',
    'phone',
    'phone_number',
    'movil',
    'mobile',
    'celular',
    'whatsapp',
  ],
  jobTitle: [
    'cargo',
    'puesto',
    'job_title',
    'jobtitle',
    'title',
    'role',
    'position',
    'rol',
  ],
  companyName: [
    'empresa',
    'compania',
    'company',
    'company_name',
    'account',
    'account_name',
    'organization',
    'organizacion',
  ],
  status: [
    'estado',
    'status',
    'lead_status',
    'contact_status',
    'lifecycle_stage',
    'etapa',
  ],
  source: [
    'origen',
    'source',
    'lead_source',
    'canal',
    'channel',
    'procedencia',
  ],
  notes: [
    'notas',
    'nota',
    'notes',
    'comentarios',
    'comentario',
    'comments',
    'descripcion',
    'description',
  ],
};

const ALIAS_TO_COLUMN = new Map<string, CanonicalColumn>();
for (const [col, aliases] of Object.entries(COLUMN_ALIASES) as Array<
  [CanonicalColumn, string[]]
>) {
  for (const alias of aliases) {
    ALIAS_TO_COLUMN.set(alias, col);
  }
}

function normalizeStatus(raw: string): ContactStatus {
  const key = normalizeHeader(raw);
  if (!key) return 'nuevo';
  if (key === 'cliente' || key === 'client' || key === 'customer') return 'cliente';
  if (key === 'calificado' || key === 'qualified' || key === 'sql' || key === 'mql') {
    return 'calificado';
  }
  if (key === 'contactado' || key === 'contacted' || key === 'en_seguimiento') {
    return 'contactado';
  }
  if (key === 'inactivo' || key === 'inactive' || key === 'unsubscribed') {
    return 'inactivo';
  }
  return 'nuevo';
}

function normalizeSource(raw: string): ContactSource {
  const key = normalizeHeader(raw);
  if (!key) return 'otro';
  if (key === 'web' || key === 'sitio_web' || key === 'website' || key === 'organic') {
    return 'web';
  }
  if (key === 'referido' || key === 'referral' || key === 'recomendacion') {
    return 'referido';
  }
  if (key === 'linkedin') return 'linkedin';
  if (key === 'evento' || key === 'event' || key === 'feria' || key === 'webinar') {
    return 'evento';
  }
  if (
    key === 'llamada_fria' ||
    key === 'prospeccion_directa' ||
    key === 'outbound' ||
    key === 'outbound_outreach' ||
    key === 'cold_call'
  ) {
    return 'llamada_fria';
  }
  return 'otro';
}

const SIMPLE_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function parseContactsCsv(rawText: string): CsvParseResult {
  const { delimiter, rows } = parseRawCsv(rawText);
  if (rows.length === 0) {
    return {
      delimiter,
      headers: [],
      mappedFields: [],
      totalDataRows: 0,
      truncatedByLimit: false,
      validRows: [],
      invalidRows: [],
    };
  }

  const headers = rows[0].map((h) => cleanCellValue(h));
  const colIndex = new Map<CanonicalColumn, number>();

  headers.forEach((header, idx) => {
    const normalized = normalizeHeader(header);
    const canonical = ALIAS_TO_COLUMN.get(normalized);
    if (canonical && !colIndex.has(canonical)) {
      colIndex.set(canonical, idx);
    }
  });

  const dataRows = rows.slice(1);
  const truncatedByLimit = dataRows.length > MAX_CSV_IMPORT_ROWS;
  const boundedRows = dataRows.slice(0, MAX_CSV_IMPORT_ROWS);

  const validRows: ParsedContactImportRow[] = [];
  const invalidRows: CsvImportRowError[] = [];

  const getField = (row: string[], col: CanonicalColumn): string => {
    const idx = colIndex.get(col);
    if (idx === undefined || idx >= row.length) return '';
    return cleanCellValue(row[idx] ?? '');
  };

  boundedRows.forEach((row, index) => {
    const rowNumber = index + 2; // 1-indexed including header row
    let firstName = getField(row, 'firstName');
    let lastName = getField(row, 'lastName');

    if (!firstName && !lastName) {
      const full = getField(row, 'fullName');
      if (full) {
        const parts = full.split(/\s+/).filter(Boolean);
        firstName = parts[0] || '';
        lastName = parts.slice(1).join(' ');
      }
    }

    const emailRaw = getField(row, 'email');
    const phone = getField(row, 'phone') || null;
    const jobTitle = getField(row, 'jobTitle') || null;
    const companyName = getField(row, 'companyName') || null;
    const status = normalizeStatus(getField(row, 'status'));
    const source = normalizeSource(getField(row, 'source'));
    const notes = getField(row, 'notes') || null;

    const previewSummary = [firstName, lastName, emailRaw || companyName]
      .filter(Boolean)
      .join(' · ') || row.slice(0, 3).join(', ');

    if (!firstName) {
      invalidRows.push({
        rowNumber,
        rawPreview: previewSummary,
        reasonCode: 'missing_name',
      });
      return;
    }

    if (!lastName) {
      invalidRows.push({
        rowNumber,
        rawPreview: previewSummary,
        reasonCode: 'missing_last_name',
      });
      return;
    }

    if (emailRaw && !SIMPLE_EMAIL_REGEX.test(emailRaw)) {
      invalidRows.push({
        rowNumber,
        rawPreview: previewSummary,
        reasonCode: 'invalid_email',
      });
      return;
    }

    validRows.push({
      rowNumber,
      firstName: firstName.slice(0, 100),
      lastName: lastName.slice(0, 100),
      email: emailRaw ? emailRaw.slice(0, 180) : null,
      phone: phone ? phone.slice(0, 60) : null,
      jobTitle: jobTitle ? jobTitle.slice(0, 120) : null,
      companyName: companyName ? companyName.slice(0, 160) : null,
      status,
      source,
      notes: notes ? notes.slice(0, 3000) : null,
    });
  });

  return {
    delimiter,
    headers,
    mappedFields: Array.from(colIndex.keys()),
    totalDataRows: dataRows.length,
    truncatedByLimit,
    validRows,
    invalidRows,
  };
}

export function downloadSampleContactsCsv(language: 'es' | 'en'): void {
  if (language === 'en') {
    exportToCsv(
      'v-rtice_contacts_template.csv',
      [
        'First Name',
        'Last Name',
        'Job Title',
        'Company',
        'Email',
        'Phone',
        'Status',
        'Source',
        'Notes',
      ],
      [
        [
          'Laura',
          'Gomez',
          'Commercial Director',
          'Iberia Cloud Solutions',
          'laura.gomez@iberiacloud.com',
          '+34 612 445 890',
          'Qualified',
          'LinkedIn',
          'Imported from legacy CRM, interested in Q3 proposal.',
        ],
        [
          'David',
          'Serrano',
          'Head of Procurement',
          'Grupo Norte Logistics',
          'd.serrano@gruponorte.es',
          '+34 655 901 234',
          'Client',
          'Referral',
          'Active annual contract account.',
        ],
      ]
    );
    return;
  }

  exportToCsv(
    'v-rtice_plantilla_contactos.csv',
    [
      'Nombre',
      'Apellidos',
      'Cargo',
      'Empresa',
      'Correo',
      'Teléfono',
      'Estado',
      'Origen',
      'Notas',
    ],
    [
      [
        'Laura',
        'Gómez Ruiz',
        'Directora Comercial',
        'Iberia Cloud Solutions',
        'laura.gomez@iberiacloud.es',
        '+34 612 445 890',
        'Calificado',
        'LinkedIn',
        'Importado desde CRM anterior, interesada en propuesta Q3.',
      ],
      [
        'David',
        'Serrano Vega',
        'Director de Compras',
        'Grupo Norte Logística',
        'd.serrano@gruponorte.es',
        '+34 655 901 234',
        'Cliente',
        'Referido',
        'Cuenta activa con contrato anual.',
      ],
    ]
  );
}

// ============================================================================
// Companies Bulk CSV Parsing & Sample Template
// ============================================================================

export interface ParsedCompanyImportRow {
  rowNumber: number;
  name: string;
  industry: string;
  status: CompanyStatus;
  city: string | null;
  country: string | null;
  phone: string | null;
  website: string | null;
  employees: number | null;
  annualRevenue: number | null;
  notes: string | null;
}

export interface CompanyCsvImportRowError {
  rowNumber: number;
  rawPreview: string;
  reasonCode: 'missing_name' | 'invalid_website' | 'invalid_number';
}

export interface CompanyCsvParseResult {
  delimiter: ',' | ';' | '\t';
  headers: string[];
  mappedFields: string[];
  totalDataRows: number;
  truncatedByLimit: boolean;
  validRows: ParsedCompanyImportRow[];
  invalidRows: CompanyCsvImportRowError[];
}

type CompanyCanonicalColumn =
  | 'name'
  | 'industry'
  | 'status'
  | 'city'
  | 'country'
  | 'phone'
  | 'website'
  | 'employees'
  | 'annualRevenue'
  | 'notes';

const COMPANY_COLUMN_ALIASES: Record<CompanyCanonicalColumn, string[]> = {
  name: [
    'empresa',
    'nombre',
    'nombre_empresa',
    'nombre_de_la_empresa',
    'razon_social',
    'compania',
    'company',
    'company_name',
    'account',
    'account_name',
    'organization',
    'organizacion',
    'name',
  ],
  industry: ['sector', 'industria', 'industry', 'actividad', 'vertical'],
  status: [
    'estado',
    'status',
    'company_status',
    'account_status',
    'tipo',
    'type',
    'relacion',
  ],
  city: ['ciudad', 'city', 'localidad', 'municipio', 'poblacion'],
  country: ['pais', 'country', 'region'],
  phone: ['telefono', 'tel', 'phone', 'phone_number', 'centralita'],
  website: ['sitio_web', 'web', 'website', 'url', 'domain', 'dominio', 'pagina_web'],
  employees: [
    'empleados',
    'employees',
    'plantilla',
    'headcount',
    'num_empleados',
    'numero_empleados',
    'company_size',
  ],
  annualRevenue: [
    'facturacion_anual',
    'facturacion',
    'annual_revenue',
    'revenue',
    'ingresos',
    'ingresos_anuales',
    'volumen_negocio',
  ],
  notes: [
    'notas',
    'nota',
    'notes',
    'comentarios',
    'comentario',
    'comments',
    'descripcion',
    'description',
  ],
};

const COMPANY_ALIAS_TO_COLUMN = new Map<string, CompanyCanonicalColumn>();
for (const [col, aliases] of Object.entries(COMPANY_COLUMN_ALIASES) as Array<
  [CompanyCanonicalColumn, string[]]
>) {
  for (const alias of aliases) {
    COMPANY_ALIAS_TO_COLUMN.set(alias, col);
  }
}

const INDUSTRY_NORMALIZATION = new Map<string, string>([
  ['tecnologia', 'Tecnología'],
  ['technology', 'Tecnología'],
  ['tech', 'Tecnología'],
  ['software', 'Tecnología'],
  ['it', 'Tecnología'],
  ['logistica_y_transporte', 'Logística y Transporte'],
  ['logistics_&_transport', 'Logística y Transporte'],
  ['logistics_and_transport', 'Logística y Transporte'],
  ['logistica', 'Logística y Transporte'],
  ['logistics', 'Logística y Transporte'],
  ['energia_y_sostenibilidad', 'Energía y Sostenibilidad'],
  ['energy_&_sustainability', 'Energía y Sostenibilidad'],
  ['energy_and_sustainability', 'Energía y Sostenibilidad'],
  ['energia', 'Energía y Sostenibilidad'],
  ['energy', 'Energía y Sostenibilidad'],
  ['salud_y_biotecnologia', 'Salud y Biotecnología'],
  ['healthcare_&_biotech', 'Salud y Biotecnología'],
  ['healthcare_and_biotech', 'Salud y Biotecnología'],
  ['salud', 'Salud y Biotecnología'],
  ['healthcare', 'Salud y Biotecnología'],
  ['manufactura_industrial', 'Manufactura Industrial'],
  ['industrial_manufacturing', 'Manufactura Industrial'],
  ['manufactura', 'Manufactura Industrial'],
  ['manufacturing', 'Manufactura Industrial'],
  ['servicios_financieros', 'Servicios Financieros'],
  ['financial_services', 'Servicios Financieros'],
  ['finanzas', 'Servicios Financieros'],
  ['finance', 'Servicios Financieros'],
  ['construccion_e_infraestructura', 'Construcción e Infraestructura'],
  ['construction_&_infrastructure', 'Construcción e Infraestructura'],
  ['construction_and_infrastructure', 'Construcción e Infraestructura'],
  ['construccion', 'Construcción e Infraestructura'],
  ['construction', 'Construcción e Infraestructura'],
  ['consultoria_y_servicios', 'Consultoría y Servicios'],
  ['consulting_&_services', 'Consultoría y Servicios'],
  ['consulting_and_services', 'Consultoría y Servicios'],
  ['consultoria', 'Consultoría y Servicios'],
  ['consulting', 'Consultoría y Servicios'],
  ['comercio_minorista', 'Comercio Minorista'],
  ['retail', 'Comercio Minorista'],
  ['educacion', 'Educación'],
  ['education', 'Educación'],
]);

function normalizeCompanyStatus(raw: string): CompanyStatus {
  const key = normalizeHeader(raw);
  if (!key) return 'prospecto';
  if (key === 'cliente' || key === 'client' || key === 'customer') return 'cliente';
  if (key === 'socio' || key === 'partner' || key === 'aliado') return 'socio';
  if (key === 'inactivo' || key === 'inactive' || key === 'archivado') {
    return 'inactivo';
  }
  return 'prospecto';
}

function normalizeIndustry(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return 'Tecnología';
  const mapped = INDUSTRY_NORMALIZATION.get(normalizeHeader(trimmed));
  return mapped || trimmed.slice(0, 100);
}

function parseOptionalInt(raw: string): { ok: boolean; value: number | null } {
  const cleaned = raw.trim();
  if (!cleaned) return { ok: true, value: null };
  // Strip currency symbols, spaces, and thousand separators (e.g. "12.500.000 €" or "12,500,000")
  const stripped = cleaned.replace(/[€$£\s]/g, '');
  let normalized = stripped;
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(stripped)) {
    normalized = stripped.replace(/\./g, '').replace(',', '.');
  } else if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(stripped)) {
    normalized = stripped.replace(/,/g, '');
  } else {
    normalized = stripped.replace(',', '.');
  }
  const num = Number(normalized);
  if (!Number.isFinite(num) || num < 0 || num > 2_000_000_000) {
    return { ok: false, value: null };
  }
  return { ok: true, value: Math.round(num) };
}

function parseOptionalWebsite(raw: string): { ok: boolean; value: string | null } {
  const cleaned = raw.trim();
  if (!cleaned) return { ok: true, value: null };
  const candidate = /^https?:\/\//i.test(cleaned)
    ? cleaned
    : /^[a-z][a-z0-9+.-]*:/i.test(cleaned)
      ? cleaned
      : `https://${cleaned}`;
  try {
    const parsed = new URL(candidate);
    if (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      parsed.hostname.includes('.')
    ) {
      return { ok: true, value: candidate.slice(0, 255) };
    }
    return { ok: false, value: null };
  } catch {
    return { ok: false, value: null };
  }
}

export function parseCompaniesCsv(rawText: string): CompanyCsvParseResult {
  const { delimiter, rows } = parseRawCsv(rawText);
  if (rows.length === 0) {
    return {
      delimiter,
      headers: [],
      mappedFields: [],
      totalDataRows: 0,
      truncatedByLimit: false,
      validRows: [],
      invalidRows: [],
    };
  }

  const headers = rows[0].map((h) => cleanCellValue(h));
  const colIndex = new Map<CompanyCanonicalColumn, number>();

  headers.forEach((header, idx) => {
    const normalized = normalizeHeader(header);
    const canonical = COMPANY_ALIAS_TO_COLUMN.get(normalized);
    if (canonical && !colIndex.has(canonical)) {
      colIndex.set(canonical, idx);
    }
  });

  const dataRows = rows.slice(1);
  const truncatedByLimit = dataRows.length > MAX_CSV_IMPORT_ROWS;
  const boundedRows = dataRows.slice(0, MAX_CSV_IMPORT_ROWS);

  const validRows: ParsedCompanyImportRow[] = [];
  const invalidRows: CompanyCsvImportRowError[] = [];

  const getField = (row: string[], col: CompanyCanonicalColumn): string => {
    const idx = colIndex.get(col);
    if (idx === undefined || idx >= row.length) return '';
    return cleanCellValue(row[idx] ?? '');
  };

  boundedRows.forEach((row, index) => {
    const rowNumber = index + 2;
    const name = getField(row, 'name');
    const industry = normalizeIndustry(getField(row, 'industry'));
    const status = normalizeCompanyStatus(getField(row, 'status'));
    const city = getField(row, 'city') || null;
    const country = getField(row, 'country') || null;
    const phone = getField(row, 'phone') || null;
    const websiteRaw = getField(row, 'website');
    const employeesRaw = getField(row, 'employees');
    const revenueRaw = getField(row, 'annualRevenue');
    const notes = getField(row, 'notes') || null;

    const previewSummary =
      [name, industry, city].filter(Boolean).join(' · ') ||
      row.slice(0, 3).join(', ');

    if (!name) {
      invalidRows.push({
        rowNumber,
        rawPreview: previewSummary,
        reasonCode: 'missing_name',
      });
      return;
    }

    const websiteParsed = parseOptionalWebsite(websiteRaw);
    if (!websiteParsed.ok) {
      invalidRows.push({
        rowNumber,
        rawPreview: `${name} (${websiteRaw})`,
        reasonCode: 'invalid_website',
      });
      return;
    }

    const employeesParsed = parseOptionalInt(employeesRaw);
    const revenueParsed = parseOptionalInt(revenueRaw);
    if (!employeesParsed.ok || !revenueParsed.ok) {
      invalidRows.push({
        rowNumber,
        rawPreview: name,
        reasonCode: 'invalid_number',
      });
      return;
    }

    validRows.push({
      rowNumber,
      name: name.slice(0, 160),
      industry,
      status,
      city: city ? city.slice(0, 100) : null,
      country: country ? country.slice(0, 100) : null,
      phone: phone ? phone.slice(0, 60) : null,
      website: websiteParsed.value,
      employees: employeesParsed.value,
      annualRevenue: revenueParsed.value,
      notes: notes ? notes.slice(0, 3000) : null,
    });
  });

  return {
    delimiter,
    headers,
    mappedFields: Array.from(colIndex.keys()),
    totalDataRows: dataRows.length,
    truncatedByLimit,
    validRows,
    invalidRows,
  };
}

export function downloadSampleCompaniesCsv(language: 'es' | 'en'): void {
  if (language === 'en') {
    exportToCsv(
      'v-rtice_companies_template.csv',
      [
        'Company',
        'Industry',
        'Status',
        'City',
        'Country',
        'Phone',
        'Website',
        'Employees',
        'Annual Revenue',
        'Notes',
      ],
      [
        [
          'Iberia Cloud Solutions',
          'Technology',
          'Prospect',
          'Madrid',
          'Spain',
          '+34 910 445 890',
          'https://iberiacloud.com',
          120,
          8500000,
          'Evaluating enterprise CRM rollout for Q3.',
        ],
        [
          'Grupo Norte Logistics',
          'Logistics & Transport',
          'Client',
          'Bilbao',
          'Spain',
          '+34 944 901 234',
          'https://gruponorte.es',
          380,
          24000000,
          'Active multi-year account with 4 regional hubs.',
        ],
      ]
    );
    return;
  }

  exportToCsv(
    'v-rtice_plantilla_empresas.csv',
    [
      'Empresa',
      'Sector',
      'Estado',
      'Ciudad',
      'País',
      'Teléfono',
      'Sitio web',
      'Empleados',
      'Facturación anual',
      'Notas',
    ],
    [
      [
        'Iberia Cloud Solutions',
        'Tecnología',
        'Prospecto',
        'Madrid',
        'España',
        '+34 910 445 890',
        'https://iberiacloud.es',
        120,
        8500000,
        'Evaluando implantación CRM corporativo para Q3.',
      ],
      [
        'Grupo Norte Logística',
        'Logística y Transporte',
        'Cliente',
        'Bilbao',
        'España',
        '+34 944 901 234',
        'https://gruponorte.es',
        380,
        24000000,
        'Cuenta activa multianual con 4 centros logísticos.',
      ],
    ]
  );
}
