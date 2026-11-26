import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type {
  ActivityType,
  CampaignAudience,
  CampaignStatus,
  CampaignTemplateStyle,
  CompanyStatus,
  ContactSource,
  ContactStatus,
  DealPriority,
  DealStage,
} from '../types/crm.ts';
import {
  formatCompactCurrency as baseFormatCompactCurrency,
  formatCurrency as baseFormatCurrency,
  formatDate as baseFormatDate,
  formatDateTime as baseFormatDateTime,
} from '../lib/format.ts';

export type Language = 'es' | 'en';

const STORAGE_KEY = 'v-rtice-lang';

export interface Translations {
  appName: string;
  documentTitle: string;
  isoCode: 'ES' | 'EN';
  toggleAriaLabel: string;
  toggleTitle: string;
  loadingWorkspace: string;
  auth: {
    popupClosed: string;
    popupBlocked: string;
    genericError: string;
  };
  login: {
    eyebrow: string;
    headline: string;
    subtitle: string;
    connectingGoogle: string;
    continueGoogle: string;
    feature1Title: string;
    feature1Desc: string;
    feature2Title: string;
    feature2Desc: string;
    feature3Title: string;
    feature3Desc: string;
    feature4Title: string;
    feature4Desc: string;
    footerNote: string;
    heroAlt: string;
    heroQuote: string;
    heroTag1: string;
    heroTag2: string;
    heroTag3: string;
  };
  nav: {
    mainAria: string;
    closeMenu: string;
    openMenu: string;
    dashboard: string;
    deals: string;
    contacts: string;
    companies: string;
    activities: string;
    campaigns: string;
    salesAccount: string;
    userProfileAlt: string;
    signOut: string;
  };
  header: {
    refreshData: string;
    newCompany: string;
    newContact: string;
    newActivity: string;
    newDeal: string;
    dismissAlert: string;
  };
  toasts: {
    loadError: string;
    seedSuccess: string;
    seedError: string;
    stageUpdated: (stage: string) => string;
    moveDealError: string;
    activityUpdateError: string;
    companyUpdated: string;
    companyCreated: string;
    companySaveError: string;
    contactUpdated: string;
    contactCreated: string;
    contactSaveError: string;
    dealUpdated: string;
    dealCreated: string;
    dealSaveError: string;
    activityUpdated: string;
    activityCreated: string;
    activitySaveError: string;
    recordDeleted: string;
    deleteError: string;
    confirmDeleteTitle: string;
    confirmDeleteMessage: (label: string) => string;
  };
  common: {
    cancel: string;
    save: string;
    saving: string;
    saveChanges: string;
    delete: string;
    deleting: string;
    edit: string;
    add: string;
    all: string;
    allFem: string;
    allMasc: string;
    none: string;
    noneMasc: string;
    clearFilters: string;
    clearSearch: string;
    exportCsv: string;
    notes: string;
    overdue: string;
    completed: string;
    ofWord: string;
    closeWindow: string;
  };
  enums: {
    dealStages: Record<DealStage, string>;
    companyStatus: Record<CompanyStatus, string>;
    contactStatus: Record<ContactStatus, string>;
    contactSource: Record<ContactSource, string>;
    dealPriority: Record<DealPriority, string>;
    activityType: Record<ActivityType, string>;
    industries: Record<string, string>;
    campaignAudience: Record<CampaignAudience, string>;
    campaignTemplate: Record<CampaignTemplateStyle, string>;
    campaignStatus: Record<CampaignStatus, string>;
    recipientStatus: Record<'pendiente' | 'enviado' | 'simulado' | 'error', string>;
  };
  dashboard: {
    emptyEyebrow: string;
    emptyTitle: string;
    emptyDesc: string;
    loadingDemo: string;
    loadDemo: string;
    createFirstDeal: string;
    kpiAria: string;
    activePipeline: string;
    openDealSingular: string;
    openDealPlural: string;
    wonRevenue: string;
    closedDealSingular: string;
    closedDealPlural: string;
    weightedForecast: string;
    adjustedByProb: string;
    winRate: string;
    wonOfClosed: (won: number, closed: number) => string;
    noClosedYet: string;
    salesVolumeTitle: string;
    salesVolumeSubtitle: string;
    volumeModeAria: string;
    total: string;
    weighted: string;
    viewPipeline: string;
    inProgress: string;
    won: string;
    lost: string;
    totalDealsCount: (count: number) => string;
    tooltipTotalAmount: string;
    tooltipWeightedAmount: string;
    tooltipWeighted: string;
    tooltipDeals: string;
    funnelTitle: string;
    funnelSubtitle: string;
    netConversion: string;
    funnelEmpty: string;
    registerNewDeal: string;
    funnelTooltipReached: string;
    funnelTooltipVolume: string;
    funnelTooltipGlobalConv: string;
    funnelTooltipStepConv: string;
    funnelColStage: string;
    funnelColDeals: string;
    funnelColVolume: string;
    funnelColConv: string;
    upcomingActivities: string;
    newActivity: string;
    noUpcomingActivities: string;
    markCompletedAria: (subject: string) => string;
    priorityDeals: string;
    viewAll: string;
    noOpenDeals: string;
    noCompany: string;
    probShort: string;
    portfolioTitle: string;
    portfolioSubtitle: string;
    companiesLabel: string;
    clientsCount: (n: number) => string;
    contactsLabel: string;
    qualifiedCount: (n: number) => string;
    dealsLabel: string;
    openCount: (n: number) => string;
    pendingLabel: string;
    overdueCount: (n: number) => string;
  };
  deals: {
    searchPlaceholder: string;
    filterPriorityAria: string;
    switchViewAria: string;
    board: string;
    table: string;
    newDeal: string;
    addDealInStageAria: (stage: string) => string;
    noDealsInStage: string;
    unassignedAccount: string;
    noDealsFiltered: string;
    colDeal: string;
    colCompany: string;
    colStage: string;
    colPriority: string;
    colAmount: string;
    colProb: string;
    colClose: string;
    changeStageAria: (title: string) => string;
    csvFilename: string;
    csvHeaders: string[];
  };
  contacts: {
    searchPlaceholder: string;
    searchAria: string;
    entityLabel: string;
    filterStatusAria: string;
    newContact: string;
    emptyDatabase: string;
    noMatches: (query: string) => string;
    colContact: string;
    colCompany: string;
    colEmailPhone: string;
    colStatus: string;
    colSource: string;
    colLastContact: string;
    csvFilename: string;
    csvHeaders: string[];
  };
  companies: {
    searchPlaceholder: string;
    searchAria: string;
    entityLabel: string;
    filterStatusAria: string;
    newCompany: string;
    emptyDatabase: string;
    noMatches: (query: string) => string;
    colCompany: string;
    colIndustry: string;
    colLocation: string;
    colStatus: string;
    colContacts: string;
    colPipeline: string;
    colRevenue: string;
    csvFilename: string;
    csvHeaders: string[];
  };
  activities: {
    searchPlaceholder: string;
    filterStatusAria: string;
    statusPending: string;
    statusCompleted: string;
    statusAll: string;
    filterTypeAria: string;
    allTypes: string;
    newActivity: string;
    emptyFiltered: string;
    logActivity: string;
    reopenAria: (subject: string) => string;
    completeAria: (subject: string) => string;
    editAria: (subject: string) => string;
    deleteAria: (subject: string) => string;
  };
  campaigns: {
    sectionsAria: string;
    tabList: string;
    tabEdit: string;
    tabCompose: string;
    tabSettings: string;
    newCampaign: string;
    closeError: string;
    loadError: string;
    kpiTotal: string;
    kpiScheduled: string;
    kpiProcessed: string;
    kpiReachableClients: string;
    ofContacts: (n: number) => string;
    filterStatusAria: string;
    filterAll: string;
    filterDrafts: string;
    filterScheduled: string;
    filterSent: string;
    testModeBanner: string;
    emptyNone: string;
    emptyCategory: string;
    createFirst: string;
    colCampaignSubject: string;
    colAudience: string;
    colStatus: string;
    colScheduleSend: string;
    colRecipients: string;
    colActions: string;
    industryPrefix: string;
    testRecordBadge: string;
    unscheduled: string;
    errShort: string;
    sendNowTitle: string;
    sending: string;
    send: string;
    pause: string;
    reportTitle: string;
    report: string;
    editAria: (name: string) => string;
    deleteAria: (name: string) => string;
    editorEditTitle: string;
    editorNewTitle: string;
    editorSubtitle: string;
    backToList: string;
    internalNameLabel: string;
    internalNamePlaceholder: string;
    templateStyleLabel: string;
    recipientsHeading: string;
    validRecipientSingular: string;
    validRecipientPlural: string;
    segmentLabel: string;
    industryLabel: string;
    allIndustries: string;
    includesPrefix: string;
    andMore: (n: number) => string;
    noSegmentContacts: string;
    subjectLabel: string;
    subjectPlaceholder: string;
    headlineLabel: string;
    headlinePlaceholder: string;
    previewTextLabel: string;
    previewTextPlaceholder: string;
    bodyLabel: string;
    ctaLabelField: string;
    ctaLabelPlaceholder: string;
    ctaUrlField: string;
    ctaUrlPlaceholder: string;
    scheduleHeading: string;
    whenToSendAria: string;
    planScheduleTitle: string;
    planScheduleDesc: string;
    planNowTitle: string;
    planNowDesc: string;
    planDraftTitle: string;
    planDraftDesc: string;
    scheduledDateLabel: string;
    processing: string;
    sendToCount: (n: number) => string;
    scheduleSendBtn: string;
    saveDraftBtn: string;
    previewTitle: string;
    previewSample: string;
    previewFrom: string;
    previewDefaultSender: string;
    previewSubject: string;
    previewNoSubject: string;
    previewDefaultHeadline: string;
    previewDefaultBody: string;
    previewDefaultUnsubscribe: string;
    previewSampleJobTitle: string;
    settingsTitle: string;
    settingsSubtitle: string;
    senderNameLabel: string;
    senderNamePlaceholder: string;
    replyToLabel: string;
    replyToPlaceholder: string;
    defaultTemplateLabel: string;
    batchSizeLabel: string;
    signatureLabel: string;
    signaturePlaceholder: string;
    footerAddressLabel: string;
    footerAddressPlaceholder: string;
    unsubscribeLabel: string;
    saveSettingsBtn: string;
    smtpSidebarTitle: string;
    smtpConfiguredDesc: string;
    smtpUnconfiguredDesc: string;
    smtpSecretsHeading: string;
    reportModalTitle: (name: string) => string;
    reportProcessedSummary: (sent: number, total: number, mode: string) => string;
    deliveryModeSmtp: string;
    deliveryModeTest: string;
    closeReportAria: string;
    loadingReport: string;
    noDeliveryLogs: string;
    reportColRecipient: string;
    reportColEmail: string;
    reportColStatus: string;
    reportColDate: string;
    deleteModalTitle: string;
    deleteModalMessage: (name: string) => string;
    valNoValidContacts: string;
    valSelectDate: string;
    valInvalidDate: string;
    valFutureDate: string;
    toastSentSmtp: (n: number) => string;
    toastSentTest: (n: number) => string;
    toastScheduled: (dt: string) => string;
    toastDraftSaved: string;
    toastSaveError: string;
    toastSendError: string;
    toastScheduleCancelled: string;
    toastCancelError: string;
    toastReportError: string;
    toastDeleted: string;
    toastDeleteError: string;
    toastSettingsSaved: string;
    toastSettingsError: string;
    defaultNewSubject: string;
    defaultNewPreview: string;
    defaultNewHeadline: string;
    defaultNewBody: string;
    defaultNewCta: string;
  };
  drawer: {
    recordDetailAria: string;
    companySheet: string;
    contactSheet: string;
    dealSheet: string;
    deleteRecordAria: string;
    closePanelAria: string;
    historyAndActivities: (count: number) => string;
    logAction: string;
    noActivitiesYet: string;
    toggleActivityAria: (subject: string) => string;
    phone: string;
    website: string;
    employees: string;
    annualRevenue: string;
    contactsHeading: (count: number) => string;
    noLinkedContacts: string;
    dealsHeading: (count: number) => string;
    newDeal: string;
    noLinkedDeals: string;
    email: string;
    status: string;
    source: string;
    pipelineStage: string;
    company: string;
    primaryContact: string;
    probability: string;
    expectedClose: string;
    priority: string;
    weightedValue: string;
    negotiationNotes: string;
  };
  modals: {
    editCompany: string;
    newCompany: string;
    companyNameLabel: string;
    companyNamePlaceholder: string;
    industryLabel: string;
    statusLabel: string;
    websiteLabel: string;
    websitePlaceholder: string;
    phoneLabel: string;
    phoneCompanyPlaceholder: string;
    cityLabel: string;
    cityPlaceholder: string;
    countryLabel: string;
    countryPlaceholder: string;
    defaultCountry: string;
    employeesLabel: string;
    annualRevenueLabel: string;
    companyNotesPlaceholder: string;
    createCompanyBtn: string;
    editContact: string;
    newContact: string;
    firstNameLabel: string;
    lastNameLabel: string;
    companyLabel: string;
    noAssignedCompany: string;
    jobTitleLabel: string;
    jobTitlePlaceholder: string;
    emailLabel: string;
    emailPlaceholder: string;
    sourceLabel: string;
    contactNotesPlaceholder: string;
    createContactBtn: string;
    editDeal: string;
    newDeal: string;
    dealTitleLabel: string;
    dealTitlePlaceholder: string;
    noCompanyOption: string;
    primaryContactLabel: string;
    noContactOption: string;
    amountLabel: string;
    currencyLabel: string;
    probabilityLabel: string;
    stageLabel: string;
    priorityLabel: string;
    expectedCloseLabel: string;
    dealNotesLabel: string;
    dealNotesPlaceholder: string;
    createDealBtn: string;
    editActivity: string;
    newActivity: string;
    typeLabel: string;
    dateLabel: string;
    timeLabel: string;
    subjectLabel: string;
    subjectPlaceholder: string;
    descriptionLabel: string;
    descriptionPlaceholder: string;
    dealLabel: string;
    markCompletedLabel: string;
    saveActivityBtn: string;
  };
}

