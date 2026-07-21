export type Language = "es" | "en";

export interface TranslationSchema {
  navInicio: string;
  navMapa: string;
  navAlertas: string;
  navReportar: string;
  navForo: string;
  appTitle: string;
  welcomeTitle: string;
  welcomeSubtitle: string;
  enterButton: string;
  exploreMapButton: string;
  settingsTitle: string;
  languageSelect: string;
  vibrationSetting: string;
  vibrationOn: string;
  vibrationOff: string;
  themeSetting: string;
  themeLight: string;
  themeDark: string;
  themeSystem: string;
  alertsTitle: string;
  activeAlerts: string;
  createReportTitle: string;
  helpVecinal: string;
  myProfile: string;
  registrationTitle: string;
  registrationSubtitle: string;
  institutionWarningTitle: string;
  institutionWarningText: string;
  fullNameLabel: string;
  phoneLabel: string;
  dniLabel: string;
  linkIdentityButton: string;
  savingProfile: string;
  auditedByGemini: string;
  confidence: string;
  verified: string;
  alertDetails: string;
  backButton: string;
  recommendations: string;
  evacuateTitle: string;
  evacuateDesc: string;
  stayHomeTitle: string;
  stayHomeDesc: string;
  stayInfoTitle: string;
  stayInfoDesc: string;
  viewRiskMap: string;
  activeReportsTitle: string;
  confirmButton: string;
  noReportsYet: string;
  communityAlerts: string;
  queryZoneTitle: string;
  queryPlaceholder: string;
  consultButton: string;
  soilStable: string;
  highRiskArea: string;
  medRiskArea: string;
  vibrateAlertText: string;
  visualAlertBanner: string;
  alertDescriptionLabel: string;
  alertSeverityLabel: string;
  alertSectorLabel: string;
}

