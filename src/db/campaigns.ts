import nodemailer from 'nodemailer';
import { and, desc, eq, lte } from 'drizzle-orm';
import { db } from './index.ts';
import {
  campaignRecipients,
  companies,
  contacts,
  emailCampaigns,
  emailSettings,
  emailTemplates,
} from './schema.ts';
import {
  DEFAULT_COMMERCIAL_TEMPLATES,
  renderDynamicTemplate,
  type ContactTemplateContext,
} from '../lib/templateEngine.ts';

const scheduledTimers = new Map<number, ReturnType<typeof setTimeout>>();
const inFlightCampaigns = new Set<number>();

export function isSmtpConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST?.trim() &&
      process.env.SMTP_USER?.trim() &&
      process.env.SMTP_PASS?.trim()
  );
}

function stripHeaderNewlines(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}


function buildEmailHtml(params: {
  templateStyle: string;
  senderName: string;
  previewText: string | null;
  headline: string;
  body: string;
  ctaLabel: string | null;
  ctaUrl: string | null;
  companySignature: string | null;
  footerAddress: string | null;
  unsubscribeText: string;
}): string {
  const accent =
    params.templateStyle === 'promocion'
      ? '#15803D'
      : params.templateStyle === 'corporativo'
        ? '#0F172A'
        : '#1D4ED8';

  const paragraphs = params.body
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map(
      (p) =>
        `<p style="margin:0 0 14px 0;font-size:15px;line-height:1.65;color:#334155;">${escapeHtml(
          p
        ).replace(/\n/g, '<br/>')}</p>`
    )
    .join('');

  const ctaBlock =
    params.ctaLabel && params.ctaUrl
      ? `<div style="margin:26px 0 8px 0;">
           <a href="${escapeHtml(params.ctaUrl)}" style="display:inline-block;padding:12px 22px;background-color:${accent};color:#ffffff;text-decoration:none;border-radius:6px;font-size:14px;font-weight:600;">
             ${escapeHtml(params.ctaLabel)}
           </a>
         </div>`
      : '';

  const previewHtml = params.previewText
    ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(
        params.previewText
      )}</div>`
    : '';

  return `<!doctype html>
<html lang="es">
  <body style="margin:0;padding:0;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
    ${previewHtml}
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8fafc;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background-color:#ffffff;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;">
            <tr>
              <td style="padding:20px 32px;border-bottom:1px solid #e2e8f0;background-color:#ffffff;">
                <span style="font-size:15px;font-weight:700;color:#0f172a;letter-spacing:-0.01em;">
                  ${escapeHtml(params.senderName)}
                </span>
              </td>
            </tr>
            <tr>
              <td style="padding:32px;">
                <h1 style="margin:0 0 18px 0;font-size:22px;line-height:1.3;font-weight:600;color:#0f172a;">
                  ${escapeHtml(params.headline)}
                </h1>
                ${paragraphs}
                ${ctaBlock}
                ${
                  params.companySignature
                    ? `<p style="margin:28px 0 0 0;padding-top:18px;border-top:1px solid #e2e8f0;font-size:13px;line-height:1.5;color:#475569;white-space:pre-line;">${escapeHtml(
                        params.companySignature
                      )}</p>`
                    : ''
                }
              </td>
            </tr>
            <tr>
              <td style="padding:18px 32px;background-color:#f8fafc;border-top:1px solid #e2e8f0;font-size:12px;line-height:1.5;color:#64748b;">
                ${
                  params.footerAddress
                    ? `<p style="margin:0 0 6px 0;">${escapeHtml(params.footerAddress)}</p>`
                    : ''
                }
                <p style="margin:0;">${escapeHtml(params.unsubscribeText)}</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export async function getOrCreateEmailSettings(
  userId: number,
  fallbackEmail?: string | null,
  fallbackName?: string | null
) {
  try {
    const existing = await db
      .select()
      .from(emailSettings)
      .where(eq(emailSettings.userId, userId))
      .limit(1);

    if (existing.length > 0) {
      return existing[0];
    }

    const [created] = await db
      .insert(emailSettings)
      .values({
        userId,
        senderName: fallbackName || 'Equipo Comercial',
        replyTo: fallbackEmail || null,
        companySignature: fallbackName
          ? `${fallbackName}\nDirección Comercial`
          : 'Equipo Comercial',
        footerAddress: null,
        unsubscribeText:
          'Si no deseas recibir más promociones comerciales, responde a este mensaje indicando tu baja.',
        defaultTemplate: 'editorial',
        batchSize: 25,
      })
      .onConflictDoNothing({ target: emailSettings.userId })
      .returning();

    if (created) return created;

    const retry = await db
      .select()
      .from(emailSettings)
      .where(eq(emailSettings.userId, userId))
      .limit(1);
    return retry[0];
  } catch (error) {
    console.error('Database error in getOrCreateEmailSettings:', error);
    throw new Error('No se pudo cargar la configuración de correo.', {
      cause: error,
    });
  }
}

