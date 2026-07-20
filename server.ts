/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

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
  TarapotoWeather,
  AIAnalysis
} from "./src/types.ts"; // Direct typescript relative import

const PORT = 3000;
const DB_FILE = path.join(process.cwd(), "urbanalert_db.json");

// Initialize Gemini Client
const aiApiKey = process.env.GEMINI_API_KEY;
let aiClient: GoogleGenAI | null = null;

if (aiApiKey && aiApiKey !== "MY_GEMINI_API_KEY") {
  try {
    aiClient = new GoogleGenAI({
      apiKey: aiApiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
    console.log("Gemini client successfully initialized server-side.");
  } catch (error) {
    console.error("Error initializing Gemini API:", error);
  }
} else {
  console.log("No valid GEMINI_API_KEY found, running in AI fallback mode.");
}

// Seed Data
const defaultRiskZones: RiskZone[] = [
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

const defaultHelperCenters: HelperCenter[] = [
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

const defaultReports: CitizenReport[] = [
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
    timestamp: new Date(Date.now() - 3600000 * 2).toISOString(), // 2 hours ago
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
    timestamp: new Date(Date.now() - 3600000 * 4).toISOString(), // 4 hours ago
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
    timestamp: new Date(Date.now() - 3600000 * 8).toISOString(), // 8 hours ago
    upvotes: 6,
    validationNotes: "Personal de limpieza pública de la Municipalidad de Morales ha sido asignado para descolmatar."
  }
];

const defaultAlerts: ActiveAlert[] = [
  {
    id: "alert-1",
    title: "ALERTA TEMPRANA: Crecida Crítica del Río Cumbaza",
    message: "SENAMHI reporta nivel de caudal de 2.8m (umbral de Alerta Roja). Se exhorta a los vecinos de la Faja Marginal de Morales y Atumpampa evacuar preventivamente a zonas seguras de inmediato.",
    severity: AlertSeverity.CRITICAL,
    targetSector: "Morales y Atumpampa",
    latitude: -6.4745,
    longitude: -76.3860,
    radiusKm: 1.5,
    timestamp: new Date(Date.now() - 1800000).toISOString(), // 30 mins ago
    active: true,
    createdBy: "DEFENSA_CIVIL"
  }
];

const defaultForum: ForumPost[] = [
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

const defaultGamification: UserGamification = {
  name: "Valeria Trigozo",
  phone: "+51 942 222 111",
  dni: "45829103",
  isRegistered: false,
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

const defaultWeather: TarapotoWeather = {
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

// Database state container
interface AppDatabase {
  reports: CitizenReport[];
  alerts: ActiveAlert[];
  riskZones: RiskZone[];
  helperCenters: HelperCenter[];
  forum: ForumPost[];
  gamification: UserGamification;
  weather: TarapotoWeather;
  logs: { timestamp: string; action: string; author: string }[];
}

const initialDb: AppDatabase = {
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

// Helper: Multi-factor validation score calculation
function calculateValidationScore(report: CitizenReport, allReports: CitizenReport[]): { score: number; factors: { gps: boolean; proximity: boolean; reputation: number; aiConfidence: number; upvotes: number } } {
  // 1. GPS bounds check for Tarapoto
  const isGpsValid = report.latitude >= -6.55 && report.latitude <= -6.40 && report.longitude >= -76.45 && report.longitude <= -76.30;
  const gpsPoints = isGpsValid ? 20 : 0;

  // 2. Proximity check (same hazard type, within ~1.5km, roughly 0.015 deg)
  const similarReports = allReports.filter(r => {
    if (r.id === report.id) return false;
    if (r.type !== report.type) return false;
    const latDiff = Math.abs(r.latitude - report.latitude);
    const lngDiff = Math.abs(r.longitude - report.longitude);
    const distanceDegree = Math.sqrt(latDiff * latDiff + lngDiff * lngDiff);
    return distanceDegree < 0.015;
  });
  const proximityPoints = similarReports.length > 0 ? 20 : 0;

  // 3. User Reputation
  const rep = report.reporterReputation || 4;
  const reputationPoints = (rep / 5) * 20;

  // 4. AI Confidence
  let aiPoints = 0;
  let aiConf = 75;
  if (report.aiAnalysis) {
    aiConf = report.aiAnalysis.confidence;
    if (!report.aiAnalysis.isSpam) {
      aiPoints = (aiConf / 100) * 20;
    }
  } else {
    aiPoints = 15; // default midpoint
  }

  // 5. Community validations (upvotes)
  const upvotes = report.upvotes || 0;
  const upvotesPoints = Math.min(upvotes * 4, 20);

  const totalScore = Math.round(gpsPoints + proximityPoints + reputationPoints + aiPoints + upvotesPoints);

  return {
    score: totalScore,
    factors: {
      gps: isGpsValid,
      proximity: similarReports.length > 0,
      reputation: rep,
      aiConfidence: aiConf,
      upvotes: upvotes
    }
  };
}

// Helper to read and write db file
function readDb(): AppDatabase {
  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, "utf-8");
      const dbInstance: AppDatabase = JSON.parse(raw);
      
      // Auto-populate validation score for any report lacking it
      let databaseChanged = false;
      dbInstance.reports.forEach(r => {
        if (r.validationScore === undefined) {
          const { score, factors } = calculateValidationScore(r, dbInstance.reports);
          r.validationScore = score;
          r.validationFactors = factors;
          if (r.status === ReportStatus.PENDING) {
            r.status = score >= 75 ? ReportStatus.VERIFIED : (score >= 40 ? ReportStatus.IN_VALIDATION : ReportStatus.PENDING);
          }
          databaseChanged = true;
        }
      });
      if (databaseChanged) {
        writeDb(dbInstance);
      }

      return dbInstance;
    } catch (e) {
      console.error("Error reading JSON db, resetting to default seed", e);
      return initialDb;
    }
  }
  // Write initial seed
  writeDb(initialDb);
  return initialDb;
}

function writeDb(db: AppDatabase) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf-8");
  } catch (e) {
    console.error("Error writing to local DB file", e);
  }
}

async function startServer() {
  const app = express();

  // Allow larger payloads for image/audio data transfer
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ extended: true, limit: "50mb" }));

  // --- API ROUTES ---

  // Health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", time: new Date().toISOString(), geminiEnabled: !!aiClient });
  });

  // Get full database
  app.get("/api/db", (req, res) => {
    res.json(readDb());
  });

  // Reset database to seed data
  app.post("/api/db/reset", (req, res) => {
    writeDb(initialDb);
    res.json({ success: true, message: "Database reset to Urban Alert initial seed data" });
  });

  // Get weather (SENAMHI)
  app.get("/api/weather/senamhi", (req, res) => {
    const db = readDb();
    res.json(db.weather);
  });

  // Create report from Citizen App
  app.post("/api/reports", async (req, res) => {
    const { type, severity, description, latitude, longitude, locationName, reporterName, reporterPhone, hasAudio, audioTranscript } = req.body;
    
    if (!type || !description || !latitude || !longitude || !locationName) {
      return res.status(400).json({ error: "Faltan campos obligatorios para enviar el reporte" });
    }

    const db = readDb();

    // Create report entry
    const newReport: CitizenReport = {
      id: "rep-" + Date.now().toString(),
      type: type as HazardType,
      severity: (severity || "MEDIO") as "BAJO" | "MEDIO" | "ALTO" | "CRITICO",
      description,
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
      locationName,
      status: ReportStatus.PENDING,
      reporterName: reporterName || "Ciudadano Anónimo",
      reporterPhone: reporterPhone || "+51 900 000 000",
      reporterReputation: 4, // Default initial
      timestamp: new Date().toISOString(),
      upvotes: 0,
      hasAudio: !!hasAudio,
      audioTranscript: audioTranscript || ""
    };

    // Calculate initial validation score and auto-map status
    const { score, factors } = calculateValidationScore(newReport, db.reports);
    newReport.validationScore = score;
    newReport.validationFactors = factors;
    if (score >= 75) {
      newReport.status = ReportStatus.VERIFIED;
    } else if (score >= 40) {
      newReport.status = ReportStatus.IN_VALIDATION;
    } else {
      newReport.status = ReportStatus.PENDING;
    }

    // Auto update gamification points for submitting a report
    db.gamification.points += 20;
    db.gamification.reportsSubmitted += 1;
    
    // Add log
    db.logs.unshift({
      timestamp: new Date().toISOString(),
      action: `Reporte comunitario creado con autovalidación (${score}%): ${newReport.id} - ${newReport.locationName}`,
      author: newReport.reporterName
    });

    db.reports.unshift(newReport);
    writeDb(db);

    // Run AI analysis on creation if Gemini client is active (non-blocking in response, or we can await it)
    if (aiClient) {
      try {
        console.log(`Running background AI classification on new report ${newReport.id}...`);
        const aiAnalysis = await analyzeReportWithGemini(newReport);
        if (aiAnalysis) {
          // Re-read db to avoid race condition
          const freshDb = readDb();
          const reportIdx = freshDb.reports.findIndex(r => r.id === newReport.id);
          if (reportIdx !== -1) {
            freshDb.reports[reportIdx].aiAnalysis = aiAnalysis;
            
            // Recalculate validation score with AI analysis feedback
            const { score: updatedScore, factors: updatedFactors } = calculateValidationScore(freshDb.reports[reportIdx], freshDb.reports);
            freshDb.reports[reportIdx].validationScore = updatedScore;
            freshDb.reports[reportIdx].validationFactors = updatedFactors;
            
            if (updatedScore >= 75) {
              freshDb.reports[reportIdx].status = ReportStatus.VERIFIED;
            } else if (updatedScore >= 40) {
              freshDb.reports[reportIdx].status = ReportStatus.IN_VALIDATION;
            }

            // If AI detects a critical landslide/inundation with high confidence, auto-prioritize to Critical
            if (aiAnalysis.suggestedPriority === "CRITICO" && aiAnalysis.confidence > 75) {
              freshDb.reports[reportIdx].severity = "CRITICO";
            }
            freshDb.logs.unshift({
              timestamp: new Date().toISOString(),
              action: `Análisis automático de IA y validación recalculada (${updatedScore}%) para reporte ${newReport.id}.`,
              author: "AI Engine (Gemini)"
            });
            writeDb(freshDb);
          }
        }
      } catch (aiErr) {
        console.error("AI automated reporting classification failed:", aiErr);
      }
    }

    res.json({ success: true, report: newReport });
  });

  // Explicitly trigger AI Analysis via Gemini for a report
  app.post("/api/reports/:id/analyze-ai", async (req, res) => {
    const { id } = req.params;
    const db = readDb();
    const report = db.reports.find(r => r.id === id);

    if (!report) {
      return res.status(404).json({ error: "Reporte no encontrado" });
    }

    if (!aiClient) {
      // Simulate/mock AI Analysis if key is missing
      const mockAnalysis: AIAnalysis = {
        isSpam: report.description.toLowerCase().includes("basura") && !report.description.toLowerCase().includes("quebrada"),
        confidence: 85,
        suggestedPriority: report.severity === "CRITICO" ? "CRITICO" : "ALTO",
        hazardClassification: report.type,
        evacuationAction: "Manténgase alejado de laderas mojadas y ubique rutas de escape hacia el Polideportivo Atumpampa.",
        summaryTranslated: "Deslizamiento inminente o aumento extremo de caudal en la zona indicada."
      };
      
      report.aiAnalysis = mockAnalysis;
      db.logs.unshift({
        timestamp: new Date().toISOString(),
        action: `Análisis de IA Simulado (API Key ausente) para reporte ${id}`,
        author: "AI Simulator"
      });
      writeDb(db);
      return res.json({ success: true, analysis: mockAnalysis, isMock: true });
    }

    try {
      const analysis = await analyzeReportWithGemini(report);
      if (!analysis) {
        throw new Error("Empty analysis from AI");
      }

      // Re-read and apply
      const currentDb = readDb();
      const rep = currentDb.reports.find(r => r.id === id);
      if (rep) {
        rep.aiAnalysis = analysis;
        
        // Recalculate validation score with AI analysis feedback
        const { score: updatedScore, factors: updatedFactors } = calculateValidationScore(rep, currentDb.reports);
        rep.validationScore = updatedScore;
        rep.validationFactors = updatedFactors;
        
        if (updatedScore >= 75) {
          rep.status = ReportStatus.VERIFIED;
        } else if (updatedScore >= 40) {
          rep.status = ReportStatus.IN_VALIDATION;
        }

        if (analysis.suggestedPriority === "CRITICO" && analysis.confidence > 75) {
          rep.severity = "CRITICO";
        }
        currentDb.logs.unshift({
          timestamp: new Date().toISOString(),
          action: `Análisis de IA Real (Gemini-3.5-flash) completado para reporte ${id}. Confianza recalibrada: ${updatedScore}%.`,
          author: "Gemini AI"
        });
        writeDb(currentDb);
        return res.json({ success: true, analysis });
      } else {
        return res.status(404).json({ error: "Reporte no encontrado durante actualización" });
      }
    } catch (err: any) {
      console.error("Gemini analysis error:", err);
      res.status(500).json({ error: "Error procesando el análisis con el modelo de Inteligencia Artificial: " + err.message });
    }
  });

  // Upvote report (Community confirmation)
  app.post("/api/reports/:id/upvote", (req, res) => {
    const { id } = req.params;
    const db = readDb();
    const report = db.reports.find(r => r.id === id);

    if (!report) {
      return res.status(404).json({ error: "Reporte no encontrado" });
    }

    report.upvotes += 1;
    
    // Recalculate validation score and reactive status mapping
    const { score: updatedScore, factors: updatedFactors } = calculateValidationScore(report, db.reports);
    report.validationScore = updatedScore;
    report.validationFactors = updatedFactors;
    
    if (updatedScore >= 75) {
      report.status = ReportStatus.VERIFIED;
    } else if (updatedScore >= 40) {
      report.status = ReportStatus.IN_VALIDATION;
    }

    // Give community contribution points to user
    db.gamification.points += 5;

    db.logs.unshift({
      timestamp: new Date().toISOString(),
      action: `Confirmación vecinal añadida al reporte ${id} (Confianza: ${updatedScore}%).`,
      author: "Comunidad Vecinal"
    });

    writeDb(db);
    res.json({ success: true, upvotes: report.upvotes });
  });

  // Validate report (Municipal / Defensa Civil action)
  app.post("/api/reports/:id/validate", (req, res) => {
    const { id } = req.params;
    const { status, validationNotes, editSeverity, editType } = req.body;

    if (!status) {
      return res.status(400).json({ error: "Estado de validación requerido" });
    }

    const db = readDb();
    const report = db.reports.find(r => r.id === id);

    if (!report) {
      return res.status(404).json({ error: "Reporte no encontrado" });
    }

    report.status = status as ReportStatus;
    if (validationNotes !== undefined) {
      report.validationNotes = validationNotes;
    }
    if (editSeverity) {
      report.severity = editSeverity;
    }
    if (editType) {
      report.type = editType;
    }

    // Award major reputation points to the original reporter if validated
    if (status === ReportStatus.VALIDATED_CIVIL_DEFENSE || status === ReportStatus.VALIDATED_MUNICIPAL) {
      db.gamification.points += 50;
      db.gamification.verifiedReports += 1;
    }

    db.logs.unshift({
      timestamp: new Date().toISOString(),
      action: `Reporte ${id} validado como [${status}]. Notas: ${validationNotes || 'Ninguna'}`,
      author: status === ReportStatus.VALIDATED_CIVIL_DEFENSE ? "Defensa Civil" : "Municipalidad"
    });

    writeDb(db);
    res.json({ success: true, report });
  });

  // Create alert from Defensa Civil / Municipal dashboard
  app.post("/api/alerts", (req, res) => {
    const { title, message, severity, targetSector, latitude, longitude, radiusKm, createdBy } = req.body;

    if (!title || !message || !severity || !targetSector) {
      return res.status(400).json({ error: "Faltan campos para emitir la alerta de emergencia" });
    }

    const db = readDb();

    const newAlert: ActiveAlert = {
      id: "alert-" + Date.now().toString(),
      title,
      message,
      severity: severity as AlertSeverity,
      targetSector,
      latitude: latitude ? parseFloat(latitude) : undefined,
      longitude: longitude ? parseFloat(longitude) : undefined,
      radiusKm: radiusKm ? parseFloat(radiusKm) : undefined,
      timestamp: new Date().toISOString(),
      active: true,
      createdBy: (createdBy || "DEFENSA_CIVIL") as "MUNICIPALIDAD" | "DEFENSA_CIVIL"
    };

    db.alerts.unshift(newAlert);
    
    db.logs.unshift({
      timestamp: new Date().toISOString(),
      action: `ALERT TEMPRANA EMITIDA: ${newAlert.title} para ${newAlert.targetSector}`,
      author: newAlert.createdBy
    });

    writeDb(db);
    res.json({ success: true, alert: newAlert });
  });

  // Deactivate alert
  app.post("/api/alerts/:id/deactivate", (req, res) => {
    const { id } = req.params;
    const db = readDb();
    const alert = db.alerts.find(a => a.id === id);

    if (!alert) {
      return res.status(404).json({ error: "Alerta no encontrada" });
    }

    alert.active = false;
    db.logs.unshift({
      timestamp: new Date().toISOString(),
      action: `Alerta desactivada por control de autoridades: ${alert.title}`,
      author: "Defensa Civil"
    });

    writeDb(db);
    res.json({ success: true, alert });
  });

  // Post in vecinal forum
  app.post("/api/forum", (req, res) => {
    const { authorName, authorBadge, content, isBrigadeHelp } = req.body;

    if (!content) {
      return res.status(400).json({ error: "Contenido del post es requerido" });
    }

    const db = readDb();
    const newPost: ForumPost = {
      id: "post-" + Date.now().toString(),
      authorName: authorName || db.gamification.name,
      authorBadge: authorBadge || db.gamification.badgeTitle,
      content,
      timestamp: new Date().toISOString(),
      upvotes: 0,
      repliesCount: 0,
      isBrigadeHelp: !!isBrigadeHelp
    };

    db.forum.unshift(newPost);
    db.gamification.points += 10; // 10 points for participating in local forum

    db.logs.unshift({
      timestamp: new Date().toISOString(),
      action: `Nuevo post vecinal de ${newPost.authorName}: ${newPost.content.substring(0, 30)}...`,
      author: newPost.authorName
    });

    writeDb(db);
    res.json({ success: true, post: newPost });
  });

  // Explicitly trigger Multi-factor Auto Validation
  app.post("/api/reports/:id/auto-validate", (req, res) => {
    const { id } = req.params;
    const db = readDb();
    const reportIndex = db.reports.findIndex(r => r.id === id);

    if (reportIndex === -1) {
      return res.status(404).json({ error: "Reporte no encontrado" });
    }

    const report = db.reports[reportIndex];
    const { score, factors } = calculateValidationScore(report, db.reports);
    
    report.validationScore = score;
    report.validationFactors = factors;

    if (score >= 75) {
      report.status = ReportStatus.VERIFIED;
      report.validationNotes = `Verificado de manera automática por el sistema de análisis multicriterio de Urban Alert con un índice de confianza del ${score}%. Ubicación GPS correcta y correspondencia de IA validada.`;
    } else if (score >= 40) {
      report.status = ReportStatus.IN_VALIDATION;
      report.validationNotes = `En validación institucional. El reporte cuenta con nivel intermedio de confianza (${score}%). En espera de validación de campo de Defensa Civil.`;
    } else {
      report.status = ReportStatus.PENDING;
      report.validationNotes = `Bajo nivel de confianza (${score}%). Mantenido en pendiente para evaluación rigurosa.`;
    }

    db.logs.unshift({
      timestamp: new Date().toISOString(),
      action: `Autoevaluación multicapa completada para reporte ${id}. Confianza: ${score}%, Estado: ${report.status}`,
      author: "Validation Engine"
    });

    writeDb(db);
    res.json({ success: true, report });
  });

  // Update user profile / registration
  app.post("/api/user/profile", (req, res) => {
    const { name, phone, dni } = req.body;
    if (!name || !phone || !dni) {
      return res.status(400).json({ error: "Nombre completo, teléfono y DNI son campos obligatorios" });
    }
    const db = readDb();
    db.gamification.name = name;
    db.gamification.phone = phone;
    db.gamification.dni = dni;
    db.gamification.isRegistered = true;
    
    // Grant bonus points for complete profile registration
    db.gamification.points += 50;

    db.logs.unshift({
      timestamp: new Date().toISOString(),
      action: `Perfil de usuario registrado/actualizado: ${name} (DNI: ${dni})`,
      author: "Sistema de Registro"
    });

    writeDb(db);
    res.json({ success: true, gamification: db.gamification });
  });

  // Trigger simulated weather change (e.g. increase rain/risk)
  app.post("/api/weather/simulate", (req, res) => {
    const { rainMm, riskLevel, description } = req.body;
    const db = readDb();
    
    if (rainMm !== undefined) db.weather.precipitationMm = parseFloat(rainMm);
    if (riskLevel) db.weather.senamhiRiskIndex = riskLevel;
    if (description) db.weather.description = description;

    db.logs.unshift({
      timestamp: new Date().toISOString(),
      action: `Simulación climática SENAMHI actualizada. Riesgo: ${db.weather.senamhiRiskIndex}`,
      author: "Meteorólogo de Guardia"
    });

    writeDb(db);
    res.json({ success: true, weather: db.weather });
  });


  // --- FRONTEND ROUTING & VITE MIDDLEWARE ---

  if (process.env.NODE_ENV !== "production") {
    console.log("Mounting Vite middleware in development mode...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Serving static files from dist/ folder in production mode...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  // Handle all other unmatched requests for SPA
  app.get("*", (req, res, next) => {
    if (process.env.NODE_ENV !== "production") {
      next(); // let Vite middleware handle asset serving/404s
    } else {
      res.sendFile(path.join(process.cwd(), "dist", "index.html"));
    }
  });

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[UrbanAlert Backend] Server successfully running at http://localhost:${PORT}`);
  });
}