const ES_TRANSLATIONS: Translations = {
  appName: 'V-rtice',
  documentTitle: 'V-rtice CRM — Gestión Comercial y Pipeline de Ventas',
  isoCode: 'ES',
  toggleAriaLabel: 'Cambiar idioma a inglés (EN)',
  toggleTitle: 'Switch to English (EN)',
  loadingWorkspace: 'Cargando espacio de trabajo...',
  auth: {
    popupClosed:
      'Se cerró la ventana de acceso antes de completar el inicio de sesión.',
    popupBlocked:
      'El navegador bloqueó la ventana emergente. Permite ventanas emergentes e inténtalo de nuevo.',
    genericError:
      'No se pudo completar el acceso con Google. Inténtalo de nuevo.',
  },
  login: {
    eyebrow: 'Gestión comercial B2B',
    headline:
      'Control total de tu cartera, oportunidades y seguimiento comercial.',
    subtitle:
      'Centraliza empresas, contactos, pipeline de ventas y tareas diarias en un entorno privado sincronizado en la nube.',
    connectingGoogle: 'Conectando con Google...',
    continueGoogle: 'Continuar con Google',
    feature1Title: 'Pipeline visual',
    feature1Desc:
      'Etapas de venta, probabilidad de cierre y pronóstico ponderado.',
    feature2Title: 'Empresas 360°',
    feature2Desc:
      'Relaciona cada cuenta con sus contactos, ofertas e historial.',
    feature3Title: 'Cartera de contactos',
    feature3Desc:
      'Búsqueda instantánea, filtros por estado y exportación CSV.',
    feature4Title: 'Agenda comercial',
    feature4Desc: 'Llamadas, reuniones y tareas con control de vencimientos.',
    footerNote: 'Acceso protegido mediante autenticación de cuenta Google.',
    heroAlt:
      'Sala de reuniones moderna en arquitectura minimalista con luz natural',
    heroQuote:
      'Diseñado para equipos comerciales que necesitan claridad en cada etapa de negociación sin ruido innecesario.',
    heroTag1: 'Empresas y contactos',
    heroTag2: 'Tablero de oportunidades',
    heroTag3: 'Exportación CSV',
  },
  nav: {
    mainAria: 'Navegación principal',
    closeMenu: 'Cerrar menú',
    openMenu: 'Abrir navegación',
    dashboard: 'Resumen',
    deals: 'Oportunidades',
    contacts: 'Contactos',
    companies: 'Empresas',
    activities: 'Actividades',
    campaigns: 'Campañas',
    salesAccount: 'Cuenta comercial',
    userProfileAlt: 'Perfil de usuario',
    signOut: 'Cerrar sesión',
  },
  header: {
    refreshData: 'Actualizar datos',
    newCompany: 'Nueva empresa',
    newContact: 'Nuevo contacto',
    newActivity: 'Nueva actividad',
    newDeal: 'Nueva oportunidad',
    dismissAlert: 'Ocultar aviso',
  },
  toasts: {
    loadError: 'No se pudieron cargar los datos del CRM.',
    seedSuccess: 'Cartera de demostración cargada correctamente.',
    seedError: 'No se pudieron cargar los datos de ejemplo.',
    stageUpdated: (stage) => `Etapa actualizada a ${stage}.`,
    moveDealError: 'No se pudo mover la oportunidad.',
    activityUpdateError: 'No se pudo actualizar la actividad.',
    companyUpdated: 'Empresa actualizada.',
    companyCreated: 'Empresa creada.',
    companySaveError: 'Error al guardar la empresa.',
    contactUpdated: 'Contacto actualizado.',
    contactCreated: 'Contacto creado.',
    contactSaveError: 'Error al guardar el contacto.',
    dealUpdated: 'Oportunidad actualizada.',
    dealCreated: 'Oportunidad creada.',
    dealSaveError: 'Error al guardar la oportunidad.',
    activityUpdated: 'Actividad actualizada.',
    activityCreated: 'Actividad registrada.',
    activitySaveError: 'Error al guardar la actividad.',
    recordDeleted: 'Registro eliminado.',
    deleteError: 'No se pudo eliminar el registro.',
    confirmDeleteTitle: 'Confirmar eliminación',
    confirmDeleteMessage: (label) =>
      `¿Deseas eliminar "${label}" de forma permanente? Esta acción no se puede deshacer.`,
  },
  common: {
    cancel: 'Cancelar',
    save: 'Guardar',
    saving: 'Guardando...',
    saveChanges: 'Guardar cambios',
    delete: 'Eliminar',
    deleting: 'Eliminando...',
    edit: 'Editar',
    add: 'Añadir',
    all: 'Todos',
    allFem: 'Todas',
    allMasc: 'Todos',
    none: 'Ninguna',
    noneMasc: 'Ninguno',
    clearFilters: 'Limpiar filtros',
    clearSearch: 'Limpiar búsqueda',
    exportCsv: 'Exportar CSV',
    notes: 'Notas',
    overdue: 'Vencida',
    completed: 'Completada',
    ofWord: 'de',
    closeWindow: 'Cerrar ventana',
  },
  enums: {
    dealStages: {
      prospeccion: 'Prospección',
      calificacion: 'Calificación',
      propuesta: 'Propuesta',
      negociacion: 'Negociación',
      ganada: 'Ganada',
      perdida: 'Perdida',
    },
    companyStatus: {
      prospecto: 'Prospecto',
      cliente: 'Cliente',
      socio: 'Socio',
      inactivo: 'Inactivo',
    },
    contactStatus: {
      nuevo: 'Nuevo',
      contactado: 'Contactado',
      calificado: 'Calificado',
      cliente: 'Cliente',
      inactivo: 'Inactivo',
    },
    contactSource: {
      web: 'Sitio web',
      referido: 'Referido',
      linkedin: 'LinkedIn',
      evento: 'Evento',
      llamada_fria: 'Prospección directa',
      otro: 'Otro',
    },
    dealPriority: {
      baja: 'Baja',
      media: 'Media',
      alta: 'Alta',
    },
    activityType: {
      llamada: 'Llamada',
      correo: 'Correo',
      reunion: 'Reunión',
      tarea: 'Tarea',
      nota: 'Nota',
    },
    industries: {
      Tecnología: 'Tecnología',
      'Logística y Transporte': 'Logística y Transporte',
      'Energía y Sostenibilidad': 'Energía y Sostenibilidad',
      'Salud y Biotecnología': 'Salud y Biotecnología',
      'Manufactura Industrial': 'Manufactura Industrial',
      'Servicios Financieros': 'Servicios Financieros',
      'Construcción e Infraestructura': 'Construcción e Infraestructura',
      'Consultoría y Servicios': 'Consultoría y Servicios',
      'Comercio Minorista': 'Comercio Minorista',
      Educación: 'Educación',
    },
    campaignAudience: {
      clientes: 'Todos los clientes',
      todos: 'Todos los contactos con correo',
      calificados: 'Prospectos calificados',
      contactados: 'Contactos en seguimiento',
      nuevos: 'Nuevos contactos',
    },
    campaignTemplate: {
      editorial: 'Editorial limpio',
      corporativo: 'Corporativo sobrio',
      promocion: 'Promoción destacada',
    },
    campaignStatus: {
      borrador: 'Borrador',
      programada: 'Programada',
      enviando: 'Enviando',
      enviada: 'Enviada',
      parcial: 'Envío parcial',
      fallida: 'Fallida',
      cancelada: 'Cancelada',
    },
    recipientStatus: {
      pendiente: 'Pendiente',
      enviado: 'Enviado',
      simulado: 'Registrado (prueba)',
      error: 'Error',
    },
  },
  dashboard: {
    emptyEyebrow: 'Espacio de trabajo nuevo',
    emptyTitle: 'Tu CRM está listo para comenzar',
    emptyDesc:
      'Todavía no tienes empresas, contactos ni oportunidades registradas en tu cuenta. Puedes crear tu primera oportunidad ahora o cargar una cartera de ejemplo para explorar todas las vistas.',
    loadingDemo: 'Cargando cartera...',
    loadDemo: 'Cargar datos de demostración',
    createFirstDeal: 'Crear primera oportunidad',
    kpiAria: 'Indicadores comerciales',
    activePipeline: 'Pipeline activo',
    openDealSingular: 'oportunidad abierta',
    openDealPlural: 'oportunidades abiertas',
    wonRevenue: 'Ingresos ganados',
    closedDealSingular: 'negocio cerrado',
    closedDealPlural: 'negocios cerrados',
    weightedForecast: 'Pronóstico ponderado',
    adjustedByProb: 'Ajustado por probabilidad de cierre',
    winRate: 'Tasa de cierre',
    wonOfClosed: (won, closed) => `${won} ganadas de ${closed} cerradas`,
    noClosedYet: 'Sin cierres registrados aún',
    salesVolumeTitle: 'Volumen de ventas por etapa',
    salesVolumeSubtitle: 'Importe acumulado en cada fase del ciclo comercial',
    volumeModeAria: 'Modo de cálculo del volumen',
    total: 'Total',
    weighted: 'Ponderado',
    viewPipeline: 'Ver pipeline',
    inProgress: 'En curso',
    won: 'Ganada',
    lost: 'Perdida',
    totalDealsCount: (count) => `${count} oportunidades en total`,
    tooltipTotalAmount: 'Importe total',
    tooltipWeightedAmount: 'Importe ponderado',
    tooltipWeighted: 'Ponderado',
    tooltipDeals: 'Oportunidades',
    funnelTitle: 'Embudo de conversión',
    funnelSubtitle: 'Avance acumulado de oportunidades en los últimos 30 días',
    netConversion: 'Conversión neta',
    funnelEmpty: 'Sin oportunidades con actividad en los últimos 30 días.',
    registerNewDeal: 'Registrar nueva oportunidad',
    funnelTooltipReached: 'Oportunidades alcanzadas',
    funnelTooltipVolume: 'Volumen acumulado',
    funnelTooltipGlobalConv: 'Conversión global',
    funnelTooltipStepConv: 'Paso desde etapa anterior',
    funnelColStage: 'Etapa',
    funnelColDeals: 'Negocios',
    funnelColVolume: 'Volumen',
    funnelColConv: 'Conv.',
    upcomingActivities: 'Próximas actividades',
    newActivity: 'Nueva actividad',
    noUpcomingActivities: 'No tienes actividades pendientes en este momento.',
    markCompletedAria: (subject) => `Marcar como completada: ${subject}`,
    priorityDeals: 'Oportunidades prioritarias',
    viewAll: 'Ver todas',
    noOpenDeals: 'No hay oportunidades abiertas actualmente.',
    noCompany: 'Sin empresa',
    probShort: 'prob.',
    portfolioTitle: 'Estado de cartera',
    portfolioSubtitle: 'Registros activos en tu espacio',
    companiesLabel: 'Empresas',
    clientsCount: (n) => `${n} clientes`,
    contactsLabel: 'Contactos',
    qualifiedCount: (n) => `${n} calificados`,
    dealsLabel: 'Oportunidades',
    openCount: (n) => `${n} abiertas`,
    pendingLabel: 'Pendientes',
    overdueCount: (n) => `${n} vencidas`,
  },
  deals: {
    searchPlaceholder: 'Buscar oportunidad, empresa o contacto...',
    filterPriorityAria: 'Filtrar por prioridad',
    switchViewAria: 'Cambiar vista',
    board: 'Tablero',
    table: 'Tabla',
    newDeal: 'Nueva oportunidad',
    addDealInStageAria: (stage) => `Añadir oportunidad en ${stage}`,
    noDealsInStage: 'Sin oportunidades',
    unassignedAccount: 'Cuenta sin asignar',
    noDealsFiltered: 'No se encontraron oportunidades con los filtros actuales.',
    colDeal: 'Oportunidad',
    colCompany: 'Empresa',
    colStage: 'Etapa',
    colPriority: 'Prioridad',
    colAmount: 'Importe',
    colProb: 'Prob.',
    colClose: 'Cierre',
    changeStageAria: (title) => `Cambiar etapa de ${title}`,
    csvFilename: 'v-rtice_oportunidades.csv',
    csvHeaders: [
      'Oportunidad',
      'Empresa',
      'Contacto',
      'Importe',
      'Moneda',
      'Etapa',
      'Probabilidad (%)',
      'Prioridad',
      'Cierre previsto',
    ],
  },
  contacts: {
    searchPlaceholder: 'Buscar contacto por nombre, correo o empresa...',
    searchAria: 'Buscar contactos por nombre',
    entityLabel: 'contactos',
    filterStatusAria: 'Filtrar contactos por estado',
    newContact: 'Nuevo contacto',
    emptyDatabase: 'Aún no hay contactos registrados en tu base de datos.',
    noMatches: (query) => `No hay contactos que coincidan con "${query}".`,
    colContact: 'Contacto',
    colCompany: 'Empresa',
    colEmailPhone: 'Correo / Teléfono',
    colStatus: 'Estado',
    colSource: 'Origen',
    colLastContact: 'Último contacto',
    csvFilename: 'v-rtice_contactos.csv',
    csvHeaders: [
      'Nombre',
      'Apellidos',
      'Cargo',
      'Empresa',
      'Correo',
      'Teléfono',
      'Estado',
      'Origen',
    ],
  },
  companies: {
    searchPlaceholder: 'Buscar empresa por nombre, sector o ciudad...',
    searchAria: 'Buscar empresas por nombre',
    entityLabel: 'empresas',
    filterStatusAria: 'Filtrar empresas por estado',
    newCompany: 'Nueva empresa',
    emptyDatabase: 'Aún no hay empresas registradas en tu cuenta.',
    noMatches: (query) => `No hay empresas que coincidan con "${query}".`,
    colCompany: 'Empresa',
    colIndustry: 'Sector',
    colLocation: 'Ubicación',
    colStatus: 'Estado',
    colContacts: 'Contactos',
    colPipeline: 'Negocio',
    colRevenue: 'Facturación',
    csvFilename: 'v-rtice_empresas.csv',
    csvHeaders: [
      'Empresa',
      'Sector',
      'Estado',
      'Ciudad',
      'País',
      'Teléfono',
      'Sitio web',
      'Empleados',
      'Facturación anual',
      'Valor comercial',
    ],
  },
  activities: {
    searchPlaceholder: 'Buscar actividad o empresa...',
    filterStatusAria: 'Filtrar por estado de actividad',
    statusPending: 'Pendientes',
    statusCompleted: 'Completadas',
    statusAll: 'Todas',
    filterTypeAria: 'Filtrar por tipo de actividad',
    allTypes: 'Todos los tipos',
    newActivity: 'Nueva actividad',
    emptyFiltered: 'No hay actividades que mostrar para este filtro.',
    logActivity: 'Registrar actividad',
    reopenAria: (subject) => `Reabrir actividad: ${subject}`,
    completeAria: (subject) => `Completar actividad: ${subject}`,
    editAria: (subject) => `Editar actividad: ${subject}`,
    deleteAria: (subject) => `Eliminar actividad: ${subject}`,
  },
  campaigns: {
    sectionsAria: 'Secciones de campañas',
    tabList: 'Campañas',
    tabEdit: 'Editar campaña',
    tabCompose: 'Redactar y programar',
    tabSettings: 'Configuración',
    newCampaign: 'Nueva campaña',
    closeError: 'Cerrar error',
    loadError: 'No se pudieron cargar las campañas de correo.',
    kpiTotal: 'Campañas totales',
    kpiScheduled: 'Envíos programados',
    kpiProcessed: 'Correos procesados',
    kpiReachableClients: 'Clientes con correo activo',
    ofContacts: (n) => `de ${n} contactos`,
    filterStatusAria: 'Filtrar campañas por estado',
    filterAll: 'Todas',
    filterDrafts: 'Borradores',
    filterScheduled: 'Programadas',
    filterSent: 'Enviadas',
    testModeBanner:
      'Modo prueba activo · Configura variables SMTP en Secrets para envío externo real',
    emptyNone: 'Aún no has creado ninguna campaña promocional de correo.',
    emptyCategory: 'No hay campañas en esta categoría.',
    createFirst: 'Crear primera campaña',
    colCampaignSubject: 'Campaña y asunto',
    colAudience: 'Audiencia',
    colStatus: 'Estado',
    colScheduleSend: 'Programación / Envío',
    colRecipients: 'Destinatarios',
    colActions: 'Acciones',
    industryPrefix: 'Sector:',
    testRecordBadge: 'Registro en prueba',
    unscheduled: 'Sin programar',
    errShort: 'err.',
    sendNowTitle: 'Enviar ahora',
    sending: 'Enviando...',
    send: 'Enviar',
    pause: 'Pausar',
    reportTitle: 'Ver informe de destinatarios',
    report: 'Informe',
    editAria: (name) => `Editar campaña ${name}`,
    deleteAria: (name) => `Eliminar campaña ${name}`,
    editorEditTitle: 'Editar campaña promocional',
    editorNewTitle: 'Nueva campaña promocional',
    editorSubtitle:
      'Personaliza el mensaje, segmenta los clientes y define la fecha de envío',
    backToList: 'Volver al listado',
    internalNameLabel: 'Nombre interno de la campaña *',
    internalNamePlaceholder: 'Ej. Promoción Renovación Q4',
    templateStyleLabel: 'Diseño de plantilla',
    recipientsHeading: 'Destinatarios',
    validRecipientSingular: 'destinatario válido',
    validRecipientPlural: 'destinatarios válidos',
    segmentLabel: 'Segmento de clientes',
    industryLabel: 'Sector de empresa',
    allIndustries: 'Todos los sectores',
    includesPrefix: 'Incluye:',
    andMore: (n) => ` · y ${n} más`,
    noSegmentContacts:
      'No hay contactos activos con dirección de correo en este segmento.',
    subjectLabel: 'Asunto del correo *',
    subjectPlaceholder: 'Oferta exclusiva para {{empresa}}',
    headlineLabel: 'Titular principal *',
    headlinePlaceholder: 'Hola {{nombre}}, descubre nuestra promoción',
    previewTextLabel: 'Texto de preencabezado',
    previewTextPlaceholder: 'Resumen breve visible en la bandeja de entrada',
    bodyLabel: 'Contenido promocional *',
    ctaLabelField: 'Texto del botón (opcional)',
    ctaLabelPlaceholder: 'Ej. Ver condiciones',
    ctaUrlField: 'Enlace del botón (https://...)',
    ctaUrlPlaceholder: 'https://tuempresa.es/promocion',
    scheduleHeading: 'Programación del envío',
    whenToSendAria: 'Cuándo enviar la campaña',
    planScheduleTitle: 'Programar fecha',
    planScheduleDesc: 'Envío automático en la fecha elegida',
    planNowTitle: 'Enviar ahora',
    planNowDesc: 'Despacho inmediato al guardar',
    planDraftTitle: 'Guardar borrador',
    planDraftDesc: 'Revisar antes de enviar',
    scheduledDateLabel: 'Fecha y hora programada *',
    processing: 'Procesando...',
    sendToCount: (n) => `Enviar a ${n} destinatarios`,
    scheduleSendBtn: 'Programar envío',
    saveDraftBtn: 'Guardar borrador',
    previewTitle: 'Vista previa personalizada',
    previewSample: 'Ejemplo',
    previewFrom: 'De:',
    previewDefaultSender: 'Equipo Comercial',
    previewSubject: 'Asunto:',
    previewNoSubject: 'Sin asunto',
    previewDefaultHeadline: 'Titular de la promoción',
    previewDefaultBody: 'Escribe aquí el contenido promocional...',
    previewDefaultUnsubscribe:
      'Si no deseas recibir más promociones comerciales, responde indicando tu baja.',
    previewSampleJobTitle: 'Directora de Operaciones',
    settingsTitle: 'Configuración de envíos masivos',
    settingsSubtitle:
      'Define la identidad del remitente, firma corporativa, plantilla base y tamaño de lote',
    senderNameLabel: 'Nombre del remitente *',
    senderNamePlaceholder: 'Equipo Comercial V-rtice',
    replyToLabel: 'Correo de respuesta (Reply-To)',
    replyToPlaceholder: 'comercial@tuempresa.es',
    defaultTemplateLabel: 'Plantilla predeterminada',
    batchSizeLabel: 'Destinatarios por lote (1–100)',
    signatureLabel: 'Firma corporativa',
    signaturePlaceholder: 'Dirección Comercial\nTeléfono: +34 910 000 000',
    footerAddressLabel: 'Dirección o pie de empresa',
    footerAddressPlaceholder: 'Calle Serrano 45, 28001 Madrid, España',
    unsubscribeLabel: 'Aviso legal y opción de baja *',
    saveSettingsBtn: 'Guardar configuración',
    smtpSidebarTitle: 'Servidor de salida SMTP',
    smtpConfiguredDesc:
      'El servidor SMTP está configurado en las variables de entorno del servidor. Las campañas inmediatas y programadas se entregan directamente a los buzones de los destinatarios.',
    smtpUnconfiguredDesc:
      'Las credenciales SMTP se gestionan de forma segura únicamente en el servidor. Mientras no estén definidas, las campañas se ejecutan en modo prueba y guardan el registro completo de destinatarios.',
    smtpSecretsHeading: 'Variables en Settings → Secrets:',
    reportModalTitle: (name) => `Informe de envío · ${name}`,
    reportProcessedSummary: (sent, total, mode) =>
      `${sent} procesados de ${total} · ${mode}`,
    deliveryModeSmtp: 'Entrega SMTP',
    deliveryModeTest: 'Modo prueba',
    closeReportAria: 'Cerrar informe',
    loadingReport: 'Cargando detalle de destinatarios...',
    noDeliveryLogs: 'Sin registros de entrega disponibles.',
    reportColRecipient: 'Destinatario',
    reportColEmail: 'Correo',
    reportColStatus: 'Estado',
    reportColDate: 'Fecha',
    deleteModalTitle: 'Eliminar campaña',
    deleteModalMessage: (name) =>
      `¿Deseas eliminar la campaña "${name}" y su historial de entregas? Esta acción no se puede deshacer.`,
    valNoValidContacts:
      'No hay contactos con correo electrónico válido en el segmento seleccionado.',
    valSelectDate: 'Selecciona la fecha y hora para programar el envío.',
    valInvalidDate: 'La fecha y hora programada no es válida.',
    valFutureDate: 'La fecha programada debe ser posterior al momento actual.',
    toastSentSmtp: (n) => `Campaña enviada a ${n} destinatarios.`,
    toastSentTest: (n) =>
      `Campaña registrada en modo prueba (${n} destinatarios).`,
    toastScheduled: (dt) => `Envío programado para el ${dt}.`,
    toastDraftSaved: 'Borrador de campaña guardado.',
    toastSaveError: 'No se pudo guardar la campaña.',
    toastSendError: 'No se pudo enviar la campaña.',
    toastScheduleCancelled:
      'Programación cancelada. La campaña volvió a estado borrador.',
    toastCancelError: 'No se pudo cancelar la programación.',
    toastReportError: 'No se pudo cargar el informe de envío.',
    toastDeleted: 'Campaña eliminada.',
    toastDeleteError: 'No se pudo eliminar la campaña.',
    toastSettingsSaved: 'Configuración de envío guardada.',
    toastSettingsError: 'No se pudo guardar la configuración.',
    defaultNewSubject: 'Condiciones preferentes para {{empresa}} este trimestre',
    defaultNewPreview: 'Promoción exclusiva para clientes activos.',
    defaultNewHeadline:
      'Hola {{nombre}}, tenemos una propuesta pensada para {{empresa}}',
    defaultNewBody:
      'Gracias por confiar en nuestro equipo durante este año.\n\nDurante los próximos 15 días hemos activado una promoción exclusiva para nuestros clientes con condiciones preferentes en ampliación de licencias y servicios adicionales.\n\nSi deseas revisar cómo aplicarla en {{empresa}}, responde directamente a este correo o accede al enlace inferior.',
    defaultNewCta: 'Consultar promoción',
  },
  drawer: {
    recordDetailAria: 'Detalle del registro',
    companySheet: 'Ficha de empresa',
    contactSheet: 'Ficha de contacto',
    dealSheet: 'Ficha de oportunidad',
    deleteRecordAria: 'Eliminar registro',
    closePanelAria: 'Cerrar panel',
    historyAndActivities: (count) => `Historial y actividades (${count})`,
    logAction: 'Registrar',
    noActivitiesYet: 'Sin actividades registradas todavía.',
    toggleActivityAria: (subject) => `Cambiar estado de ${subject}`,
    phone: 'Teléfono',
    website: 'Sitio web',
    employees: 'Empleados',
    annualRevenue: 'Facturación anual',
    contactsHeading: (count) => `Contactos (${count})`,
    noLinkedContacts: 'Sin contactos asociados.',
    dealsHeading: (count) => `Oportunidades (${count})`,
    newDeal: 'Nueva oportunidad',
    noLinkedDeals: 'Sin oportunidades vinculadas.',
    email: 'Correo electrónico',
    status: 'Estado',
    source: 'Origen',
    pipelineStage: 'Etapa del pipeline',
    company: 'Empresa',
    primaryContact: 'Contacto principal',
    probability: 'Probabilidad',
    expectedClose: 'Cierre previsto',
    priority: 'Prioridad',
    weightedValue: 'Valor ponderado',
    negotiationNotes: 'Notas de negociación',
  },
  modals: {
    editCompany: 'Editar empresa',
    newCompany: 'Nueva empresa',
    companyNameLabel: 'Nombre de la empresa *',
    companyNamePlaceholder: 'Ej. Grupo Altamira Logística',
    industryLabel: 'Sector',
    statusLabel: 'Estado',
    websiteLabel: 'Sitio web',
    websitePlaceholder: 'https://empresa.es',
    phoneLabel: 'Teléfono',
    phoneCompanyPlaceholder: '+34 910 000 000',
    cityLabel: 'Ciudad',
    cityPlaceholder: 'Madrid',
    countryLabel: 'País',
    countryPlaceholder: 'España',
    defaultCountry: 'España',
    employeesLabel: 'Empleados',
    annualRevenueLabel: 'Facturación anual (EUR)',
    companyNotesPlaceholder:
      'Contexto comercial, acuerdos vigentes o estructura de decisión...',
    createCompanyBtn: 'Crear empresa',
    editContact: 'Editar contacto',
    newContact: 'Nuevo contacto',
    firstNameLabel: 'Nombre *',
    lastNameLabel: 'Apellidos *',
    companyLabel: 'Empresa',
    noAssignedCompany: 'Sin empresa asignada',
    jobTitleLabel: 'Cargo',
    jobTitlePlaceholder: 'Directora de Operaciones',
    emailLabel: 'Correo electrónico',
    emailPlaceholder: 'contacto@empresa.es',
    sourceLabel: 'Origen',
    contactNotesPlaceholder:
      'Preferencias de comunicación, intereses o contexto...',
    createContactBtn: 'Crear contacto',
    editDeal: 'Editar oportunidad',
    newDeal: 'Nueva oportunidad',
    dealTitleLabel: 'Título de la oportunidad *',
    dealTitlePlaceholder: 'Ej. Implantación de plataforma comercial Q3',
    noCompanyOption: 'Sin empresa',
    primaryContactLabel: 'Contacto principal',
    noContactOption: 'Sin contacto',
    amountLabel: 'Importe *',
    currencyLabel: 'Moneda',
    probabilityLabel: 'Probabilidad (%)',
    stageLabel: 'Etapa',
    priorityLabel: 'Prioridad',
    expectedCloseLabel: 'Cierre previsto',
    dealNotesLabel: 'Notas de negociación',
    dealNotesPlaceholder: 'Próximos hitos, competidores o condiciones clave...',
    createDealBtn: 'Crear oportunidad',
    editActivity: 'Editar actividad',
    newActivity: 'Nueva actividad',
    typeLabel: 'Tipo',
    dateLabel: 'Fecha',
    timeLabel: 'Hora',
    subjectLabel: 'Asunto *',
    subjectPlaceholder: 'Ej. Llamada de seguimiento de propuesta económica',
    descriptionLabel: 'Descripción',
    descriptionPlaceholder:
      'Detalles de la conversación, acuerdos o puntos pendientes...',
    dealLabel: 'Oportunidad',
    markCompletedLabel: 'Marcar como completada',
    saveActivityBtn: 'Guardar actividad',
  },
};