export async function updateEmailSettings(
  userId: number,
  data: {
    senderName: string;
    replyTo?: string | null;
    companySignature?: string | null;
    footerAddress?: string | null;
    unsubscribeText: string;
    defaultTemplate: string;
    batchSize: number;
  }
) {
  try {
    const [saved] = await db
      .insert(emailSettings)
      .values({
        userId,
        senderName: stripHeaderNewlines(data.senderName),
        replyTo: data.replyTo ? stripHeaderNewlines(data.replyTo) : null,
        companySignature: data.companySignature || null,
        footerAddress: data.footerAddress || null,
        unsubscribeText: data.unsubscribeText,
        defaultTemplate: data.defaultTemplate,
        batchSize: data.batchSize,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: emailSettings.userId,
        set: {
          senderName: stripHeaderNewlines(data.senderName),
          replyTo: data.replyTo ? stripHeaderNewlines(data.replyTo) : null,
          companySignature: data.companySignature || null,
          footerAddress: data.footerAddress || null,
          unsubscribeText: data.unsubscribeText,
          defaultTemplate: data.defaultTemplate,
          batchSize: data.batchSize,
          updatedAt: new Date(),
        },
      })
      .returning();
    return saved;
  } catch (error) {
    console.error('Database error in updateEmailSettings:', error);
    throw new Error('No se pudo guardar la configuración de correo.', {
      cause: error,
    });
  }
}

export async function listEmailCampaigns(userId: number) {
  try {
    return await db
      .select()
      .from(emailCampaigns)
      .where(eq(emailCampaigns.userId, userId))
      .orderBy(desc(emailCampaigns.createdAt), desc(emailCampaigns.id));
  } catch (error) {
    console.error('Database error in listEmailCampaigns:', error);
    throw new Error('No se pudieron obtener las campañas de correo.', {
      cause: error,
    });
  }
}

export async function getCampaignRecipients(userId: number, campaignId: number) {
  try {
    return await db
      .select()
      .from(campaignRecipients)
      .where(
        and(
          eq(campaignRecipients.userId, userId),
          eq(campaignRecipients.campaignId, campaignId)
        )
      )
      .orderBy(desc(campaignRecipients.sentAt), desc(campaignRecipients.id));
  } catch (error) {
    console.error('Database error in getCampaignRecipients:', error);
    throw new Error('No se pudo obtener el detalle de destinatarios.', {
      cause: error,
    });
  }
}