// Helper: Run real Gemini analysis using standard @google/genai syntax
async function analyzeReportWithGemini(report: CitizenReport): Promise<AIAnalysis | null> {
  if (!aiClient) return null;

  try {
    const prompt = `Analiza el siguiente reporte comunitario de riesgos urbanos en Tarapoto, Perú:
- Ubicación: ${report.locationName} (Coordenadas: ${report.latitude}, ${report.longitude})
- Clasificación comunitaria del peligro: ${report.type}
- Severidad comunitaria: ${report.severity}
- Descripción del peligro: ${report.description}
${report.audioTranscript ? `- Transcripción de audio de auxilio: "${report.audioTranscript}"` : ""}

Determina si es spam, clasifica el tipo de riesgo, evalúa la gravedad real y sugiere la acción preventiva de evacuación inmediata recomendada por INDECI Perú. Retorna ÚNICAMENTE un JSON válido que siga este esquema estricto:

{
  "isSpam": boolean,
  "confidence": number,
  "suggestedPriority": "BAJO" | "MEDIO" | "ALTO" | "CRITICO",
  "hazardClassification": "DESLIZAMIENTO" | "INUNDACION" | "QUEBRADA_ACTIVADA" | "LLUVIA_EXTREMA" | "COLAPSO_VIA" | "INCENDIO_FORESTAL" | "OTROS",
  "evacuationAction": "Instrucción de seguridad y evacuación directa de máximo 120 caracteres en español",
  "summaryTranslated": "Resumen conciso y oficial en español de máximo 80 caracteres"
}

Usa únicamente JSON. No envíes bloques markdown o texto adicional.`;

    const response = await aiClient.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        systemInstruction: "Eres el Ingeniero de Inteligencia Artificial del equipo de respuesta ante emergencias de Defensa Civil y la municipalidad. Evalúas reportes georreferenciados para mitigar desastres por lluvias extremas, activación de quebradas o laderas inestables."
      }
    });

    const jsonText = response.text ? response.text.trim() : "";
    if (!jsonText) return null;

    // Clean Markdown block wrapper if any
    const cleanedJson = jsonText.replace(/^```json\s*/i, "").replace(/```$/, "").trim();
    const result = JSON.parse(cleanedJson) as AIAnalysis;
    return result;
  } catch (error) {
    console.error("Failed to analyze report with Gemini:", error);
    return null;
  }
}

startServer();
