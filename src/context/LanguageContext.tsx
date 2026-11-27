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
  TemplateCategory,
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
    invalidCredentials: string;
    emailInUse: string;
    weakPassword: string;
    invalidEmail: string;
    tooManyRequests: string;
    operationNotAllowed: string;
    operationNotAllowedHint: string;
    resetSent: string;
    nameRequired: string;
    emailRequired: string;
    passwordTooShort: string;
    passwordsMismatch: string;
  };
  login: {
    eyebrow: string;
    headline: string;
    subtitle: string;
    tabSignIn: string;
    tabRegister: string;
    fullNameLabel: string;
    fullNamePlaceholder: string;
    companyLabel: string;
    companyPlaceholder: string;
    emailLabel: string;
    emailPlaceholder: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    confirmPasswordLabel: string;
    confirmPasswordPlaceholder: string;
    passwordHint: string;
    showPassword: string;
    hidePassword: string;
    signInSubmit: string;
    signingIn: string;
    registerSubmit: string;
    registering: string;
    forgotPassword: string;
    resetTitle: string;
    resetSubtitle: string;
    resetSubmit: string;
    sendingReset: string;
    backToSignIn: string;
    orContinueWith: string;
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
  profile: {
    title: string;
    subtitle: string;
    editProfile: string;
    emailLabel: string;
    authMethodLabel: string;
    providerGoogle: string;
    providerLocal: string;
    memberSinceLabel: string;
    displayNameLabel: string;
    companyNameLabel: string;
    companyNamePlaceholder: string;
    jobTitleLabel: string;
    jobTitlePlaceholder: string;
    nameRequired: string;
    savedSuccess: string;
    saveError: string;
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
    templateCategory: Record<TemplateCategory, string>;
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
    importCsvBtn: string;
    importModal: {
      title: string;
      subtitle: string;
      downloadTemplate: string;
      guideTitle: string;
      guideIntro: string;
      requiredColsTitle: string;
      requiredColsText: string;
      optionalColsTitle: string;
      optionalColsText: string;
      rulesTitle: string;
      ruleDelimiter: string;
      ruleStatusValues: string;
      ruleSourceValues: string;
      ruleCompanyLink: string;
      exampleHeader: string;
      exampleRow: string;
      dropzoneTitle: string;
      dropzoneSubtitle: string;
      chooseFile: string;
      changeFile: string;
      fileTooLarge: string;
      fileEmpty: string;
      missingRequiredHeaders: string;
      summaryTotal: string;
      summaryValid: string;
      summaryInvalid: string;
      summaryDuplicates: string;
      limitTruncated: (max: number) => string;
      detectedColumnsLabel: string;
      optSkipDuplicates: string;
      optCreateCompanies: string;
      previewTitle: (shown: number, total: number) => string;
      errorsTitle: (count: number) => string;
      errorMissingName: string;
      errorMissingLastName: string;
      errorInvalidEmail: string;
      rowLabel: (n: number) => string;
      importingBtn: string;
      importCountBtn: (n: number) => string;
      importGenericError: string;
      toastSuccess: (
        imported: number,
        companiesCreated: number,
        skipped: number
      ) => string;
      toastAllSkipped: (skipped: number) => string;
    };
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
    importCsvBtn: string;
    importModal: {
      title: string;
      subtitle: string;
      guideTitle: string;
      guideIntro: string;
      downloadTemplate: string;
      requiredColsTitle: string;
      requiredColsText: string;
      optionalColsTitle: string;
      optionalColsText: string;
      rulesTitle: string;
      ruleDelimiter: string;
      ruleStatusValues: string;
      ruleNumbersWebsite: string;
      ruleDuplicates: string;
      exampleHeader: string;
      exampleRow: string;
      dropzoneTitle: string;
      dropzoneSubtitle: string;
      chooseFile: string;
      changeFile: string;
      fileTooLarge: string;
      fileEmpty: string;
      missingRequiredHeaders: string;
      limitTruncated: (max: number) => string;
      summaryTotal: string;
      summaryValid: string;
      summaryDuplicates: string;
      summaryInvalid: string;
      detectedColumnsLabel: string;
      optSkipDuplicates: string;
      previewTitle: (shown: number, total: number) => string;
      errorsTitle: (count: number) => string;
      rowLabel: (rowNum: number) => string;
      errorMissingName: string;
      errorInvalidWebsite: string;
      errorInvalidNumber: string;
      colEmployees: string;
      importingBtn: string;
      importCountBtn: (count: number) => string;
      importGenericError: string;
      toastSuccess: (imported: number, skipped: number) => string;
      toastAllSkipped: (skipped: number) => string;
    };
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
    tabTemplates: string;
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
    loadTemplateLabel: string;
    loadTemplatePlaceholder: string;
    templateAppliedToast: (name: string) => string;
    insertIntoFieldHint: (field: string) => string;
    previewContactAria: string;
    previewSampleContact: string;
    templates: {
      searchPlaceholder: string;
      newTemplate: string;
      restoreExamples: string;
      restoringExamples: string;
      allCategories: string;
      emptyTitle: string;
      emptyFiltered: string;
      presetBadge: string;
      customBadge: string;
      variablesDetected: (n: number) => string;
      useInCampaign: string;
      duplicate: string;
      editorNewTitle: string;
      editorEditTitle: string;
      editorSubtitle: string;
      backToLibrary: string;
      nameLabel: string;
      namePlaceholder: string;
      categoryLabel: string;
      descriptionLabel: string;
      descriptionPlaceholder: string;
      variablesPanelTitle: string;
      variablesPanelHint: string;
      activeFieldLabel: string;
      fieldSubject: string;
      fieldHeadline: string;
      fieldPreview: string;
      fieldBody: string;
      fieldCta: string;
      groupContact: string;
      groupCompany: string;
      fallbackSyntaxTip: string;
      inspectorTitle: string;
      inspectorEmpty: string;
      inspectorKnown: string;
      inspectorUnknown: string;
      inspectorResolvedEmpty: string;
      saveTemplateBtn: string;
      updateTemplateBtn: string;
      deleteModalTitle: string;
      deleteModalMessage: (name: string) => string;
      toastCreated: string;
      toastUpdated: string;
      toastDuplicated: string;
      toastDeleted: string;
      toastSeeded: string;
      toastSaveError: string;
      toastDeleteError: string;
      toastSeedError: string;
      copySuffix: string;
    };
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
      'No se pudo completar la autenticación. Inténtalo de nuevo.',
    invalidCredentials:
      'Correo o contraseña incorrectos. Verifica tus datos e inténtalo de nuevo.',
    emailInUse:
      'Ya existe una cuenta registrada con este correo electrónico. Inicia sesión o recupera tu contraseña.',
    weakPassword:
      'La contraseña es demasiado débil. Usa al menos 8 caracteres combinando letras y números.',
    invalidEmail: 'El formato del correo electrónico no es válido.',
    tooManyRequests:
      'Demasiados intentos en poco tiempo. Espera unos minutos antes de volver a intentarlo.',
    operationNotAllowed:
      'El proveedor de Correo y contraseña aún no está activado en tu proyecto de Firebase.',
    operationNotAllowedHint:
      'Actívalo en Firebase Console → Authentication → Sign-in method → Correo electrónico/contraseña.',
    resetSent:
      'Si el correo existe en el sistema, te hemos enviado un enlace para restablecer tu contraseña.',
    nameRequired: 'Introduce tu nombre completo.',
    emailRequired: 'Introduce un correo electrónico válido.',
    passwordTooShort: 'La contraseña debe tener al menos 8 caracteres.',
    passwordsMismatch: 'Las contraseñas no coinciden.',
  },
  login: {
    eyebrow: 'Gestión comercial B2B',
    headline:
      'Control total de tu cartera, oportunidades y seguimiento comercial.',
    subtitle:
      'Centraliza empresas, contactos, pipeline de ventas y campañas en un espacio privado sincronizado en la nube.',
    tabSignIn: 'Iniciar sesión',
    tabRegister: 'Crear cuenta',
    fullNameLabel: 'Nombre completo *',
    fullNamePlaceholder: 'Ej. Laura Martínez',
    companyLabel: 'Empresa o equipo (opcional)',
    companyPlaceholder: 'Ej. Grupo Altamira',
    emailLabel: 'Correo electrónico *',
    emailPlaceholder: 'nombre@empresa.es',
    passwordLabel: 'Contraseña *',
    passwordPlaceholder: 'Mínimo 8 caracteres',
    confirmPasswordLabel: 'Confirmar contraseña *',
    confirmPasswordPlaceholder: 'Repite tu contraseña',
    passwordHint: 'Usa al menos 8 caracteres para proteger tu cuenta.',
    showPassword: 'Mostrar contraseña',
    hidePassword: 'Ocultar contraseña',
    signInSubmit: 'Entrar al CRM',
    signingIn: 'Verificando acceso...',
    registerSubmit: 'Crear cuenta y entrar',
    registering: 'Creando cuenta...',
    forgotPassword: '¿Olvidaste tu contraseña?',
    resetTitle: 'Recuperar contraseña',
    resetSubtitle:
      'Introduce el correo de tu cuenta local y te enviaremos un enlace de restablecimiento.',
    resetSubmit: 'Enviar enlace de recuperación',
    sendingReset: 'Enviando enlace...',
    backToSignIn: 'Volver a iniciar sesión',
    orContinueWith: 'o continúa con',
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
    footerNote:
      'Acceso seguro con correo y contraseña o cuenta Google · Perfiles en Firestore.',
    heroAlt:
      'Sala de reuniones moderna en arquitectura minimalista con luz natural',
    heroQuote:
      'Diseñado para equipos comerciales que necesitan claridad en cada etapa de negociación sin ruido innecesario.',
    heroTag1: 'Empresas y contactos',
    heroTag2: 'Tablero de oportunidades',
    heroTag3: 'Exportación CSV',
  },
  profile: {
    title: 'Mi perfil comercial',
    subtitle: 'Datos de cuenta almacenados de forma privada en Firestore',
    editProfile: 'Editar perfil',
    emailLabel: 'Correo de acceso',
    authMethodLabel: 'Método de acceso',
    providerGoogle: 'Cuenta de Google',
    providerLocal: 'Correo y contraseña (local)',
    memberSinceLabel: 'Alta de cuenta',
    displayNameLabel: 'Nombre completo *',
    companyNameLabel: 'Empresa o equipo',
    companyNamePlaceholder: 'Ej. Dirección Comercial Iberia',
    jobTitleLabel: 'Cargo',
    jobTitlePlaceholder: 'Ej. Account Executive',
    nameRequired: 'El nombre completo es obligatorio.',
    savedSuccess: 'Perfil actualizado en Firestore.',
    saveError: 'No se pudo actualizar el perfil. Inténtalo de nuevo.',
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
    templateCategory: {
      prospeccion: 'Prospección',
      consolidacion: 'Consolidación',
      nuevos_canales: 'Nuevos canales',
      expansion: 'Expansión / Upsell',
      reactivacion: 'Reactivación',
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
    importCsvBtn: 'Importar CSV',
    importModal: {
      title: 'Importar contactos desde CSV',
      subtitle:
        'Migra contactos en bloque desde otro CRM, Excel o Google Sheets siguiendo el formato indicado',
      downloadTemplate: 'Descargar plantilla CSV',
      guideTitle: 'Formato requerido del archivo CSV',
      guideIntro:
        'El archivo debe estar en formato CSV (UTF-8) con la primera fila de encabezados. Compatible con archivos exportados desde V-rtice, HubSpot, Salesforce, Pipedrive o Excel.',
      requiredColsTitle: 'Columnas obligatorias',
      requiredColsText:
        'Nombre y Apellidos (también se acepta una única columna Nombre completo / Name que se divide automáticamente).',
      optionalColsTitle: 'Columnas opcionales reconocidas',
      optionalColsText:
        'Correo (o Email), Teléfono, Cargo, Empresa, Estado, Origen y Notas. Se reconocen nombres en español e inglés.',
      rulesTitle: 'Reglas de importación',
      ruleDelimiter:
        'Separador automático: coma (,) o punto y coma (;). Hasta 500 contactos por lote (máx. 2 MB).',
      ruleStatusValues:
        'Estado admitido: Nuevo, Contactado, Calificado, Cliente o Inactivo (por defecto: Nuevo).',
      ruleSourceValues:
        'Origen admitido: Sitio web, Referido, LinkedIn, Evento, Prospección directa u Otro (por defecto: Otro).',
      ruleCompanyLink:
        'Empresa: si ya existe en tu CRM se vincula automáticamente; si no existe, puedes crearla al importar.',
      exampleHeader: 'Nombre,Apellidos,Cargo,Empresa,Correo,Teléfono,Estado,Origen,Notas',
      exampleRow:
        'Laura,Gómez Ruiz,Directora Comercial,Iberia Cloud,laura@iberiacloud.es,+34 612 445 890,Calificado,LinkedIn,Contacto migrado',
      dropzoneTitle: 'Arrastra aquí tu archivo .CSV o selecciónalo desde tu equipo',
      dropzoneSubtitle: 'Se analizará y validará antes de guardar ningún contacto en el CRM',
      chooseFile: 'Seleccionar archivo CSV',
      changeFile: 'Cambiar archivo',
      fileTooLarge: 'El archivo supera el tamaño máximo permitido de 2 MB.',
      fileEmpty: 'El archivo CSV está vacío o no contiene filas de datos.',
      missingRequiredHeaders:
        'No se detectaron columnas de nombre. Incluye al menos "Nombre" y "Apellidos" (o "Nombre completo").',
      summaryTotal: 'Filas leídas',
      summaryValid: 'Listos para importar',
      summaryInvalid: 'Con errores (omitidas)',
      summaryDuplicates: 'Correos ya existentes',
      limitTruncated: (max) =>
        `El archivo supera ${max} filas; se procesarán las primeras ${max} en este lote.`,
      detectedColumnsLabel: 'Columnas detectadas:',
      optSkipDuplicates:
        'Omitir contactos cuyo correo electrónico ya exista en el CRM o esté repetido en el CSV',
      optCreateCompanies:
        'Crear automáticamente las empresas del CSV que todavía no existan en tu CRM',
      previewTitle: (shown, total) =>
        `Vista previa (mostrando ${shown} de ${total} contactos válidos)`,
      errorsTitle: (count) => `Filas con errores de formato (${count})`,
      errorMissingName: 'Falta el nombre del contacto',
      errorMissingLastName: 'Faltan los apellidos del contacto',
      errorInvalidEmail: 'Formato de correo electrónico inválido',
      rowLabel: (n) => `Fila ${n}`,
      importingBtn: 'Importando contactos...',
      importCountBtn: (n) =>
        n === 1 ? 'Importar 1 contacto' : `Importar ${n} contactos`,
      importGenericError: 'No se pudo completar la importación del archivo CSV.',
      toastSuccess: (imported, companiesCreated, skipped) => {
        const parts = [
          imported === 1
            ? '1 contacto importado'
            : `${imported} contactos importados`,
        ];
        if (companiesCreated > 0) {
          parts.push(
            companiesCreated === 1
              ? '1 empresa creada'
              : `${companiesCreated} empresas creadas`
          );
        }
        if (skipped > 0) {
          parts.push(
            skipped === 1 ? '1 duplicado omitido' : `${skipped} duplicados omitidos`
          );
        }
        return `${parts.join(' · ')}.`;
      },
      toastAllSkipped: (skipped) =>
        `No se añadieron contactos nuevos (${skipped} correos ya existían en tu CRM).`,
    },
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
    importCsvBtn: 'Importar CSV',
    importModal: {
      title: 'Importar empresas desde CSV',
      subtitle:
        'Migra cuentas desde HubSpot, Salesforce, Pipedrive o Excel en un solo paso.',
      guideTitle: 'Formato aceptado del archivo CSV',
      guideIntro:
        'La primera fila debe incluir encabezados. Aceptamos nombres de columna en español o inglés y el mismo formato que genera «Exportar CSV».',
      downloadTemplate: 'Descargar plantilla CSV',
      requiredColsTitle: 'Columnas obligatorias',
      requiredColsText:
        'Empresa (o Nombre / Razón social / Company / Account).',
      optionalColsTitle: 'Columnas opcionales',
      optionalColsText:
        'Sector, Estado, Ciudad, País, Teléfono, Sitio web, Empleados, Facturación anual y Notas.',
      rulesTitle: 'Reglas de formato',
      ruleDelimiter:
        'Codificación UTF-8, separado por coma (,) o punto y coma (;). Máximo 500 empresas y 2 MB por lote.',
      ruleStatusValues:
        'Estado admitido: Prospecto, Cliente, Socio o Inactivo (si se omite, se importa como Prospecto).',
      ruleNumbersWebsite:
        'Sitio web debe ser un dominio o URL http(s) válido. Empleados y Facturación anual aceptan números o importes (ej. 12.500.000 €).',
      ruleDuplicates:
        'Las columnas adicionales como Valor comercial se ignoran automáticamente para permitir reimportar archivos exportados.',
      exampleHeader:
        'Empresa,Sector,Estado,Ciudad,País,Teléfono,Sitio web,Empleados,Facturación anual',
      exampleRow:
        'Iberia Cloud Solutions,Tecnología y SaaS,Cliente,Madrid,España,+34 910 450 200,https://iberiacloud.es,145,12500000',
      dropzoneTitle: 'Arrastra aquí tu archivo .csv o selecciónalo',
      dropzoneSubtitle: 'Se validan los datos antes de guardar en la base de datos.',
      chooseFile: 'Seleccionar archivo CSV',
      changeFile: 'Cambiar archivo',
      fileTooLarge: 'El archivo supera el límite permitido de 2 MB.',
      fileEmpty: 'El archivo CSV no contiene filas de datos válidas.',
      missingRequiredHeaders:
        'No se detectó una columna de nombre de empresa (usa "Empresa", "Nombre" o "Company").',
      limitTruncated: (max) =>
        `El archivo supera las ${max} filas por lote. Se procesarán las primeras ${max} empresas.`,
      summaryTotal: 'Filas leídas',
      summaryValid: 'Listas para importar',
      summaryDuplicates: 'Empresas duplicadas',
      summaryInvalid: 'Con errores',
      detectedColumnsLabel: 'Columnas detectadas:',
      optSkipDuplicates:
        'Omitir empresas cuyo nombre ya exista en tu CRM (recomendado)',
      previewTitle: (shown, total) =>
        `Vista previa (${shown} de ${total} empresas válidas)`,
      errorsTitle: (count) =>
        `${count} ${count === 1 ? 'fila omitida' : 'filas omitidas'} por errores de formato`,
      rowLabel: (rowNum) => `Fila ${rowNum}`,
      errorMissingName: 'Falta el nombre de la empresa',
      errorInvalidWebsite: 'URL de sitio web no válida',
      errorInvalidNumber: 'Valor numérico inválido en empleados o facturación',
      colEmployees: 'Empleados',
      importingBtn: 'Importando empresas...',
      importCountBtn: (count) =>
        count === 1 ? 'Importar 1 empresa' : `Importar ${count} empresas`,
      importGenericError: 'No se pudo completar la importación del CSV.',
      toastSuccess: (imported, skipped) => {
        const parts = [
          imported === 1
            ? '1 empresa importada'
            : `${imported} empresas importadas`,
        ];
        if (skipped > 0) {
          parts.push(
            skipped === 1 ? '1 duplicada omitida' : `${skipped} duplicadas omitidas`
          );
        }
        return parts.join(' · ');
      },
      toastAllSkipped: (skipped) =>
        `No se añadieron empresas nuevas (${skipped} ya existían en tu CRM).`,
    },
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
    tabTemplates: 'Plantillas dinámicas',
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
    loadTemplateLabel: 'Cargar plantilla dinámica',
    loadTemplatePlaceholder: 'Seleccionar plantilla guardada para rellenar el correo...',
    templateAppliedToast: (name) => `Plantilla "${name}" aplicada a la campaña.`,
    insertIntoFieldHint: (field) => `Insertando variables en: ${field}`,
    previewContactAria: 'Contacto para vista previa',
    previewSampleContact: 'Contacto de ejemplo (Elena Morales · Grupo Altamira)',
    templates: {
      searchPlaceholder: 'Buscar plantilla por nombre, categoría o variable...',
      newTemplate: 'Nueva plantilla',
      restoreExamples: 'Cargar ejemplos comerciales',
      restoringExamples: 'Cargando ejemplos...',
      allCategories: 'Todas',
      emptyTitle: 'Aún no tienes plantillas dinámicas creadas.',
      emptyFiltered: 'No hay plantillas que coincidan con el filtro actual.',
      presetBadge: 'Ejemplo comercial',
      customBadge: 'Personalizada',
      variablesDetected: (n) =>
        n === 1 ? '1 variable dinámica' : `${n} variables dinámicas`,
      useInCampaign: 'Usar en campaña',
      duplicate: 'Duplicar',
      editorNewTitle: 'Nueva plantilla dinámica de correo',
      editorEditTitle: 'Editar plantilla dinámica',
      editorSubtitle:
        'Inserta campos con expresiones regulares {{campo}} o {{campo|valor por defecto}} para personalizar envíos masivos',
      backToLibrary: 'Volver a plantillas',
      nameLabel: 'Nombre de la plantilla *',
      namePlaceholder: 'Ej. Captación B2B — Primer contacto comercial',
      categoryLabel: 'Objetivo comercial',
      descriptionLabel: 'Descripción breve (uso interno)',
      descriptionPlaceholder:
        'Cuándo usar este correo, perfil de contacto objetivo o tono recomendado...',
      variablesPanelTitle: 'Variables dinámicas del contacto y empresa',
      variablesPanelHint:
        'Haz clic en cualquier campo para insertarlo en el campo activo.',
      activeFieldLabel: 'Campo activo:',
      fieldSubject: 'Asunto',
      fieldHeadline: 'Titular',
      fieldPreview: 'Preencabezado',
      fieldBody: 'Cuerpo del correo',
      fieldCta: 'Texto del botón',
      groupContact: 'Datos del contacto',
      groupCompany: 'Datos de la empresa',
      fallbackSyntaxTip:
        'Soporta valores alternativos con regex: {{empresa|su organización}}, {{ciudad|su zona}}, {{contacto.correo}} o alias en inglés ({{email}}, {{company}}).',
      inspectorTitle: 'Inspector regex de campos detectados',
      inspectorEmpty:
        'Añade variables como {{nombre}}, {{correo}} o {{empresa}} para validar su sustitución.',
      inspectorKnown: 'Campo CRM reconocido',
      inspectorUnknown: 'Campo no reconocido (se mantendrá literal si no defines |respaldo)',
      inspectorResolvedEmpty: 'vacío en este contacto',
      saveTemplateBtn: 'Guardar plantilla',
      updateTemplateBtn: 'Guardar cambios',
      deleteModalTitle: 'Eliminar plantilla',
      deleteModalMessage: (name) =>
        `¿Deseas eliminar la plantilla "${name}" de forma permanente? Las campañas ya enviadas no se verán afectadas.`,
      toastCreated: 'Plantilla dinámica creada correctamente.',
      toastUpdated: 'Plantilla dinámica actualizada.',
      toastDuplicated: 'Plantilla duplicada correctamente.',
      toastDeleted: 'Plantilla eliminada.',
      toastSeeded: 'Plantillas comerciales de ejemplo cargadas.',
      toastSaveError: 'No se pudo guardar la plantilla.',
      toastDeleteError: 'No se pudo eliminar la plantilla.',
      toastSeedError: 'No se pudieron cargar las plantillas de ejemplo.',
      copySuffix: ' (copia)',
    },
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
    genericError: 'Could not complete authentication. Please try again.',
    invalidCredentials:
      'Incorrect email or password. Check your details and try again.',
    emailInUse:
      'An account with this email already exists. Sign in or reset your password.',
    weakPassword:
      'Password is too weak. Use at least 8 characters combining letters and numbers.',
    invalidEmail: 'Please enter a valid email address.',
    tooManyRequests:
      'Too many attempts in a short time. Please wait a few minutes and try again.',
    operationNotAllowed:
      'Email & Password sign-in is not enabled yet in your Firebase project.',
    operationNotAllowedHint:
      'Enable it in Firebase Console → Authentication → Sign-in method → Email/Password.',
    resetSent:
      'If an account exists for that email, a password reset link has been sent.',
    nameRequired: 'Please enter your full name.',
    emailRequired: 'Please enter a valid email address.',
    passwordTooShort: 'Password must be at least 8 characters long.',
    passwordsMismatch: 'Passwords do not match.',
  },
  login: {
    eyebrow: 'B2B Commercial Management',
    headline: 'Complete control of your accounts, opportunities, and sales follow-up.',
    subtitle:
      'Centralize companies, contacts, sales pipelines, and campaigns in a private cloud-synced workspace.',
    tabSignIn: 'Sign in',
    tabRegister: 'Create account',
    fullNameLabel: 'Full name *',
    fullNamePlaceholder: 'e.g. Laura Martinez',
    companyLabel: 'Company or team (optional)',
    companyPlaceholder: 'e.g. Altamira Group',
    emailLabel: 'Email address *',
    emailPlaceholder: 'name@company.com',
    passwordLabel: 'Password *',
    passwordPlaceholder: 'At least 8 characters',
    confirmPasswordLabel: 'Confirm password *',
    confirmPasswordPlaceholder: 'Repeat your password',
    passwordHint: 'Use at least 8 characters to keep your account secure.',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
    signInSubmit: 'Sign in to CRM',
    signingIn: 'Signing in...',
    registerSubmit: 'Create account & enter',
    registering: 'Creating account...',
    forgotPassword: 'Forgot password?',
    resetTitle: 'Reset your password',
    resetSubtitle:
      'Enter your account email and we will send you a link to choose a new password.',
    resetSubmit: 'Send reset link',
    sendingReset: 'Sending link...',
    backToSignIn: 'Back to sign in',
    orContinueWith: 'or continue with',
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
    footerNote:
      'Protected access via Email & Password or Google · User profiles in Firestore.',
    heroAlt: 'Modern minimalist architectural boardroom with natural daylight',
    heroQuote:
      'Built for commercial teams that need clarity at every negotiation stage without unnecessary clutter.',
    heroTag1: 'Companies & contacts',
    heroTag2: 'Opportunities board',
    heroTag3: 'CSV export',
  },
  profile: {
    title: 'My sales profile',
    subtitle: 'Account details stored privately in Firestore',
    editProfile: 'Edit profile',
    emailLabel: 'Account email',
    authMethodLabel: 'Sign-in method',
    providerGoogle: 'Google Account',
    providerLocal: 'Email & Password (local)',
    memberSinceLabel: 'Member since',
    displayNameLabel: 'Full name *',
    companyNameLabel: 'Company or team',
    companyNamePlaceholder: 'e.g. EMEA Sales Team',
    jobTitleLabel: 'Job title',
    jobTitlePlaceholder: 'e.g. Account Executive',
    nameRequired: 'Full name is required.',
    savedSuccess: 'Profile updated in Firestore.',
    saveError: 'Could not update profile. Please try again.',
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
    templateCategory: {
      prospeccion: 'Prospecting',
      consolidacion: 'Consolidation',
      nuevos_canales: 'New Channels',
      expansion: 'Expansion / Upsell',
      reactivacion: 'Reactivation',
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
    importCsvBtn: 'Import CSV',
    importModal: {
      title: 'Import contacts from CSV',
      subtitle:
        'Bulk-import contacts from another CRM, Excel, or Google Sheets using the format below',
      downloadTemplate: 'Download CSV template',
      guideTitle: 'Required CSV file format',
      guideIntro:
        'Upload a UTF-8 CSV file whose first row contains column headers. Compatible with exports from V-rtice, HubSpot, Salesforce, Pipedrive, or Excel.',
      requiredColsTitle: 'Required columns',
      requiredColsText:
        'First Name and Last Name (a single Full Name / Name column is also accepted and split automatically).',
      optionalColsTitle: 'Recognized optional columns',
      optionalColsText:
        'Email, Phone, Job Title, Company, Status, Source, and Notes. Both English and Spanish headers are supported.',
      rulesTitle: 'Import rules',
      ruleDelimiter:
        'Delimiter auto-detected: comma (,) or semicolon (;). Up to 500 contacts per batch (max 2 MB).',
      ruleStatusValues:
        'Accepted Status values: New, Contacted, Qualified, Client, or Inactive (defaults to New).',
      ruleSourceValues:
        'Accepted Source values: Website, Referral, LinkedIn, Event, Outbound outreach, or Other (defaults to Other).',
      ruleCompanyLink:
        'Company: automatically linked if it already exists in your CRM, or created on the fly when enabled below.',
      exampleHeader: 'First Name,Last Name,Job Title,Company,Email,Phone,Status,Source,Notes',
      exampleRow:
        'Laura,Gomez,Commercial Director,Iberia Cloud,laura@iberiacloud.com,+34 612 445 890,Qualified,LinkedIn,Migrated lead',
      dropzoneTitle: 'Drag & drop your .CSV file here or browse from your computer',
      dropzoneSubtitle: 'Rows are parsed and validated before anything is saved to your CRM',
      chooseFile: 'Choose CSV file',
      changeFile: 'Change file',
      fileTooLarge: 'The selected file exceeds the 2 MB size limit.',
      fileEmpty: 'The CSV file is empty or contains no data rows.',
      missingRequiredHeaders:
        'No name columns were detected. Include at least "First Name" and "Last Name" (or "Full Name").',
      summaryTotal: 'Rows read',
      summaryValid: 'Ready to import',
      summaryInvalid: 'With errors (skipped)',
      summaryDuplicates: 'Existing emails',
      limitTruncated: (max) =>
        `The file has more than ${max} rows; only the first ${max} rows will be processed in this batch.`,
      detectedColumnsLabel: 'Detected columns:',
      optSkipDuplicates:
        'Skip contacts whose email already exists in the CRM or is duplicated in the CSV',
      optCreateCompanies:
        'Automatically create companies from the CSV that do not exist in your CRM yet',
      previewTitle: (shown, total) =>
        `Preview (showing ${shown} of ${total} valid contacts)`,
      errorsTitle: (count) => `Rows with format errors (${count})`,
      errorMissingName: 'Missing first name',
      errorMissingLastName: 'Missing last name',
      errorInvalidEmail: 'Invalid email address format',
      rowLabel: (n) => `Row ${n}`,
      importingBtn: 'Importing contacts...',
      importCountBtn: (n) =>
        n === 1 ? 'Import 1 contact' : `Import ${n} contacts`,
      importGenericError: 'Could not complete the CSV import.',
      toastSuccess: (imported, companiesCreated, skipped) => {
        const parts = [
          imported === 1
            ? '1 contact imported'
            : `${imported} contacts imported`,
        ];
        if (companiesCreated > 0) {
          parts.push(
            companiesCreated === 1
              ? '1 company created'
              : `${companiesCreated} companies created`
          );
        }
        if (skipped > 0) {
          parts.push(
            skipped === 1 ? '1 duplicate skipped' : `${skipped} duplicates skipped`
          );
        }
        return `${parts.join(' · ')}.`;
      },
      toastAllSkipped: (skipped) =>
        `No new contacts added (${skipped} emails already existed in your CRM).`,
    },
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
    importCsvBtn: 'Import CSV',
    importModal: {
      title: 'Import companies from CSV',
      subtitle:
        'Migrate accounts from HubSpot, Salesforce, Pipedrive or Excel in one step.',
      guideTitle: 'Accepted CSV file format',
      guideIntro:
        'The first row must contain headers. Both English and Spanish column names are supported, as well as files generated by "Export CSV".',
      downloadTemplate: 'Download CSV template',
      requiredColsTitle: 'Required columns',
      requiredColsText: 'Company (or Name / Account / Organization / Empresa).',
      optionalColsTitle: 'Optional columns',
      optionalColsText:
        'Industry, Status, City, Country, Phone, Website, Employees, Annual Revenue and Notes.',
      rulesTitle: 'Format rules',
      ruleDelimiter:
        'UTF-8 encoding, comma (,) or semicolon (;) delimited. Up to 500 companies and 2 MB per batch.',
      ruleStatusValues:
        'Accepted Status values: Prospect, Client, Partner or Inactive (defaults to Prospect if omitted).',
      ruleNumbersWebsite:
        'Website must be a valid domain or http(s) URL. Employees and Annual Revenue accept plain numbers or formatted currency (e.g. 12,500,000).',
      ruleDuplicates:
        'Extra columns like Pipeline Value are safely ignored so exported CSV files can be re-imported directly.',
      exampleHeader:
        'Company,Industry,Status,City,Country,Phone,Website,Employees,Annual Revenue',
      exampleRow:
        'Iberia Cloud Solutions,Technology & SaaS,Client,Madrid,Spain,+34 910 450 200,https://iberiacloud.com,145,12500000',
      dropzoneTitle: 'Drag & drop your .csv file here or browse',
      dropzoneSubtitle: 'All rows are validated before writing to the database.',
      chooseFile: 'Select CSV file',
      changeFile: 'Change file',
      fileTooLarge: 'File exceeds the 2 MB size limit.',
      fileEmpty: 'The CSV file contains no valid data rows.',
      missingRequiredHeaders:
        'No company name column detected (use "Company", "Account" or "Name").',
      limitTruncated: (max) =>
        `File exceeds ${max} rows per batch. Only the first ${max} companies will be processed.`,
      summaryTotal: 'Rows read',
      summaryValid: 'Ready to import',
      summaryDuplicates: 'Duplicate companies',
      summaryInvalid: 'With errors',
      detectedColumnsLabel: 'Detected columns:',
      optSkipDuplicates:
        'Skip companies whose name already exists in your CRM (recommended)',
      previewTitle: (shown, total) =>
        `Preview (${shown} of ${total} valid companies)`,
      errorsTitle: (count) =>
        `${count} ${count === 1 ? 'row skipped' : 'rows skipped'} due to format errors`,
      rowLabel: (rowNum) => `Row ${rowNum}`,
      errorMissingName: 'Missing company name',
      errorInvalidWebsite: 'Invalid website URL',
      errorInvalidNumber: 'Invalid numeric value in employees or annual revenue',
      colEmployees: 'Employees',
      importingBtn: 'Importing companies...',
      importCountBtn: (count) =>
        count === 1 ? 'Import 1 company' : `Import ${count} companies`,
      importGenericError: 'Could not complete CSV import.',
      toastSuccess: (imported, skipped) => {
        const parts = [
          imported === 1
            ? '1 company imported'
            : `${imported} companies imported`,
        ];
        if (skipped > 0) {
          parts.push(
            skipped === 1 ? '1 duplicate skipped' : `${skipped} duplicates skipped`
          );
        }
        return parts.join(' · ');
      },
      toastAllSkipped: (skipped) =>
        `No new companies added (${skipped} already existed in your CRM).`,
    },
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
    tabTemplates: 'Dynamic Templates',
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
    loadTemplateLabel: 'Load dynamic template',
    loadTemplatePlaceholder: 'Select a saved template to prefill this campaign...',
    templateAppliedToast: (name) => `Template "${name}" applied to campaign.`,
    insertIntoFieldHint: (field) => `Inserting variables into: ${field}`,
    previewContactAria: 'Preview contact',
    previewSampleContact: 'Sample contact (Elena Morales · Grupo Altamira)',
    templates: {
      searchPlaceholder: 'Search template by name, category, or variable...',
      newTemplate: 'New template',
      restoreExamples: 'Load commercial examples',
      restoringExamples: 'Loading examples...',
      allCategories: 'All',
      emptyTitle: 'You have not created any dynamic templates yet.',
      emptyFiltered: 'No templates match the current filter.',
      presetBadge: 'Sales example',
      customBadge: 'Custom',
      variablesDetected: (n) =>
        n === 1 ? '1 dynamic variable' : `${n} dynamic variables`,
      useInCampaign: 'Use in campaign',
      duplicate: 'Duplicate',
      editorNewTitle: 'New dynamic email template',
      editorEditTitle: 'Edit dynamic template',
      editorSubtitle:
        'Insert regex-parsed placeholders {{field}} or {{field|fallback}} to personalize bulk sends for every contact',
      backToLibrary: 'Back to templates',
      nameLabel: 'Template name *',
      namePlaceholder: 'e.g. B2B Prospecting — First outreach',
      categoryLabel: 'Sales objective',
      descriptionLabel: 'Short description (internal)',
      descriptionPlaceholder:
        'When to use this template, target contact profile, or recommended tone...',
      variablesPanelTitle: 'Dynamic contact & company variables',
      variablesPanelHint:
        'Click any variable to insert it into the active field.',
      activeFieldLabel: 'Active field:',
      fieldSubject: 'Subject',
      fieldHeadline: 'Headline',
      fieldPreview: 'Preview text',
      fieldBody: 'Email body',
      fieldCta: 'Button label',
      groupContact: 'Contact data',
      groupCompany: 'Company data',
      fallbackSyntaxTip:
        'Supports regex fallback values: {{empresa|your organization}}, {{ciudad|your area}}, {{contacto.correo}}, or English aliases ({{email}}, {{company}}).',
      inspectorTitle: 'Regex placeholder inspector',
      inspectorEmpty:
        'Add placeholders such as {{nombre}}, {{correo}}, or {{empresa}} to verify live substitution.',
      inspectorKnown: 'Recognized CRM field',
      inspectorUnknown: 'Unrecognized field (kept literal unless |fallback is set)',
      inspectorResolvedEmpty: 'empty on this contact',
      saveTemplateBtn: 'Save template',
      updateTemplateBtn: 'Save changes',
      deleteModalTitle: 'Delete template',
      deleteModalMessage: (name) =>
        `Are you sure you want to permanently delete the template "${name}"? Previously sent campaigns will not be affected.`,
      toastCreated: 'Dynamic template created successfully.',
      toastUpdated: 'Dynamic template updated.',
      toastDuplicated: 'Template duplicated successfully.',
      toastDeleted: 'Template deleted.',
      toastSeeded: 'Commercial starter templates loaded.',
      toastSaveError: 'Could not save the template.',
      toastDeleteError: 'Could not delete the template.',
      toastSeedError: 'Could not load example templates.',
      copySuffix: ' (copy)',
    },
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