export async function resolveAudienceRecipients(
  userId: number,
  audienceFilter: string,
  industryFilter: string
) {
  const [userContacts, userCompanies] = await Promise.all([
    db.select().from(contacts).where(eq(contacts.userId, userId)),
    db.select().from(companies).where(eq(companies.userId, userId)),
  ]);

  const companyMap = new Map(userCompanies.map((c) => [c.id, c]));

  const statusByAudience: Record<string, string | null> = {
    todos: null,
    clientes: 'cliente',
    calificados: 'calificado',
    contactados: 'contactado',
    nuevos: 'nuevo',
  };

  const requiredStatus = statusByAudience[audienceFilter] ?? null;

  return userContacts
    .filter((contact) => {
      const email = contact.email?.trim();
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return false;
      if (contact.status === 'inactivo') return false;
      if (requiredStatus && contact.status !== requiredStatus) return false;
      if (industryFilter && industryFilter !== 'todas') {
        const company = contact.companyId ? companyMap.get(contact.companyId) : null;
        if (!company || company.industry !== industryFilter) return false;
      }
      return true;
    })
    .map((contact) => {
      const company = contact.companyId ? companyMap.get(contact.companyId) : null;
      const fullName = `${contact.firstName} ${contact.lastName}`.trim();
      const email = contact.email!.trim();
      const templateContext: ContactTemplateContext = {
        firstName: contact.firstName,
        lastName: contact.lastName,
        fullName,
        email,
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
      return {
        contactId: contact.id,
        firstName: contact.firstName,
        lastName: contact.lastName,
        fullName,
        email,
        jobTitle: contact.jobTitle || '',
        companyName: company?.name || null,
        templateContext,
      };
    });
}

export function cancelCampaignTimer(campaignId: number) {
  const existing = scheduledTimers.get(campaignId);
  if (existing) {
    clearTimeout(existing);
    scheduledTimers.delete(campaignId);
  }
}

export function scheduleCampaignTimer(
  campaignId: number,
  userId: number,
  scheduledAt: Date
) {
  cancelCampaignTimer(campaignId);
  const delayMs = scheduledAt.getTime() - Date.now();
  const MAX_TIMEOUT_MS = 24 * 60 * 60 * 1000; // Re-arm safely every 24h for distant dates

  if (delayMs <= 0) {
    void dispatchCampaign(userId, campaignId).catch((err) => {
      console.error(`Scheduled campaign ${campaignId} dispatch error:`, err);
    });
    return;
  }

  const nextDelay = Math.min(delayMs, MAX_TIMEOUT_MS);
  const timer = setTimeout(() => {
    scheduledTimers.delete(campaignId);
    if (scheduledAt.getTime() - Date.now() > 1000) {
      scheduleCampaignTimer(campaignId, userId, scheduledAt);
      return;
    }
    void dispatchCampaign(userId, campaignId).catch((err) => {
      console.error(`Scheduled campaign ${campaignId} dispatch error:`, err);
    });
  }, nextDelay);

  timer.unref?.();
  scheduledTimers.set(campaignId, timer);
}

export async function createEmailCampaign(
  userId: number,
  data: {
    name: string;
    subject: string;
    previewText?: string | null;
    headline: string;
    body: string;
    ctaLabel?: string | null;
    ctaUrl?: string | null;
    templateStyle: string;
    audienceFilter: string;
    industryFilter: string;
    status: string;
    scheduledAt?: Date | null;
  }
) {
  try {
    const matched = await resolveAudienceRecipients(
      userId,
      data.audienceFilter,
      data.industryFilter
    );

    const [created] = await db
      .insert(emailCampaigns)
      .values({
        userId,
        name: data.name,
        subject: stripHeaderNewlines(data.subject),
        previewText: data.previewText || null,
        headline: data.headline,
        body: data.body,
        ctaLabel: data.ctaLabel || null,
        ctaUrl: data.ctaUrl || null,
        templateStyle: data.templateStyle,
        audienceFilter: data.audienceFilter,
        industryFilter: data.industryFilter,
        status: data.status,
        scheduledAt: data.scheduledAt ?? null,
        totalRecipients: matched.length,
      })
      .returning();

    if (created.status === 'programada' && created.scheduledAt) {
      scheduleCampaignTimer(created.id, userId, new Date(created.scheduledAt));
    }

    return created;
  } catch (error) {
    console.error('Database error in createEmailCampaign:', error);
    throw new Error('No se pudo crear la campaña de correo.', { cause: error });
  }
}

export async function updateEmailCampaign(
  userId: number,
  campaignId: number,
  data: Partial<{
    name: string;
    subject: string;
    previewText: string | null;
    headline: string;
    body: string;
    ctaLabel: string | null;
    ctaUrl: string | null;
    templateStyle: string;
    audienceFilter: string;
    industryFilter: string;
    status: string;
    scheduledAt: Date | null;
  }>
) {
  try {
    const existingRows = await db
      .select()
      .from(emailCampaigns)
      .where(
        and(eq(emailCampaigns.id, campaignId), eq(emailCampaigns.userId, userId))
      )
      .limit(1);

    if (!existingRows.length) return null;
    const existing = existingRows[0];

    if (existing.status === 'enviando' || existing.status === 'enviada') {
      throw new Error('No se puede editar una campaña que ya fue enviada.');
    }

    const nextAudience = data.audienceFilter ?? existing.audienceFilter;
    const nextIndustry = data.industryFilter ?? existing.industryFilter;
    const matched = await resolveAudienceRecipients(
      userId,
      nextAudience,
      nextIndustry
    );

    const patch: Record<string, unknown> = {
      ...data,
      totalRecipients: matched.length,
      updatedAt: new Date(),
    };
    if (data.subject !== undefined) {
      patch.subject = stripHeaderNewlines(data.subject);
    }

    const [updated] = await db
      .update(emailCampaigns)
      .set(patch)
      .where(
        and(eq(emailCampaigns.id, campaignId), eq(emailCampaigns.userId, userId))
      )
      .returning();

    if (!updated) return null;

    if (updated.status === 'programada' && updated.scheduledAt) {
      scheduleCampaignTimer(updated.id, userId, new Date(updated.scheduledAt));
    } else {
      cancelCampaignTimer(updated.id);
    }

    return updated;
  } catch (error) {
    if (error instanceof Error && error.message.includes('ya fue enviada')) {
      throw error;
    }
    console.error('Database error in updateEmailCampaign:', error);
    throw new Error('No se pudo actualizar la campaña.', { cause: error });
  }
}

export async function deleteEmailCampaign(userId: number, campaignId: number) {
  try {
    cancelCampaignTimer(campaignId);
    const [deleted] = await db
      .delete(emailCampaigns)
      .where(
        and(eq(emailCampaigns.id, campaignId), eq(emailCampaigns.userId, userId))
      )
      .returning({ id: emailCampaigns.id });
    return deleted ?? null;
  } catch (error) {
    console.error('Database error in deleteEmailCampaign:', error);
    throw new Error('No se pudo eliminar la campaña.', { cause: error });
  }
}

export async function dispatchCampaign(userId: number, campaignId: number) {
  if (inFlightCampaigns.has(campaignId)) {
    const current = await db
      .select()
      .from(emailCampaigns)
      .where(
        and(eq(emailCampaigns.id, campaignId), eq(emailCampaigns.userId, userId))
      )
      .limit(1);
    return current[0] ?? null;
  }

  inFlightCampaigns.add(campaignId);
  cancelCampaignTimer(campaignId);

  try {
    const [campaign] = await db
      .select()
      .from(emailCampaigns)
      .where(
        and(eq(emailCampaigns.id, campaignId), eq(emailCampaigns.userId, userId))
      )
      .limit(1);

    if (!campaign) return null;
    if (campaign.status === 'enviada' || campaign.status === 'cancelada') {
      return campaign;
    }

    const [settings, recipients] = await Promise.all([
      getOrCreateEmailSettings(userId),
      resolveAudienceRecipients(
        userId,
        campaign.audienceFilter,
        campaign.industryFilter
      ),
    ]);

    if (recipients.length === 0) {
      throw new Error(
        'No hay destinatarios con correo electrónico válido para el segmento seleccionado.'
      );
    }

    await db
      .update(emailCampaigns)
      .set({
        status: 'enviando',
        totalRecipients: recipients.length,
        updatedAt: new Date(),
      })
      .where(
        and(eq(emailCampaigns.id, campaignId), eq(emailCampaigns.userId, userId))
      );

    // Clear previous draft/failed attempts if re-sending
    await db
      .delete(campaignRecipients)
      .where(
        and(
          eq(campaignRecipients.campaignId, campaignId),
          eq(campaignRecipients.userId, userId)
        )
      );

    const smtpEnabled = isSmtpConfigured();
    const deliveryMode = smtpEnabled ? 'smtp' : 'simulado';

    const transporter = smtpEnabled
      ? nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: Number(process.env.SMTP_PORT) || 587,
          secure: process.env.SMTP_SECURE === 'true',
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
          },
        })
      : null;

    const fromAddress =
      process.env.SMTP_FROM?.trim() ||
      process.env.SMTP_USER?.trim() ||
      settings.replyTo ||
      'no-reply@vertice-crm.local';

    let sentCount = 0;
    let failedCount = 0;
    const batchSize = Math.max(1, Math.min(100, settings.batchSize || 25));

    for (let i = 0; i < recipients.length; i += batchSize) {
      const chunk = recipients.slice(i, i + batchSize);
      const recipientLogs: Array<{
        userId: number;
        campaignId: number;
        contactId: number;
        recipientEmail: string;
        recipientName: string;
        companyName: string | null;
        status: string;
        errorMessage: string | null;
        sentAt: Date | null;
      }> = [];

      for (const recipient of chunk) {
        const personalizedSubject = stripHeaderNewlines(
          renderDynamicTemplate(campaign.subject, recipient.templateContext)
        );
        const personalizedPreviewText = campaign.previewText
          ? renderDynamicTemplate(campaign.previewText, recipient.templateContext)
          : null;
        const personalizedHeadline = renderDynamicTemplate(
          campaign.headline,
          recipient.templateContext
        );
        const personalizedBody = renderDynamicTemplate(
          campaign.body,
          recipient.templateContext
        );
        const personalizedCtaLabel = campaign.ctaLabel
          ? renderDynamicTemplate(campaign.ctaLabel, recipient.templateContext)
          : null;

        if (transporter) {
          try {
            const html = buildEmailHtml({
              templateStyle: campaign.templateStyle,
              senderName: settings.senderName,
              previewText: personalizedPreviewText,
              headline: personalizedHeadline,
              body: personalizedBody,
              ctaLabel: personalizedCtaLabel,
              ctaUrl: campaign.ctaUrl,
              companySignature: settings.companySignature,
              footerAddress: settings.footerAddress,
              unsubscribeText: settings.unsubscribeText,
            });

            await transporter.sendMail({
              from: `"${stripHeaderNewlines(settings.senderName)}" <${stripHeaderNewlines(fromAddress)}>`,
              to: recipient.email,
              replyTo: settings.replyTo || undefined,
              subject: personalizedSubject,
              text: `${personalizedHeadline}\n\n${personalizedBody}${
                campaign.ctaUrl
                  ? `\n\n${personalizedCtaLabel || 'Ver promoción'}: ${campaign.ctaUrl}`
                  : ''
              }\n\n${settings.companySignature || ''}\n\n${settings.unsubscribeText}`,
              html,
            });

            sentCount += 1;
            recipientLogs.push({
              userId,
              campaignId,
              contactId: recipient.contactId,
              recipientEmail: recipient.email,
              recipientName: recipient.fullName,
              companyName: recipient.companyName,
              status: 'enviado',
              errorMessage: null,
              sentAt: new Date(),
            });
          } catch (mailError: unknown) {
            failedCount += 1;
            console.error(
              `SMTP send failed for contact ${recipient.contactId}:`,
              mailError
            );
            recipientLogs.push({
              userId,
              campaignId,
              contactId: recipient.contactId,
              recipientEmail: recipient.email,
              recipientName: recipient.fullName,
              companyName: recipient.companyName,
              status: 'error',
              errorMessage: 'Error de entrega en el servidor SMTP.',
              sentAt: null,
            });
          }
        } else {
          // Recorded dry-run when SMTP environment variables are not configured yet
          sentCount += 1;
          recipientLogs.push({
            userId,
            campaignId,
            contactId: recipient.contactId,
            recipientEmail: recipient.email,
            recipientName: recipient.fullName,
            companyName: recipient.companyName,
            status: 'simulado',
            errorMessage: null,
            sentAt: new Date(),
          });
        }
      }

      if (recipientLogs.length > 0) {
        await db.insert(campaignRecipients).values(recipientLogs);
      }

      const deliveredContactIds = recipientLogs
        .filter((r) => r.status === 'enviado' || r.status === 'simulado')
        .map((r) => r.contactId);

      for (const contactId of deliveredContactIds) {
        await db
          .update(contacts)
          .set({ lastContactedAt: new Date(), updatedAt: new Date() })
          .where(and(eq(contacts.id, contactId), eq(contacts.userId, userId)));
      }
    }

    const finalStatus =
      failedCount === 0
        ? 'enviada'
        : sentCount > 0
          ? 'parcial'
          : 'fallida';

    const [updatedCampaign] = await db
      .update(emailCampaigns)
      .set({
        status: finalStatus,
        sentAt: new Date(),
        totalRecipients: recipients.length,
        sentCount,
        failedCount,
        deliveryMode,
        updatedAt: new Date(),
      })
      .where(
        and(eq(emailCampaigns.id, campaignId), eq(emailCampaigns.userId, userId))
      )
      .returning();

    return updatedCampaign;
  } catch (error) {
    if (error instanceof Error && error.message.includes('No hay destinatarios')) {
      throw error;
    }
    console.error('Database/dispatch error in dispatchCampaign:', error);
    await db
      .update(emailCampaigns)
      .set({ status: 'fallida', updatedAt: new Date() })
      .where(
        and(eq(emailCampaigns.id, campaignId), eq(emailCampaigns.userId, userId))
      )
      .catch(() => {});
    throw new Error('No se pudo completar el envío de la campaña.', {
      cause: error,
    });
  } finally {
    inFlightCampaigns.delete(campaignId);
  }
}

