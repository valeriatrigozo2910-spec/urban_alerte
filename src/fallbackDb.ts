/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  ReportStatus,
  AlertSeverity,
  HazardType,
  CitizenReport,
  ActiveAlert,
  RiskZone,
  HelperCenter,
  ForumPost,
  UserGamification,
  TarapotoWeather
} from "./types";

export interface AppDatabase {
  reports: CitizenReport[];
  alerts: ActiveAlert[];
  riskZones: RiskZone[];
  helperCenters: HelperCenter[];
  forum: ForumPost[];
  gamification: UserGamification;
  weather: TarapotoWeather;
  logs: { timestamp: string; action: string; author: string }[];
}

export const defaultRiskZones: RiskZone[] = [
  {
    id: "rz-1",
    name: "Laderas de Atumpampa",
    hazardType: HazardType.DESLIZAMIENTO,
    riskLevel: "ROJO",
    description: "Pendientes inestables propensas a deslizamientos por lluvias acumuladas continuas.",
    coordinates: [
      { lat: -6.4750, lng: -76.3630 },
      { lat: -6.4800, lng: -76.3550 },
      { lat: -6.4820, lng: -76.3620 }
    ],
    populationCount: 450,
    evacuationCenterName: "Polideportivo Atumpampa"
  },
  {
    id: "rz-2",
    name: "Faja Marginal del Río Cumbaza (Morales)",
    hazardType: HazardType.INUNDACION,
    riskLevel: "ROJO",
    description: "Zonas bajas inundables debido a desbordes estacionales del Río Cumbaza.",
    coordinates: [
      { lat: -6.4710, lng: -76.3880 },
      { lat: -6.4760, lng: -76.3820 },
      { lat: -6.4780, lng: -76.3860 }
    ],
    populationCount: 680,
    evacuationCenterName: "Colegio Francisco Izquierdo"
  },
  {
    id: "rz-3",
    name: "Sector Quebrada Shango",
    hazardType: HazardType.QUEBRADA_ACTIVADA,
    riskLevel: "NARANJA",
    description: "Cauce urbano susceptible a desbordes rápidos por colmatación de basura.",
    coordinates: [
      { lat: -6.4920, lng: -76.3680 },
      { lat: -6.4970, lng: -76.3630 },
      { lat: -6.4940, lng: -76.3610 }
    ],
    populationCount: 320,
    evacuationCenterName: "Refugio Temporal Parque de la Paz"
  },
  {
    id: "rz-4",
    name: "Quebrada Amorarca",
    hazardType: HazardType.QUEBRADA_ACTIVADA,
    riskLevel: "NARANJA",
    description: "Ruta de flujo rápido propensa a represamientos temporales.",
    coordinates: [
      { lat: -6.4650, lng: -76.3810 },
      { lat: -6.4700, lng: -76.3770 },
      { lat: -6.4670, lng: -76.3750 }
    ],
    populationCount: 150,
    evacuationCenterName: "I.E. Juan Guerra"
  },
  {
    id: "rz-5",
    name: "Sector Suchiche (Centro)",
    hazardType: HazardType.LLUVIA_EXTREMA,
    riskLevel: "AMARILLO",
    description: "Inundaciones pluviales por deficiencias en el drenaje pluvial de la ciudad.",
    coordinates: [
      { lat: -6.4830, lng: -76.3690 },
      { lat: -6.4870, lng: -76.3650 },
      { lat: -6.4890, lng: -76.3680 }
    ],
    populationCount: 1200,
    evacuationCenterName: "Plaza Suchiche"
  }
];

