/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum ReportStatus {
  PENDING = "PENDING",
  IN_VALIDATION = "IN_VALIDATION",
  VERIFIED = "VERIFIED",
  REJECTED = "REJECTED",
  ATTENDED = "ATTENDED",
  CLOSED = "CLOSED",
  VALIDATED_MUNICIPAL = "VALIDATED_MUNICIPAL",
  VALIDATED_CIVIL_DEFENSE = "VALIDATED_CIVIL_DEFENSE",
  SPAM = "SPAM"
}

export enum AlertSeverity {
  CRITICAL = "CRITICAL", // Red - Sirena / Critical Alerte
  WARNING = "WARNING",   // Orange - Alerta Temprana
  INFO = "INFO"          // Yellow - Recomendaciones
}

export enum HazardType {
  DESLIZAMIENTO = "DESLIZAMIENTO",
  INUNDACION = "INUNDACION",
  QUEBRADA_ACTIVADA = "QUEBRADA_ACTIVADA",
  LLUVIA_EXTREMA = "LLUVIA_EXTREMA",
  COLAPSO_VIA = "COLAPSO_VIA",
  INCENDIO_FORESTAL = "INCENDIO_FORESTAL",
  OTROS = "OTROS"
}

export interface AIAnalysis {
  isSpam: boolean;
  confidence: number; // 0 - 100
  suggestedPriority: "BAJO" | "MEDIO" | "ALTO" | "CRITICO";
  hazardClassification: HazardType;
  evacuationAction: string;
  summaryTranslated: string;
}

export interface CitizenReport {
  id: string;
  type: HazardType;
  severity: "BAJO" | "MEDIO" | "ALTO" | "CRITICO";
  description: string;
  latitude: number;
  longitude: number;
  locationName: string;
  status: ReportStatus;
  reporterName: string;
  reporterPhone: string;
  reporterReputation: number; // 1 to 5 stars
  timestamp: string; // ISO string
  upvotes: number; // Community validation confirmations
  validationNotes?: string;
  aiAnalysis?: AIAnalysis;
  hasAudio?: boolean;
  audioTranscript?: string;
  validationScore?: number;
  validationFactors?: {
    gps: boolean;
    proximity: boolean;
    reputation: number;
    aiConfidence: number;
    upvotes: number;
  };
}

export interface ActiveAlert {
  id: string;
  title: string;
  message: string;
  severity: AlertSeverity;
  targetSector: string;
  latitude?: number;
  longitude?: number;
  radiusKm?: number;
  timestamp: string;
  active: boolean;
  createdBy: "MUNICIPALIDAD" | "DEFENSA_CIVIL";
}

export interface RiskZone {
  id: string;
  name: string;
  hazardType: HazardType;
  riskLevel: "VERDE" | "AMARILLO" | "NARANJA" | "ROJO" | "CRITICO";
  description: string;
  coordinates: { lat: number; lng: number }[]; // polygon path
  populationCount: number;
  evacuationCenterName: string;
}

export interface HelperCenter {
  id: string;
  name: string;
  type: "HOSPITAL" | "BOMBEROS" | "POLICIA" | "REFUGIO" | "DEFENSA_CIVIL";
  latitude: number;
  longitude: number;
  phone: string;
  address: string;
}

export interface ForumPost {
  id: string;
  authorName: string;
  authorBadge: string;
  content: string;
  timestamp: string;
  upvotes: number;
  repliesCount: number;
  isBrigadeHelp?: boolean;
}

export interface UserGamification {
  name: string;
  phone: string;
  dni?: string;
  isRegistered?: boolean;
  points: number;
  level: number;
  badgeTitle: string;
  reportsSubmitted: number;
  verifiedReports: number;
  badges: {
    id: string;
    title: string;
    description: string;
    icon: string;
    unlocked: boolean;
    unlockedAt?: string;
  }[];
}

export interface TarapotoWeather {
  temp: number;
  humidity: number;
  windSpeed: number;
  precipitationMm: number;
  senamhiRiskIndex: "BAJO" | "MEDIO" | "ALTO" | "EXTREMO";
  description: string;
  forecast: {
    day: string;
    temp: number;
    precipitationProb: number;
    condition: string;
  }[];
}