export async function processDueScheduledCampaignsForUser(userId: number) {
  try {
    const now = new Date();
    const due = await db
      .select()
      .from(emailCampaigns)
      .where(
        and(
          eq(emailCampaigns.userId, userId),
          eq(emailCampaigns.status, 'programada'),
          lte(emailCampaigns.scheduledAt, now)
        )
      );

    for (const campaign of due) {
      try {
        await dispatchCampaign(userId, campaign.id);
      } catch (err) {
        console.error(
          `Error processing due scheduled campaign ${campaign.id}:`,
          err
        );
      }
    }

    // Re-arm future scheduled timers for this user (covers server restarts)
    const futureScheduled = await db
      .select()
      .from(emailCampaigns)
      .where(
        and(
          eq(emailCampaigns.userId, userId),
          eq(emailCampaigns.status, 'programada')
        )
      );

    for (const campaign of futureScheduled) {
      if (
        campaign.scheduledAt &&
        new Date(campaign.scheduledAt).getTime() > Date.now() &&
        !scheduledTimers.has(campaign.id)
      ) {
        scheduleCampaignTimer(campaign.id, userId, new Date(campaign.scheduledAt));
      }
    }
  } catch (error) {
    console.error('Error checking scheduled campaigns:', error);
  }
}

// ============================================================================
// Dynamic Email Templates CRUD & Commercial Starter Seeding
// ============================================================================

