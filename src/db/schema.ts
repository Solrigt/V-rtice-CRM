import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  photoUrl: text('photo_url'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const companies = pgTable('companies', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull(),
  industry: text('industry').notNull().default('Tecnología'),
  website: text('website'),
  phone: text('phone'),
  city: text('city'),
  country: text('country').default('España'),
  employees: integer('employees'),
  annualRevenue: integer('annual_revenue'),
  status: text('status').notNull().default('prospecto'),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const contacts = pgTable('contacts', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  companyId: integer('company_id').references(() => companies.id, {
    onDelete: 'set null',
  }),
  firstName: text('first_name').notNull(),
  lastName: text('last_name').notNull(),
  email: text('email'),
  phone: text('phone'),
  jobTitle: text('job_title'),
  status: text('status').notNull().default('nuevo'),
  source: text('source').notNull().default('web'),
  notes: text('notes'),
  lastContactedAt: timestamp('last_contacted_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const deals = pgTable('deals', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  companyId: integer('company_id').references(() => companies.id, {
    onDelete: 'set null',
  }),
  contactId: integer('contact_id').references(() => contacts.id, {
    onDelete: 'set null',
  }),
  title: text('title').notNull(),
  value: integer('value').notNull().default(0),
  currency: text('currency').notNull().default('EUR'),
  stage: text('stage').notNull().default('prospeccion'),
  probability: integer('probability').notNull().default(20),
  expectedCloseDate: text('expected_close_date'),
  priority: text('priority').notNull().default('media'),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const activities = pgTable('activities', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  companyId: integer('company_id').references(() => companies.id, {
    onDelete: 'set null',
  }),
  contactId: integer('contact_id').references(() => contacts.id, {
    onDelete: 'set null',
  }),
  dealId: integer('deal_id').references(() => deals.id, {
    onDelete: 'set null',
  }),
  type: text('type').notNull().default('tarea'),
  subject: text('subject').notNull(),
  description: text('description'),
  dueDate: text('due_date'),
  dueTime: text('due_time'),
  completed: boolean('completed').notNull().default(false),
  completedAt: timestamp('completed_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const emailSettings = pgTable('email_settings', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  senderName: text('sender_name').notNull().default('Equipo Comercial'),
  replyTo: text('reply_to'),
  companySignature: text('company_signature'),
  footerAddress: text('footer_address'),
  unsubscribeText: text('unsubscribe_text')
    .notNull()
    .default(
      'Si no deseas recibir más comunicaciones promocionales, responde a este correo solicitando tu baja.'
    ),
  defaultTemplate: text('default_template').notNull().default('editorial'),
  batchSize: integer('batch_size').notNull().default(25),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const emailCampaigns = pgTable('email_campaigns', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull(),
  subject: text('subject').notNull(),
  previewText: text('preview_text'),
  headline: text('headline').notNull(),
  body: text('body').notNull(),
  ctaLabel: text('cta_label'),
  ctaUrl: text('cta_url'),
  templateStyle: text('template_style').notNull().default('editorial'),
  audienceFilter: text('audience_filter').notNull().default('clientes'),
  industryFilter: text('industry_filter').notNull().default('todas'),
  status: text('status').notNull().default('borrador'),
  scheduledAt: timestamp('scheduled_at'),
  sentAt: timestamp('sent_at'),
  totalRecipients: integer('total_recipients').notNull().default(0),
  sentCount: integer('sent_count').notNull().default(0),
  failedCount: integer('failed_count').notNull().default(0),
  deliveryMode: text('delivery_mode'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const campaignRecipients = pgTable('campaign_recipients', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  campaignId: integer('campaign_id')
    .references(() => emailCampaigns.id, { onDelete: 'cascade' })
    .notNull(),
  contactId: integer('contact_id').references(() => contacts.id, {
    onDelete: 'set null',
  }),
  recipientEmail: text('recipient_email').notNull(),
  recipientName: text('recipient_name').notNull(),
  companyName: text('company_name'),
  status: text('status').notNull().default('pendiente'),
  errorMessage: text('error_message'),
  sentAt: timestamp('sent_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const emailTemplates = pgTable('email_templates', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull(),
  category: text('category').notNull().default('prospeccion'),
  description: text('description'),
  subject: text('subject').notNull(),
  previewText: text('preview_text'),
  headline: text('headline').notNull(),
  body: text('body').notNull(),
  ctaLabel: text('cta_label'),
  ctaUrl: text('cta_url'),
  templateStyle: text('template_style').notNull().default('editorial'),
  isSystemPreset: boolean('is_system_preset').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many, one }) => ({
  companies: many(companies),
  contacts: many(contacts),
  deals: many(deals),
  activities: many(activities),
  emailSettings: one(emailSettings, {
    fields: [users.id],
    references: [emailSettings.userId],
  }),
  emailCampaigns: many(emailCampaigns),
  emailTemplates: many(emailTemplates),
}));

export const companiesRelations = relations(companies, ({ one, many }) => ({
  owner: one(users, {
    fields: [companies.userId],
    references: [users.id],
  }),
  contacts: many(contacts),
  deals: many(deals),
  activities: many(activities),
}));

export const contactsRelations = relations(contacts, ({ one, many }) => ({
  owner: one(users, {
    fields: [contacts.userId],
    references: [users.id],
  }),
  company: one(companies, {
    fields: [contacts.companyId],
    references: [companies.id],
  }),
  deals: many(deals),
  activities: many(activities),
  campaignRecipients: many(campaignRecipients),
}));

export const dealsRelations = relations(deals, ({ one, many }) => ({
  owner: one(users, {
    fields: [deals.userId],
    references: [users.id],
  }),
  company: one(companies, {
    fields: [deals.companyId],
    references: [companies.id],
  }),
  contact: one(contacts, {
    fields: [deals.contactId],
    references: [contacts.id],
  }),
  activities: many(activities),
}));

export const activitiesRelations = relations(activities, ({ one }) => ({
  owner: one(users, {
    fields: [activities.userId],
    references: [users.id],
  }),
  company: one(companies, {
    fields: [activities.companyId],
    references: [companies.id],
  }),
  contact: one(contacts, {
    fields: [activities.contactId],
    references: [contacts.id],
  }),
  deal: one(deals, {
    fields: [activities.dealId],
    references: [deals.id],
  }),
}));

export const emailSettingsRelations = relations(emailSettings, ({ one }) => ({
  owner: one(users, {
    fields: [emailSettings.userId],
    references: [users.id],
  }),
}));

export const emailCampaignsRelations = relations(
  emailCampaigns,
  ({ one, many }) => ({
    owner: one(users, {
      fields: [emailCampaigns.userId],
      references: [users.id],
    }),
    recipients: many(campaignRecipients),
  })
);

export const emailTemplatesRelations = relations(emailTemplates, ({ one }) => ({
  owner: one(users, {
    fields: [emailTemplates.userId],
    references: [users.id],
  }),
}));

export const campaignRecipientsRelations = relations(
  campaignRecipients,
  ({ one }) => ({
    owner: one(users, {
      fields: [campaignRecipients.userId],
      references: [users.id],
    }),
    campaign: one(emailCampaigns, {
      fields: [campaignRecipients.campaignId],
      references: [emailCampaigns.id],
    }),
    contact: one(contacts, {
      fields: [campaignRecipients.contactId],
      references: [contacts.id],
    }),
  })
);