export const translations: Record<Language, TranslationSchema> = {
  es: {
    navInicio: "Inicio",
    navMapa: "Mapa",
    navAlertas: "Alertas",
    navReportar: "Reportar",
    navForo: "Vecinos",
    appTitle: "Urban Alert",
    welcomeTitle: "Urban Alert: Tarapoto",
    welcomeSubtitle: "Sistema Comunitario de Alerta Temprana ante Deslizamientos e Inundaciones",
    enterButton: "INGRESAR",
    exploreMapButton: "Explorar mapa de riesgos",
    settingsTitle: "Configuración de Accesibilidad",
    languageSelect: "Idioma de la aplicación",
    vibrationSetting: "Vibración para notificaciones importantes",
    vibrationOn: "Habilitada (Solo alta prioridad)",
    vibrationOff: "Deshabilitada",
    themeSetting: "Modo visual (Tema)",
    themeLight: "Modo Claro ☀️",
    themeDark: "Modo Oscuro 🌙",
    themeSystem: "Automático (Sistema) ⚙️",
    alertsTitle: "Centro de Alertas",
    activeAlerts: "Alertas Activas",
    createReportTitle: "Crear Reporte de Riesgo",
    helpVecinal: "Ayuda Vecinal",
    myProfile: "Mi Perfil",
    registrationTitle: "Registro de Ciudadano",
    registrationSubtitle: "Enlace oficial con Defensa Civil y Municipalidad",
    institutionWarningTitle: "📢 VINCULACIÓN INSTITUCIONAL:",
    institutionWarningText: "Para poder trabajar coordinadamente con la Municipalidad de Tarapoto y Defensa Civil, y registrar alertas con validez oficial, es obligatorio vincular tu cuenta con tus datos reales.",
    fullNameLabel: "Nombre Completo",
    phoneLabel: "Número de Teléfono",
    dniLabel: "DNI (Documento Nacional de Identidad)",
    linkIdentityButton: "VINCULAR IDENTIDAD",
    savingProfile: "REGISTRANDO...",
    auditedByGemini: "Autoevaluado por sistema de autovalidación",
    confidence: "Confianza",
    verified: "VERIFICADO",
    alertDetails: "ALERTA ACTIVA INDECI",
    backButton: "Volver",
    recommendations: "Recomendaciones Oficiales",
    evacuateTitle: "Evacúa a zonas seguras",
    evacuateDesc: "Dirígete de inmediato a un lugar alto y seguro habilitado (Polideportivo).",
    stayHomeTitle: "Evita salir de casa",
    stayHomeDesc: "Se prevén precipitaciones extremadamente intensas en las próximas horas.",
    stayInfoTitle: "Mantente informado",
    stayInfoDesc: "Sigue los reportes climáticos en vivo desde la app y canales de Defensa Civil.",
    viewRiskMap: "Ver mapa de riesgo",
    activeReportsTitle: "Alertas de la Comunidad",
    confirmButton: "Confirmar",
    noReportsYet: "No hay reportes de la comunidad aún.",
    communityAlerts: "Alertas de la Comunidad",
    queryZoneTitle: "¿Tu zona es segura? Consulta tu sector",
    queryPlaceholder: "Ej: Banda de Shilcayo, Morales, Suchiche...",
    consultButton: "Consultar Sector",
    soilStable: "Zona Segura - Suelo Estable",
    highRiskArea: "Riesgo Alto - Deslizamientos",
    medRiskArea: "Riesgo Medio - Inundación",
    vibrateAlertText: "Vibración de alerta de alta prioridad simulada en el dispositivo",
    visualAlertBanner: "¡ALERTA DE ALTA PRIORIDAD EMITIDA!",
    alertDescriptionLabel: "Descripción del Incidente",
    alertSeverityLabel: "Nivel de Severidad",
    alertSectorLabel: "Sector Afectado"
  },
  en: {
    navInicio: "Home",
    navMapa: "Map",
    navAlertas: "Alerts",
    navReportar: "Report",
    navForo: "Neighbors",
    appTitle: "Urban Alert",
    welcomeTitle: "Urban Alert: Tarapoto",
    welcomeSubtitle: "Community Early Warning System for Landslides and Floods",
    enterButton: "ENTER",
    exploreMapButton: "Explore hazard map",
    settingsTitle: "Accessibility Settings",
    languageSelect: "Application language",
    vibrationSetting: "Vibration for important notifications",
    vibrationOn: "Enabled (High priority only)",
    vibrationOff: "Disabled",
    themeSetting: "Visual Mode (Theme)",
    themeLight: "Light Mode ☀️",
    themeDark: "Dark Mode 🌙",
    themeSystem: "Automatic (System) ⚙️",
    alertsTitle: "Alerts Center",
    activeAlerts: "Active Alerts",
    createReportTitle: "Create Hazard Report",
    helpVecinal: "Neighborly Help",
    myProfile: "My Profile",
    registrationTitle: "Citizen Registration",
    registrationSubtitle: "Official link with Civil Defense & Municipality",
    institutionWarningTitle: "📢 INSTITUTIONAL LINKING:",
    institutionWarningText: "To work in coordination with the Municipality of Tarapoto and Civil Defense, and submit alerts with official validity, you must link your account with your real details.",
    fullNameLabel: "Full Name",
    phoneLabel: "Phone Number",
    dniLabel: "National ID (DNI)",
    linkIdentityButton: "LINK IDENTITY",
    savingProfile: "REGISTERING...",
    auditedByGemini: "Self-assessed by multi-criteria validation",
    confidence: "Confidence",
    verified: "VERIFIED",
    alertDetails: "ACTIVE INDECI ALERT",
    backButton: "Back",
    recommendations: "Official Recommendations",
    evacuateTitle: "Evacuate to safe areas",
    evacuateDesc: "Go immediately to a designated high and safe location (Sports Center).",
    stayHomeTitle: "Avoid leaving home",
    stayHomeDesc: "Extremely heavy precipitation is expected in the coming hours.",
    stayInfoTitle: "Stay informed",
    stayInfoDesc: "Follow live weather reports from the app and Civil Defense channels.",
    viewRiskMap: "View risk map",
    activeReportsTitle: "Community Alerts",
    confirmButton: "Confirm",
    noReportsYet: "No community reports yet.",
    communityAlerts: "Community Alerts",
    queryZoneTitle: "Is your zone safe? Check your sector",
    queryPlaceholder: "E.g., Banda de Shilcayo, Morales, Suchiche...",
    consultButton: "Check Sector",
    soilStable: "Safe Zone - Stable Soil",
    highRiskArea: "High Risk - Landslides",
    medRiskArea: "Medium Risk - Flooding",
    vibrateAlertText: "High priority alert vibration simulated on the device",
    visualAlertBanner: "HIGH PRIORITY ALERT ISSUED!",
    alertDescriptionLabel: "Incident Description",
    alertSeverityLabel: "Severity Level",
    alertSectorLabel: "Affected Sector"
  }
};