export async function listEmailTemplates(
  userId: number,
  options?: { autoSeedIfEmpty?: boolean }
) {
  try {
    const existing = await db
      .select()
      .from(emailTemplates)
      .where(eq(emailTemplates.userId, userId))
      .orderBy(desc(emailTemplates.updatedAt), desc(emailTemplates.id));

    if (existing.length === 0 && options?.autoSeedIfEmpty) {
      return await seedDefaultEmailTemplates(userId);
    }

    return existing;
  } catch (error) {
    console.error('Database error in listEmailTemplates:', error);
    throw new Error('No se pudieron cargar las plantillas de correo.', {
      cause: error,
    });
  }
}

export async function seedDefaultEmailTemplates(userId: number) {
  try {
    const existing = await db
      .select({ name: emailTemplates.name })
      .from(emailTemplates)
      .where(eq(emailTemplates.userId, userId));

    const existingNames = new Set(existing.map((row) => row.name.trim().toLowerCase()));
    const toInsert = DEFAULT_COMMERCIAL_TEMPLATES.filter(
      (tpl) => !existingNames.has(tpl.name.trim().toLowerCase())
    );

    if (toInsert.length > 0) {
      await db.insert(emailTemplates).values(
        toInsert.map((tpl) => ({
          userId,
          name: tpl.name,
          category: tpl.category,
          description: tpl.description,
          subject: stripHeaderNewlines(tpl.subject),
          previewText: tpl.previewText,
          headline: tpl.headline,
          body: tpl.body,
          ctaLabel: tpl.ctaLabel,
          ctaUrl: tpl.ctaUrl,
          templateStyle: tpl.templateStyle,
          isSystemPreset: true,
        }))
      );
    }

    return await db
      .select()
      .from(emailTemplates)
      .where(eq(emailTemplates.userId, userId))
      .orderBy(desc(emailTemplates.updatedAt), desc(emailTemplates.id));
  } catch (error) {
    console.error('Database error in seedDefaultEmailTemplates:', error);
    throw new Error('No se pudieron cargar las plantillas comerciales de ejemplo.', {
      cause: error,
    });
  }
}