const EN_TRANSLATIONS: Translations = {
  appName: 'V-rtice',
  documentTitle: 'V-rtice CRM — Commercial Management & Sales Pipeline',
  isoCode: 'EN',
  toggleAriaLabel: 'Switch language to Spanish (ES)',
  toggleTitle: 'Cambiar a Español (ES)',
  loadingWorkspace: 'Loading workspace...',
  auth: {
    popupClosed: 'Sign-in window was closed before completing authentication.',
    popupBlocked:
      'Your browser blocked the sign-in popup. Please allow popups and try again.',
    genericError: 'Could not complete Google sign-in. Please try again.',
  },
  login: {
    eyebrow: 'B2B Commercial Management',
    headline: 'Complete control of your accounts, opportunities, and sales follow-up.',
    subtitle:
      'Centralize companies, contacts, sales pipelines, and daily tasks in a private cloud-synced workspace.',
    connectingGoogle: 'Connecting with Google...',
    continueGoogle: 'Continue with Google',
    feature1Title: 'Visual pipeline',
    feature1Desc: 'Sales stages, closing probability, and weighted forecasting.',
    feature2Title: '360° companies',
    feature2Desc: 'Link every account with its contacts, deals, and activity log.',
    feature3Title: 'Contacts directory',
    feature3Desc: 'Instant search, status filtering, and CSV export.',
    feature4Title: 'Sales agenda',
    feature4Desc: 'Calls, meetings, and tasks with due-date tracking.',
    footerNote: 'Protected access via Google account authentication.',
    heroAlt: 'Modern minimalist architectural boardroom with natural daylight',
    heroQuote:
      'Built for commercial teams that need clarity at every negotiation stage without unnecessary clutter.',
    heroTag1: 'Companies & contacts',
    heroTag2: 'Opportunities board',
    heroTag3: 'CSV export',
  },
  nav: {
    mainAria: 'Main navigation',
    closeMenu: 'Close menu',
    openMenu: 'Open navigation',
    dashboard: 'Overview',
    deals: 'Opportunities',
    contacts: 'Contacts',
    companies: 'Companies',
    activities: 'Activities',
    campaigns: 'Campaigns',
    salesAccount: 'Sales account',
    userProfileAlt: 'User profile',
    signOut: 'Sign out',
  },
  header: {
    refreshData: 'Refresh data',
    newCompany: 'New company',
    newContact: 'New contact',
    newActivity: 'New activity',
    newDeal: 'New opportunity',
    dismissAlert: 'Dismiss alert',
  },
  toasts: {
    loadError: 'Could not load CRM data.',
    seedSuccess: 'Demo portfolio loaded successfully.',
    seedError: 'Could not load sample data.',
    stageUpdated: (stage) => `Stage updated to ${stage}.`,
    moveDealError: 'Could not move the opportunity.',
    activityUpdateError: 'Could not update the activity.',
    companyUpdated: 'Company updated.',
    companyCreated: 'Company created.',
    companySaveError: 'Failed to save company.',
    contactUpdated: 'Contact updated.',
    contactCreated: 'Contact created.',
    contactSaveError: 'Failed to save contact.',
    dealUpdated: 'Opportunity updated.',
    dealCreated: 'Opportunity created.',
    dealSaveError: 'Failed to save opportunity.',
    activityUpdated: 'Activity updated.',
    activityCreated: 'Activity logged.',
    activitySaveError: 'Failed to save activity.',
    recordDeleted: 'Record deleted.',
    deleteError: 'Could not delete the record.',
    confirmDeleteTitle: 'Confirm deletion',
    confirmDeleteMessage: (label) =>
      `Are you sure you want to permanently delete "${label}"? This action cannot be undone.`,
  },
  common: {
    cancel: 'Cancel',
    save: 'Save',
    saving: 'Saving...',
    saveChanges: 'Save changes',
    delete: 'Delete',
    deleting: 'Deleting...',
    edit: 'Edit',
    add: 'Add',
    all: 'All',
    allFem: 'All',
    allMasc: 'All',
    none: 'None',
    noneMasc: 'None',
    clearFilters: 'Clear filters',
    clearSearch: 'Clear search',
    exportCsv: 'Export CSV',
    notes: 'Notes',
    overdue: 'Overdue',
    completed: 'Completed',
    ofWord: 'of',
    closeWindow: 'Close window',
  },
  enums: {
    dealStages: {
      prospeccion: 'Prospecting',
      calificacion: 'Qualification',
      propuesta: 'Proposal',
      negociacion: 'Negotiation',
      ganada: 'Won',
      perdida: 'Lost',
    },
    companyStatus: {
      prospecto: 'Prospect',
      cliente: 'Client',
      socio: 'Partner',
      inactivo: 'Inactive',
    },
    contactStatus: {
      nuevo: 'New',
      contactado: 'Contacted',
      calificado: 'Qualified',
      cliente: 'Client',
      inactivo: 'Inactive',
    },
    contactSource: {
      web: 'Website',
      referido: 'Referral',
      linkedin: 'LinkedIn',
      evento: 'Event',
      llamada_fria: 'Outbound outreach',
      otro: 'Other',
    },
    dealPriority: {
      baja: 'Low',
      media: 'Medium',
      alta: 'High',
    },
    activityType: {
      llamada: 'Call',
      correo: 'Email',
      reunion: 'Meeting',
      tarea: 'Task',
      nota: 'Note',
    },
    industries: {
      Tecnología: 'Technology',
      'Logística y Transporte': 'Logistics & Transport',
      'Energía y Sostenibilidad': 'Energy & Sustainability',
      'Salud y Biotecnología': 'Healthcare & Biotech',
      'Manufactura Industrial': 'Industrial Manufacturing',
      'Servicios Financieros': 'Financial Services',
      'Construcción e Infraestructura': 'Construction & Infrastructure',
      'Consultoría y Servicios': 'Consulting & Services',
      'Comercio Minorista': 'Retail',
      Educación: 'Education',
    },
    campaignAudience: {
      clientes: 'All clients',
      todos: 'All contacts with email',
      calificados: 'Qualified leads',
      contactados: 'Contacted leads',
      nuevos: 'New contacts',
    },
    campaignTemplate: {
      editorial: 'Clean Editorial',
      corporativo: 'Executive Corporate',
      promocion: 'Featured Promotion',
    },
    campaignStatus: {
      borrador: 'Draft',
      programada: 'Scheduled',
      enviando: 'Sending',
      enviada: 'Sent',
      parcial: 'Partially sent',
      fallida: 'Failed',
      cancelada: 'Cancelled',
    },
    recipientStatus: {
      pendiente: 'Pending',
      enviado: 'Sent',
      simulado: 'Logged (test)',
      error: 'Error',
    },
  },
  dashboard: {
    emptyEyebrow: 'Fresh workspace',
    emptyTitle: 'Your CRM is ready to get started',
    emptyDesc:
      'You do not have any companies, contacts, or opportunities recorded yet. Create your first opportunity now or load a sample portfolio to explore every view.',
    loadingDemo: 'Loading portfolio...',
    loadDemo: 'Load demo data',
    createFirstDeal: 'Create first opportunity',
    kpiAria: 'Commercial indicators',
    activePipeline: 'Active Pipeline',
    openDealSingular: 'open opportunity',
    openDealPlural: 'open opportunities',
    wonRevenue: 'Won Revenue',
    closedDealSingular: 'closed deal',
    closedDealPlural: 'closed deals',
    weightedForecast: 'Weighted Forecast',
    adjustedByProb: 'Adjusted by closing probability',
    winRate: 'Win Rate',
    wonOfClosed: (won, closed) => `${won} won of ${closed} closed`,
    noClosedYet: 'No closed deals recorded yet',
    salesVolumeTitle: 'Sales Volume by Stage',
    salesVolumeSubtitle: 'Cumulative value across each stage of the sales cycle',
    volumeModeAria: 'Volume calculation mode',
    total: 'Total',
    weighted: 'Weighted',
    viewPipeline: 'View pipeline',
    inProgress: 'In progress',
    won: 'Won',
    lost: 'Lost',
    totalDealsCount: (count) => `${count} opportunities total`,
    tooltipTotalAmount: 'Total amount',
    tooltipWeightedAmount: 'Weighted amount',
    tooltipWeighted: 'Weighted',
    tooltipDeals: 'Opportunities',
    funnelTitle: 'Conversion Funnel',
    funnelSubtitle: 'Cumulative opportunity progression over the last 30 days',
    netConversion: 'Net conversion',
    funnelEmpty: 'No opportunities with activity in the last 30 days.',
    registerNewDeal: 'Register new opportunity',
    funnelTooltipReached: 'Opportunities reached',
    funnelTooltipVolume: 'Cumulative volume',
    funnelTooltipGlobalConv: 'Overall conversion',
    funnelTooltipStepConv: 'Step conversion',
    funnelColStage: 'Stage',
    funnelColDeals: 'Deals',
    funnelColVolume: 'Volume',
    funnelColConv: 'Conv.',
    upcomingActivities: 'Upcoming Activities',
    newActivity: 'New activity',
    noUpcomingActivities: 'You have no pending activities right now.',
    markCompletedAria: (subject) => `Mark as completed: ${subject}`,
    priorityDeals: 'Priority Opportunities',
    viewAll: 'View all',
    noOpenDeals: 'There are currently no open opportunities.',
    noCompany: 'No company',
    probShort: 'prob.',
    portfolioTitle: 'Portfolio Status',
    portfolioSubtitle: 'Active records in your workspace',
    companiesLabel: 'Companies',
    clientsCount: (n) => `${n} clients`,
    contactsLabel: 'Contacts',
    qualifiedCount: (n) => `${n} qualified`,
    dealsLabel: 'Opportunities',
    openCount: (n) => `${n} open`,
    pendingLabel: 'Pending',
    overdueCount: (n) => `${n} overdue`,
  },
  deals: {
    searchPlaceholder: 'Search opportunity, company or contact...',
    filterPriorityAria: 'Filter by priority',
    switchViewAria: 'Switch view',
    board: 'Board',
    table: 'Table',
    newDeal: 'New opportunity',
    addDealInStageAria: (stage) => `Add opportunity in ${stage}`,
    noDealsInStage: 'No opportunities',
    unassignedAccount: 'Unassigned account',
    noDealsFiltered: 'No opportunities match the current filters.',
    colDeal: 'Opportunity',
    colCompany: 'Company',
    colStage: 'Stage',
    colPriority: 'Priority',
    colAmount: 'Amount',
    colProb: 'Prob.',
    colClose: 'Close date',
    changeStageAria: (title) => `Change stage of ${title}`,
    csvFilename: 'v-rtice_opportunities.csv',
    csvHeaders: [
      'Opportunity',
      'Company',
      'Contact',
      'Amount',
      'Currency',
      'Stage',
      'Probability (%)',
      'Priority',
      'Expected Close',
    ],
  },
  contacts: {
    searchPlaceholder: 'Search contact by name, email or company...',
    searchAria: 'Search contacts by name',
    entityLabel: 'contacts',
    filterStatusAria: 'Filter contacts by status',
    newContact: 'New contact',
    emptyDatabase: 'No contacts have been recorded in your database yet.',
    noMatches: (query) => `No contacts match "${query}".`,
    colContact: 'Contact',
    colCompany: 'Company',
    colEmailPhone: 'Email / Phone',
    colStatus: 'Status',
    colSource: 'Source',
    colLastContact: 'Last contact',
    csvFilename: 'v-rtice_contacts.csv',
    csvHeaders: [
      'First Name',
      'Last Name',
      'Job Title',
      'Company',
      'Email',
      'Phone',
      'Status',
      'Source',
    ],
  },
  companies: {
    searchPlaceholder: 'Search company by name, industry or city...',
    searchAria: 'Search companies by name',
    entityLabel: 'companies',
    filterStatusAria: 'Filter companies by status',
    newCompany: 'New company',
    emptyDatabase: 'No companies have been recorded in your account yet.',
    noMatches: (query) => `No companies match "${query}".`,
    colCompany: 'Company',
    colIndustry: 'Industry',
    colLocation: 'Location',
    colStatus: 'Status',
    colContacts: 'Contacts',
    colPipeline: 'Pipeline',
    colRevenue: 'Revenue',
    csvFilename: 'v-rtice_companies.csv',
    csvHeaders: [
      'Company',
      'Industry',
      'Status',
      'City',
      'Country',
      'Phone',
      'Website',
      'Employees',
      'Annual Revenue',
      'Pipeline Value',
    ],
  },
  activities: {
    searchPlaceholder: 'Search activity or company...',
    filterStatusAria: 'Filter by activity status',
    statusPending: 'Pending',
    statusCompleted: 'Completed',
    statusAll: 'All',
    filterTypeAria: 'Filter by activity type',
    allTypes: 'All types',
    newActivity: 'New activity',
    emptyFiltered: 'No activities to show for this filter.',
    logActivity: 'Log activity',
    reopenAria: (subject) => `Reopen activity: ${subject}`,
    completeAria: (subject) => `Complete activity: ${subject}`,
    editAria: (subject) => `Edit activity: ${subject}`,
    deleteAria: (subject) => `Delete activity: ${subject}`,
  },
  campaigns: {
    sectionsAria: 'Campaign sections',
    tabList: 'Campaigns',
    tabEdit: 'Edit campaign',
    tabCompose: 'Compose & Schedule',
    tabSettings: 'Settings',
    newCampaign: 'New campaign',
    closeError: 'Dismiss error',
    loadError: 'Could not load email campaigns.',
    kpiTotal: 'Total campaigns',
    kpiScheduled: 'Scheduled sends',
    kpiProcessed: 'Emails processed',
    kpiReachableClients: 'Clients with active email',
    ofContacts: (n) => `of ${n} contacts`,
    filterStatusAria: 'Filter campaigns by status',
    filterAll: 'All',
    filterDrafts: 'Drafts',
    filterScheduled: 'Scheduled',
    filterSent: 'Sent',
    testModeBanner:
      'Test mode active · Configure SMTP environment variables in Secrets for live external delivery',
    emptyNone: 'You have not created any promotional email campaigns yet.',
    emptyCategory: 'No campaigns in this category.',
    createFirst: 'Create first campaign',
    colCampaignSubject: 'Campaign & subject',
    colAudience: 'Audience',
    colStatus: 'Status',
    colScheduleSend: 'Schedule / Sent',
    colRecipients: 'Recipients',
    colActions: 'Actions',
    industryPrefix: 'Industry:',
    testRecordBadge: 'Test mode log',
    unscheduled: 'Unscheduled',
    errShort: 'err.',
    sendNowTitle: 'Send now',
    sending: 'Sending...',
    send: 'Send',
    pause: 'Pause',
    reportTitle: 'View recipient report',
    report: 'Report',
    editAria: (name) => `Edit campaign ${name}`,
    deleteAria: (name) => `Delete campaign ${name}`,
    editorEditTitle: 'Edit promotional campaign',
    editorNewTitle: 'New promotional campaign',
    editorSubtitle:
      'Personalize your message, segment your audience, and schedule dispatch',
    backToList: 'Back to list',
    internalNameLabel: 'Internal campaign name *',
    internalNamePlaceholder: 'e.g. Q4 Renewal Promotion',
    templateStyleLabel: 'Template style',
    recipientsHeading: 'Recipients',
    validRecipientSingular: 'valid recipient',
    validRecipientPlural: 'valid recipients',
    segmentLabel: 'Client segment',
    industryLabel: 'Company industry',
    allIndustries: 'All industries',
    includesPrefix: 'Includes:',
    andMore: (n) => ` · and ${n} more`,
    noSegmentContacts: 'No active contacts with a valid email in this segment.',
    subjectLabel: 'Email subject *',
    subjectPlaceholder: 'Exclusive offer for {{empresa}}',
    headlineLabel: 'Main headline *',
    headlinePlaceholder: 'Hi {{nombre}}, discover our promotion',
    previewTextLabel: 'Preview text',
    previewTextPlaceholder: 'Short summary shown in inbox previews',
    bodyLabel: 'Promotional content *',
    ctaLabelField: 'Button label (optional)',
    ctaLabelPlaceholder: 'e.g. View offer details',
    ctaUrlField: 'Button URL (https://...)',
    ctaUrlPlaceholder: 'https://yourcompany.com/promo',
    scheduleHeading: 'Delivery schedule',
    whenToSendAria: 'When to send the campaign',
    planScheduleTitle: 'Schedule date',
    planScheduleDesc: 'Automatic delivery at selected time',
    planNowTitle: 'Send now',
    planNowDesc: 'Immediate dispatch on save',
    planDraftTitle: 'Save draft',
    planDraftDesc: 'Review before sending',
    scheduledDateLabel: 'Scheduled date & time *',
    processing: 'Processing...',
    sendToCount: (n) => `Send to ${n} recipients`,
    scheduleSendBtn: 'Schedule campaign',
    saveDraftBtn: 'Save draft',
    previewTitle: 'Personalized Live Preview',
    previewSample: 'Sample',
    previewFrom: 'From:',
    previewDefaultSender: 'Sales Team',
    previewSubject: 'Subject:',
    previewNoSubject: 'No subject',
    previewDefaultHeadline: 'Promotion headline',
    previewDefaultBody: 'Write your promotional message here...',
    previewDefaultUnsubscribe:
      'If you no longer wish to receive commercial promotions, reply to unsubscribe.',
    previewSampleJobTitle: 'Operations Director',
    settingsTitle: 'Bulk email settings',
    settingsSubtitle:
      'Configure sender identity, corporate signature, default template, and batch size',
    senderNameLabel: 'Sender name *',
    senderNamePlaceholder: 'V-rtice Sales Team',
    replyToLabel: 'Reply-To email',
    replyToPlaceholder: 'sales@yourcompany.com',
    defaultTemplateLabel: 'Default template',
    batchSizeLabel: 'Recipients per batch (1–100)',
    signatureLabel: 'Corporate signature',
    signaturePlaceholder: 'Commercial Team\nPhone: +44 20 7946 0000',
    footerAddressLabel: 'Company address or footer',
    footerAddressPlaceholder: '100 Bishopsgate, London EC2N 4AG, UK',
    unsubscribeLabel: 'Legal notice & unsubscribe text *',
    saveSettingsBtn: 'Save settings',
    smtpSidebarTitle: 'SMTP Outgoing Server',
    smtpConfiguredDesc:
      'The SMTP server is configured via server environment variables. Immediate and scheduled campaigns are delivered directly to recipient inboxes.',
    smtpUnconfiguredDesc:
      'SMTP credentials are managed securely on the server only. While unset, campaigns run in safe test mode and record the complete recipient log.',
    smtpSecretsHeading: 'Variables in Settings → Secrets:',
    reportModalTitle: (name) => `Delivery report · ${name}`,
    reportProcessedSummary: (sent, total, mode) =>
      `${sent} processed of ${total} · ${mode}`,
    deliveryModeSmtp: 'SMTP delivery',
    deliveryModeTest: 'Test mode',
    closeReportAria: 'Close report',
    loadingReport: 'Loading recipient details...',
    noDeliveryLogs: 'No delivery logs available.',
    reportColRecipient: 'Recipient',
    reportColEmail: 'Email',
    reportColStatus: 'Status',
    reportColDate: 'Date',
    deleteModalTitle: 'Delete campaign',
    deleteModalMessage: (name) =>
      `Are you sure you want to delete the campaign "${name}" and its delivery history? This action cannot be undone.`,
    valNoValidContacts:
      'There are no contacts with a valid email address in the selected segment.',
    valSelectDate: 'Select a date and time to schedule the campaign.',
    valInvalidDate: 'The scheduled date and time is invalid.',
    valFutureDate: 'The scheduled date must be in the future.',
    toastSentSmtp: (n) => `Campaign sent to ${n} recipients.`,
    toastSentTest: (n) => `Campaign logged in test mode (${n} recipients).`,
    toastScheduled: (dt) => `Campaign scheduled for ${dt}.`,
    toastDraftSaved: 'Campaign draft saved.',
    toastSaveError: 'Could not save the campaign.',
    toastSendError: 'Could not send the campaign.',
    toastScheduleCancelled:
      'Schedule cancelled. The campaign has been returned to draft status.',
    toastCancelError: 'Could not cancel the schedule.',
    toastReportError: 'Could not load the delivery report.',
    toastDeleted: 'Campaign deleted.',
    toastDeleteError: 'Could not delete the campaign.',
    toastSettingsSaved: 'Delivery settings saved.',
    toastSettingsError: 'Could not save settings.',
    defaultNewSubject: 'Preferred terms for {{empresa}} this quarter',
    defaultNewPreview: 'Exclusive promotion for active clients.',
    defaultNewHeadline:
      'Hi {{nombre}}, we have a tailored proposal for {{empresa}}',
    defaultNewBody:
      'Thank you for trusting our team throughout the year.\n\nFor the next 15 days we have activated an exclusive promotion for our clients with preferred terms on license upgrades and additional services.\n\nIf you would like to review how to apply this at {{empresa}}, reply directly to this email or use the link below.',
    defaultNewCta: 'Explore promotion',
  },
  drawer: {
    recordDetailAria: 'Record details',
    companySheet: 'Company profile',
    contactSheet: 'Contact profile',
    dealSheet: 'Opportunity details',
    deleteRecordAria: 'Delete record',
    closePanelAria: 'Close panel',
    historyAndActivities: (count) => `History & activities (${count})`,
    logAction: 'Log',
    noActivitiesYet: 'No activities logged yet.',
    toggleActivityAria: (subject) => `Toggle status of ${subject}`,
    phone: 'Phone',
    website: 'Website',
    employees: 'Employees',
    annualRevenue: 'Annual revenue',
    contactsHeading: (count) => `Contacts (${count})`,
    noLinkedContacts: 'No linked contacts.',
    dealsHeading: (count) => `Opportunities (${count})`,
    newDeal: 'New opportunity',
    noLinkedDeals: 'No linked opportunities.',
    email: 'Email',
    status: 'Status',
    source: 'Source',
    pipelineStage: 'Pipeline stage',
    company: 'Company',
    primaryContact: 'Primary contact',
    probability: 'Probability',
    expectedClose: 'Expected close',
    priority: 'Priority',
    weightedValue: 'Weighted value',
    negotiationNotes: 'Negotiation notes',
  },
  modals: {
    editCompany: 'Edit company',
    newCompany: 'New company',
    companyNameLabel: 'Company name *',
    companyNamePlaceholder: 'e.g. Altamira Logistics Group',
    industryLabel: 'Industry',
    statusLabel: 'Status',
    websiteLabel: 'Website',
    websitePlaceholder: 'https://company.com',
    phoneLabel: 'Phone',
    phoneCompanyPlaceholder: '+44 20 7946 0000',
    cityLabel: 'City',
    cityPlaceholder: 'London',
    countryLabel: 'Country',
    countryPlaceholder: 'United Kingdom',
    defaultCountry: 'United Kingdom',
    employeesLabel: 'Employees',
    annualRevenueLabel: 'Annual revenue (EUR)',
    companyNotesPlaceholder:
      'Commercial context, active agreements, or decision structure...',
    createCompanyBtn: 'Create company',
    editContact: 'Edit contact',
    newContact: 'New contact',
    firstNameLabel: 'First name *',
    lastNameLabel: 'Last name *',
    companyLabel: 'Company',
    noAssignedCompany: 'No assigned company',
    jobTitleLabel: 'Job title',
    jobTitlePlaceholder: 'Operations Director',
    emailLabel: 'Email address',
    emailPlaceholder: 'contact@company.com',
    sourceLabel: 'Source',
    contactNotesPlaceholder:
      'Communication preferences, interests, or background...',
    createContactBtn: 'Create contact',
    editDeal: 'Edit opportunity',
    newDeal: 'New opportunity',
    dealTitleLabel: 'Opportunity title *',
    dealTitlePlaceholder: 'e.g. Q3 Enterprise Platform Rollout',
    noCompanyOption: 'No company',
    primaryContactLabel: 'Primary contact',
    noContactOption: 'No contact',
    amountLabel: 'Amount *',
    currencyLabel: 'Currency',
    probabilityLabel: 'Probability (%)',
    stageLabel: 'Stage',
    priorityLabel: 'Priority',
    expectedCloseLabel: 'Expected close date',
    dealNotesLabel: 'Negotiation notes',
    dealNotesPlaceholder: 'Next milestones, competitors, or key terms...',
    createDealBtn: 'Create opportunity',
    editActivity: 'Edit activity',
    newActivity: 'New activity',
    typeLabel: 'Type',
    dateLabel: 'Date',
    timeLabel: 'Time',
    subjectLabel: 'Subject *',
    subjectPlaceholder: 'e.g. Follow-up call on commercial proposal',
    descriptionLabel: 'Description',
    descriptionPlaceholder:
      'Conversation details, agreements, or next steps...',
    dealLabel: 'Opportunity',
    markCompletedLabel: 'Mark as completed',
    saveActivityBtn: 'Save activity',
  },
};

