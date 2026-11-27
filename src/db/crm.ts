import { and, desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import { activities, companies, contacts, deals } from './schema.ts';

async function verifyCompanyOwnership(userId: number, companyId: number | null | undefined) {
  if (!companyId) return null;
  const rows = await db
    .select({ id: companies.id })
    .from(companies)
    .where(and(eq(companies.id, companyId), eq(companies.userId, userId)))
    .limit(1);
  if (!rows.length) {
    throw new Error('La empresa seleccionada no existe o no pertenece a tu cuenta.');
  }
  return rows[0].id;
}

async function verifyContactOwnership(userId: number, contactId: number | null | undefined) {
  if (!contactId) return null;
  const rows = await db
    .select({ id: contacts.id })
    .from(contacts)
    .where(and(eq(contacts.id, contactId), eq(contacts.userId, userId)))
    .limit(1);
  if (!rows.length) {
    throw new Error('El contacto seleccionado no existe o no pertenece a tu cuenta.');
  }
  return rows[0].id;
}

async function verifyDealOwnership(userId: number, dealId: number | null | undefined) {
  if (!dealId) return null;
  const rows = await db
    .select({ id: deals.id })
    .from(deals)
    .where(and(eq(deals.id, dealId), eq(deals.userId, userId)))
    .limit(1);
  if (!rows.length) {
    throw new Error('La oportunidad seleccionada no existe o no pertenece a tu cuenta.');
  }
  return rows[0].id;
}

export async function getWorkspaceData(userId: number) {
  try {
    const [companyList, contactList, dealList, activityList] = await Promise.all([
      db
        .select()
        .from(companies)
        .where(eq(companies.userId, userId))
        .orderBy(desc(companies.updatedAt), desc(companies.id)),
      db
        .select()
        .from(contacts)
        .where(eq(contacts.userId, userId))
        .orderBy(desc(contacts.updatedAt), desc(contacts.id)),
      db
        .select()
        .from(deals)
        .where(eq(deals.userId, userId))
        .orderBy(desc(deals.updatedAt), desc(deals.id)),
      db
        .select()
        .from(activities)
        .where(eq(activities.userId, userId))
        .orderBy(activities.completed, desc(activities.createdAt), desc(activities.id)),
    ]);

    return {
      companies: companyList,
      contacts: contactList,
      deals: dealList,
      activities: activityList,
    };
  } catch (error) {
    console.error('Database error in getWorkspaceData:', error);
    throw new Error('No se pudieron cargar los datos del CRM. Inténtalo de nuevo.', {
      cause: error,
    });
  }
}

// Companies CRUD
export async function listCompanies(userId: number) {
  try {
    return await db
      .select()
      .from(companies)
      .where(eq(companies.userId, userId))
      .orderBy(desc(companies.updatedAt), desc(companies.id));
  } catch (error) {
    console.error('Database error in listCompanies:', error);
    throw new Error('No se pudieron obtener las empresas.', { cause: error });
  }
}

export async function createCompany(
  userId: number,
  data: {
    name: string;
    industry: string;
    website?: string | null;
    phone?: string | null;
    city?: string | null;
    country?: string | null;
    employees?: number | null;
    annualRevenue?: number | null;
    status: string;
    notes?: string | null;
  }
) {
  try {
    const [created] = await db
      .insert(companies)
      .values({
        userId,
        name: data.name,
        industry: data.industry,
        website: data.website || null,
        phone: data.phone || null,
        city: data.city || null,
        country: data.country || 'España',
        employees: data.employees ?? null,
        annualRevenue: data.annualRevenue ?? null,
        status: data.status,
        notes: data.notes || null,
      })
      .returning();
    return created;
  } catch (error) {
    console.error('Database error in createCompany:', error);
    throw new Error('No se pudo crear la empresa.', { cause: error });
  }
}

export async function updateCompany(
  userId: number,
  id: number,
  data: Partial<{
    name: string;
    industry: string;
    website: string | null;
    phone: string | null;
    city: string | null;
    country: string | null;
    employees: number | null;
    annualRevenue: number | null;
    status: string;
    notes: string | null;
  }>
) {
  try {
    const [updated] = await db
      .update(companies)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(and(eq(companies.id, id), eq(companies.userId, userId)))
      .returning();
    return updated ?? null;
  } catch (error) {
    console.error('Database error in updateCompany:', error);
    throw new Error('No se pudo actualizar la empresa.', { cause: error });
  }
}

export async function deleteCompany(userId: number, id: number) {
  try {
    const [deleted] = await db
      .delete(companies)
      .where(and(eq(companies.id, id), eq(companies.userId, userId)))
      .returning({ id: companies.id });
    return deleted ?? null;
  } catch (error) {
    console.error('Database error in deleteCompany:', error);
    throw new Error('No se pudo eliminar la empresa.', { cause: error });
  }
}

export async function bulkImportCompanies(
  userId: number,
  rows: Array<{
    name: string;
    industry: string;
    website?: string | null;
    phone?: string | null;
    city?: string | null;
    country?: string | null;
    employees?: number | null;
    annualRevenue?: number | null;
    status: string;
    notes?: string | null;
  }>,
  options: {
    skipDuplicatesByName: boolean;
  }
) {
  try {
    const existingCompanies = await db
      .select({ name: companies.name })
      .from(companies)
      .where(eq(companies.userId, userId));

    const knownNames = new Set<string>();
    for (const comp of existingCompanies) {
      knownNames.add(comp.name.trim().toLowerCase());
    }

    const rowsToImport: typeof rows = [];
    let skippedCount = 0;

    for (const row of rows) {
      const key = row.name.trim().toLowerCase();
      if (options.skipDuplicatesByName && knownNames.has(key)) {
        skippedCount += 1;
        continue;
      }
      knownNames.add(key);
      rowsToImport.push(row);
    }

    let insertedCompanies: (typeof companies.$inferSelect)[] = [];
    if (rowsToImport.length > 0) {
      insertedCompanies = await db
        .insert(companies)
        .values(
          rowsToImport.map((row) => ({
            userId,
            name: row.name,
            industry: row.industry || 'Tecnología',
            website: row.website || null,
            phone: row.phone || null,
            city: row.city || null,
            country: row.country || null,
            employees: row.employees ?? null,
            annualRevenue: row.annualRevenue ?? null,
            status: row.status,
            notes: row.notes || null,
          }))
        )
        .returning();
    }

    return {
      importedCount: insertedCompanies.length,
      skippedCount,
      companies: insertedCompanies,
    };
  } catch (error) {
    console.error('Database error in bulkImportCompanies:', error);
    throw new Error('No se pudo completar la importación masiva de empresas.', {
      cause: error,
    });
  }
}

// Contacts CRUD
export async function listContacts(userId: number) {
  try {
    return await db
      .select()
      .from(contacts)
      .where(eq(contacts.userId, userId))
      .orderBy(desc(contacts.updatedAt), desc(contacts.id));
  } catch (error) {
    console.error('Database error in listContacts:', error);
    throw new Error('No se pudieron obtener los contactos.', { cause: error });
  }
}

export async function createContact(
  userId: number,
  data: {
    companyId?: number | null;
    firstName: string;
    lastName: string;
    email?: string | null;
    phone?: string | null;
    jobTitle?: string | null;
    status: string;
    source: string;
    notes?: string | null;
  }
) {
  try {
    const verifiedCompanyId = await verifyCompanyOwnership(userId, data.companyId);
    const [created] = await db
      .insert(contacts)
      .values({
        userId,
        companyId: verifiedCompanyId,
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email || null,
        phone: data.phone || null,
        jobTitle: data.jobTitle || null,
        status: data.status,
        source: data.source,
        notes: data.notes || null,
        lastContactedAt: new Date(),
      })
      .returning();
    return created;
  } catch (error) {
    if (error instanceof Error && error.message.includes('no existe')) {
      throw error;
    }
    console.error('Database error in createContact:', error);
    throw new Error('No se pudo crear el contacto.', { cause: error });
  }
}

export async function updateContact(
  userId: number,
  id: number,
  data: Partial<{
    companyId: number | null;
    firstName: string;
    lastName: string;
    email: string | null;
    phone: string | null;
    jobTitle: string | null;
    status: string;
    source: string;
    notes: string | null;
  }>
) {
  try {
    if (data.companyId !== undefined) {
      await verifyCompanyOwnership(userId, data.companyId);
    }
    const [updated] = await db
      .update(contacts)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(and(eq(contacts.id, id), eq(contacts.userId, userId)))
      .returning();
    return updated ?? null;
  } catch (error) {
    if (error instanceof Error && error.message.includes('no existe')) {
      throw error;
    }
    console.error('Database error in updateContact:', error);
    throw new Error('No se pudo actualizar el contacto.', { cause: error });
  }
}

export async function deleteContact(userId: number, id: number) {
  try {
    const [deleted] = await db
      .delete(contacts)
      .where(and(eq(contacts.id, id), eq(contacts.userId, userId)))
      .returning({ id: contacts.id });
    return deleted ?? null;
  } catch (error) {
    console.error('Database error in deleteContact:', error);
    throw new Error('No se pudo eliminar el contacto.', { cause: error });
  }
}

export async function bulkImportContacts(
  userId: number,
  rows: Array<{
    firstName: string;
    lastName: string;
    email?: string | null;
    phone?: string | null;
    jobTitle?: string | null;
    companyName?: string | null;
    status: string;
    source: string;
    notes?: string | null;
  }>,
  options: {
    skipDuplicatesByEmail: boolean;
    createMissingCompanies: boolean;
  }
) {
  try {
    const [existingCompanies, existingContacts] = await Promise.all([
      db
        .select({ id: companies.id, name: companies.name })
        .from(companies)
        .where(eq(companies.userId, userId)),
      db
        .select({ email: contacts.email })
        .from(contacts)
        .where(eq(contacts.userId, userId)),
    ]);

    const companyIdByName = new Map<string, number>();
    for (const comp of existingCompanies) {
      companyIdByName.set(comp.name.trim().toLowerCase(), comp.id);
    }

    const knownEmails = new Set<string>();
    for (const c of existingContacts) {
      if (c.email) knownEmails.add(c.email.trim().toLowerCase());
    }

    // Filter duplicates first so we only create companies for contacts that will actually be imported
    const rowsToImport: typeof rows = [];
    let skippedCount = 0;

    for (const row of rows) {
      const normalizedEmail = row.email?.trim().toLowerCase() || '';
      if (options.skipDuplicatesByEmail && normalizedEmail) {
        if (knownEmails.has(normalizedEmail)) {
          skippedCount += 1;
          continue;
        }
        knownEmails.add(normalizedEmail);
      }
      rowsToImport.push(row);
    }

    // Optionally create missing companies referenced by imported contacts
    let createdCompanies: (typeof companies.$inferSelect)[] = [];
    if (options.createMissingCompanies && rowsToImport.length > 0) {
      const missingCompanyNames = new Map<string, string>();
      for (const row of rowsToImport) {
        const rawName = row.companyName?.trim();
        if (!rawName) continue;
        const key = rawName.toLowerCase();
        if (!companyIdByName.has(key) && !missingCompanyNames.has(key)) {
          missingCompanyNames.set(key, rawName);
        }
      }

      if (missingCompanyNames.size > 0) {
        createdCompanies = await db
          .insert(companies)
          .values(
            Array.from(missingCompanyNames.values()).map((name) => ({
              userId,
              name,
              industry: 'Consultoría y Servicios',
              status: 'prospecto',
              country: 'España',
            }))
          )
          .returning();

        for (const created of createdCompanies) {
          companyIdByName.set(created.name.trim().toLowerCase(), created.id);
        }
      }
    }

    let insertedContacts: (typeof contacts.$inferSelect)[] = [];
    if (rowsToImport.length > 0) {
      insertedContacts = await db
        .insert(contacts)
        .values(
          rowsToImport.map((row) => {
            const compKey = row.companyName?.trim().toLowerCase() || '';
            const companyId = compKey ? (companyIdByName.get(compKey) ?? null) : null;
            return {
              userId,
              companyId,
              firstName: row.firstName,
              lastName: row.lastName,
              email: row.email || null,
              phone: row.phone || null,
              jobTitle: row.jobTitle || null,
              status: row.status,
              source: row.source,
              notes: row.notes || null,
            };
          })
        )
        .returning();
    }

    return {
      importedCount: insertedContacts.length,
      skippedCount,
      companiesCreatedCount: createdCompanies.length,
      contacts: insertedContacts,
      companies: createdCompanies,
    };
  } catch (error) {
    console.error('Database error in bulkImportContacts:', error);
    throw new Error('No se pudo completar la importación masiva de contactos.', {
      cause: error,
    });
  }
}

// Deals CRUD
export async function listDeals(userId: number) {
  try {
    return await db
      .select()
      .from(deals)
      .where(eq(deals.userId, userId))
      .orderBy(desc(deals.updatedAt), desc(deals.id));
  } catch (error) {
    console.error('Database error in listDeals:', error);
    throw new Error('No se pudieron obtener las oportunidades.', { cause: error });
  }
}

export async function createDeal(
  userId: number,
  data: {
    companyId?: number | null;
    contactId?: number | null;
    title: string;
    value: number;
    currency: string;
    stage: string;
    probability: number;
    expectedCloseDate?: string | null;
    priority: string;
    notes?: string | null;
  }
) {
  try {
    const [verifiedCompanyId, verifiedContactId] = await Promise.all([
      verifyCompanyOwnership(userId, data.companyId),
      verifyContactOwnership(userId, data.contactId),
    ]);

    const [created] = await db
      .insert(deals)
      .values({
        userId,
        companyId: verifiedCompanyId,
        contactId: verifiedContactId,
        title: data.title,
        value: data.value,
        currency: data.currency,
        stage: data.stage,
        probability: data.probability,
        expectedCloseDate: data.expectedCloseDate || null,
        priority: data.priority,
        notes: data.notes || null,
      })
      .returning();
    return created;
  } catch (error) {
    if (error instanceof Error && error.message.includes('no existe')) {
      throw error;
    }
    console.error('Database error in createDeal:', error);
    throw new Error('No se pudo crear la oportunidad.', { cause: error });
  }
}

export async function updateDeal(
  userId: number,
  id: number,
  data: Partial<{
    companyId: number | null;
    contactId: number | null;
    title: string;
    value: number;
    currency: string;
    stage: string;
    probability: number;
    expectedCloseDate: string | null;
    priority: string;
    notes: string | null;
  }>
) {
  try {
    if (data.companyId !== undefined) {
      await verifyCompanyOwnership(userId, data.companyId);
    }
    if (data.contactId !== undefined) {
      await verifyContactOwnership(userId, data.contactId);
    }

    const [updated] = await db
      .update(deals)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(and(eq(deals.id, id), eq(deals.userId, userId)))
      .returning();
    return updated ?? null;
  } catch (error) {
    if (error instanceof Error && error.message.includes('no existe')) {
      throw error;
    }
    console.error('Database error in updateDeal:', error);
    throw new Error('No se pudo actualizar la oportunidad.', { cause: error });
  }
}

export async function deleteDeal(userId: number, id: number) {
  try {
    const [deleted] = await db
      .delete(deals)
      .where(and(eq(deals.id, id), eq(deals.userId, userId)))
      .returning({ id: deals.id });
    return deleted ?? null;
  } catch (error) {
    console.error('Database error in deleteDeal:', error);
    throw new Error('No se pudo eliminar la oportunidad.', { cause: error });
  }
}

// Activities CRUD
export async function listActivities(userId: number) {
  try {
    return await db
      .select()
      .from(activities)
      .where(eq(activities.userId, userId))
      .orderBy(activities.completed, desc(activities.createdAt), desc(activities.id));
  } catch (error) {
    console.error('Database error in listActivities:', error);
    throw new Error('No se pudieron obtener las actividades.', { cause: error });
  }
}

export async function createActivity(
  userId: number,
  data: {
    companyId?: number | null;
    contactId?: number | null;
    dealId?: number | null;
    type: string;
    subject: string;
    description?: string | null;
    dueDate?: string | null;
    dueTime?: string | null;
    completed?: boolean;
  }
) {
  try {
    const [verifiedCompanyId, verifiedContactId, verifiedDealId] = await Promise.all([
      verifyCompanyOwnership(userId, data.companyId),
      verifyContactOwnership(userId, data.contactId),
      verifyDealOwnership(userId, data.dealId),
    ]);

    const isCompleted = Boolean(data.completed);
    const [created] = await db
      .insert(activities)
      .values({
        userId,
        companyId: verifiedCompanyId,
        contactId: verifiedContactId,
        dealId: verifiedDealId,
        type: data.type,
        subject: data.subject,
        description: data.description || null,
        dueDate: data.dueDate || null,
        dueTime: data.dueTime || null,
        completed: isCompleted,
        completedAt: isCompleted ? new Date() : null,
      })
      .returning();

    if (verifiedContactId) {
      await db
        .update(contacts)
        .set({ lastContactedAt: new Date(), updatedAt: new Date() })
        .where(and(eq(contacts.id, verifiedContactId), eq(contacts.userId, userId)));
    }

    return created;
  } catch (error) {
    if (error instanceof Error && error.message.includes('no existe')) {
      throw error;
    }
    console.error('Database error in createActivity:', error);
    throw new Error('No se pudo registrar la actividad.', { cause: error });
  }
}

export async function updateActivity(
  userId: number,
  id: number,
  data: Partial<{
    companyId: number | null;
    contactId: number | null;
    dealId: number | null;
    type: string;
    subject: string;
    description: string | null;
    dueDate: string | null;
    dueTime: string | null;
    completed: boolean;
  }>
) {
  try {
    if (data.companyId !== undefined) {
      await verifyCompanyOwnership(userId, data.companyId);
    }
    if (data.contactId !== undefined) {
      await verifyContactOwnership(userId, data.contactId);
    }
    if (data.dealId !== undefined) {
      await verifyDealOwnership(userId, data.dealId);
    }

    const patch: Record<string, unknown> = { ...data };
    if (data.completed !== undefined) {
      patch.completedAt = data.completed ? new Date() : null;
    }

    const [updated] = await db
      .update(activities)
      .set(patch)
      .where(and(eq(activities.id, id), eq(activities.userId, userId)))
      .returning();
    return updated ?? null;
  } catch (error) {
    if (error instanceof Error && error.message.includes('no existe')) {
      throw error;
    }
    console.error('Database error in updateActivity:', error);
    throw new Error('No se pudo actualizar la actividad.', { cause: error });
  }
}

export async function deleteActivity(userId: number, id: number) {
  try {
    const [deleted] = await db
      .delete(activities)
      .where(and(eq(activities.id, id), eq(activities.userId, userId)))
      .returning({ id: activities.id });
    return deleted ?? null;
  } catch (error) {
    console.error('Database error in deleteActivity:', error);
    throw new Error('No se pudo eliminar la actividad.', { cause: error });
  }
}

function isoDateOffset(daysOffset: number): string {
  const date = new Date();
  date.setDate(date.getDate() + daysOffset);
  return date.toISOString().slice(0, 10);
}

export async function seedSampleWorkspace(userId: number) {
  try {
    const existingCompanies = await db
      .select({ id: companies.id })
      .from(companies)
      .where(eq(companies.userId, userId))
      .limit(1);

    if (existingCompanies.length > 0) {
      return await getWorkspaceData(userId);
    }

    const insertedCompanies = await db
      .insert(companies)
      .values([
        {
          userId,
          name: 'Grupo Altamira Logística',
          industry: 'Logística y Transporte',
          website: 'https://altamiralogistica.es',
          phone: '+34 914 820 310',
          city: 'Madrid',
          country: 'España',
          employees: 420,
          annualRevenue: 28500000,
          status: 'cliente',
          notes: 'Operador intermodal con 6 centros de distribución en península.',
        },
        {
          userId,
          name: 'Solaria Renovables Ibérica',
          industry: 'Energía y Sostenibilidad',
          website: 'https://solariaiberica.com',
          phone: '+34 932 510 480',
          city: 'Barcelona',
          country: 'España',
          employees: 215,
          annualRevenue: 19200000,
          status: 'prospecto',
          notes: 'Buscan unificar el seguimiento de licitaciones fotovoltaicas.',
        },
        {
          userId,
          name: 'Clínicas Mediterráneo Salud',
          industry: 'Salud y Biotecnología',
          website: 'https://mediterraneosalud.es',
          phone: '+34 963 290 115',
          city: 'Valencia',
          country: 'España',
          employees: 310,
          annualRevenue: 14800000,
          status: 'cliente',
          notes: 'Red de 9 centros médicos privados con expansión en Levante.',
        },
        {
          userId,
          name: 'Norte Industrial Mecánica S.L.',
          industry: 'Manufactura Industrial',
          website: 'https://norteindustrial.es',
          phone: '+34 944 108 770',
          city: 'Bilbao',
          country: 'España',
          employees: 165,
          annualRevenue: 11400000,
          status: 'prospecto',
          notes: 'Fabricante de componentes de precisión para automoción y ferrocarril.',
        },
        {
          userId,
          name: 'Banca Regional del Atlántico',
          industry: 'Servicios Financieros',
          website: 'https://bancoatlantico.es',
          phone: '+34 981 304 900',
          city: 'A Coruña',
          country: 'España',
          employees: 680,
          annualRevenue: 54000000,
          status: 'socio',
          notes: 'Alianza estratégica para financiación de proyectos B2B.',
        },
        {
          userId,
          name: 'Atelier Arquitectónico Ebro',
          industry: 'Construcción e Infraestructura',
          website: 'https://atelierebro.es',
          phone: '+34 976 412 200',
          city: 'Zaragoza',
          country: 'España',
          employees: 78,
          annualRevenue: 6900000,
          status: 'prospecto',
          notes: 'Estudio especializado en edificación logística sostenible.',
        },
      ])
      .returning();

    const [altamira, solaria, mediterraneo, norte, atlantico, ebro] = insertedCompanies;

    const insertedContacts = await db
      .insert(contacts)
      .values([
        {
          userId,
          companyId: altamira.id,
          firstName: 'Elena',
          lastName: 'Morales Serrano',
          email: 'e.morales@altamiralogistica.es',
          phone: '+34 619 402 881',
          jobTitle: 'Directora de Operaciones',
          status: 'cliente',
          source: 'referido',
          notes: 'Decisora principal para contratos de software operativo.',
          lastContactedAt: new Date(Date.now() - 2 * 86400000),
        },
        {
          userId,
          companyId: solaria.id,
          firstName: 'Carlos',
          lastName: 'Vidal Puig',
          email: 'cvidal@solariaiberica.com',
          phone: '+34 628 119 304',
          jobTitle: 'VP de Desarrollo de Negocio',
          status: 'calificado',
          source: 'linkedin',
          notes: 'Solicitó propuesta técnica con integración ERP para Q2.',
          lastContactedAt: new Date(Date.now() - 1 * 86400000),
        },
        {
          userId,
          companyId: mediterraneo.id,
          firstName: 'Lucía',
          lastName: 'Navarro Ferrer',
          email: 'lnavarro@mediterraneosalud.es',
          phone: '+34 645 772 910',
          jobTitle: 'Directora de Sistemas',
          status: 'cliente',
          source: 'evento',
          notes: 'Interesada en ampliar licencias a tres clínicas nuevas.',
          lastContactedAt: new Date(Date.now() - 4 * 86400000),
        },
        {
          userId,
          companyId: norte.id,
          firstName: 'Iñaki',
          lastName: 'Etxebarria Mendizabal',
          email: 'ietxebarria@norteindustrial.es',
          phone: '+34 688 214 550',
          jobTitle: 'Director Comercial',
          status: 'contactado',
          source: 'web',
          notes: 'Reunión de diagnóstico completada; pendiente revisión presupuestaria.',
          lastContactedAt: new Date(Date.now() - 3 * 86400000),
        },
        {
          userId,
          companyId: atlantico.id,
          firstName: 'Sofía',
          lastName: 'Castro Domínguez',
          email: 'scastro@bancoatlantico.es',
          phone: '+34 651 903 118',
          jobTitle: 'Responsable de Alianzas Corporativas',
          status: 'cliente',
          source: 'referido',
          notes: 'Coordina la mesa trimestral de cuentas corporativas.',
          lastContactedAt: new Date(Date.now() - 5 * 86400000),
        },
        {
          userId,
          companyId: ebro.id,
          firstName: 'Javier',
          lastName: 'Blesa Gracia',
          email: 'jblesa@atelierebro.es',
          phone: '+34 677 540 293',
          jobTitle: 'Socio Director',
          status: 'nuevo',
          source: 'web',
          notes: 'Completó formulario solicitando demostración comercial.',
          lastContactedAt: new Date(Date.now() - 6 * 86400000),
        },
        {
          userId,
          companyId: altamira.id,
          firstName: 'Martín',
          lastName: 'Ríos Cabello',
          email: 'm.rios@altamiralogistica.es',
          phone: '+34 612 885 041',
          jobTitle: 'Controller Financiero',
          status: 'calificado',
          source: 'referido',
          notes: 'Aprueba anexos económicos y renovaciones multianuales.',
          lastContactedAt: new Date(Date.now() - 2 * 86400000),
        },
      ])
      .returning();

    const [elena, carlos, lucia, inaki, sofia, javier, martin] = insertedContacts;

    const insertedDeals = await db
      .insert(deals)
      .values([
        {
          userId,
          companyId: solaria.id,
          contactId: carlos.id,
          title: 'Plataforma comercial para 45 gestores de licitaciones',
          value: 68000,
          currency: 'EUR',
          stage: 'negociacion',
          probability: 80,
          expectedCloseDate: isoDateOffset(12),
          priority: 'alta',
          notes: 'Revisión final de cláusulas de SLA por parte del equipo legal.',
        },
        {
          userId,
          companyId: altamira.id,
          contactId: elena.id,
          title: 'Renovación anual + módulo analítico de flotas',
          value: 94000,
          currency: 'EUR',
          stage: 'ganada',
          probability: 100,
          expectedCloseDate: isoDateOffset(-5),
          priority: 'alta',
          notes: 'Contrato firmado a 24 meses con facturación trimestral.',
        },
        {
          userId,
          companyId: norte.id,
          contactId: inaki.id,
          title: 'Digitalización pipeline industrial Europa Central',
          value: 42500,
          currency: 'EUR',
          stage: 'propuesta',
          probability: 60,
          expectedCloseDate: isoDateOffset(24),
          priority: 'alta',
          notes: 'Propuesta económica enviada con plan de implantación en 6 semanas.',
        },
        {
          userId,
          companyId: mediterraneo.id,
          contactId: lucia.id,
          title: 'Expansión CRM a red de clínicas Valencia y Alicante',
          value: 53000,
          currency: 'EUR',
          stage: 'ganada',
          probability: 100,
          expectedCloseDate: isoDateOffset(-14),
          priority: 'media',
          notes: 'Despliegue completado y formación de coordinadores finalizada.',
        },
        {
          userId,
          companyId: atlantico.id,
          contactId: sofia.id,
          title: 'Portal de seguimiento para cartera pyme corporativa',
          value: 115000,
          currency: 'EUR',
          stage: 'propuesta',
          probability: 55,
          expectedCloseDate: isoDateOffset(38),
          priority: 'alta',
          notes: 'Pendiente sesión de arquitectura de seguridad con comité TI.',
        },
        {
          userId,
          companyId: ebro.id,
          contactId: javier.id,
          title: 'Gestión de ofertas y presupuestos de obra logística',
          value: 26000,
          currency: 'EUR',
          stage: 'calificacion',
          probability: 35,
          expectedCloseDate: isoDateOffset(45),
          priority: 'media',
          notes: 'Definir alcance de migración desde hojas de cálculo históricas.',
        },
        {
          userId,
          companyId: altamira.id,
          contactId: martin.id,
          title: 'Conector contable y automatización de facturación',
          value: 31500,
          currency: 'EUR',
          stage: 'prospeccion',
          probability: 20,
          expectedCloseDate: isoDateOffset(60),
          priority: 'baja',
          notes: 'Oportunidad de venta cruzada identificada en comité trimestral.',
        },
        {
          userId,
          companyId: norte.id,
          contactId: inaki.id,
          title: 'Licencias de portal distribuidores Portugal',
          value: 18500,
          currency: 'EUR',
          stage: 'perdida',
          probability: 0,
          expectedCloseDate: isoDateOffset(-9),
          priority: 'baja',
          notes: 'Pospuesto por el cliente hasta el próximo ejercicio fiscal.',
        },
      ])
      .returning();

    const [dealSolaria, dealAltamira, dealNorte, , dealAtlantico, dealEbro] = insertedDeals;

    await db.insert(activities).values([
      {
        userId,
        companyId: solaria.id,
        contactId: carlos.id,
        dealId: dealSolaria.id,
        type: 'reunion',
        subject: 'Revisión de contrato y anexo SLA con asesoría legal',
        description: 'Confirmar fechas de puesta en marcha y condiciones de soporte dedicado.',
        dueDate: isoDateOffset(1),
        dueTime: '10:30',
        completed: false,
      },
      {
        userId,
        companyId: norte.id,
        contactId: inaki.id,
        dealId: dealNorte.id,
        type: 'llamada',
        subject: 'Seguimiento de propuesta económica Q2',
        description: 'Validar feedback de dirección financiera sobre el calendario de pagos.',
        dueDate: isoDateOffset(-1),
        dueTime: '16:00',
        completed: false,
      },
      {
        userId,
        companyId: atlantico.id,
        contactId: sofia.id,
        dealId: dealAtlantico.id,
        type: 'tarea',
        subject: 'Preparar arquitectura de integración y matriz de permisos',
        description: 'Documentar roles de sucursal y auditoría de acceso para el comité TI.',
        dueDate: isoDateOffset(3),
        dueTime: '12:00',
        completed: false,
      },
      {
        userId,
        companyId: ebro.id,
        contactId: javier.id,
        dealId: dealEbro.id,
        type: 'reunion',
        subject: 'Demostración de pipeline y gestión documental',
        description: 'Mostrar flujo de seguimiento desde captación hasta firma de contrato.',
        dueDate: isoDateOffset(2),
        dueTime: '11:00',
        completed: false,
      },
      {
        userId,
        companyId: altamira.id,
        contactId: elena.id,
        dealId: dealAltamira.id,
        type: 'correo',
        subject: 'Envío de acta de arranque y calendario de hitos',
        description: 'Compartido cronograma de despliegue con operaciones y finanzas.',
        dueDate: isoDateOffset(-3),
        dueTime: '09:45',
        completed: true,
        completedAt: new Date(Date.now() - 3 * 86400000),
      },
      {
        userId,
        companyId: solaria.id,
        contactId: carlos.id,
        dealId: dealSolaria.id,
        type: 'nota',
        subject: 'Requisitos clave confirmados en sesión técnica',
        description: 'Necesitan exportación mensual en CSV por delegación y control por etapa.',
        dueDate: isoDateOffset(-2),
        dueTime: '17:15',
        completed: true,
        completedAt: new Date(Date.now() - 2 * 86400000),
      },
    ]);

    return await getWorkspaceData(userId);
  } catch (error) {
    console.error('Database error in seedSampleWorkspace:', error);
    throw new Error('No se pudieron cargar los datos de demostración.', {
      cause: error,
    });
  }
}
