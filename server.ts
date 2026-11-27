import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import {
  bulkImportCompanies,
  bulkImportContacts,
  createActivity,
  createCompany,
  createContact,
  createDeal,
  deleteActivity,
  deleteCompany,
  deleteContact,
  deleteDeal,
  getWorkspaceData,
  listActivities,
  listCompanies,
  listContacts,
  listDeals,
  seedSampleWorkspace,
  updateActivity,
  updateCompany,
  updateContact,
  updateDeal,
} from './src/db/crm.ts';
import {
  createEmailCampaign,
  createEmailTemplate,
  deleteEmailCampaign,
  deleteEmailTemplate,
  dispatchCampaign,
  getCampaignRecipients,
  getOrCreateEmailSettings,
  isSmtpConfigured,
  listEmailCampaigns,
  listEmailTemplates,
  processDueScheduledCampaignsForUser,
  seedDefaultEmailTemplates,
  updateEmailCampaign,
  updateEmailSettings,
  updateEmailTemplate,
} from './src/db/campaigns.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function parseId(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null;
  const num = Number(raw);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

const safeWebsiteSchema = z
  .string()
  .trim()
  .max(255)
  .optional()
  .nullable()
  .transform((val) => {
    if (!val) return null;
    if (/^https?:\/\//i.test(val)) return val;
    return `https://${val}`;
  })
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'La URL del sitio web no es válida.' }
  );

const nullableShortString = (max = 160) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null));

const nullableInt = z
  .union([z.number(), z.string(), z.null(), z.undefined()])
  .transform((v) => {
    if (v === null || v === undefined || v === '') return null;
    const n = typeof v === 'number' ? v : Number(v);
    return Number.isFinite(n) ? Math.round(n) : NaN;
  })
  .refine((v) => v === null || (!Number.isNaN(v) && v >= 0 && v <= 2_000_000_000), {
    message: 'Valor numérico fuera de rango.',
  });

const nullableIdSchema = z
  .union([z.number(), z.string(), z.null(), z.undefined()])
  .transform((v) => {
    if (v === null || v === undefined || v === '') return null;
    const n = typeof v === 'number' ? v : Number(v);
    return Number.isInteger(n) && n > 0 ? n : NaN;
  })
  .refine((v) => v === null || !Number.isNaN(v), {
    message: 'Identificador relacionado no válido.',
  });

const dateStringSchema = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((v) => (v ? v : null))
  .refine((v) => v === null || /^\d{4}-\d{2}-\d{2}$/.test(v), {
    message: 'Formato de fecha inválido (use YYYY-MM-DD).',
  });

const timeStringSchema = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((v) => (v ? v : null))
  .refine((v) => v === null || /^\d{2}:\d{2}$/.test(v), {
    message: 'Formato de hora inválido (use HH:MM).',
  });

const companyCreateSchema = z.object({
  name: z.string().trim().min(1, 'El nombre de la empresa es obligatorio.').max(160),
  industry: z.string().trim().min(1).max(100).default('Tecnología'),
  website: safeWebsiteSchema,
  phone: nullableShortString(60),
  city: nullableShortString(100),
  country: nullableShortString(100),
  employees: nullableInt,
  annualRevenue: nullableInt,
  status: z.enum(['prospecto', 'cliente', 'socio', 'inactivo']).default('prospecto'),
  notes: nullableShortString(3000),
});

const companyUpdateSchema = companyCreateSchema.partial();

const companyBulkImportSchema = z.object({
  companies: z
    .array(companyCreateSchema)
    .min(1, 'El archivo CSV no contiene empresas válidas para importar.')
    .max(500, 'Puedes importar hasta 500 empresas por lote.'),
  skipDuplicatesByName: z.boolean().optional().default(true),
});

const contactCreateSchema = z.object({
  companyId: nullableIdSchema,
  firstName: z.string().trim().min(1, 'El nombre es obligatorio.').max(100),
  lastName: z.string().trim().min(1, 'El apellido es obligatorio.').max(100),
  email: z
    .string()
    .trim()
    .max(180)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), {
      message: 'El correo electrónico no es válido.',
    }),
  phone: nullableShortString(60),
  jobTitle: nullableShortString(120),
  status: z.enum(['nuevo', 'contactado', 'calificado', 'cliente', 'inactivo']).default('nuevo'),
  source: z
    .enum(['web', 'referido', 'linkedin', 'evento', 'llamada_fria', 'otro'])
    .default('web'),
  notes: nullableShortString(3000),
});