const DICTIONARIES: Record<Language, Translations> = {
  es: ES_TRANSLATIONS,
  en: EN_TRANSLATIONS,
};

interface LanguageContextValue {
  language: Language;
  locale: 'es-ES' | 'en-GB';
  t: Translations;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  formatCurrency: (amount: number, currency?: string) => string;
  formatCompactCurrency: (amount: number, currency?: string) => string;
  formatDate: (dateStr: string | null | undefined) => string;
  formatDateTime: (iso: string | null | undefined) => string;
  formatNumber: (value: number) => string;
  getIndustryLabel: (industry: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function getInitialLanguage(): Language {
  if (typeof window === 'undefined') return 'es';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'es') return saved;
  } catch {
    // Ignore storage read errors in restricted frames
  }
  return 'es';
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(getInitialLanguage);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Ignore storage write errors
    }
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguageState((prev) => {
      const next: Language = prev === 'es' ? 'en' : 'es';
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Ignore storage write errors
      }
      return next;
    });
  }, []);

  const t = DICTIONARIES[language];
  const locale: 'es-ES' | 'en-GB' = language === 'en' ? 'en-GB' : 'es-ES';

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = t.documentTitle;
  }, [language, t.documentTitle]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      locale,
      t,
      setLanguage,
      toggleLanguage,
      formatCurrency: (amount: number, currency = 'EUR') =>
        baseFormatCurrency(amount, currency, locale),
      formatCompactCurrency: (amount: number, currency = 'EUR') =>
        baseFormatCompactCurrency(amount, currency, locale),
      formatDate: (dateStr: string | null | undefined) =>
        baseFormatDate(dateStr, locale),
      formatDateTime: (iso: string | null | undefined) =>
        baseFormatDateTime(iso, locale),
      formatNumber: (num: number) => num.toLocaleString(locale),
      getIndustryLabel: (industry: string) =>
        t.enums.industries[industry] || industry,
    }),
    [language, locale, t, setLanguage, toggleLanguage]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