export const defaultHelperCenters: HelperCenter[] = [
  {
    id: "hc-1",
    name: "Hospital de Apoyo Tarapoto",
    type: "HOSPITAL",
    latitude: -6.4862,
    longitude: -76.3615,
    phone: "042-522122",
    address: "Av. Angel Delgado Morey 450"
  },
  {
    id: "hc-2",
    name: "Bomberos Voluntarios Tarapoto N° 71",
    type: "BOMBEROS",
    latitude: -6.4880,
    longitude: -76.3650,
    phone: "042-523333",
    address: "Jr. San Martín 520, Tarapoto"
  },
  {
    id: "hc-3",
    name: "Comisaría Sectorial de Tarapoto",
    type: "POLICIA",
    latitude: -6.4910,
    longitude: -76.3690,
    phone: "042-522022",
    address: "Jr. Ramírez Hurtado 210"
  },
  {
    id: "hc-4",
    name: "Polideportivo Atumpampa (Refugio Oficial)",
    type: "REFUGIO",
    latitude: -6.4795,
    longitude: -76.3580,
    phone: "942-888-777",
    address: "Sector Atumpampa, Tarapoto"
  },
  {
    id: "hc-5",
    name: "Oficina de Defensa Civil Provincial",
    type: "DEFENSA_CIVIL",
    latitude: -6.4835,
    longitude: -76.3725,
    phone: "042-525000",
    address: "Municipalidad Provincial de San Martín, Jr. Gregorio Delgado 120"
  }
];

export const defaultReports: CitizenReport[] = [
  {
    id: "rep-1",
    type: HazardType.DESLIZAMIENTO,
    severity: "ALTO",
    description: "Se observan grandes grietas en el terreno en la parte superior de las Laderas de Atumpampa tras las lluvias de anoche. Hay riesgo inminente de derrumbe de tierra sobre las casas de abajo.",
    latitude: -6.4782,
    longitude: -76.3605,
    locationName: "Laderas de Atumpampa Altas",
    status: ReportStatus.PENDING,
    reporterName: "Juan Pérez Tuanama",
    reporterPhone: "+51 942 384 102",
    reporterReputation: 5,
    timestamp: new Date(Date.now() - 3600000 * 2).toISOString(),
    upvotes: 4,
    hasAudio: true,
    audioTranscript: "Auxilio, la ladera arriba de mi casa se está agrietando y desprendiendo piedras, necesitamos que Defensa Civil venga rápido."
  },
  {
    id: "rep-2",
    type: HazardType.INUNDACION,
    severity: "CRITICO",
    description: "El Río Cumbaza se está desbordando en la faja marginal de Morales, inundando los primeros sembríos y jardines. El caudal ha superado el nivel de alerta roja en el puente peatonal.",
    latitude: -6.4745,
    longitude: -76.3860,
    locationName: "Faja Marginal del Río Cumbaza - Puente Morales",
    status: ReportStatus.VALIDATED_CIVIL_DEFENSE,
    reporterName: "María Ruiz Sangama",
    reporterPhone: "+51 965 201 493",
    reporterReputation: 4,
    timestamp: new Date(Date.now() - 3600000 * 4).toISOString(),
    upvotes: 18,
    validationNotes: "Validado en campo por brigadistas de Defensa Civil. Se dispuso el cierre temporal de pase vehicular en la zona baja."
  },
  {
    id: "rep-3",
    type: HazardType.QUEBRADA_ACTIVADA,
    severity: "MEDIO",
    description: "Acumulación masiva de plásticos y ramas obstruye el alcantarillado en la quebrada Amorarca, cerca de la I.E. Juan Guerra, provocando represamiento de agua de lluvia.",
    latitude: -6.4675,
    longitude: -76.3785,
    locationName: "Quebrada Amorarca (Cruze Jr. Las Flores)",
    status: ReportStatus.VALIDATED_MUNICIPAL,
    reporterName: "Carlos Dávila Meléndez",
    reporterPhone: "+51 931 029 448",
    reporterReputation: 3,
    timestamp: new Date(Date.now() - 3600000 * 8).toISOString(),
    upvotes: 6,
    validationNotes: "Personal de limpieza pública de la Municipalidad de Morales ha sido asignado para descolmatar."
  }
];