const contactUpdateSchema = contactCreateSchema.partial();

const contactBulkImportRowSchema = z.object({
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  email: z
    .string()
    .trim()
    .max(180)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), {
      message: 'Uno de los correos electrónicos no es válido.',
    }),
  phone: nullableShortString(60),
  jobTitle: nullableShortString(120),
  companyName: nullableShortString(160),
  status: z
    .enum(['nuevo', 'contactado', 'calificado', 'cliente', 'inactivo'])
    .default('nuevo'),
  source: z
    .enum(['web', 'referido', 'linkedin', 'evento', 'llamada_fria', 'otro'])
    .default('otro'),
  notes: nullableShortString(3000),
});

const contactBulkImportSchema = z.object({
  contacts: z
    .array(contactBulkImportRowSchema)
    .min(1, 'El archivo CSV no contiene contactos válidos para importar.')
    .max(500, 'Puedes importar hasta 500 contactos por lote.'),
  skipDuplicatesByEmail: z.boolean().optional().default(true),
  createMissingCompanies: z.boolean().optional().default(true),
});

const dealCreateSchema = z.object({
  companyId: nullableIdSchema,
  contactId: nullableIdSchema,
  title: z.string().trim().min(1, 'El título de la oportunidad es obligatorio.').max(200),
  value: z.coerce.number().int().min(0).max(2_000_000_000).default(0),
  currency: z.enum(['EUR', 'USD', 'MXN', 'COP']).default('EUR'),
  stage: z
    .enum(['prospeccion', 'calificacion', 'propuesta', 'negociacion', 'ganada', 'perdida'])
    .default('prospeccion'),
  probability: z.coerce.number().int().min(0).max(100).default(20),
  expectedCloseDate: dateStringSchema,
  priority: z.enum(['baja', 'media', 'alta']).default('media'),
  notes: nullableShortString(3000),
});

const dealUpdateSchema = dealCreateSchema.partial();

const activityCreateSchema = z.object({
  companyId: nullableIdSchema,
  contactId: nullableIdSchema,
  dealId: nullableIdSchema,
  type: z.enum(['llamada', 'correo', 'reunion', 'tarea', 'nota']).default('tarea'),
  subject: z.string().trim().min(1, 'El asunto de la actividad es obligatorio.').max(200),
  description: nullableShortString(3000),
  dueDate: dateStringSchema,
  dueTime: timeStringSchema,
  completed: z.boolean().optional().default(false),
});

const activityUpdateSchema = activityCreateSchema.partial();

const emailSettingsSchema = z.object({
  senderName: z
    .string()
    .trim()
    .min(1, 'El nombre del remitente es obligatorio.')
    .max(120),
  replyTo: z
    .string()
    .trim()
    .max(180)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), {
      message: 'El correo de respuesta no es válido.',
    }),
  companySignature: nullableShortString(1000),
  footerAddress: nullableShortString(300),
  unsubscribeText: z
    .string()
    .trim()
    .min(1, 'El texto de baja es obligatorio.')
    .max(500),
  defaultTemplate: z.enum(['editorial', 'corporativo', 'promocion']).default('editorial'),
  batchSize: z.coerce.number().int().min(1).max(100).default(25),
});

const scheduledAtSchema = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((v) => {
    if (!v) return null;
    const parsed = new Date(v);
    return Number.isNaN(parsed.getTime()) ? ('INVALID' as const) : parsed;
  })
  .refine((v) => v !== 'INVALID', {
    message: 'La fecha y hora programada no es válida.',
  });

