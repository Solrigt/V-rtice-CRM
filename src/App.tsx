import { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  CheckSquare,
  Kanban,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Plus,
  RefreshCw,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { LanguageProvider, useLanguage } from './context/LanguageContext.tsx';
import { crmApi } from './lib/api.ts';
import {
  DEAL_STAGES,
  type Activity,
  type BulkCompanyImportResult,
  type BulkContactImportResult,
  type Company,
  type Contact,
  type Deal,
  type DealStage,
} from './types/crm.ts';
import { LoginView } from './components/LoginView.tsx';
import { DashboardView } from './components/DashboardView.tsx';
import { DealsView } from './components/DealsView.tsx';
import { ContactsView } from './components/ContactsView.tsx';
import { CompaniesView } from './components/CompaniesView.tsx';
import { ActivitiesView } from './components/ActivitiesView.tsx';
import { CampaignsView } from './components/CampaignsView.tsx';
import { LanguageToggleButton } from './components/LanguageToggleButton.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { ProfileModal } from './components/ProfileModal.tsx';
import {
  ActivityModal,
  CompanyModal,
  ConfirmDeleteModal,
  ContactModal,
  DealModal,
} from './components/EntityModals.tsx';
import {
  DetailDrawer,
  type SelectedEntity,
} from './components/DetailDrawer.tsx';
import { getInitials } from './lib/format.ts';

type NavTab =
  | 'dashboard'
  | 'deals'
  | 'contacts'
  | 'companies'
  | 'activities'
  | 'campaigns';

type ModalState =
  | { type: 'company'; initial?: Company | null }
  | { type: 'contact'; initial?: Contact | null; defaultCompanyId?: number | null }
  | {
      type: 'deal';
      initial?: Deal | null;
      defaultStage?: DealStage;
      defaultCompanyId?: number | null;
      defaultContactId?: number | null;
    }
  | {
      type: 'activity';
      initial?: Activity | null;
      defaultCompanyId?: number | null;
      defaultContactId?: number | null;
      defaultDealId?: number | null;
    }
  | {
      type: 'delete';
      entityKind: 'company' | 'contact' | 'deal' | 'activity';
      id: number;
      label: string;
    };

function CrmWorkspace() {
  const { user, profile, logout } = useAuth();
  const { t } = useLanguage();

  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  const [companies, setCompanies] = useState<Company[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);

  const [loadingData, setLoadingData] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedEntity, setSelectedEntity] = useState<SelectedEntity | null>(null);
  const [modal, setModal] = useState<ModalState | null>(null);
  const [modalSaving, setModalSaving] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((current) => (current === message ? null : current));
    }, 3200);
  }, []);

  const fetchWorkspace = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoadingData(true);
      setLoadError(null);
      try {
        const data = await crmApi.getWorkspace();
        setCompanies(data.companies);
        setContacts(data.contacts);
        setDeals(data.deals);
        setActivities(data.activities);
      } catch (error: unknown) {
        setLoadError(error instanceof Error ? error.message : t.toasts.loadError);
      } finally {
        setLoadingData(false);
        setRefreshing(false);
      }
    },
    [t.toasts.loadError]
  );

  useEffect(() => {
    fetchWorkspace(false);
  }, [fetchWorkspace]);

  const handleSeedDemo = async () => {
    setSeeding(true);
    setLoadError(null);
    try {
      const data = await crmApi.seedWorkspace();
      setCompanies(data.companies);
      setContacts(data.contacts);
      setDeals(data.deals);
      setActivities(data.activities);
      showToast(t.toasts.seedSuccess);
    } catch (error: unknown) {
      setLoadError(error instanceof Error ? error.message : t.toasts.seedError);
    } finally {
      setSeeding(false);
    }
  };

  // Deal stage quick update (optimistic with rollback)
  const handleMoveDealStage = async (deal: Deal, nextStage: DealStage) => {
    if (deal.stage === nextStage) return;
    const stageMeta = DEAL_STAGES.find((s) => s.id === nextStage);
    const nextProbability = stageMeta ? stageMeta.defaultProbability : deal.probability;

    const previousDeals = deals;
    setDeals((curr) =>
      curr.map((d) =>
        d.id === deal.id
          ? { ...d, stage: nextStage, probability: nextProbability }
          : d
      )
    );

    try {
      const updated = await crmApi.updateDeal(deal.id, {
        stage: nextStage,
        probability: nextProbability,
      });
      setDeals((curr) => curr.map((d) => (d.id === updated.id ? updated : d)));
      showToast(t.toasts.stageUpdated(t.enums.dealStages[nextStage]));
    } catch (error: unknown) {
      setDeals(previousDeals);
      setLoadError(
        error instanceof Error ? error.message : t.toasts.moveDealError
      );
    }
  };

  // Activity completion toggle (optimistic with rollback)
  const handleToggleActivity = async (activity: Activity) => {
    const nextCompleted = !activity.completed;
    const previous = activities;
    setActivities((curr) =>
      curr.map((a) =>
        a.id === activity.id ? { ...a, completed: nextCompleted } : a
      )
    );

    try {
      const updated = await crmApi.updateActivity(activity.id, {
        completed: nextCompleted,
      });
      setActivities((curr) =>
        curr.map((a) => (a.id === updated.id ? updated : a))
      );
    } catch (error: unknown) {
      setActivities(previous);
      setLoadError(
        error instanceof Error ? error.message : t.toasts.activityUpdateError
      );
    }
  };

  // Submit handlers for modals
  const handleSaveCompany = async (payload: Record<string, unknown>) => {
    setModalSaving(true);
    setModalError(null);
    try {
      if (modal?.type === 'company' && modal.initial) {
        const updated = await crmApi.updateCompany(modal.initial.id, payload);
        setCompanies((curr) =>
          curr.map((c) => (c.id === updated.id ? updated : c))
        );
        showToast(t.toasts.companyUpdated);
      } else {
        const created = await crmApi.createCompany(payload);
        setCompanies((curr) => [created, ...curr]);
        showToast(t.toasts.companyCreated);
      }
      setModal(null);
    } catch (error: unknown) {
      setModalError(
        error instanceof Error ? error.message : t.toasts.companySaveError
      );
    } finally {
      setModalSaving(false);
    }
  };

  const handleSaveContact = async (payload: Record<string, unknown>) => {
    setModalSaving(true);
    setModalError(null);
    try {
      if (modal?.type === 'contact' && modal.initial) {
        const updated = await crmApi.updateContact(modal.initial.id, payload);
        setContacts((curr) =>
          curr.map((c) => (c.id === updated.id ? updated : c))
        );
        showToast(t.toasts.contactUpdated);
      } else {
        const created = await crmApi.createContact(payload);
        setContacts((curr) => [created, ...curr]);
        showToast(t.toasts.contactCreated);
      }
      setModal(null);
    } catch (error: unknown) {
      setModalError(
        error instanceof Error ? error.message : t.toasts.contactSaveError
      );
    } finally {
      setModalSaving(false);
    }
  };

  const handleBulkContactsImported = (result: BulkContactImportResult) => {
    if (result.companies.length > 0) {
      setCompanies((curr) => [...result.companies, ...curr]);
    }
    if (result.contacts.length > 0) {
      setContacts((curr) => [...result.contacts, ...curr]);
    }
    if (result.importedCount === 0 && result.skippedCount > 0) {
      showToast(t.contacts.importModal.toastAllSkipped(result.skippedCount));
    } else {
      showToast(
        t.contacts.importModal.toastSuccess(
          result.importedCount,
          result.companiesCreatedCount,
          result.skippedCount
        )
      );
    }
  };

  const handleBulkCompaniesImported = (result: BulkCompanyImportResult) => {
    if (result.companies.length > 0) {
      setCompanies((curr) => [...result.companies, ...curr]);
    }
    if (result.importedCount === 0 && result.skippedCount > 0) {
      showToast(t.companies.importModal.toastAllSkipped(result.skippedCount));
    } else {
      showToast(
        t.companies.importModal.toastSuccess(
          result.importedCount,
          result.skippedCount
        )
      );
    }
  };

  const handleSaveDeal = async (payload: Record<string, unknown>) => {
    setModalSaving(true);
    setModalError(null);
    try {
      if (modal?.type === 'deal' && modal.initial) {
        const updated = await crmApi.updateDeal(modal.initial.id, payload);
        setDeals((curr) => curr.map((d) => (d.id === updated.id ? updated : d)));
        showToast(t.toasts.dealUpdated);
      } else {
        const created = await crmApi.createDeal(payload);
        setDeals((curr) => [created, ...curr]);
        showToast(t.toasts.dealCreated);
      }
      setModal(null);
    } catch (error: unknown) {
      setModalError(
        error instanceof Error ? error.message : t.toasts.dealSaveError
      );
    } finally {
      setModalSaving(false);
    }
  };

  const handleSaveActivity = async (payload: Record<string, unknown>) => {
    setModalSaving(true);
    setModalError(null);
    try {
      if (modal?.type === 'activity' && modal.initial) {
        const updated = await crmApi.updateActivity(modal.initial.id, payload);
        setActivities((curr) =>
          curr.map((a) => (a.id === updated.id ? updated : a))
        );
        showToast(t.toasts.activityUpdated);
      } else {
        const created = await crmApi.createActivity(payload);
        setActivities((curr) => [created, ...curr]);
        showToast(t.toasts.activityCreated);
      }
      setModal(null);
    } catch (error: unknown) {
      setModalError(
        error instanceof Error ? error.message : t.toasts.activitySaveError
      );
    } finally {
      setModalSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (modal?.type !== 'delete') return;
    setModalSaving(true);
    try {
      if (modal.entityKind === 'company') {
        await crmApi.deleteCompany(modal.id);
        setCompanies((curr) => curr.filter((c) => c.id !== modal.id));
        setContacts((curr) =>
          curr.map((c) => (c.companyId === modal.id ? { ...c, companyId: null } : c))
        );
        setDeals((curr) =>
          curr.map((d) => (d.companyId === modal.id ? { ...d, companyId: null } : d))
        );
        setActivities((curr) =>
          curr.map((a) => (a.companyId === modal.id ? { ...a, companyId: null } : a))
        );
      } else if (modal.entityKind === 'contact') {
        await crmApi.deleteContact(modal.id);
        setContacts((curr) => curr.filter((c) => c.id !== modal.id));
        setDeals((curr) =>
          curr.map((d) => (d.contactId === modal.id ? { ...d, contactId: null } : d))
        );
        setActivities((curr) =>
          curr.map((a) => (a.contactId === modal.id ? { ...a, contactId: null } : a))
        );
      } else if (modal.entityKind === 'deal') {
        await crmApi.deleteDeal(modal.id);
        setDeals((curr) => curr.filter((d) => d.id !== modal.id));
        setActivities((curr) =>
          curr.map((a) => (a.dealId === modal.id ? { ...a, dealId: null } : a))
        );
      } else if (modal.entityKind === 'activity') {
        await crmApi.deleteActivity(modal.id);
        setActivities((curr) => curr.filter((a) => a.id !== modal.id));
      }

      if (
        selectedEntity &&
        selectedEntity.kind === modal.entityKind &&
        selectedEntity.id === modal.id
      ) {
        setSelectedEntity(null);
      }
      setModal(null);
      showToast(t.toasts.recordDeleted);
    } catch (error: unknown) {
      setLoadError(error instanceof Error ? error.message : t.toasts.deleteError);
      setModal(null);
    } finally {
      setModalSaving(false);
    }
  };

  const tabLabels: Record<NavTab, string> = {
    dashboard: t.nav.dashboard,
    deals: t.nav.deals,
    contacts: t.nav.contacts,
    companies: t.nav.companies,
    activities: t.nav.activities,
    campaigns: t.nav.campaigns,
  };

  const navItems: {
    id: NavTab;
    label: string;
    icon: typeof LayoutDashboard;
    count?: number;
  }[] = [
    { id: 'dashboard', label: t.nav.dashboard, icon: LayoutDashboard },
    { id: 'deals', label: t.nav.deals, icon: Kanban, count: deals.length },
    { id: 'contacts', label: t.nav.contacts, icon: Users, count: contacts.length },
    { id: 'companies', label: t.nav.companies, icon: Building2, count: companies.length },
    {
      id: 'activities',
      label: t.nav.activities,
      icon: CheckSquare,
      count: activities.filter((a) => !a.completed).length,
    },
    { id: 'campaigns', label: t.nav.campaigns, icon: Mail },
  ];

  const handlePrimaryHeaderAction = () => {
    setModalError(null);
    if (activeTab === 'companies') setModal({ type: 'company' });
    else if (activeTab === 'contacts') setModal({ type: 'contact' });
    else if (activeTab === 'activities') setModal({ type: 'activity' });
    else setModal({ type: 'deal' });
  };

  const primaryHeaderLabel =
    activeTab === 'companies'
      ? t.header.newCompany
      : activeTab === 'contacts'
        ? t.header.newContact
        : activeTab === 'activities'
          ? t.header.newActivity
          : t.header.newDeal;

  const sidebarContent = (
    <div className="h-full flex flex-col bg-white border-r border-slate-200 w-60">
      <div className="h-15 px-5 border-b border-slate-200 flex items-center justify-between shrink-0">
        <span className="text-lg font-bold tracking-tight text-slate-900 font-display whitespace-nowrap">
          {t.appName}
        </span>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          aria-label={t.nav.closeMenu}
          className="lg:hidden p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav aria-label={t.nav.mainAria} className="flex-1 p-3 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                setMobileNavOpen(false);
              }}
              className={`w-full flex items-center justify-between px-3 py-2 text-sm rounded-md transition-colors cursor-pointer ${
                active
                  ? 'bg-slate-100 text-slate-900 font-semibold'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-medium'
              }`}
            >
              <span className="flex items-center gap-2.5 truncate">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    active ? 'text-blue-700' : 'text-slate-400'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.count !== undefined && (
                <span className="text-xs font-mono tabular-nums text-slate-400 shrink-0">
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Account Footer */}
      <div className="p-3 border-t border-slate-200 shrink-0">
        <button
          type="button"
          onClick={() => {
            setProfileModalOpen(true);
            setMobileNavOpen(false);
          }}
          title={t.profile.editProfile}
          className="w-full flex items-center gap-2.5 px-2 py-2 rounded-md hover:bg-slate-50 transition-colors text-left cursor-pointer"
        >
          {user?.photoURL ? (
            <img
              src={user.photoURL}
              alt={profile?.displayName || user.displayName || t.nav.userProfileAlt}
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-md object-cover border border-slate-200 shrink-0"
            />
          ) : (
            <span className="w-8 h-8 rounded-md bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold flex items-center justify-center shrink-0">
              {getInitials(
                profile?.displayName || user?.displayName || user?.email || 'U'
              )}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-slate-900 truncate">
              {profile?.displayName || user?.displayName || t.nav.salesAccount}
            </p>
            <p className="text-[11px] text-slate-500 truncate">
              {profile?.companyName || user?.email}
            </p>
          </div>
          <UserCog className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        </button>
        <button
          type="button"
          onClick={logout}
          className="mt-1 w-full flex items-center gap-2 px-2.5 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-md transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span>{t.nav.signOut}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-slate-900/40"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setMobileNavOpen(false);
          }}
        >
          {sidebarContent}
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar: Breadcrumb on left, refresh + language switcher + primary action on right */}
        <header className="h-15 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label={t.nav.openMenu}
              className="lg:hidden p-1.5 text-slate-600 hover:bg-slate-100 rounded-md cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline whitespace-nowrap">
                {t.appName}
              </span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="font-semibold text-slate-900 truncate">
                {tabLabels[activeTab]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => fetchWorkspace(true)}
              disabled={refreshing}
              aria-label={t.header.refreshData}
              title={t.header.refreshData}
              className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw
                className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`}
              />
            </button>

            <LanguageToggleButton />

            {activeTab === 'dashboard' && (
              <button
                type="button"
                onClick={handlePrimaryHeaderAction}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{primaryHeaderLabel}</span>
              </button>
            )}
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">
          {loadError && (
            <div
              role="alert"
              className="mb-6 px-4 py-3 bg-red-50 border border-red-200 rounded-lg flex items-center justify-between gap-4 text-sm text-red-800"
            >
              <span>{loadError}</span>
              <button
                type="button"
                onClick={() => setLoadError(null)}
                aria-label={t.header.dismissAlert}
                className="text-red-600 hover:text-red-900 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {loadingData ? (
            <div className="space-y-6 animate-pulse">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-28 bg-white border border-slate-200 rounded-lg"
                  />
                ))}
              </div>
              <div className="h-72 bg-white border border-slate-200 rounded-lg" />
            </div>
          ) : (
            <>
              {activeTab === 'dashboard' && (
                <DashboardView
                  companies={companies}
                  contacts={contacts}
                  deals={deals}
                  activities={activities}
                  seeding={seeding}
                  onSeedDemo={handleSeedDemo}
                  onToggleActivity={handleToggleActivity}
                  onSelectDeal={(deal) =>
                    setSelectedEntity({ kind: 'deal', id: deal.id })
                  }
                  onOpenNewDeal={() => {
                    setModalError(null);
                    setModal({ type: 'deal' });
                  }}
                  onOpenNewActivity={() => {
                    setModalError(null);
                    setModal({ type: 'activity' });
                  }}
                  onNavigate={(tab) => setActiveTab(tab)}
                />
              )}

              {activeTab === 'deals' && (
                <DealsView
                  deals={deals}
                  companies={companies}
                  contacts={contacts}
                  onSelectDeal={(deal) =>
                    setSelectedEntity({ kind: 'deal', id: deal.id })
                  }
                  onMoveStage={handleMoveDealStage}
                  onOpenNewDeal={(defaultStage) => {
                    setModalError(null);
                    setModal({ type: 'deal', defaultStage });
                  }}
                />
              )}

              {activeTab === 'contacts' && (
                <ContactsView
                  contacts={contacts}
                  companies={companies}
                  onSelectContact={(contact) =>
                    setSelectedEntity({ kind: 'contact', id: contact.id })
                  }
                  onOpenNewContact={() => {
                    setModalError(null);
                    setModal({ type: 'contact' });
                  }}
                  onBulkImported={handleBulkContactsImported}
                />
              )}

              {activeTab === 'companies' && (
                <CompaniesView
                  companies={companies}
                  contacts={contacts}
                  deals={deals}
                  onSelectCompany={(company) =>
                    setSelectedEntity({ kind: 'company', id: company.id })
                  }
                  onOpenNewCompany={() => {
                    setModalError(null);
                    setModal({ type: 'company' });
                  }}
                  onBulkImported={handleBulkCompaniesImported}
                />
              )}

              {activeTab === 'activities' && (
                <ActivitiesView
                  activities={activities}
                  companies={companies}
                  contacts={contacts}
                  deals={deals}
                  onToggleActivity={handleToggleActivity}
                  onEditActivity={(activity) => {
                    setModalError(null);
                    setModal({ type: 'activity', initial: activity });
                  }}
                  onDeleteActivity={(activity) =>
                    setModal({
                      type: 'delete',
                      entityKind: 'activity',
                      id: activity.id,
                      label: activity.subject,
                    })
                  }
                  onOpenNewActivity={() => {
                    setModalError(null);
                    setModal({ type: 'activity' });
                  }}
                />
              )}

              {activeTab === 'campaigns' && (
                <CampaignsView
                  companies={companies}
                  contacts={contacts}
                  onNotify={showToast}
                  onRefreshContacts={() => fetchWorkspace(true)}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* 360° Slide-Over Detail Drawer */}
      <DetailDrawer
        selected={selectedEntity}
        companies={companies}
        contacts={contacts}
        deals={deals}
        activities={activities}
        onClose={() => setSelectedEntity(null)}
        onSelectEntity={(entity) => setSelectedEntity(entity)}
        onEditCompany={(company) => {
          setModalError(null);
          setModal({ type: 'company', initial: company });
        }}
        onDeleteCompany={(company) =>
          setModal({
            type: 'delete',
            entityKind: 'company',
            id: company.id,
            label: company.name,
          })
        }
        onEditContact={(contact) => {
          setModalError(null);
          setModal({ type: 'contact', initial: contact });
        }}
        onDeleteContact={(contact) =>
          setModal({
            type: 'delete',
            entityKind: 'contact',
            id: contact.id,
            label: `${contact.firstName} ${contact.lastName}`,
          })
        }
        onEditDeal={(deal) => {
          setModalError(null);
          setModal({ type: 'deal', initial: deal });
        }}
        onDeleteDeal={(deal) =>
          setModal({
            type: 'delete',
            entityKind: 'deal',
            id: deal.id,
            label: deal.title,
          })
        }
        onMoveDealStage={handleMoveDealStage}
        onToggleActivity={handleToggleActivity}
        onAddLinkedActivity={(links) => {
          setModalError(null);
          setModal({ type: 'activity', ...links });
        }}
        onAddLinkedDeal={(links) => {
          setModalError(null);
          setModal({ type: 'deal', ...links });
        }}
        onAddLinkedContact={(companyId) => {
          setModalError(null);
          setModal({ type: 'contact', defaultCompanyId: companyId });
        }}
      />

      {/* Entity Create/Edit & Delete Modals */}
      {modal?.type === 'company' && (
        <CompanyModal
          initial={modal.initial}
          saving={modalSaving}
          error={modalError}
          onClose={() => setModal(null)}
          onSubmit={handleSaveCompany}
        />
      )}

      {modal?.type === 'contact' && (
        <ContactModal
          initial={modal.initial}
          defaultCompanyId={modal.defaultCompanyId}
          companies={companies}
          saving={modalSaving}
          error={modalError}
          onClose={() => setModal(null)}
          onSubmit={handleSaveContact}
        />
      )}

      {modal?.type === 'deal' && (
        <DealModal
          initial={modal.initial}
          defaultStage={modal.defaultStage}
          defaultCompanyId={modal.defaultCompanyId}
          defaultContactId={modal.defaultContactId}
          companies={companies}
          contacts={contacts}
          saving={modalSaving}
          error={modalError}
          onClose={() => setModal(null)}
          onSubmit={handleSaveDeal}
        />
      )}

      {modal?.type === 'activity' && (
        <ActivityModal
          initial={modal.initial}
          defaultCompanyId={modal.defaultCompanyId}
          defaultContactId={modal.defaultContactId}
          defaultDealId={modal.defaultDealId}
          companies={companies}
          contacts={contacts}
          deals={deals}
          saving={modalSaving}
          error={modalError}
          onClose={() => setModal(null)}
          onSubmit={handleSaveActivity}
        />
      )}

      {modal?.type === 'delete' && (
        <ConfirmDeleteModal
          title={t.toasts.confirmDeleteTitle}
          message={t.toasts.confirmDeleteMessage(modal.label)}
          deleting={modalSaving}
          onClose={() => setModal(null)}
          onConfirm={handleConfirmDelete}
        />
      )}

      {profileModalOpen && (
        <ProfileModal
          onClose={() => setProfileModalOpen(false)}
          onSaved={showToast}
        />
      )}

      {/* Subtle Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 bg-slate-900 text-white text-xs font-medium rounded-lg shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

function AppGate() {
  const { user, loading } = useAuth();
  const { t } = useLanguage();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-lg font-bold tracking-tight text-slate-900 font-display">
            {t.appName}
          </p>
          <p className="text-xs text-slate-500 mt-2">{t.loadingWorkspace}</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginView />;
  }

  return <CrmWorkspace />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <AuthProvider>
          <AppGate />
        </AuthProvider>
      </LanguageProvider>
    </ErrorBoundary>
  );
}