export const defaultAlerts: ActiveAlert[] = [
  {
    id: "alert-1",
    title: "ALERTA TEMPRANA: Crecida Crítica del Río Cumbaza",
    message: "SENAMHI reporta nivel de caudal de 2.8m (umbral de Alerta Roja). Se exhorta a los vecinos de la Faja Marginal de Morales y Atumpampa evacuar preventivamente a zonas seguras de inmediato.",
    severity: AlertSeverity.CRITICAL,
    targetSector: "Morales y Atumpampa",
    latitude: -6.4745,
    longitude: -76.3860,
    radiusKm: 1.5,
    timestamp: new Date(Date.now() - 1800000).toISOString(),
    active: true,
    createdBy: "DEFENSA_CIVIL"
  }
];

export const defaultForum: ForumPost[] = [
  {
    id: "post-1",
    authorName: "Brigadista Manuel Silva",
    authorBadge: "Líder de Brigada Atumpampa",
    content: "¡Vecinos de Atumpampa! Nos estamos reuniendo en el local comunal para coordinar la limpieza de las canaletas de drenaje y colocar sacos de arena. Todo apoyo de voluntariado es bienvenido.",
    timestamp: new Date(Date.now() - 3600000 * 3).toISOString(),
    upvotes: 15,
    repliesCount: 4,
    isBrigadeHelp: true
  },
  {
    id: "post-2",
    authorName: "Rosa Marín",
    authorBadge: "Vecina Activa Suchiche",
    content: "¿Alguien sabe si el tránsito hacia Banda de Shilcayo está fluido? Hay reportes de deslizamiento de lodo cerca de la bajada.",
    timestamp: new Date(Date.now() - 3600000 * 5).toISOString(),
    upvotes: 8,
    repliesCount: 2
  }
];

export const defaultGamification: UserGamification = {
  name: "Valeria Trigozo",
  phone: "+51 942 222 111",
  points: 420,
  level: 4,
  badgeTitle: "Vigilante Comunitario Senior",
  reportsSubmitted: 8,
  verifiedReports: 6,
  badges: [
    { id: "b1", title: "Reportero Pionero", description: "Envió su primer reporte de riesgo real verificado", icon: "Compass", unlocked: true, unlockedAt: new Date(Date.now() - 86400000 * 10).toISOString() },
    { id: "b2", title: "Ojo de Halcón", description: "Reportó un agrietamiento detectado a tiempo", icon: "Eye", unlocked: true, unlockedAt: new Date(Date.now() - 86400000 * 5).toISOString() },
    { id: "b3", title: "Confirmación Vecinal", description: "Ayudó a validar 5 alertas de vecinos", icon: "CheckCircle", unlocked: true, unlockedAt: new Date(Date.now() - 86400000 * 2).toISOString() },
    { id: "b4", title: "Héroe de Evacuación", description: "Participó activamente en simulacro institucional", icon: "ShieldAlert", unlocked: false }
  ]
};

export const defaultWeather: TarapotoWeather = {
  temp: 29,
  humidity: 84,
  windSpeed: 14,
  precipitationMm: 45,
  senamhiRiskIndex: "ALTO",
  description: "Lluvias moderadas continuas con posibilidad de tormentas eléctricas aisladas en la provincia de San Martín.",
  forecast: [
    { day: "Hoy", temp: 29, precipitationProb: 90, condition: "Lluvia Fuerte" },
    { day: "Mañana", temp: 31, precipitationProb: 75, condition: "Tormentas" },
    { day: "Miércoles", temp: 32, precipitationProb: 60, condition: "Llovizna" },
    { day: "Jueves", temp: 33, precipitationProb: 40, condition: "Nublado" },
    { day: "Viernes", temp: 34, precipitationProb: 20, condition: "Parcialmente Soleado" }
  ]
};

export const initialDb: AppDatabase = {
  reports: defaultReports,
  alerts: defaultAlerts,
  riskZones: defaultRiskZones,
  helperCenters: defaultHelperCenters,
  forum: defaultForum,
  gamification: defaultGamification,
  weather: defaultWeather,
  logs: [
    { timestamp: new Date().toISOString(), action: "Sistema inicializado con semillas de Urban Alert", author: "Servidor" }
  ]
};