const campaignBaseSchema = z.object({
  name: z.string().trim().min(1, 'El nombre de la campaña es obligatorio.').max(160),
  subject: z.string().trim().min(1, 'El asunto del correo es obligatorio.').max(200),
  previewText: nullableShortString(220),
  headline: z.string().trim().min(1, 'El titular del correo es obligatorio.').max(220),
  body: z.string().trim().min(1, 'El contenido del correo es obligatorio.').max(8000),
  ctaLabel: nullableShortString(80),
  ctaUrl: safeWebsiteSchema,
  templateStyle: z.enum(['editorial', 'corporativo', 'promocion']).default('editorial'),
  audienceFilter: z
    .enum(['todos', 'clientes', 'calificados', 'contactados', 'nuevos'])
    .default('clientes'),
  industryFilter: z.string().trim().min(1).max(100).default('todas'),
  status: z.enum(['borrador', 'programada', 'cancelada']).default('borrador'),
  scheduledAt: scheduledAtSchema,
  sendNow: z.boolean().optional().default(false),
});

const campaignUpdateSchema = campaignBaseSchema.partial();

const emailTemplateCreateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'El nombre de la plantilla es obligatorio.')
    .max(160),
  category: z
    .enum([
      'prospeccion',
      'consolidacion',
      'nuevos_canales',
      'expansion',
      'reactivacion',
    ])
    .default('prospeccion'),
  description: nullableShortString(400),
  subject: z
    .string()
    .trim()
    .min(1, 'El asunto de la plantilla es obligatorio.')
    .max(200),
  previewText: nullableShortString(220),
  headline: z
    .string()
    .trim()
    .min(1, 'El titular de la plantilla es obligatorio.')
    .max(220),
  body: z
    .string()
    .trim()
    .min(1, 'El contenido de la plantilla es obligatorio.')
    .max(8000),
  ctaLabel: nullableShortString(80),
  ctaUrl: safeWebsiteSchema,
  templateStyle: z
    .enum(['editorial', 'corporativo', 'promocion'])
    .default('editorial'),
});

const emailTemplateUpdateSchema = emailTemplateCreateSchema.partial();