export async function createEmailTemplate(
  userId: number,
  data: {
    name: string;
    category: string;
    description?: string | null;
    subject: string;
    previewText?: string | null;
    headline: string;
    body: string;
    ctaLabel?: string | null;
    ctaUrl?: string | null;
    templateStyle: string;
  }
) {
  try {
    const [created] = await db
      .insert(emailTemplates)
      .values({
        userId,
        name: data.name,
        category: data.category,
        description: data.description || null,
        subject: stripHeaderNewlines(data.subject),
        previewText: data.previewText || null,
        headline: data.headline,
        body: data.body,
        ctaLabel: data.ctaLabel || null,
        ctaUrl: data.ctaUrl || null,
        templateStyle: data.templateStyle,
        isSystemPreset: false,
      })
      .returning();

    return created;
  } catch (error) {
    console.error('Database error in createEmailTemplate:', error);
    throw new Error('No se pudo crear la plantilla de correo.', { cause: error });
  }
}

export async function updateEmailTemplate(
  userId: number,
  templateId: number,
  data: Partial<{
    name: string;
    category: string;
    description: string | null;
    subject: string;
    previewText: string | null;
    headline: string;
    body: string;
    ctaLabel: string | null;
    ctaUrl: string | null;
    templateStyle: string;
  }>
) {
  try {
    const patch: Record<string, unknown> = {
      ...data,
      updatedAt: new Date(),
    };
    if (data.subject !== undefined) {
      patch.subject = stripHeaderNewlines(data.subject);
    }

    const [updated] = await db
      .update(emailTemplates)
      .set(patch)
      .where(
        and(eq(emailTemplates.id, templateId), eq(emailTemplates.userId, userId))
      )
      .returning();

    return updated ?? null;
  } catch (error) {
    console.error('Database error in updateEmailTemplate:', error);
    throw new Error('No se pudo actualizar la plantilla de correo.', {
      cause: error,
    });
  }
}

export async function deleteEmailTemplate(userId: number, templateId: number) {
  try {
    const [deleted] = await db
      .delete(emailTemplates)
      .where(
        and(eq(emailTemplates.id, templateId), eq(emailTemplates.userId, userId))
      )
      .returning({ id: emailTemplates.id });

    return deleted ?? null;
  } catch (error) {
    console.error('Database error in deleteEmailTemplate:', error);
    throw new Error('No se pudo eliminar la plantilla de correo.', {
      cause: error,
    });
  }
}
