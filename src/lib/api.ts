import { auth } from './firebase.ts';
import type {
  Activity,
  BulkCompanyImportResult,
  BulkContactImportResult,
  CampaignRecipient,
  CampaignsOverviewResponse,
  Company,
  Contact,
  Deal,
  EmailCampaign,
  EmailSettings,
  EmailTemplate,
  WorkspaceData,
} from '../types/crm.ts';

async function getAuthHeaders(): Promise<HeadersInit> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Debes iniciar sesión para realizar esta operación.');
  }
  const token = await currentUser.getIdToken();
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = await getAuthHeaders();
  const response = await fetch(path, {
    ...options,
    headers: {
      ...headers,
      ...(options.headers || {}),
    },
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      typeof payload?.error === 'string'
        ? payload.error
        : 'Ocurrió un error al comunicarse con el servidor.'
    );
  }
  return payload as T;
}

export const crmApi = {
  getWorkspace: () => request<WorkspaceData>('/api/workspace'),
  seedWorkspace: () => request<WorkspaceData>('/api/seed', { method: 'POST' }),

  createCompany: (body: Record<string, unknown>) =>
    request<Company>('/api/companies', { method: 'POST', body: JSON.stringify(body) }),
  importCompaniesBulk: (body: {
    companies: Array<Record<string, unknown>>;
    skipDuplicatesByName: boolean;
  }) =>
    request<BulkCompanyImportResult>('/api/companies/import', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateCompany: (id: number, body: Record<string, unknown>) =>
    request<Company>(`/api/companies/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  deleteCompany: (id: number) =>
    request<{ deletedId: number }>(`/api/companies/${id}`, { method: 'DELETE' }),

  createContact: (body: Record<string, unknown>) =>
    request<Contact>('/api/contacts', { method: 'POST', body: JSON.stringify(body) }),
  importContactsBulk: (body: {
    contacts: Array<Record<string, unknown>>;
    skipDuplicatesByEmail: boolean;
    createMissingCompanies: boolean;
  }) =>
    request<BulkContactImportResult>('/api/contacts/import', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateContact: (id: number, body: Record<string, unknown>) =>
    request<Contact>(`/api/contacts/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  deleteContact: (id: number) =>
    request<{ deletedId: number }>(`/api/contacts/${id}`, { method: 'DELETE' }),

  createDeal: (body: Record<string, unknown>) =>
    request<Deal>('/api/deals', { method: 'POST', body: JSON.stringify(body) }),
  updateDeal: (id: number, body: Record<string, unknown>) =>
    request<Deal>(`/api/deals/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  deleteDeal: (id: number) =>
    request<{ deletedId: number }>(`/api/deals/${id}`, { method: 'DELETE' }),

  createActivity: (body: Record<string, unknown>) =>
    request<Activity>('/api/activities', { method: 'POST', body: JSON.stringify(body) }),
  updateActivity: (id: number, body: Record<string, unknown>) =>
    request<Activity>(`/api/activities/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  deleteActivity: (id: number) =>
    request<{ deletedId: number }>(`/api/activities/${id}`, { method: 'DELETE' }),

  getCampaignsOverview: () => request<CampaignsOverviewResponse>('/api/campaigns'),
  saveEmailSettings: (body: Record<string, unknown>) =>
    request<EmailSettings>('/api/campaigns/settings', {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  createCampaign: (body: Record<string, unknown>) =>
    request<EmailCampaign>('/api/campaigns', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateCampaign: (id: number, body: Record<string, unknown>) =>
    request<EmailCampaign>(`/api/campaigns/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  sendCampaignNow: (id: number) =>
    request<EmailCampaign>(`/api/campaigns/${id}/send`, { method: 'POST' }),
  getCampaignRecipients: (id: number) =>
    request<CampaignRecipient[]>(`/api/campaigns/${id}/recipients`),
  deleteCampaign: (id: number) =>
    request<{ deletedId: number }>(`/api/campaigns/${id}`, { method: 'DELETE' }),

  listEmailTemplates: () => request<EmailTemplate[]>('/api/campaigns/templates'),
  seedEmailTemplates: () =>
    request<EmailTemplate[]>('/api/campaigns/templates/seed', { method: 'POST' }),
  createEmailTemplate: (body: Record<string, unknown>) =>
    request<EmailTemplate>('/api/campaigns/templates', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateEmailTemplate: (id: number, body: Record<string, unknown>) =>
    request<EmailTemplate>(`/api/campaigns/templates/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  deleteEmailTemplate: (id: number) =>
    request<{ deletedId: number }>(`/api/campaigns/templates/${id}`, {
      method: 'DELETE',
    }),
};