function formatZodError(err: z.ZodError): string {
  return err.issues[0]?.message || 'Los datos enviados no son válidos.';
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  // Authenticated CRM API routes
  app.get('/api/me', requireAuth, (req: AuthRequest, res) => {
    res.json({ user: req.dbUser });
  });

  app.get('/api/workspace', requireAuth, async (req: AuthRequest, res) => {
    try {
      const data = await getWorkspaceData(req.dbUser!.id);
      res.json(data);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Error interno del servidor.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/seed', requireAuth, async (req: AuthRequest, res) => {
    try {
      const data = await seedSampleWorkspace(req.dbUser!.id);
      res.status(201).json(data);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Error al cargar datos de ejemplo.';
      res.status(500).json({ error: message });
    }
  });

  // Companies routes
  app.get('/api/companies', requireAuth, async (req: AuthRequest, res) => {
    try {
      const rows = await listCompanies(req.dbUser!.id);
      res.json(rows);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Error interno del servidor.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/companies/import', requireAuth, async (req: AuthRequest, res) => {
    const parsed = companyBulkImportSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: formatZodError(parsed.error) });
    }
    try {
      const result = await bulkImportCompanies(
        req.dbUser!.id,
        parsed.data.companies,
        {
          skipDuplicatesByName: parsed.data.skipDuplicatesByName,
        }
      );
      res.status(201).json(result);
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : 'No se pudo completar la importación de empresas.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/companies', requireAuth, async (req: AuthRequest, res) => {
    const parsed = companyCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: formatZodError(parsed.error) });
    }
    try {
      const created = await createCompany(req.dbUser!.id, parsed.data);
      res.status(201).json(created);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'No se pudo crear la empresa.';
      res.status(500).json({ error: message });
    }
  });

  app.patch('/api/companies/:id', requireAuth, async (req: AuthRequest, res) => {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Identificador inválido.' });
    const parsed = companyUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: formatZodError(parsed.error) });
    }
    try {
      const updated = await updateCompany(req.dbUser!.id, id, parsed.data);
      if (!updated) return res.status(404).json({ error: 'Empresa no encontrada.' });
      res.json(updated);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'No se pudo actualizar la empresa.';
      res.status(500).json({ error: message });
    }
  });

  app.delete('/api/companies/:id', requireAuth, async (req: AuthRequest, res) => {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Identificador inválido.' });
    try {
      const deleted = await deleteCompany(req.dbUser!.id, id);
      if (!deleted) return res.status(404).json({ error: 'Empresa no encontrada.' });
      res.json({ deletedId: deleted.id });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'No se pudo eliminar la empresa.';
      res.status(500).json({ error: message });
    }
  });

  // Contacts routes
  app.get('/api/contacts', requireAuth, async (req: AuthRequest, res) => {
    try {
      const rows = await listContacts(req.dbUser!.id);
      res.json(rows);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Error interno del servidor.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/contacts/import', requireAuth, async (req: AuthRequest, res) => {
    const parsed = contactBulkImportSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: formatZodError(parsed.error) });
    }
    try {
      const result = await bulkImportContacts(
        req.dbUser!.id,
        parsed.data.contacts,
        {
          skipDuplicatesByEmail: parsed.data.skipDuplicatesByEmail,
          createMissingCompanies: parsed.data.createMissingCompanies,
        }
      );
      res.status(201).json(result);
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : 'No se pudo completar la importación de contactos.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/contacts', requireAuth, async (req: AuthRequest, res) => {
    const parsed = contactCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: formatZodError(parsed.error) });
    }
    try {
      const created = await createContact(req.dbUser!.id, parsed.data);
      res.status(201).json(created);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'No se pudo crear el contacto.';
      const status = message.includes('no existe') ? 400 : 500;
      res.status(status).json({ error: message });
    }
  });

  app.patch('/api/contacts/:id', requireAuth, async (req: AuthRequest, res) => {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Identificador inválido.' });
    const parsed = contactUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: formatZodError(parsed.error) });
    }
    try {
      const updated = await updateContact(req.dbUser!.id, id, parsed.data);
      if (!updated) return res.status(404).json({ error: 'Contacto no encontrado.' });
      res.json(updated);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'No se pudo actualizar el contacto.';
      const status = message.includes('no existe') ? 400 : 500;
      res.status(status).json({ error: message });
    }
  });

  app.delete('/api/contacts/:id', requireAuth, async (req: AuthRequest, res) => {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Identificador inválido.' });
    try {
      const deleted = await deleteContact(req.dbUser!.id, id);
      if (!deleted) return res.status(404).json({ error: 'Contacto no encontrado.' });
      res.json({ deletedId: deleted.id });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'No se pudo eliminar el contacto.';
      res.status(500).json({ error: message });
    }
  });

  // Deals routes
  app.get('/api/deals', requireAuth, async (req: AuthRequest, res) => {
    try {
      const rows = await listDeals(req.dbUser!.id);
      res.json(rows);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Error interno del servidor.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/deals', requireAuth, async (req: AuthRequest, res) => {
    const parsed = dealCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: formatZodError(parsed.error) });
    }
    try {
      const created = await createDeal(req.dbUser!.id, parsed.data);
      res.status(201).json(created);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'No se pudo crear la oportunidad.';
      const status = message.includes('no existe') ? 400 : 500;
      res.status(status).json({ error: message });
    }
  });

  app.patch('/api/deals/:id', requireAuth, async (req: AuthRequest, res) => {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Identificador inválido.' });
    const parsed = dealUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: formatZodError(parsed.error) });
    }
    try {
      const updated = await updateDeal(req.dbUser!.id, id, parsed.data);
      if (!updated) return res.status(404).json({ error: 'Oportunidad no encontrada.' });
      res.json(updated);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'No se pudo actualizar la oportunidad.';
      const status = message.includes('no existe') ? 400 : 500;
      res.status(status).json({ error: message });
    }
  });

  app.delete('/api/deals/:id', requireAuth, async (req: AuthRequest, res) => {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Identificador inválido.' });
    try {
      const deleted = await deleteDeal(req.dbUser!.id, id);
      if (!deleted) return res.status(404).json({ error: 'Oportunidad no encontrada.' });
      res.json({ deletedId: deleted.id });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'No se pudo eliminar la oportunidad.';
      res.status(500).json({ error: message });
    }
  });

  // Activities routes
  app.get('/api/activities', requireAuth, async (req: AuthRequest, res) => {
    try {
      const rows = await listActivities(req.dbUser!.id);
      res.json(rows);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Error interno del servidor.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/activities', requireAuth, async (req: AuthRequest, res) => {
    const parsed = activityCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: formatZodError(parsed.error) });
    }
    try {
      const created = await createActivity(req.dbUser!.id, parsed.data);
      res.status(201).json(created);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'No se pudo registrar la actividad.';
      const status = message.includes('no existe') ? 400 : 500;
      res.status(status).json({ error: message });
    }
  });

  app.patch('/api/activities/:id', requireAuth, async (req: AuthRequest, res) => {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Identificador inválido.' });
    const parsed = activityUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: formatZodError(parsed.error) });
    }
    try {
      const updated = await updateActivity(req.dbUser!.id, id, parsed.data);
      if (!updated) return res.status(404).json({ error: 'Actividad no encontrada.' });
      res.json(updated);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'No se pudo actualizar la actividad.';
      const status = message.includes('no existe') ? 400 : 500;
      res.status(status).json({ error: message });
    }
  });

  app.delete('/api/activities/:id', requireAuth, async (req: AuthRequest, res) => {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Identificador inválido.' });
    try {
      const deleted = await deleteActivity(req.dbUser!.id, id);
      if (!deleted) return res.status(404).json({ error: 'Actividad no encontrada.' });
      res.json({ deletedId: deleted.id });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'No se pudo eliminar la actividad.';
      res.status(500).json({ error: message });
    }
  });

  // Email Campaigns & Bulk Promotion Settings routes
  app.get('/api/campaigns', requireAuth, async (req: AuthRequest, res) => {
    try {
      await processDueScheduledCampaignsForUser(req.dbUser!.id);
      const [settings, campaigns, templates] = await Promise.all([
        getOrCreateEmailSettings(
          req.dbUser!.id,
          req.dbUser!.email,
          req.dbUser!.displayName
        ),
        listEmailCampaigns(req.dbUser!.id),
        listEmailTemplates(req.dbUser!.id, { autoSeedIfEmpty: true }),
      ]);
      res.json({
        smtpConfigured: isSmtpConfigured(),
        settings,
        campaigns,
        templates,
      });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'No se pudieron cargar las campañas.';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/campaigns/templates', requireAuth, async (req: AuthRequest, res) => {
    try {
      const templates = await listEmailTemplates(req.dbUser!.id, {
        autoSeedIfEmpty: false,
      });
      res.json(templates);
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : 'No se pudieron cargar las plantillas.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/campaigns/templates/seed', requireAuth, async (req: AuthRequest, res) => {
    try {
      const templates = await seedDefaultEmailTemplates(req.dbUser!.id);
      res.status(201).json(templates);
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : 'No se pudieron cargar las plantillas de ejemplo.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/campaigns/templates', requireAuth, async (req: AuthRequest, res) => {
    const parsed = emailTemplateCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: formatZodError(parsed.error) });
    }
    try {
      const created = await createEmailTemplate(req.dbUser!.id, parsed.data);
      res.status(201).json(created);
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : 'No se pudo crear la plantilla.';
      res.status(500).json({ error: message });
    }
  });

  app.patch('/api/campaigns/templates/:id', requireAuth, async (req: AuthRequest, res) => {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Identificador inválido.' });
    const parsed = emailTemplateUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: formatZodError(parsed.error) });
    }
    try {
      const updated = await updateEmailTemplate(req.dbUser!.id, id, parsed.data);
      if (!updated) {
        return res.status(404).json({ error: 'Plantilla no encontrada.' });
      }
      res.json(updated);
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : 'No se pudo actualizar la plantilla.';
      res.status(500).json({ error: message });
    }
  });

  app.delete('/api/campaigns/templates/:id', requireAuth, async (req: AuthRequest, res) => {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Identificador inválido.' });
    try {
      const deleted = await deleteEmailTemplate(req.dbUser!.id, id);
      if (!deleted) {
        return res.status(404).json({ error: 'Plantilla no encontrada.' });
      }
      res.json({ deletedId: deleted.id });
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : 'No se pudo eliminar la plantilla.';
      res.status(500).json({ error: message });
    }
  });

  app.put('/api/campaigns/settings', requireAuth, async (req: AuthRequest, res) => {
    const parsed = emailSettingsSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: formatZodError(parsed.error) });
    }
    try {
      const saved = await updateEmailSettings(req.dbUser!.id, parsed.data);
      res.json(saved);
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'No se pudo guardar la configuración.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/campaigns', requireAuth, async (req: AuthRequest, res) => {
    const parsed = campaignBaseSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: formatZodError(parsed.error) });
    }

    const { sendNow, ...campaignFields } = parsed.data;
    const scheduledDate =
      campaignFields.scheduledAt instanceof Date ? campaignFields.scheduledAt : null;

    if (campaignFields.status === 'programada' && !scheduledDate) {
      return res
        .status(400)
        .json({ error: 'Selecciona una fecha y hora para programar el envío.' });
    }
    if (
      campaignFields.status === 'programada' &&
      scheduledDate &&
      scheduledDate.getTime() < Date.now() - 60_000
    ) {
      return res
        .status(400)
        .json({ error: 'La fecha programada debe ser posterior al momento actual.' });
    }

    try {
      const created = await createEmailCampaign(req.dbUser!.id, {
        ...campaignFields,
        status: sendNow ? 'borrador' : campaignFields.status,
        scheduledAt: sendNow ? null : scheduledDate,
      });

      if (sendNow) {
        const sent = await dispatchCampaign(req.dbUser!.id, created.id);
        return res.status(201).json(sent ?? created);
      }

      res.status(201).json(created);
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'No se pudo crear la campaña.';
      const status = message.includes('No hay destinatarios') ? 400 : 500;
      res.status(status).json({ error: message });
    }
  });

  app.patch('/api/campaigns/:id', requireAuth, async (req: AuthRequest, res) => {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Identificador inválido.' });

    const parsed = campaignUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: formatZodError(parsed.error) });
    }

    const { sendNow, ...fields } = parsed.data;
    const scheduledDate =
      fields.scheduledAt instanceof Date
        ? fields.scheduledAt
        : fields.scheduledAt === null
          ? null
          : undefined;

    if (fields.status === 'programada' && !scheduledDate) {
      return res
        .status(400)
        .json({ error: 'Selecciona una fecha y hora para programar el envío.' });
    }

    try {
      const updated = await updateEmailCampaign(req.dbUser!.id, id, {
        ...fields,
        scheduledAt: sendNow ? null : scheduledDate,
        ...(sendNow ? { status: 'borrador' } : {}),
      });
      if (!updated) return res.status(404).json({ error: 'Campaña no encontrada.' });

      if (sendNow) {
        const sent = await dispatchCampaign(req.dbUser!.id, updated.id);
        return res.json(sent ?? updated);
      }

      res.json(updated);
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'No se pudo actualizar la campaña.';
      const status =
        message.includes('ya fue enviada') || message.includes('No hay destinatarios')
          ? 400
          : 500;
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/campaigns/:id/send', requireAuth, async (req: AuthRequest, res) => {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Identificador inválido.' });
    try {
      const updated = await dispatchCampaign(req.dbUser!.id, id);
      if (!updated) return res.status(404).json({ error: 'Campaña no encontrada.' });
      res.json(updated);
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'No se pudo enviar la campaña.';
      const status = message.includes('No hay destinatarios') ? 400 : 500;
      res.status(status).json({ error: message });
    }
  });

  app.get('/api/campaigns/:id/recipients', requireAuth, async (req: AuthRequest, res) => {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Identificador inválido.' });
    try {
      const recipients = await getCampaignRecipients(req.dbUser!.id, id);
      res.json(recipients);
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'No se pudo obtener el detalle de envíos.';
      res.status(500).json({ error: message });
    }
  });

  app.delete('/api/campaigns/:id', requireAuth, async (req: AuthRequest, res) => {
    const id = parseId(req.params.id);
    if (!id) return res.status(400).json({ error: 'Identificador inválido.' });
    try {
      const deleted = await deleteEmailCampaign(req.dbUser!.id, id);
      if (!deleted) return res.status(404).json({ error: 'Campaña no encontrada.' });
      res.json({ deletedId: deleted.id });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'No se pudo eliminar la campaña.';
      res.status(500).json({ error: message });
    }
  });

  // Catch unmatched /api routes with JSON 404
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Endpoint no encontrado.' });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`V-rtice CRM server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
