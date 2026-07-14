/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * "TARAPOTO SEGURO" - Sistema inteligente de prevención urbana.
 * Solución de alta fidelidad que integra mapas georreferenciados con semáforos de riesgo,
 * alertas tempranas, recomendaciones de seguridad ciudadana y reportes interactivos asistidos por IA.
 */

import React, { useState, useEffect } from "react";
import {
  Shield,
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  MapPin,
  Map,
  Users,
  Award,
  ChevronRight,
  TrendingUp,
  FileText,
  Radio,
  FileCheck2,
  Brain,
  CloudRain,
  Volume2,
  CheckCircle,
  HelpCircle,
  X,
  Plus,
  RefreshCw,
  Navigation,
  Sparkles,
  Layers,
  Search,
  PhoneCall,
  Info,
  Sliders,
  Target,
  Send,
  Activity,
  Bell,
  SearchCheck,
  AlertCircle,
  Check,
  Home,
  MessageSquare,
  BookOpen
} from "lucide-react";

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
} from "./types.js";

import { initialDb } from "./fallbackDb";

export default function App() {
  // --- DATABASE STATE ---
  const [db, setDb] = useState<{
    reports: CitizenReport[];
    alerts: ActiveAlert[];
    riskZones: RiskZone[];
    helperCenters: HelperCenter[];
    forum: ForumPost[];
    gamification: UserGamification;
    weather: TarapotoWeather;
    logs: { timestamp: string; action: string; author: string }[];
  } | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // --- MOBILE SIMULATOR PREFERENCES & STATES ---
  const [mobileScreen, setMobileScreen] = useState<
    "onboarding" | "inicio" | "mapa" | "alertas" | "alerta_detalle" | "reportar" | "foro" | "perfil" | "mas"
  >("onboarding");
  const [onboardingStep, setOnboardingStep] = useState(1);
  const [dashboardTab, setDashboardTab] = useState<"control" | "pitch">("control");
  const [apiSuccessMsg, setApiSuccessMsg] = useState<string | null>(null);

  // Active push notification simulation
  const [activeNotification, setActiveNotification] = useState<{
    title: string;
    message: string;
    alertId: string;
  } | null>(null);

  // Selected Alert for the Detail View
  const [selectedAlertId, setSelectedAlertId] = useState<string | null>(null);

  // Onboarding 3D circular map interaction tooltip
  const [selectedPlateSector, setSelectedPlateSector] = useState<"ROJO" | "AMARILLO" | "VERDE" | null>(null);

  // Weather triggers and simulations
  const [submittingReport, setSubmittingReport] = useState(false);
  const [submittingAlert, setSubmittingAlert] = useState(false);
  const [submittingPost, setSubmittingPost] = useState(false);
  const [analyzingAiId, setAnalyzingAiId] = useState<string | null>(null);
  const [validatingReportId, setValidatingReportId] = useState<string | null>(null);
  const [simulatingWeather, setSimulatingWeather] = useState(false);

  // --- INTERACTIVE PREVENTIVE ZONE CONSULTATION ---
  const [searchSectorQuery, setSearchSectorQuery] = useState("");
  const [consultedZone, setConsultedZone] = useState<{
    name: string;
    riskLevel: "ROJO" | "AMARILLO" | "VERDE";
    description: string;
    recommendations: string[];
    safeCenter: string;
  } | null>({
    name: "Sector La Banda (Banda de Shilcayo)",
    riskLevel: "ROJO",
    description: "Zona de laderas inestables propensa a deslizamientos de masa de tierra por lluvias acumuladas.",
    recommendations: [
      "Evacúa preventivamente si persisten lluvias intensas por más de 2 horas.",
      "Identifica rutas altas hacia el Polideportivo La Banda.",
      "Ten lista tu mochila de emergencia para toda tu familia."
    ],
    safeCenter: "Polideportivo Banda de Shilcayo"
  });

  // --- SIMULATION INPUTS ---
  const [newReportType, setNewReportType] = useState<HazardType>(HazardType.DESLIZAMIENTO);
  const [newReportSeverity, setNewReportSeverity] = useState<"BAJO" | "MEDIO" | "ALTO" | "CRITICO">("ALTO");
  const [newReportDesc, setNewReportDesc] = useState("");
  const [newReportLocation, setNewReportLocation] = useState("Sector La Banda, Ladera Este");
  const [newReportCoords, setNewReportCoords] = useState({ lat: -6.4805, lng: -76.3582 });
  const [recordedAudioTranscript, setRecordedAudioTranscript] = useState("");
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);

  // New alert form state for authorities
  const [newAlertTitle, setNewAlertTitle] = useState("");
  const [newAlertMsg, setNewAlertMsg] = useState("");
  const [newAlertSeverity, setNewAlertSeverity] = useState<AlertSeverity>(AlertSeverity.CRITICAL);
  const [newAlertSector, setNewAlertSector] = useState("Sector La Banda");
  const [newAlertRadius, setNewAlertRadius] = useState("1.5");

  // New forum post state
  const [newForumContent, setNewForumContent] = useState("");
  const [isBrigadeHelp, setIsBrigadeHelp] = useState(false);

  // Climate Simulator inputs
  const [simRainMm, setSimRainMm] = useState("65");
  const [simRisk, setSimRisk] = useState<"BAJO" | "MEDIO" | "ALTO" | "EXTREMO">("EXTREMO");
  const [simDesc, setSimDesc] = useState("Precipitaciones torrenciales de nivel extremo registradas por estación Tarapoto.");

  // Map Filter/Selection
  const [selectedMapItem, setSelectedMapItem] = useState<{
    id: string;
    type: "REPORT" | "ZONE" | "CENTER";
    name: string;
    detail: string;
    level?: string;
  } | null>(null);

  // --- LOAD DATABASE ---
  const saveLocalDb = (data: any) => {
    try {
      localStorage.setItem("urbanalert_db", JSON.stringify(data));
    } catch (e) {
      console.error("No se pudo guardar en localStorage", e);
    }
  };

  const fetchDbState = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/db");
      if (!res.ok) throw new Error("Error al obtener datos del servidor");
      const data = await res.json();
      setDb(data);
      saveLocalDb(data);
      setError(null);
    } catch (err: any) {
      console.warn("Fallo al conectar con el backend, usando almacenamiento local de respaldo:", err);
      
      const localDataRaw = localStorage.getItem("urbanalert_db");
      if (localDataRaw) {
        try {
          const parsed = JSON.parse(localDataRaw);
          setDb(parsed);
          setError(null);
        } catch (e) {
          console.error("Error analizando la base de datos de localStorage, restableciendo a valores por defecto", e);
          saveLocalDb(initialDb);
          setDb(initialDb);
          setError(null);
        }
      } else {
        saveLocalDb(initialDb);
        setDb(initialDb);
        setError(null);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDbState();
  }, []);

  // Trigger floating alert success
  const triggerSuccessMsg = (msg: string) => {
    setApiSuccessMsg(msg);
    setTimeout(() => {
      setApiSuccessMsg(null);
    }, 5000);
  };

  // Reset database state to defaults
  const handleResetDb = async () => {
    if (!window.confirm("¿Estás seguro de restablecer todos los reportes, alertas y registros al estado original?")) return;
    try {
      const res = await fetch("/api/db/reset", { method: "POST" });
      if (res.ok) {
        triggerSuccessMsg("Base de datos restablecida con éxito al sector de Tarapoto");
        fetchDbState();
        return;
      }
    } catch (e) {
      console.warn("Restableciendo base de datos localmente debido a falta de servidor:", e);
    }
    
    saveLocalDb(initialDb);
    setDb(initialDb);
    triggerSuccessMsg("Base de datos local restablecida con éxito");
  };

  // Submit report from citizen app
  const handleCreateReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReportDesc.trim()) {
      alert("Por favor ingresa una descripción del suceso");
      return;
    }
    
    const payload = {
      type: newReportType,
      severity: newReportSeverity,
      description: newReportDesc,
      latitude: newReportCoords.lat,
      longitude: newReportCoords.lng,
      locationName: newReportLocation,
      reporterName: db?.gamification.name || "Valeria Trigozo",
      reporterPhone: db?.gamification.phone || "+51 942 222 111",
      hasAudio: !!recordedAudioTranscript,
      audioTranscript: recordedAudioTranscript
    };

    try {
      setSubmittingReport(true);
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        triggerSuccessMsg("¡Reporte de riesgo enviado georreferenciadamente con validación IA en curso!");
        setNewReportDesc("");
        setRecordedAudioTranscript("");
        setMobileScreen("inicio");
        fetchDbState();
        return;
      }
    } catch (err: any) {
      console.warn("Registrando reporte en base de datos local debido a falta de servidor:", err);
    } finally {
      setSubmittingReport(false);
    }

    // Fallback local:
    if (db) {
      const newReport: CitizenReport = {
        id: "rep-" + Date.now().toString(),
        type: newReportType,
        severity: newReportSeverity,
        description: newReportDesc,
        latitude: newReportCoords.lat,
        longitude: newReportCoords.lng,
        locationName: newReportLocation,
        status: ReportStatus.PENDING,
        reporterName: db.gamification.name,
        reporterPhone: db.gamification.phone,
        reporterReputation: 4,
        timestamp: new Date().toISOString(),
        upvotes: 0,
        hasAudio: !!recordedAudioTranscript,
        audioTranscript: recordedAudioTranscript
      };

      const updatedDb = {
        ...db,
        reports: [newReport, ...db.reports],
        gamification: {
          ...db.gamification,
          points: db.gamification.points + 20,
          reportsSubmitted: db.gamification.reportsSubmitted + 1
        },
        logs: [
          {
            timestamp: new Date().toISOString(),
            action: `Reporte local creado: ${newReport.id} - ${newReport.locationName}`,
            author: newReport.reporterName
          },
          ...db.logs
        ]
      };
      
      saveLocalDb(updatedDb);
      setDb(updatedDb);
      triggerSuccessMsg("¡Reporte guardado localmente en tu navegador!");
      setNewReportDesc("");
      setRecordedAudioTranscript("");
      setMobileScreen("inicio");
    }
  };

  // Upvote report (Community confirmation)
  const handleUpvoteReport = async (reportId: string) => {
    try {
      const res = await fetch(`/api/reports/${reportId}/upvote`, { method: "POST" });
      if (res.ok) {
        triggerSuccessMsg("¡Confirmación vecinal registrada! Sumaste 10 pts a Valeria Trigozo.");
        fetchDbState();
        return;
      }
    } catch (e) {
      console.warn("Upvote local registrado:", e);
    }

    if (db) {
      const updatedReports = db.reports.map(r => {
        if (r.id === reportId) {
          return { ...r, upvotes: r.upvotes + 1 };
        }
        return r;
      });
      const updatedDb = {
        ...db,
        reports: updatedReports,
        gamification: {
          ...db.gamification,
          points: db.gamification.points + 5
        },
        logs: [
          {
            timestamp: new Date().toISOString(),
            action: `Confirmación vecinal añadida localmente al reporte ${reportId}`,
            author: "Comunidad Vecinal"
          },
          ...db.logs
        ]
      };
      saveLocalDb(updatedDb);
      setDb(updatedDb);
      triggerSuccessMsg("¡Confirmación guardada localmente!");
    }
  };

  // Authorities: Validate report (Rojo/Amarillo/Verde status)
  const handleValidateReport = async (reportId: string, status: ReportStatus, notes: string, severity?: string) => {
    try {
      setValidatingReportId(reportId);
      const res = await fetch(`/api/reports/${reportId}/validate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, validationNotes: notes, editSeverity: severity })
      });
      if (res.ok) {
        triggerSuccessMsg(`Reporte verificado exitosamente como [${status}] y notificado en el mapa.`);
        fetchDbState();
        return;
      }
    } catch (e) {
      console.warn("Validación local registrada:", e);
    } finally {
      setValidatingReportId(null);
    }

    if (db) {
      const updatedReports = db.reports.map(r => {
        if (r.id === reportId) {
          return { 
            ...r, 
            status, 
            validationNotes: notes, 
            severity: (severity as any) || r.severity 
          };
        }
        return r;
      });
      const isOk = status === ReportStatus.VALIDATED_CIVIL_DEFENSE || status === ReportStatus.VALIDATED_MUNICIPAL;
      const updatedDb = {
        ...db,
        reports: updatedReports,
        gamification: {
          ...db.gamification,
          points: db.gamification.points + (isOk ? 50 : 0),
          verifiedReports: db.gamification.verifiedReports + (isOk ? 1 : 0)
        },
        logs: [
          {
            timestamp: new Date().toISOString(),
            action: `Reporte ${reportId} validado localmente como [${status}]. Notas: ${notes || 'Ninguna'}`,
            author: status === ReportStatus.VALIDATED_CIVIL_DEFENSE ? "Defensa Civil (Local)" : "Municipalidad (Local)"
          },
          ...db.logs
        ]
      };
      saveLocalDb(updatedDb);
      setDb(updatedDb);
      triggerSuccessMsg(`Reporte guardado como [${status}] localmente.`);
    }
  };

  // Authorities: Process with Gemini AI API
  const handleAiAnalysis = async (reportId: string) => {
    try {
      setAnalyzingAiId(reportId);
      const res = await fetch(`/api/reports/${reportId}/analyze-ai`, { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          triggerSuccessMsg(`Análisis automático de Gemini completado. Confianza de clasificación: ${data.analysis.confidence}%`);
          fetchDbState();
          return;
        }
      }
    } catch (err: any) {
      console.warn("Gemini falló o no hay conexión, simulando análisis local:", err);
    } finally {
      setAnalyzingAiId(null);
    }

    if (db) {
      const report = db.reports.find(r => r.id === reportId);
      if (report) {
        const mockAnalysis: AIAnalysis = {
          isSpam: report.description.toLowerCase().includes("basura") && !report.description.toLowerCase().includes("quebrada"),
          confidence: 92,
          suggestedPriority: report.severity === "CRITICO" ? "CRITICO" : "ALTO",
          hazardClassification: report.type,
          evacuationAction: "Simulacro Local: Manténgase alejado de laderas mojadas y ubique rutas de escape hacia zona alta.",
          summaryTranslated: "Análisis simulado local: " + report.description.substring(0, 50) + "..."
        };
        const updatedReports = db.reports.map(r => {
          if (r.id === reportId) {
            return { ...r, aiAnalysis: mockAnalysis, severity: mockAnalysis.suggestedPriority };
          }
          return r;
        });
        const updatedDb = {
          ...db,
          reports: updatedReports,
          logs: [
            {
              timestamp: new Date().toISOString(),
              action: `Análisis de IA local (Simulado offline) completado para reporte ${reportId}`,
              author: "AI Simulator (Local)"
            },
            ...db.logs
          ]
        };
        saveLocalDb(updatedDb);
        setDb(updatedDb);
        triggerSuccessMsg("¡Análisis de IA local completado!");
      }
    }
  };

  // Authorities: Create general critical alert
  const handleCreateAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAlertTitle.trim() || !newAlertMsg.trim()) {
      alert("Por favor completa los campos del mensaje de alerta");
      return;
    }

    let lat = -6.4800, lng = -76.3600;
    if (newAlertSector.includes("Banda") || newAlertSector.includes("La Banda")) {
      lat = -6.4805; lng = -76.3582;
    } else if (newAlertSector.includes("Atumpampa")) {
      lat = -6.4750; lng = -76.3630;
    } else if (newAlertSector.includes("Cumbaza")) {
      lat = -6.4710; lng = -76.3880;
    }

    try {
      setSubmittingAlert(true);
      const res = await fetch("/api/alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newAlertTitle,
          message: newAlertMsg,
          severity: newAlertSeverity,
          targetSector: newAlertSector,
          latitude: lat,
          longitude: lng,
          radiusKm: parseFloat(newAlertRadius),
          createdBy: "DEFENSA_CIVIL"
        })
      });

      if (res.ok) {
        triggerSuccessMsg("¡Alerta de emergencia temprana transmitida en tiempo real!");
        setActiveNotification({
          title: `⚠️ ${newAlertTitle}`,
          message: newAlertMsg,
          alertId: "alert-temp"
        });
        setNewAlertTitle("");
        setNewAlertMsg("");
        fetchDbState();
        return;
      }
    } catch (e) {
      console.warn("Emitiendo alerta localmente debido a falta de servidor:", e);
    } finally {
      setSubmittingAlert(false);
    }

    if (db) {
      const newAlert: ActiveAlert = {
        id: "alert-" + Date.now().toString(),
        title: newAlertTitle,
        message: newAlertMsg,
        severity: newAlertSeverity,
        targetSector: newAlertSector,
        latitude: lat,
        longitude: lng,
        radiusKm: parseFloat(newAlertRadius),
        timestamp: new Date().toISOString(),
        active: true,
        createdBy: "DEFENSA_CIVIL"
      };

      const updatedDb = {
        ...db,
        alerts: [newAlert, ...db.alerts],
        logs: [
          {
            timestamp: new Date().toISOString(),
            action: `ALERT TEMPRANA LOCAL: ${newAlert.title} para ${newAlert.targetSector}`,
            author: newAlert.createdBy
          },
          ...db.logs
        ]
      };

      saveLocalDb(updatedDb);
      setDb(updatedDb);
      triggerSuccessMsg("¡Alerta de emergencia guardada localmente!");
      
      setActiveNotification({
        title: `⚠️ ${newAlertTitle}`,
        message: newAlertMsg,
        alertId: newAlert.id
      });

      setNewAlertTitle("");
      setNewAlertMsg("");
    }
  };

  // Deactivate active alert
  const handleDeactivateAlert = async (alertId: string) => {
    try {
      const res = await fetch(`/api/alerts/${alertId}/deactivate`, { method: "POST" });
      if (res.ok) {
        triggerSuccessMsg("Alerta archivada del canal público con éxito.");
        fetchDbState();
        return;
      }
    } catch (e) {
      console.warn("Desactivando alerta localmente:", e);
    }

    if (db) {
      const updatedAlerts = db.alerts.map(a => {
        if (a.id === alertId) {
          return { ...a, active: false };
        }
        return a;
      });
      const updatedDb = {
        ...db,
        alerts: updatedAlerts,
        logs: [
          {
            timestamp: new Date().toISOString(),
            action: `Alerta desactivada localmente: ${alertId}`,
            author: "Defensa Civil (Local)"
          },
          ...db.logs
        ]
      };
      saveLocalDb(updatedDb);
      setDb(updatedDb);
      triggerSuccessMsg("Alerta archivada localmente con éxito.");
    }
  };

  // Citizen App: Create community forum post
  const handleCreateForumPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newForumContent.trim()) return;
    try {
      setSubmittingPost(true);
      const res = await fetch("/api/forum", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: newForumContent,
          isBrigadeHelp: isBrigadeHelp
        })
      });
      if (res.ok) {
        triggerSuccessMsg("¡Recomendación vecinal de ayuda solidaria publicada!");
        setNewForumContent("");
        setIsBrigadeHelp(false);
        fetchDbState();
        return;
      }
    } catch (e) {
      console.warn("Publicando post localmente debido a falta de servidor:", e);
    } finally {
      setSubmittingPost(false);
    }

    if (db) {
      const newPost: ForumPost = {
        id: "post-" + Date.now().toString(),
        authorName: db.gamification.name,
        authorBadge: db.gamification.badgeTitle,
        content: newForumContent,
        timestamp: new Date().toISOString(),
        upvotes: 0,
        repliesCount: 0,
        isBrigadeHelp: !!isBrigadeHelp
      };

      const updatedDb = {
        ...db,
        forum: [newPost, ...db.forum],
        gamification: {
          ...db.gamification,
          points: db.gamification.points + 10
        },
        logs: [
          {
            timestamp: new Date().toISOString(),
            action: `Nuevo post local de ${newPost.authorName}: ${newPost.content.substring(0, 30)}...`,
            author: newPost.authorName
          },
          ...db.logs
        ]
      };

      saveLocalDb(updatedDb);
      setDb(updatedDb);
      triggerSuccessMsg("¡Post de recomendación guardado localmente!");
      setNewForumContent("");
      setIsBrigadeHelp(false);
    }
  };

  // Climate Simulator (SENAMHI trigger)
  const handleSimulateWeather = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSimulatingWeather(true);
      const res = await fetch("/api/weather/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rainMm: parseFloat(simRainMm),
          riskLevel: simRisk,
          description: simDesc
        })
      });
      if (res.ok) {
        triggerSuccessMsg("¡Parámetros climáticos actualizados! Alerta de lluvia extrema activada.");
        if (parseFloat(simRainMm) > 50) {
          setActiveNotification({
            title: "⚠️ Lluvia Extrema Activa",
            message: `Precipitación de ${simRainMm}mm registrada en Tarapoto. Riesgo de deslizamientos ALTO en laderas de La Banda y Atumpampa.`,
            alertId: "alert-climate"
          });
        }
        fetchDbState();
        return;
      }
    } catch (e) {
      console.warn("Simulando clima localmente debido a falta de servidor:", e);
    } finally {
      setSimulatingWeather(false);
    }

    if (db) {
      const updatedWeather: TarapotoWeather = {
        ...db.weather,
        precipitationMm: parseFloat(simRainMm),
        senamhiRiskIndex: simRisk,
        description: simDesc
      };

      const updatedDb = {
        ...db,
        weather: updatedWeather,
        logs: [
          {
            timestamp: new Date().toISOString(),
            action: `Simulación climática local actualizada. Precipitación: ${simRainMm}mm, Riesgo: ${simRisk}`,
            author: "Meteorólogo de Guardia (Local)"
          },
          ...db.logs
        ]
      };

      saveLocalDb(updatedDb);
      setDb(updatedDb);
      triggerSuccessMsg("¡Parámetros climáticos locales actualizados!");

      if (parseFloat(simRainMm) > 50) {
        setActiveNotification({
          title: "⚠️ Lluvia Extrema Activa",
          message: `Precipitación de ${simRainMm}mm registrada en Tarapoto (Simulación Local).`,
          alertId: "alert-climate-local"
        });
      }
    }
  };

  // Apply location presets for quick georreferencing
  const applyLocationPreset = (sector: string, lat: number, lng: number) => {
    setNewReportLocation(sector);
    setNewReportCoords({ lat, lng });
  };

  // Audio memo simulation
  const triggerAudioSimulation = (text: string) => {
    setIsRecordingAudio(true);
    setTimeout(() => {
      setRecordedAudioTranscript(text);
      setNewReportDesc(text);
      setIsRecordingAudio(false);
      triggerSuccessMsg("¡Audio de auxilio procesado e integrado al reporte con éxito!");
    }, 1800);
  };

  // Search/Consult sector risk profile
  const handleSearchSector = (e: React.FormEvent) => {
    e.preventDefault();
    const query = searchSectorQuery.toLowerCase().trim();
    if (!query) return;

    const sectorProfiles = [
      {
        name: "Laderas de Atumpampa",
        riskLevel: "ROJO" as const,
        description: "Pendientes altas inestables propensas a deslizamientos masivos por escorrentía pluvial intensa.",
        recommendations: [
          "Evita transitar por las laderas durante o después de aguaceros fuertes.",
          "Establece un plan familiar de evacuación rápida hacia el Polideportivo Atumpampa.",
          "Verifica agrietamientos en los muros exteriores o deformación en taludes."
        ],
        safeCenter: "Polideportivo Atumpampa (Refugio Habilitado)"
      },
      {
        name: "Faja Marginal del Río Cumbaza",
        riskLevel: "ROJO" as const,
        description: "Zona baja inundable por desborde súbito de río ante lluvias torrenciales en la cabecera.",
        recommendations: [
          "Monitorea el nivel del Río Cumbaza constantemente desde el aplicativo.",
          "Evacúa ordenadamente hacia el Colegio Francisco Izquierdo en Morales.",
          "Eleva los enseres de valor en los hogares si se reporta crecida de nivel."
        ],
        safeCenter: "Colegio Francisco Izquierdo (Morales)"
      },
      {
        name: "Sector Quebrada Shango",
        riskLevel: "AMARILLO" as const,
        description: "Cauce urbano susceptible a desbordes rápidos por acumulación de residuos e inundación pluvial.",
        recommendations: [
          "No arrojes desperdicios en el cauce urbano para evitar represamientos.",
          "Participa en las brigadas vecinales de limpieza pluvial organizadas por el municipio.",
          "Coloca compuertas o sacos de arena en los ingresos ante tormentas fuertes."
        ],
        safeCenter: "Refugio Temporal Parque de la Paz"
      },
      {
        name: "Quebrada Amorarca (Morales)",
        riskLevel: "AMARILLO" as const,
        description: "Flujo de agua de respuesta rápida propenso a socavación de bordes.",
        recommendations: [
          "Mantén distancia de los bordes de la quebrada debido a erosión activa.",
          "Sigue las alertas de Defensa Civil e identifica refugios cercanos.",
          "Reporta anomalías o agrietamientos en el puente o las veredas del sector."
        ],
        safeCenter: "I.E. Juan Guerra"
      },
      {
        name: "Sector Suchiche (Centro)",
        riskLevel: "VERDE" as const,
        description: "Zona segura con topografía mayormente estable y drenaje pluvial eficiente. Bajo riesgo de colapso.",
        recommendations: [
          "Punto de concentración seguro y de distribución de ayuda humanitaria.",
          "Mantén libre el acceso para vehículos de bomberos y ambulancias.",
          "Asiste de manera solidaria a los ciudadanos evacuados de zonas altas."
        ],
        safeCenter: "Plaza Suchiche (Zona de Encuentro Seguro)"
      },
      {
        name: "Barrio Huayco (Tarapoto)",
        riskLevel: "VERDE" as const,
        description: "Zona plana urbana segura. Sin riesgo directo de huaicos o inundación catastrófica por ríos.",
        recommendations: [
          "Mantente informado de las alertas generales pluviales de SENAMHI.",
          "Revisa y limpia las canaletas de techo de tu vivienda antes de lluvias estacionales.",
          "Ofrece soporte a familiares residentes en sectores de ladera."
        ],
        safeCenter: "Parque Huayco (Centro de Acopio)"
      }
    ];

    const match = sectorProfiles.find(p => p.name.toLowerCase().includes(query)) || {
      name: `Sector ${searchSectorQuery}`,
      riskLevel: "AMARILLO" as const,
      description: "Zona de monitoreo preventivo general en la provincia de San Martín.",
      recommendations: [
        "Monitorea constantemente las alertas pluviales en el mapa.",
        "Sigue las instrucciones de la brigada vecinal.",
        "Asegura techos de calaminas ante ráfagas de viento."
      ],
      safeCenter: "I.E. Emblemática Jiménez Pimentel"
    };

    setConsultedZone(match);
    triggerSuccessMsg(`Consulta completada para: ${match.name}`);
  };

  return (
    <div id="urban-alert-root" className="min-h-screen bg-[#f0f6f3] text-slate-800 font-sans flex flex-col selection:bg-emerald-500 selection:text-white">
      
      {/* HEADER BAR */}
      <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 shrink-0 shadow-sm sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center shadow-md">
            <ShieldCheck className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-black tracking-tight text-slate-900 uppercase">
                Urban <span className="text-emerald-600 font-bold">Alert</span>
              </h1>
              <span className="bg-emerald-100 text-emerald-700 border border-emerald-200 text-[10px] uppercase tracking-widest px-2 py-0.5 rounded-md font-bold">
                Ecosistema de Prevención
              </span>
            </div>
            <p className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">
              Gestión inteligente de desastres y semáforo de riesgo georreferenciado
            </p>
          </div>
        </div>

        {/* CONTROLS & RESET */}
        <div className="flex items-center gap-4">
          {db?.weather && (
            <div className="hidden lg:flex items-center gap-3 px-3.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs">
              <CloudRain className="w-4 h-4 text-emerald-600 animate-bounce" />
              <div>
                <span className="font-semibold text-slate-700">Monitoreo: {db.weather.temp}°C</span>
                <span className="mx-2 text-slate-300">|</span>
                <span className={`font-black ${
                  db.weather.senamhiRiskIndex === "EXTREMO" || db.weather.senamhiRiskIndex === "ALTO" ? "text-rose-600 animate-pulse" : "text-amber-600"
                }`}>
                  Riesgo: {db.weather.senamhiRiskIndex}
                </span>
              </div>
            </div>
          )}

          <button
            onClick={handleResetDb}
            title="Restablecer base de datos"
            className="flex items-center gap-2 px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 text-slate-700 rounded-xl text-xs transition-all active:scale-95"
          >
            <RefreshCw className="w-3.5 h-3.5 text-emerald-600" />
            <span className="hidden sm:inline font-bold text-slate-850">Restablecer Semilla</span>
          </button>

          <div className="flex -space-x-1.5">
            <div className="w-8 h-8 rounded-full border border-slate-200 bg-slate-100 text-slate-750 flex items-center justify-center text-[10px] font-bold" title="Product Manager">PM</div>
            <div className="w-8 h-8 rounded-full border border-slate-200 bg-emerald-50 text-emerald-700 flex items-center justify-center text-[10px] font-bold" title="AI Architect">AI</div>
            <div className="w-8 h-8 rounded-full border border-slate-200 bg-rose-50 text-rose-700 flex items-center justify-center text-[10px] font-bold" title="Defensa Civil">DC</div>
          </div>
        </div>
      </header>

      {/* FLOATING ACTION TOAST */}
      {apiSuccessMsg && (
        <div className="fixed bottom-6 right-6 max-w-sm bg-white border border-emerald-500/30 shadow-2xl p-4 rounded-2xl z-[999] flex items-start gap-3">
          <div className="p-1 bg-emerald-50 rounded-lg text-emerald-400">
            <CheckCircle className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">Ecosistema Urban Alert</h4>
            <p className="text-xs text-slate-600 mt-1 leading-snug">{apiSuccessMsg}</p>
          </div>
        </div>
      )}

      {/* MAIN LAYOUT */}
      <main className="flex-1 flex flex-col xl:flex-row p-4 md:p-6 gap-6 h-auto xl:h-[calc(100vh-4rem)] overflow-hidden">
        
        {/* COLUMN 1: SMARTPHONE SIMULATOR (URBAN ALERT MOBILE) */}
        {/* ======================================================== */}
        <section className="w-full xl:w-[380px] bg-white rounded-[44px] border-[12px] border-slate-850 shadow-2xl relative flex flex-col overflow-hidden shrink-0 h-[740px] xl:h-full">
          
          {/* Notch superior */}
          <div className="h-6 w-36 bg-slate-800 absolute top-0 left-1/2 -translate-x-1/2 rounded-b-2xl z-40 flex items-center justify-center">
            <div className="w-3 h-3 rounded-full bg-slate-950 mr-2 border border-slate-800"></div>
            <div className="w-1.5 h-1.5 rounded-full bg-slate-950"></div>
          </div>

          {/* SIMULATOR SCREEN CONTENT */}
          <div className="flex-1 bg-[#f4faf8] relative flex flex-col overflow-y-auto pt-6 pb-14 text-slate-800 scrollbar-thin">
            
            {/* Grid pattern */}
            <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: "radial-gradient(#059669 1.5px, transparent 1.5px)", backgroundSize: "16px 16px" }}></div>

            {/* Simulated Live Push Notification Toast */}
            {activeNotification && (
              <div className="absolute top-2 left-3 right-3 bg-white border border-rose-200 border-l-4 border-l-rose-500 p-3 rounded-xl shadow-xl z-50 animate-bounce text-slate-800">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-1.5 text-rose-600">
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                    <span className="text-[10px] font-black uppercase tracking-wider">URBAN ALERT • ALERTA</span>
                  </div>
                  <button onClick={() => setActiveNotification(null)} className="text-slate-400 hover:text-slate-600">
                    <X className="w-3 h-3" />
                  </button>
                </div>
                <h5 className="text-[11px] font-bold text-slate-900 mt-1">{activeNotification.title}</h5>
                <p className="text-[10px] text-slate-600 mt-0.5 line-clamp-2 leading-relaxed">{activeNotification.message}</p>
                <button
                  onClick={() => {
                    setMobileScreen("alertas");
                    setActiveNotification(null);
                  }}
                  className="mt-1.5 text-[9px] text-emerald-600 font-extrabold hover:underline block text-right"
                >
                  Ver recomendación e instructivos
                </button>
              </div>
            )}

            {/* SCREEN RENDERERS */}
            
            {/* 1. ONBOARDING SCREEN (Image 1 Mockup) */}
            {mobileScreen === "onboarding" && (
              <div className="flex-1 flex flex-col justify-between relative text-center overflow-hidden">
                {/* Mirador Mano de Dios/Abrazo de la Madre as the background */}
                <div className="absolute inset-0 z-0">
                  <img 
                    src="/src/assets/images/tarapoto_mano_de_dios_1784008968144.jpg" 
                    alt="Mirador de Tarapoto" 
                    className="w-full h-full object-cover" 
                    referrerPolicy="no-referrer"
                  />
                  {/* High-contrast gradient overlay for a rich, vivid, professional look */}
                  <div className="absolute inset-0 bg-gradient-to-b from-slate-950/70 via-slate-900/40 to-slate-950/85 backdrop-blur-[0.5px]"></div>
                </div>
                
                {/* Content relative wrapper */}
                <div className="relative z-10 p-5 flex-1 flex flex-col justify-between">
                
                {/* Logo & Header */}
                <div className="mt-4">
                  {/* Styled Green Shield Logo matching mock */}
                  <div className="w-16 h-20 mx-auto relative flex items-center justify-center">
                    {/* SVG Shield with buildings and tree */}
                    <svg viewBox="0 0 100 120" className="w-full h-full text-emerald-500 drop-shadow-[0_4px_12px_rgba(16,185,129,0.3)]">
                      <path
                        d="M10,10 L50,0 L90,10 L90,60 C90,85 50,115 50,115 C50,115 10,85 10,60 Z"
                        fill="#065f46"
                        stroke="#10b981"
                        strokeWidth="5"
                      />
                      {/* Buildings inside SVG */}
                      <rect x="25" y="45" width="12" height="30" fill="#ffffff" />
                      <rect x="40" y="35" width="15" height="40" fill="#f1f5f9" />
                      <circle cx="31" cy="52" r="1.5" fill="#0f172a" />
                      <circle cx="31" cy="58" r="1.5" fill="#0f172a" />
                      <circle cx="47" cy="45" r="1.5" fill="#0f172a" />
                      <circle cx="47" cy="52" r="1.5" fill="#0f172a" />
                      {/* Tree inside SVG */}
                      <path d="M68,55 L68,75 L62,75 L62,55 Z" fill="#ffffff" />
                      <circle cx="65" cy="48" r="12" fill="#10b981" />
                    </svg>
                  </div>

                  <h2 className="text-2xl font-black text-white tracking-tight mt-3 drop-shadow-md">
                    URBAN<br/>
                    <span className="text-emerald-400 font-extrabold tracking-widest text-3xl">ALERT</span>
                  </h2>

                  {/* Lines framed Subtitle */}
                  <div className="flex items-center justify-center gap-2 mt-2">
                    <span className="w-6 h-px bg-white/20"></span>
                    <p className="text-[10px] text-emerald-400 font-extrabold uppercase tracking-widest drop-shadow">
                      Sistema inteligente de prevención urbana
                    </p>
                    <span className="w-6 h-px bg-white/20"></span>
                  </div>
                </div>

                {/* 3D CIRCULAR MAP INTERACTIVE GRAPHIC (Matching Onboarding Map in Image 1) */}
                <div className="my-3 py-1 relative">
                  <p className="text-[10px] text-white/90 mb-2 uppercase tracking-widest font-black drop-shadow">
                    Toca las zonas de riesgo del semáforo
                  </p>
                  
                  {/* Premium 3D Circular Badge from AI-generator with hotspots */}
                  <div className="w-56 h-56 mx-auto relative flex items-center justify-center">
                    <img 
                      src="/src/assets/images/tarapoto_3d_semaphore_1784007298876.jpg" 
                      alt="Semáforo 3D" 
                      className="w-44 h-44 rounded-full object-cover shadow-[0_15px_30px_rgba(0,0,0,0.5)] border-2 border-white/40 hover:scale-105 transition-transform duration-300"
                    />
                    
                    {/* Floating Hotspot: RED (Top Left) */}
                    <button
                      onClick={() => setSelectedPlateSector("ROJO")}
                      className="absolute top-[18%] left-[22%] w-9 h-9 rounded-full bg-rose-600 hover:bg-rose-500 border-2 border-white flex items-center justify-center shadow-lg transition-all animate-bounce"
                      title="Alto Riesgo"
                    >
                      <span className="text-white font-black text-sm drop-shadow-md">!</span>
                    </button>

                    {/* Floating Hotspot: YELLOW (Top Right) */}
                    <button
                      onClick={() => setSelectedPlateSector("AMARILLO")}
                      className="absolute top-[28%] right-[12%] w-9 h-9 rounded-full bg-amber-500 hover:bg-amber-400 border-2 border-white flex items-center justify-center shadow-lg transition-all"
                      title="Monitoreo"
                    >
                      <span className="text-white font-black text-sm drop-shadow-md">+</span>
                    </button>

                    {/* Floating Hotspot: GREEN (Bottom Center) */}
                    <button
                      onClick={() => setSelectedPlateSector("VERDE")}
                      className="absolute bottom-[16%] left-[43%] w-9 h-9 rounded-full bg-emerald-500 hover:bg-emerald-450 border-2 border-white flex items-center justify-center shadow-lg transition-all"
                      title="Zona Segura"
                    >
                      <span className="text-white font-black text-xs drop-shadow-md">✓</span>
                    </button>

                    {/* Floating Tooltip Indicator */}
                    {selectedPlateSector && (
                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-slate-950/95 backdrop-blur-md border border-slate-700 p-3 rounded-2xl max-w-[200px] shadow-[0_20px_40px_rgba(0,0,0,0.6)] text-left z-20 animate-in fade-in zoom-in-95 duration-150">
                        <button onClick={() => setSelectedPlateSector(null)} className="absolute top-1.5 right-1.5 text-slate-400 hover:text-slate-200">
                          <X className="w-3.5 h-3.5" />
                        </button>
                        {selectedPlateSector === "ROJO" && (
                          <div>
                            <span className="text-[9px] bg-rose-950/80 text-rose-400 px-2 py-0.5 rounded-md font-black border border-rose-500/30 flex items-center gap-1 w-max">
                              <MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                              <span>ALTO RIESGO</span>
                            </span>
                            <p className="text-[10px] text-slate-200 mt-1.5 leading-snug">Laderas vulnerables propensas a deslizamientos por lluvias acumuladas.</p>
                          </div>
                        )}
                        {selectedPlateSector === "AMARILLO" && (
                          <div>
                            <span className="text-[9px] bg-amber-950/80 text-amber-400 px-2 py-0.5 rounded-md font-black border border-amber-500/30 flex items-center gap-1 w-max">
                              <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                              <span>MONITOREO</span>
                            </span>
                            <p className="text-[10px] text-slate-200 mt-1.5 leading-snug">Faja marginal del Río Cumbaza bajo control preventivo de crecidas.</p>
                          </div>
                        )}
                        {selectedPlateSector === "VERDE" && (
                          <div>
                            <span className="text-[9px] bg-emerald-950/80 text-emerald-400 px-2 py-0.5 rounded-md font-black border border-emerald-500/30 flex items-center gap-1 w-max">
                              <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                              <span>ZONA SEGURA</span>
                            </span>
                            <p className="text-[10px] text-slate-200 mt-1.5 leading-snug">Sectores planos estables aptos para evacuación y asistencia.</p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <h4 className="text-sm font-extrabold tracking-tight text-white mt-2.5 drop-shadow">
                    Identifica riesgos. <span className="text-emerald-400">Actúa a tiempo.</span>
                  </h4>
                </div>

                {/* Onboarding buttons */}
                <div className="space-y-3 pb-2">
                  <button
                    onClick={() => setMobileScreen("inicio")}
                    className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-2xl text-xs tracking-wider uppercase transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/40 active:scale-95"
                  >
                    <Check className="w-4 h-4 text-white" />
                    <span>INGRESAR</span>
                  </button>

                  <button
                    onClick={() => {
                      setMobileScreen("mapa");
                      triggerSuccessMsg("Ingresando directamente al visor satelital...");
                    }}
                    className="w-full py-3 bg-white/10 hover:bg-white/20 text-white border border-white/25 font-extrabold rounded-2xl text-xs tracking-wider uppercase transition-all flex items-center justify-center gap-2 backdrop-blur-sm"
                  >
                    <Map className="w-4 h-4" />
                    <span>Ver zonas de riesgo</span>
                  </button>
                </div>

              </div>
              </div>
            )}

            {/* 2. INICIO SCREEN (Image 2 - Left Screen Mockup: Georreferenced Semaphore Map) */}
            {mobileScreen === "inicio" && (
              <div className="p-3 flex-1 flex flex-col gap-3.5 relative z-10">
                
                {/* Simulator Header Section */}
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <div className="flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span className="text-xs font-black uppercase text-slate-900 tracking-wide">Urban Alert</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping"></span>
                    <span className="text-[9px] text-slate-500 font-bold">Monitoreo Live</span>
                  </div>
                </div>

                {/* Search query: ¿Mi zona es segura? (Consultation module) */}
                <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm">
                  <p className="text-[10px] font-black uppercase text-emerald-700 tracking-wider mb-1.5">¿Tu zona es segura? Consulta tu sector</p>
                  <form onSubmit={handleSearchSector} className="flex gap-1.5">
                    <div className="relative flex-1">
                      <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
                      <input
                        type="text"
                        value={searchSectorQuery}
                        onChange={(e) => setSearchSectorQuery(e.target.value)}
                        placeholder="Ej: La Banda, Atumpampa, Suchiche..."
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-2 py-1.5 text-[11px] text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 focus:bg-white"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-3 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-xl text-[10px] shadow-sm transition-all"
                    >
                      Consultar
                    </button>
                  </form>

                  {/* Consultation result */}
                  {consultedZone && (
                    <div className="mt-2.5 pt-2.5 border-t border-slate-100 flex gap-2">
                      <div className={`w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center ${
                        consultedZone.riskLevel === "ROJO" ? "bg-rose-50 text-rose-600 border border-rose-200 shadow-sm" :
                        consultedZone.riskLevel === "AMARILLO" ? "bg-amber-50 text-amber-600 border border-amber-200 shadow-sm" : "bg-emerald-50 text-emerald-600 border border-emerald-200 shadow-sm"
                      }`}>
                        <MapPin className="w-4 h-4 shrink-0" />
                      </div>
                      <div className="text-[10px] flex-1">
                        <div className="flex justify-between items-center">
                          <span className="font-bold text-slate-900 block text-xs">{consultedZone.name}</span>
                          <span className={`text-[8px] px-1.5 py-0.5 rounded font-black border ${
                            consultedZone.riskLevel === "ROJO" ? "bg-rose-50 text-rose-600 border-rose-150" :
                            consultedZone.riskLevel === "AMARILLO" ? "bg-amber-50 text-amber-600 border-amber-150" : "bg-emerald-50 text-emerald-600 border-emerald-150"
                          }`}>{consultedZone.riskLevel} RIESGO</span>
                        </div>
                        <p className="text-slate-600 text-[9.5px] mt-1 leading-snug">{consultedZone.description}</p>
                        
                        {/* Recommendations drawer toggle */}
                        <div className="mt-2 bg-slate-50 p-2 rounded-lg border border-slate-150">
                          <span className="text-[8.5px] font-extrabold text-emerald-700 uppercase tracking-widest block mb-1">Acciones Clave para protegerte:</span>
                          <ul className="list-disc pl-3 text-[9px] text-slate-700 space-y-0.5 leading-snug">
                            {consultedZone.recommendations.map((rec, i) => (
                              <li key={i}>{rec}</li>
                            ))}
                          </ul>
                          <div className="mt-1.5 pt-1 border-t border-slate-200/50 text-[8.5px] text-slate-500">
                            <strong>Refugio oficial:</strong> {consultedZone.safeCenter}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* GEORREFERENCED MAP VIEW WITH COLOR SEMAPHORES (Image 2 - Left) */}
                <div className="relative">
                  <h4 className="text-[10px] font-black uppercase text-slate-500 tracking-wider mb-1.5">Mapa de Riesgo Distrital (Vectorial Google Maps)</h4>
                  <div 
                    className="rounded-2xl p-1 border border-slate-200 h-64 relative overflow-hidden shadow-inner"
                    style={{ 
                      backgroundImage: 'linear-gradient(rgba(0, 0, 0, 0.05), rgba(0, 0, 0, 0.05)), url("/src/assets/images/tarapoto_vector_map_1784007316631.jpg")', 
                      backgroundSize: 'cover', 
                      backgroundPosition: 'center' 
                    }}
                  >
                    
                    {/* SVG Vector Roads & Rivers Grid */}
                    <svg className="absolute inset-0 w-full h-full text-white" viewBox="0 0 100 100" preserveAspectRatio="none">
                      {/* Grid Roads */}
                      <path d="M 0,20 L 100,20 M 0,50 L 100,50 M 0,80 L 100,80 M 30,0 L 30,100 M 70,0 L 70,100" stroke="#ffffff" strokeWidth="1" strokeOpacity="0.45" />
                      {/* Cumbaza River */}
                      <path d="M 10,0 C 25,30 15,60 35,100" fill="none" stroke="#38bdf8" strokeWidth="5.5" strokeOpacity="0.85" />
                      {/* Quebrada Shango */}
                      <path d="M 0,65 C 40,65 50,45 100,45" fill="none" stroke="#818cf8" strokeWidth="3" strokeOpacity="0.75" />
                      
                      {/* Colored Sectors Overlay Map Layers (Semaphores) */}
                      {/* Red high risk zone top (Sector La Banda / Atumpampa) */}
                      <polygon points="30,0 100,0 100,40 50,50" fill="#ef4444" fillOpacity="0.45" stroke="#ef4444" strokeWidth="2" />
                      {/* Yellow preventative zone middle (Morales / River margins) */}
                      <polygon points="0,0 30,0 50,50 0,60" fill="#f59e0b" fillOpacity="0.45" stroke="#f59e0b" strokeWidth="2" />
                      {/* Green safe zone bottom (Centro de Tarapoto) */}
                      <polygon points="0,60 50,50 100,40 100,100 0,100" fill="#10b981" fillOpacity="0.45" stroke="#10b981" strokeWidth="2" />
                    </svg>

                    {/* Interactive Clickable Pins representing Colored Semaphores */}
                    {/* RED pin on high risk sector */}
                    <div
                      onClick={() => setMobileScreen("alertas")}
                      className="absolute top-10 right-14 cursor-pointer group flex flex-col items-center animate-bounce z-10"
                    >
                      <div className="relative flex items-center justify-center">
                        <MapPin className="w-8 h-8 text-rose-600 filter drop-shadow-md hover:scale-110 transition-transform" fill="currentColor" />
                        <div className="absolute top-[6px] w-2 h-2 bg-white rounded-full flex items-center justify-center">
                          <span className="w-1.5 h-1.5 bg-rose-600 rounded-full animate-ping"></span>
                        </div>
                      </div>
                      <div className="bg-white/95 text-[8px] font-black text-rose-700 border border-rose-300 px-1.5 py-0.5 rounded shadow mt-0.5 uppercase tracking-wider">
                        ALTO RIESGO
                      </div>
                    </div>

                    {/* YELLOW pin on River margins */}
                    <div
                      onClick={() => {
                        setSearchSectorQuery("Cumbaza");
                        handleSearchSector(new Event('submit') as any);
                        triggerSuccessMsg("Mostrando monitoreo de la Faja Marginal del Río Cumbaza.");
                      }}
                      className="absolute top-1/2 left-8 cursor-pointer group flex flex-col items-center z-10"
                    >
                      <div className="relative flex items-center justify-center">
                        <MapPin className="w-8 h-8 text-amber-500 filter drop-shadow-md hover:scale-110 transition-transform" fill="currentColor" />
                        <div className="absolute top-[6px] w-2 h-2 bg-white rounded-full flex items-center justify-center">
                          <span className="w-1.5 h-1.5 bg-amber-500 rounded-full animate-ping"></span>
                        </div>
                      </div>
                      <div className="bg-white/95 text-[8px] font-black text-amber-750 border border-amber-300 px-1.5 py-0.5 rounded shadow mt-0.5 uppercase tracking-wider">
                        PREVENCIÓN
                      </div>
                    </div>

                    {/* GREEN pin on stable center area */}
                    <div
                      onClick={() => {
                        setSearchSectorQuery("Suchiche");
                        handleSearchSector(new Event('submit') as any);
                        triggerSuccessMsg("Refugio Seguro en Sector Centro - Suchiche seleccionado.");
                      }}
                      className="absolute bottom-6 right-12 cursor-pointer group flex flex-col items-center z-10"
                    >
                      <div className="relative flex items-center justify-center">
                        <MapPin className="w-8 h-8 text-emerald-500 filter drop-shadow-md hover:scale-110 transition-transform" fill="currentColor" />
                        <div className="absolute top-[6px] w-2 h-2 bg-white rounded-full flex items-center justify-center">
                          <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping"></span>
                        </div>
                      </div>
                      <div className="bg-white/95 text-[8px] font-black text-emerald-700 border border-emerald-300 px-1.5 py-0.5 rounded shadow mt-0.5 uppercase tracking-wider">
                        ZONA SEGURA
                      </div>
                    </div>

                    {/* Map Legend (Direct from Image 2 Left Screen Mockup) */}
                    <div className="absolute bottom-2 left-2 bg-white/95 border border-slate-200 p-2 rounded-xl text-[9px] text-slate-700 flex flex-col gap-1 shadow-md z-10">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 bg-rose-500 rounded-full border border-white shadow"></span>
                        <span className="font-extrabold text-slate-900 text-[8px] uppercase">Alto riesgo</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 bg-amber-500 rounded-full border border-white shadow"></span>
                        <span className="font-extrabold text-slate-900 text-[8px] uppercase">Monitoreo preventivo</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full border border-white shadow"></span>
                        <span className="font-extrabold text-slate-900 text-[8px] uppercase">Zona segura</span>
                      </div>
                    </div>

                    {/* Compass Center button */}
                    <button
                      onClick={() => {
                        setSearchSectorQuery("");
                        setConsultedZone(null);
                        triggerSuccessMsg("Centrando georreferenciación GPS en Tarapoto.");
                      }}
                      className="absolute bottom-2 right-2 bg-white hover:bg-slate-150 text-slate-700 p-1.5 rounded-full border border-slate-200 shadow-md z-10 transition-all active:scale-90"
                      title="Centrar GPS"
                    >
                      <Navigation className="w-3.5 h-3.5 rotate-45 text-emerald-600" />
                    </button>
                  </div>
                </div>

                {/* Level of risk of your area card (Image 2 - Left) */}
                <div className="bg-white rounded-2xl border border-slate-200 p-3 shadow-sm">
                  <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest block mb-1">Nivel de riesgo de tu zona</span>
                  <div className="bg-amber-50 border border-amber-100 p-2.5 rounded-xl flex items-start gap-2.5">
                    <div className="p-1.5 bg-amber-100 text-amber-700 rounded-lg shrink-0 mt-0.5">
                      <AlertCircle className="w-4 h-4 animate-pulse" />
                    </div>
                    <div>
                      <h5 className="text-[10px] font-black uppercase text-amber-700 tracking-wider">MONITOREO PREVENTIVO</h5>
                      <p className="text-[9.5px] text-slate-600 mt-0.5 leading-relaxed">
                        Suelo húmedo en distritos de Tarapoto y Morales. Mantente informado y sigue las recomendaciones oficiales de Defensa Civil.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Quick Weather warning sensor */}
                <div className="bg-white p-2.5 rounded-xl border border-slate-200 flex items-center justify-between text-[10px] shadow-sm">
                  <span className="text-slate-500 font-bold">Precipitación acumulada (24h)</span>
                  <div className="flex items-center gap-1">
                    <CloudRain className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="font-bold text-slate-950">{(db?.weather.precipitationMm || 35)} mm</span>
                  </div>
                </div>

              </div>
            )}

            {/* 3. ALERTAS TAB SCREEN (Image 2 - Right Screen Mockup: Alerts stream) */}
            {mobileScreen === "alertas" && (
              <div className="p-3 flex-1 flex flex-col gap-3.5 relative z-10">
                
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-700">Alertas Tempranas</h3>
                  <span className="bg-rose-50 text-rose-600 text-[8px] font-black px-1.5 py-0.5 rounded-full border border-rose-100 shadow-sm animate-pulse">2 Activas</span>
                </div>

                {/* Sub-tabs: Activas / Historial / Informativas (Image 2 Right Screen) */}
                <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
                  <button className="flex-1 py-1 bg-white border border-slate-200 text-emerald-700 rounded-lg text-[9px] font-black shadow-sm">
                    Activas <span className="ml-1 bg-rose-600 text-white text-[7px] px-1 rounded-full">2</span>
                  </button>
                  <button className="flex-1 py-1 text-slate-500 hover:text-slate-800 text-[9px] font-bold">
                    Historial
                  </button>
                  <button className="flex-1 py-1 text-slate-500 hover:text-slate-800 text-[9px] font-bold">
                    Informativas
                  </button>
                </div>

                {/* Color-coded alerts list (Direct representation of Image 2 Right Mockup) */}
                <div className="space-y-2.5">
                  
                  {/* RED CARD: Alto riesgo de deslizamiento */}
                  <div
                    onClick={() => setMobileScreen("alerta_detalle")}
                    className="bg-rose-50 hover:bg-rose-100/70 border border-rose-200 rounded-2xl p-3 cursor-pointer transition-all hover:scale-[1.01]"
                  >
                    <div className="flex gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                        <AlertTriangle className="w-4 h-4 animate-pulse" />
                      </div>
                      <div className="flex-1 text-[10px]">
                        <div className="flex justify-between items-start">
                          <h4 className="font-extrabold text-slate-900 leading-snug">Alto riesgo de deslizamiento</h4>
                          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        </div>
                        <p className="text-slate-600 text-[9px] mt-0.5">Sector La Banda (Banda de Shilcayo)</p>
                        <span className="text-[8px] text-rose-600 font-bold block mt-1">Hoy, 08:30 a. m. • Defensa Civil</span>
                      </div>
                    </div>
                  </div>

                  {/* YELLOW CARD: Lluvias intensas */}
                  <div
                    onClick={() => {
                      triggerSuccessMsg("Alerta de lluvia moderada de SENAMHI seleccionada.");
                    }}
                    className="bg-amber-50 hover:bg-amber-100/70 border border-amber-200 rounded-2xl p-3 cursor-pointer transition-all"
                  >
                    <div className="flex gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                        <CloudRain className="w-4 h-4 text-amber-600" />
                      </div>
                      <div className="flex-1 text-[10px]">
                        <div className="flex justify-between items-start">
                          <h4 className="font-extrabold text-slate-900 leading-snug">Lluvias intensas de nivel naranja</h4>
                          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        </div>
                        <p className="text-slate-600 text-[9px] mt-0.5">Varios sectores (Tarapoto, Morales)</p>
                        <span className="text-[8px] text-amber-600 font-bold block mt-1">Hoy, 07:15 a. m. • SENAMHI Perú</span>
                      </div>
                    </div>
                  </div>

                  {/* GREEN CARD: Recomendación preventiva */}
                  <div
                    onClick={() => {
                      triggerSuccessMsg("Recomendación de reubicación y planeación de laderas.");
                    }}
                    className="bg-emerald-50 hover:bg-emerald-100/70 border border-emerald-200 rounded-2xl p-3 cursor-pointer transition-all"
                  >
                    <div className="flex gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                        <Info className="w-4 h-4 text-emerald-600" />
                      </div>
                      <div className="flex-1 text-[10px]">
                        <div className="flex justify-between items-start">
                          <h4 className="font-extrabold text-slate-900 leading-snug">Recomendación preventiva</h4>
                          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        </div>
                        <p className="text-slate-600 text-[9px] mt-0.5">Evita construir en zonas de ladera empinada</p>
                        <span className="text-[8px] text-emerald-600 font-bold block mt-1">Ayer, 06:00 p. m. • Municipalidad</span>
                      </div>
                    </div>
                  </div>

                </div>

                {/* Lower banner: La prevención es tarea de todos (Image 2 Right) */}
                <div className="mt-auto bg-emerald-50 p-3.5 rounded-2xl border border-emerald-200">
                  <div className="flex gap-3 items-center">
                    {/* Minimalist illustration representing vector on card */}
                    <div className="w-12 h-12 rounded-xl bg-emerald-100 border border-emerald-200 shrink-0 flex items-center justify-center relative overflow-hidden">
                      <CloudRain className="w-6 h-6 text-emerald-700 absolute top-2 animate-bounce" />
                      <div className="w-4 h-2 bg-white absolute bottom-1 rounded-sm shadow-sm"></div>
                    </div>
                    <div className="text-[9.5px]">
                      <h5 className="font-bold text-emerald-900 uppercase tracking-wider">La prevención es tarea de todos</h5>
                      <p className="text-slate-600 leading-relaxed mt-0.5">
                        Infórmate, actúa y protege tu vida y la de tu familia. No arriesgues la integridad de tu hogar.
                      </p>
                    </div>
                  </div>
                </div>

              </div>
            )}

            {/* 4. ALERTA DETALLE SCREEN (Image 2 - Middle Screen Mockup) */}
            {mobileScreen === "alerta_detalle" && (
              <div className="flex-1 flex flex-col justify-between relative z-10 bg-slate-50">
                
                {/* Red Alarm Screen Top Cover */}
                <div className="bg-rose-650 border-b border-rose-500 p-5 text-center relative text-white">
                  <button onClick={() => setMobileScreen("alertas")} className="absolute top-3 left-3 text-white/80 hover:text-white font-bold text-[10px]">
                    ← Volver
                  </button>
                  
                  {/* Danger exclamation triangle logo */}
                  <div className="w-12 h-12 bg-white rounded-full mx-auto flex items-center justify-center shadow-lg mb-2">
                    <AlertTriangle className="w-7 h-7 text-rose-600 animate-pulse" />
                  </div>
                  <h3 className="text-md font-black text-white uppercase tracking-wider">ALERTA ACTIVA INDECI</h3>
                  <p className="text-[11px] text-rose-100 font-extrabold uppercase tracking-widest mt-0.5">Alto riesgo de deslizamiento</p>
                </div>

                {/* Details card content */}
                <div className="p-4 flex-1 flex flex-col gap-4">
                  <div className="bg-white p-3 rounded-2xl border border-slate-200 flex items-start gap-2.5 shadow-sm">
                    <div className="p-1 bg-rose-50 text-rose-600 rounded-lg shrink-0 border border-rose-100">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <div className="text-[11px]">
                      <span className="text-slate-500 block text-[10px]">Sector Georreferenciado:</span>
                      <strong className="text-slate-900 font-extrabold text-xs">Sector La Banda, Tarapoto</strong>
                      <span className="text-slate-400 block mt-0.5">Hoy, 08:30 a. m. • Reporte de Sensores Pluviales</span>
                    </div>
                  </div>

                  {/* Recommendations Section matching Image 2 Middle Mockup */}
                  <div>
                    <h4 className="text-[10px] font-black uppercase text-slate-500 tracking-wider mb-2">Recomendaciones Oficiales</h4>
                    
                    <div className="space-y-2.5">
                      {/* Recommendation 1 */}
                      <div className="bg-white p-2.5 rounded-xl border border-slate-200 flex gap-3 shadow-sm">
                        <div className="w-8 h-8 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center shrink-0 border border-rose-100">
                          <Home className="w-4 h-4" />
                        </div>
                        <div className="text-[10px]">
                          <h5 className="font-bold text-slate-950">Evacúa a zonas seguras</h5>
                          <p className="text-slate-600 mt-0.5">Dirígete de inmediato a un lugar alto y seguro habilitado (Polideportivo).</p>
                        </div>
                      </div>

                      {/* Recommendation 2 */}
                      <div className="bg-white p-2.5 rounded-xl border border-slate-200 flex gap-3 shadow-sm">
                        <div className="w-8 h-8 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center shrink-0 border border-rose-100">
                          <CloudRain className="w-4 h-4" />
                        </div>
                        <div className="text-[10px]">
                          <h5 className="font-bold text-slate-950">Evita salir de casa</h5>
                          <p className="text-slate-600 mt-0.5">Se prevén precipitaciones extremadamente intensas en las próximas horas.</p>
                        </div>
                      </div>

                      {/* Recommendation 3 */}
                      <div className="bg-white p-2.5 rounded-xl border border-slate-200 flex gap-3 shadow-sm">
                        <div className="w-8 h-8 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center shrink-0 border border-rose-100">
                          <Users className="w-4 h-4" />
                        </div>
                        <div className="text-[10px]">
                          <h5 className="font-bold text-slate-950">Mantente informado</h5>
                          <p className="text-slate-600 mt-0.5">Sigue los reportes climáticos en vivo desde la app y canales de Defensa Civil.</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Red action button at the bottom */}
                <div className="p-4 bg-white border-t border-slate-100">
                  <button
                    onClick={() => {
                      setMobileScreen("inicio");
                      triggerSuccessMsg("Visualizando polígonos del sector Banda de Shilcayo.");
                    }}
                    className="w-full py-3 bg-rose-600 hover:bg-rose-500 text-white font-extrabold rounded-2xl text-xs uppercase tracking-wider transition-all shadow-md active:scale-95"
                  >
                    Ver mapa de riesgo
                  </button>
                </div>

              </div>
            )}

            {/* 5. MAPA TAB SCREEN (GPS details & services) */}
            {mobileScreen === "mapa" && (
              <div className="p-3 flex-1 flex flex-col gap-3 relative z-10">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black uppercase text-slate-700 tracking-wider">Marcadores Georreferenciados</h4>
                  <span className="text-[8px] bg-emerald-50 text-emerald-600 border border-emerald-100 px-1.5 py-0.5 rounded-full font-bold">GPS ACTIVO</span>
                </div>

                {/* Map simulator */}
                <div 
                  className="rounded-2xl border border-slate-200 p-1.5 h-64 relative overflow-hidden"
                  style={{ 
                    backgroundImage: 'linear-gradient(rgba(0, 0, 0, 0.05), rgba(0, 0, 0, 0.05)), url("/src/assets/images/tarapoto_vector_map_1784007316631.jpg")', 
                    backgroundSize: 'cover', 
                    backgroundPosition: 'center' 
                  }}
                >
                  {/* Rivers / Quebradas Draw lines */}
                  <svg className="absolute inset-0 w-full h-full text-indigo-500/20" preserveAspectRatio="none" viewBox="0 0 100 100">
                    <path d="M 10 0 Q 30 40 50 70 T 90 100" fill="none" stroke="#38bdf8" strokeWidth="3.5" className="opacity-80" />
                    <path d="M 0 30 Q 40 45 100 60" fill="none" stroke="#818cf8" strokeWidth="2.5" className="opacity-70" />
                  </svg>

                  {/* Red/Orange Risk zones shadows */}
                  <div className="absolute w-24 h-24 bg-rose-500/30 rounded-full blur-xl top-8 left-16 animate-pulse"></div>
                  <div className="absolute w-16 h-16 bg-amber-500/20 rounded-full blur-lg bottom-10 right-10"></div>

                  {/* Active report indicators */}
                  {db?.reports.map(rep => (
                    <button
                      key={rep.id}
                      onClick={() => setSelectedMapItem({ id: rep.id, type: "REPORT", name: rep.locationName, detail: rep.description, level: rep.severity })}
                      className="absolute p-1 bg-rose-600 hover:bg-rose-500 rounded-full border-2 border-white text-white shadow-lg transition-transform hover:scale-125 z-10"
                      style={{
                        top: `${Math.min(85, Math.max(15, ((rep.latitude + 6.50) * 1200) % 100))}%`,
                        left: `${Math.min(85, Math.max(15, ((rep.longitude + 76.39) * 1200) % 100))}%`
                      }}
                      title={rep.locationName}
                    >
                      <MapPin className="w-3.5 h-3.5 text-white" />
                    </button>
                  ))}

                  {/* Refugio markers */}
                  {db?.helperCenters.map(hc => (
                    <button
                      key={hc.id}
                      onClick={() => setSelectedMapItem({ id: hc.id, type: "CENTER", name: hc.name, detail: `${hc.address} - Telf: ${hc.phone}`, level: hc.type })}
                      className="absolute p-1 bg-indigo-600 hover:bg-indigo-500 rounded-full border border-white text-white shadow-md transition-transform hover:scale-125 z-10"
                      style={{
                        top: `${Math.min(85, Math.max(15, ((hc.latitude + 6.50) * 1200) % 100))}%`,
                        left: `${Math.min(85, Math.max(15, ((hc.longitude + 76.39) * 1200) % 100))}%`
                      }}
                      title={hc.name}
                    >
                      <CheckCircle className="w-3.5 h-3.5 text-white" />
                    </button>
                  ))}
                </div>

                {/* Item Details */}
                {selectedMapItem ? (
                  <div className="bg-white p-3 rounded-xl border border-emerald-200 shadow-md relative text-[10px]">
                    <button onClick={() => setSelectedMapItem(null)} className="absolute top-1.5 right-1.5 text-slate-400 hover:text-slate-700">
                      <X className="w-3 h-3" />
                    </button>
                    <span className="text-[8px] font-black uppercase text-emerald-700 tracking-wider">Detalles del mapa</span>
                    <h5 className="font-bold text-slate-900 mt-0.5 leading-tight">{selectedMapItem.name}</h5>
                    <p className="text-slate-600 mt-1 leading-snug">{selectedMapItem.detail}</p>
                    {selectedMapItem.level && (
                      <span className="inline-block mt-1 text-[7.5px] font-black px-1.5 py-0.5 bg-rose-50 text-rose-600 border border-rose-100 rounded-full">
                        {selectedMapItem.level}
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="bg-white p-3 rounded-xl border border-slate-200 text-center text-[10px] text-slate-500 shadow-sm">
                    Toca los pines de laderas o refugios en el mapa para ver la ubicación exacta y centro de evacuación asignado.
                  </div>
                )}

                {/* Emergency centers */}
                <div>
                  <h5 className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Refugios y Ambulancias</h5>
                  <div className="space-y-1.5">
                    {db?.helperCenters.slice(0, 3).map(hc => (
                      <div key={hc.id} className="flex justify-between items-center bg-white p-2.5 rounded-xl border border-slate-200 text-[10px] shadow-sm">
                        <div>
                          <span className="font-bold text-slate-900 block leading-tight">{hc.name}</span>
                          <span className="text-[8.5px] text-slate-500">{hc.address}</span>
                        </div>
                        <a href={`tel:${hc.phone}`} className="px-2.5 py-1 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded font-black text-[8.5px] hover:bg-emerald-100 transition-colors">
                          Llamar
                        </a>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 6. REPORTAR TAB SCREEN (Reportar Incidencia) */}
            {mobileScreen === "reportar" && (
              <form onSubmit={handleCreateReport} className="p-3.5 flex-1 flex flex-col gap-3 relative z-10 text-left bg-white">
                <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
                  <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">Reportar Incidente</h4>
                  <button type="button" onClick={() => setMobileScreen("inicio")} className="text-slate-400 hover:text-slate-700">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="bg-rose-50 border border-rose-100 p-2.5 rounded-xl text-[9px] text-rose-700 leading-snug shadow-sm">
                  Su reporte ciudadano será auditado satelitalmente e interpretado por la IA de Defensa Civil. Evite información falsa.
                </div>

                {/* Hazard type */}
                <div>
                  <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Tipo de Peligro Detectado</label>
                  <select
                    value={newReportType}
                    onChange={(e) => setNewReportType(e.target.value as HazardType)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white"
                  >
                    <option value={HazardType.DESLIZAMIENTO}>Deslizamiento / Huaico</option>
                    <option value={HazardType.INUNDACION}>Inundación / Crecida Cumbaza</option>
                    <option value={HazardType.QUEBRADA_ACTIVADA}>Activación de Quebrada</option>
                    <option value={HazardType.LLUVIA_EXTREMA}>Lluvia Extrema / Tormenta</option>
                    <option value={HazardType.COLAPSO_VIA}>Colapso de Carretera / Vía</option>
                    <option value={HazardType.OTROS}>Otro suceso adverso</option>
                  </select>
                </div>

                {/* Location selector */}
                <div>
                  <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Sector (Ubicación GPS)</label>
                  <div className="grid grid-cols-2 gap-1 mb-2">
                    <button
                      type="button"
                      onClick={() => applyLocationPreset("Sector La Banda, Ladera Este", -6.4805, -76.3582)}
                      className={`text-[8.5px] py-1 px-1.5 rounded-lg border text-center font-bold transition-all ${
                        newReportLocation.includes("Banda") ? "bg-emerald-600 border-emerald-500 text-white shadow-sm" : "bg-slate-50 border-slate-200 text-slate-600"
                      }`}
                    >
                      Banda de Shilcayo
                    </button>
                    <button
                      type="button"
                      onClick={() => applyLocationPreset("Laderas de Atumpampa - Alta", -6.4750, -76.3630)}
                      className={`text-[8.5px] py-1 px-1.5 rounded-lg border text-center font-bold transition-all ${
                        newReportLocation.includes("Atumpampa") ? "bg-emerald-600 border-emerald-500 text-white shadow-sm" : "bg-slate-50 border-slate-200 text-slate-600"
                      }`}
                    >
                      Atumpampa Altas
                    </button>
                  </div>
                  <input
                    type="text"
                    value={newReportLocation}
                    onChange={(e) => setNewReportLocation(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white"
                    placeholder="Especifique la calle o quebrada..."
                    required
                  />
                </div>

                {/* Text evidence */}
                <div>
                  <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Evidencia Textual o Descriptiva</label>
                  <textarea
                    rows={2.5}
                    value={newReportDesc}
                    onChange={(e) => setNewReportDesc(e.target.value)}
                    placeholder="Escribe agrietamiento, ruidos fuertes, o caída de lodo..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white"
                    required
                  ></textarea>
                </div>

                {/* Simulated Speech to Text */}
                <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 shadow-sm">
                  <span className="text-[8.5px] font-black text-slate-500 uppercase tracking-widest block mb-1">Sube Nota de Voz / Testigo Auditivo</span>
                  <button
                    type="button"
                    onClick={() => triggerAudioSimulation("ALERTA: Se oye fuerte vibración en el talud alto de La Banda. Empezó a caer piedras medianas y lodo.")}
                    className="w-full py-1.5 px-2 bg-white border border-slate-200 hover:bg-slate-50 text-rose-700 rounded-lg transition-colors flex items-center justify-center gap-1.5 text-[10px] font-bold shadow-sm"
                    disabled={isRecordingAudio}
                  >
                    <Volume2 className="w-3.5 h-3.5 text-rose-500 animate-pulse" />
                    <span>{isRecordingAudio ? "Grabando y Transcribiendo..." : "Simular Nota de Voz de Emergencia"}</span>
                  </button>

                  {recordedAudioTranscript && (
                    <div className="mt-1.5 p-1.5 bg-white border border-slate-200 rounded text-[9.5px] text-slate-650 italic leading-snug">
                      "{recordedAudioTranscript}"
                    </div>
                  )}
                </div>

                {/* Submitting */}
                <button
                  type="submit"
                  disabled={submittingReport}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-2xl text-xs uppercase tracking-wider transition-all shadow-md shadow-emerald-600/10 mt-auto"
                >
                  {submittingReport ? "PROCESANDO GPS..." : "ENVIAR ALERTA DE PREVENCIÓN"}
                </button>
              </form>
            )}

            {/* 7. FORO VECINAL (Community organization) */}
            {mobileScreen === "foro" && (
              <div className="p-3 flex-1 flex flex-col gap-3 relative z-10 text-left bg-white">
                <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
                  <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">Ayuda Vecinal</h4>
                  <span className="bg-emerald-50 text-emerald-600 border border-emerald-100 text-[8.5px] font-bold px-1.5 py-0.5 rounded-full shadow-sm">Vecinos Vigilantes</span>
                </div>

                <form onSubmit={handleCreateForumPost} className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 space-y-1.5 shadow-sm">
                  <textarea
                    rows={2}
                    value={newForumContent}
                    onChange={(e) => setNewForumContent(e.target.value)}
                    placeholder="Coordina limpieza de canaletas, simulacros o apoyo de brigadas..."
                    className="w-full bg-white border border-slate-200 rounded-xl p-2 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500"
                    required
                  />
                  <div className="flex justify-between items-center text-[9px]">
                    <label className="flex items-center gap-1 text-slate-500 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isBrigadeHelp}
                        onChange={(e) => setIsBrigadeHelp(e.target.checked)}
                        className="rounded border-slate-300 text-emerald-600"
                      />
                      <span>Coordinar Brigada</span>
                    </label>
                    <button type="submit" disabled={submittingPost} className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-lg shadow-sm transition-all">
                      {submittingPost ? "Subiendo..." : "Publicar"}
                    </button>
                  </div>
                </form>

                {/* Forum stream list */}
                <div className="space-y-2 overflow-y-auto max-h-[280px]">
                  {db?.forum.map(post => (
                    <div key={post.id} className="bg-white p-3 rounded-xl border border-slate-200 text-[10px] shadow-sm">
                      <div className="flex justify-between items-start text-[8.5px]">
                        <div>
                          <span className="font-bold text-slate-900 block">{post.authorName}</span>
                          <span className="text-slate-400 font-bold">{post.authorBadge}</span>
                        </div>
                        <span className="text-slate-400 font-bold">Hoy</span>
                      </div>
                      <p className="text-slate-600 mt-1.5 leading-snug">{post.content}</p>
                      
                      {post.isBrigadeHelp && (
                        <div className="mt-1.5 bg-rose-50 text-rose-600 border border-rose-100 text-[8px] font-black px-1.5 py-0.5 rounded inline-block uppercase tracking-wider">
                          ⚠️ Brigada Solidaria Activa
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 8. PERFIL & GAMIFICATION */}
            {mobileScreen === "perfil" && (
              <div className="p-3.5 flex-1 flex flex-col gap-3.5 relative z-10 text-center bg-white text-slate-800">
                <div className="py-2">
                  <div className="w-14 h-14 bg-gradient-to-tr from-emerald-500 to-indigo-500 rounded-full mx-auto flex items-center justify-center text-white font-black text-lg shadow-xl shadow-emerald-500/25 border-2 border-white">
                    VT
                  </div>
                  <h4 className="text-sm font-black text-slate-900 mt-2">Valeria Trigozo</h4>
                  <p className="text-[10px] text-emerald-700 font-extrabold uppercase tracking-widest mt-0.5">Defensora Ciudadana Tarapoto</p>
                </div>

                {/* Stats */}
                <div className="bg-white p-3 rounded-2xl border border-slate-200 grid grid-cols-3 gap-1.5 text-center shadow-sm">
                  <div>
                    <span className="text-[8.5px] text-slate-400 font-black block uppercase">reputación</span>
                    <span className="text-sm font-black text-amber-600">{db?.gamification.points || 420} pts</span>
                  </div>
                  <div>
                    <span className="text-[8.5px] text-slate-400 font-black block uppercase">NIVEL</span>
                    <span className="text-sm font-black text-emerald-600">{db?.gamification.level || 3}</span>
                  </div>
                  <div>
                    <span className="text-[8.5px] text-slate-400 font-black block uppercase">REPORTES</span>
                    <span className="text-sm font-black text-indigo-600">{db?.gamification.verifiedReports || 4}</span>
                  </div>
                </div>

                {/* Badges */}
                <div className="text-left">
                  <h5 className="text-[10px] font-black text-slate-500 uppercase tracking-wider mb-2">Medallas de Gestión del Riesgo</h5>
                  <div className="grid grid-cols-2 gap-2">
                    {db?.gamification.badges.map(badge => (
                      <div
                        key={badge.id}
                        className={`p-2 rounded-xl border text-center transition-all ${
                          badge.unlocked ? "bg-white border-emerald-200 shadow-sm" : "bg-slate-50 border-slate-150 opacity-40"
                        }`}
                      >
                        <div className="w-7 h-7 rounded-full bg-slate-100 mx-auto flex items-center justify-center text-xs mb-1 border border-slate-200">
                          {badge.icon === "Compass" ? "🧭" : badge.icon === "Eye" ? "👁️" : badge.icon === "CheckCircle" ? "✔️" : "🛡️"}
                        </div>
                        <h6 className="text-[10px] font-bold text-slate-800">{badge.title}</h6>
                        <p className="text-[8.5px] text-slate-400 mt-0.5 leading-tight">{badge.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

          </div>

          {/* SIMULATOR BOTTOM BAR NAVIGATION */}
          <div className="h-14 bg-white border-t border-slate-200 absolute bottom-0 left-0 right-0 flex items-center justify-around px-2 shrink-0 z-40 shadow-[0_-2px_10px_rgba(0,0,0,0.02)]">
            <button
              onClick={() => setMobileScreen("inicio")}
              className={`flex flex-col items-center gap-0.5 text-xs font-bold ${mobileScreen === "inicio" ? "text-emerald-600" : "text-slate-400 hover:text-slate-700"}`}
            >
              <Home className="w-5 h-5" />
              <span className="text-[8.5px]">Inicio</span>
            </button>

            <button
              onClick={() => setMobileScreen("mapa")}
              className={`flex flex-col items-center gap-0.5 text-xs font-bold ${mobileScreen === "mapa" ? "text-emerald-600" : "text-slate-400 hover:text-slate-700"}`}
            >
              <Map className="w-5 h-5" />
              <span className="text-[8.5px]">Mapa</span>
            </button>

            <button
              onClick={() => setMobileScreen("alertas")}
              className={`flex flex-col items-center gap-0.5 text-xs font-bold ${mobileScreen === "alertas" ? "text-emerald-500" : "text-slate-400 hover:text-white"}`}
            >
              <Bell className="w-5 h-5" />
              <span className="text-[8.5px]">Alertas</span>
            </button>

            <button
              onClick={() => setMobileScreen("reportar")}
              className={`flex flex-col items-center gap-0.5 text-xs font-bold ${mobileScreen === "reportar" ? "text-emerald-500" : "text-slate-400 hover:text-white"}`}
            >
              <Plus className="w-5 h-5" />
              <span className="text-[8.5px]">Reportar</span>
            </button>

            <button
              onClick={() => setMobileScreen("foro")}
              className={`flex flex-col items-center gap-0.5 text-xs font-bold ${mobileScreen === "foro" ? "text-emerald-500" : "text-slate-400 hover:text-white"}`}
            >
              <MessageSquare className="w-5 h-5" />
              <span className="text-[8.5px]">Vecinos</span>
            </button>
          </div>

        </section>

        {/* ======================================================== */}
        {/* COLUMN 2: AUTHORITIES MUNICIPAL PANEL & STRUP PLAN */}
        {/* ======================================================== */}
        <section className="flex-1 flex flex-col gap-6 overflow-y-auto">
          
          {/* Tabs header selector */}
          <div className="flex justify-between items-center bg-slate-100 p-1.5 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex gap-2">
              <button
                onClick={() => setDashboardTab("control")}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                  dashboardTab === "control" ? "bg-emerald-600 text-white shadow-sm" : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <Sliders className="w-4 h-4" />
                <span>Centro de Mando: Defensa Civil & Municipio</span>
              </button>
              <button
                onClick={() => setDashboardTab("pitch")}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                  dashboardTab === "pitch" ? "bg-emerald-600 text-white shadow-sm" : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <Target className="w-4 h-4" />
                <span>Startup Pitch, Plan de Negocios & ODS</span>
              </button>
            </div>
            <div className="hidden lg:flex items-center gap-2 pr-2 text-slate-400 text-[10px] uppercase font-black tracking-widest">
              <span>ESTADO CONEXIÓN: ONLINE</span>
            </div>
          </div>

          {/* TAB 1: OPERATIVE CONTROL CENTER */}
          {dashboardTab === "control" && (
            <div className="flex-1 flex flex-col lg:flex-row gap-6">
              
              {/* Left Column: Live Citizen Reports */}
              <div className="flex-1 flex flex-col gap-6 min-w-0">
                
                {/* Statistics panel */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 shrink-0">
                  <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Incidentes Pendientes</p>
                    <p className="text-2xl font-black text-rose-600 mt-1">
                      {db?.reports.filter(r => r.status === ReportStatus.PENDING).length || 0}
                    </p>
                    <div className="mt-1 text-[9px] text-amber-600 font-bold flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-amber-500 animate-spin" />
                      <span>Análisis Georreferenciado Activo</span>
                    </div>
                  </div>

                  <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Lluvia Acumulada</p>
                    <p className="text-2xl font-black text-emerald-600 mt-1">
                      {db?.weather.precipitationMm} mm
                    </p>
                    <div className="mt-1 text-[9px] text-slate-500">
                      Estación Tarapoto (SENAMHI)
                    </div>
                  </div>

                  <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Reputación Promedio Vecinal</p>
                    <p className="text-2xl font-black text-indigo-600 mt-1">
                      ★ 4.8 / 5
                    </p>
                    <div className="mt-1 text-[9px] text-emerald-600 font-bold">
                      Comunidad Activa Vigilante
                    </div>
                  </div>
                </div>

                {/* Citizens reports feed */}
                <div className="bg-white rounded-3xl border border-slate-200 flex flex-col overflow-hidden flex-1 shadow-sm">
                  <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                    <div>
                      <h3 className="font-extrabold text-slate-800 text-sm uppercase tracking-wider">Bandeja de Reportes Ciudadanos</h3>
                      <p className="text-[10px] text-slate-500 mt-0.5">Utiliza la Inteligencia Artificial (Gemini API) para auditar y filtrar spam de los reportes pluviales.</p>
                    </div>
                    <span className="text-[10px] text-emerald-600 font-bold uppercase tracking-widest">GCP CLOUD Run</span>
                  </div>

                  {/* Scrollable feed list */}
                  <div className="p-4 overflow-y-auto space-y-4 flex-1 max-h-[460px] scrollbar-thin">
                    {db?.reports.map(report => (
                      <div key={report.id} className="bg-slate-50 p-4 rounded-2xl border border-slate-200 hover:border-slate-300 transition-colors shadow-inner">
                        
                        {/* Heading */}
                        <div className="flex flex-col sm:flex-row justify-between items-start gap-2 mb-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-black text-slate-900">{report.locationName}</span>
                              <span className={`text-[8.5px] font-black px-2 py-0.5 rounded-full border ${
                                report.severity === "CRITICO" ? "bg-rose-50 text-rose-600 border-rose-100 shadow-sm" :
                                report.severity === "ALTO" ? "bg-amber-50 text-amber-600 border-amber-100 shadow-sm" : "bg-emerald-50 text-emerald-600 border-emerald-100 shadow-sm"
                              }`}>{report.severity} RIESGO</span>
                            </div>
                            <span className="text-[9px] text-slate-400 block mt-0.5 font-bold">
                              Por: {report.reporterName} ({report.reporterPhone}) • {new Date(report.timestamp).toLocaleTimeString()}
                            </span>
                          </div>

                          <span className={`text-[9.5px] font-black px-2 py-0.5 rounded-lg border ${
                            report.status === ReportStatus.VALIDATED_CIVIL_DEFENSE ? "bg-rose-50 text-rose-600 border-rose-150 shadow-sm" :
                            report.status === ReportStatus.VALIDATED_MUNICIPAL ? "bg-emerald-50 text-emerald-600 border-emerald-150 shadow-sm" : "bg-slate-200 text-slate-600 border-slate-300"
                          }`}>
                            {report.status}
                          </span>
                        </div>

                        {/* Description */}
                        <p className="text-xs text-slate-700 bg-white p-3 rounded-xl border border-slate-150 leading-relaxed shadow-sm">
                          {report.description}
                        </p>

                        {/* Audio if present */}
                        {report.hasAudio && report.audioTranscript && (
                          <div className="mt-2.5 px-3 py-1.5 bg-indigo-50 border border-indigo-150 rounded-xl text-[10.5px] text-indigo-700 flex items-center gap-2 shadow-inner">
                            <Volume2 className="w-4 h-4 text-indigo-500 shrink-0" />
                            <span><strong>Trascripción de Nota de Voz:</strong> "{report.audioTranscript}"</span>
                          </div>
                        )}

                        {/* Validation notes */}
                        {report.validationNotes && (
                          <div className="mt-2 bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200 text-[10px] text-slate-500 font-bold">
                            <strong>Nota de Autoridades:</strong> {report.validationNotes}
                          </div>
                        )}

                        {/* AI ANALYSIS CONTAINER */}
                        {report.aiAnalysis ? (
                          <div className="mt-3.5 p-4 bg-indigo-50/50 border border-indigo-100 rounded-2xl text-[11px] space-y-2 shadow-sm">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-1.5 text-indigo-700 font-extrabold">
                                <Brain className="w-4 h-4 animate-pulse" />
                                <span className="uppercase tracking-widest text-[9.5px]">Análisis Automatizado Gemini 3.5 Flash</span>
                              </div>
                              <span className="bg-indigo-100 text-indigo-700 border border-indigo-200 text-[9px] px-2 py-0.5 rounded font-black shadow-sm">Confianza: {report.aiAnalysis.confidence}%</span>
                            </div>
                            
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 leading-relaxed text-slate-600">
                              <div>
                                <span className="text-slate-450 font-bold block text-[10px] uppercase">Acción de Evacuación Recomendada:</span>
                                <span className="text-indigo-900 font-black">{report.aiAnalysis.evacuationAction}</span>
                              </div>
                              <div>
                                <span className="text-slate-450 font-bold block text-[10px] uppercase">Diagnóstico Estructural:</span>
                                <span className="text-slate-700">{report.aiAnalysis.summaryTranslated}</span>
                              </div>
                            </div>
                          </div>
                        ) : null}

                        {/* Core Controls */}
                        <div className="mt-4 pt-3 border-t border-slate-200 flex flex-wrap gap-2 justify-between items-center">
                          <button
                            onClick={() => handleAiAnalysis(report.id)}
                            disabled={analyzingAiId === report.id}
                            className="px-3.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-[10px] font-bold transition-all flex items-center gap-1.5 border border-indigo-200 shadow-sm"
                          >
                            <Brain className={`w-3.5 h-3.5 ${analyzingAiId === report.id ? "animate-spin text-indigo-700" : "text-indigo-500"}`} />
                            <span>{analyzingAiId === report.id ? "Gemini Analizando..." : "Auditar con Gemini AI"}</span>
                          </button>

                          <div className="flex gap-1.5">
                            <button
                              onClick={() => handleValidateReport(report.id, ReportStatus.VALIDATED_CIVIL_DEFENSE, "Confirmado e inspeccionado por brigada de laderas.", "CRITICO")}
                              className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-xl text-[10px] font-black shadow-sm transition-all"
                            >
                              ✓ Defensa Civil (Rojo)
                            </button>
                            <button
                              onClick={() => handleValidateReport(report.id, ReportStatus.VALIDATED_MUNICIPAL, "Descolmatación o asistencia pluvial agendada por servicios públicos.")}
                              className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-600 border border-emerald-200 rounded-xl text-[10px] font-black shadow-sm transition-all"
                            >
                              ✓ Municipalidad
                            </button>
                          </div>
                        </div>

                      </div>
                    ))}
                  </div>
                </div>

              </div>

              {/* Right Column: Broadcast alert & Weather Simulator */}
              <div className="w-full lg:w-[350px] shrink-0 flex flex-col gap-6">
                
                {/* Broadcast Emergencia form */}
                <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm">
                  <h4 className="text-xs font-black uppercase text-slate-800 tracking-widest mb-3 flex items-center gap-1.5">
                    <Radio className="w-4 h-4 text-rose-500 animate-pulse" />
                    <span>Transmitir Alerta de Desastre</span>
                  </h4>
                  
                  <form onSubmit={handleCreateAlert} className="space-y-3 text-left">
                    <div>
                      <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Título de la Alerta Temprana</label>
                      <input
                        type="text"
                        value={newAlertTitle}
                        onChange={(e) => setNewAlertTitle(e.target.value)}
                        placeholder="ALERTA MUNICIPAL: Desborde Río..."
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white"
                        required
                      />
                    </div>

                    <div>
                      <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Instrucciones de Evacuación</label>
                      <textarea
                        rows={2.5}
                        value={newAlertMsg}
                        onChange={(e) => setNewAlertMsg(e.target.value)}
                        placeholder="Zonas en ladera deben reubicarse de inmediato de manera segura..."
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white"
                        required
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Sector Target</label>
                        <input
                          type="text"
                          value={newAlertSector}
                          onChange={(e) => setNewAlertSector(e.target.value)}
                          placeholder="Sector La Banda"
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1 text-[11px] text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white"
                          required
                        />
                      </div>
                      <div>
                        <label className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Radio Afectado (Km)</label>
                        <input
                          type="text"
                          value={newAlertRadius}
                          onChange={(e) => setNewAlertRadius(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1 text-[11px] text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white"
                          required
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={submittingAlert}
                      className="w-full py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-black rounded-xl text-xs uppercase tracking-wider transition-all shadow-sm flex items-center justify-center gap-1.5"
                    >
                      <Bell className="w-4 h-4 text-white" />
                      <span>{submittingAlert ? "Emitiendo..." : "EMITIR ALERTA MASIVA"}</span>
                    </button>
                  </form>
                </div>

                {/* SENAMHI Weather Simulator to change smartphone risks */}
                <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm">
                  <div className="flex items-center gap-2 mb-3">
                    <CloudRain className="w-4 h-4 text-emerald-600 animate-bounce" />
                    <h4 className="text-xs font-black uppercase text-slate-800 tracking-widest">Simulador Clima Extremo</h4>
                  </div>

                  <form onSubmit={handleSimulateWeather} className="space-y-3 text-left">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[9px] font-bold text-slate-500 uppercase block mb-1">Lluvia (mm)</label>
                        <input
                          type="number"
                          value={simRainMm}
                          onChange={(e) => setSimRainMm(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-1.5 text-xs text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white"
                          required
                        />
                      </div>
                      <div>
                        <label className="text-[9px] font-bold text-slate-500 uppercase block mb-1">Riesgo SENAMHI</label>
                        <select
                          value={simRisk}
                          onChange={(e) => setSimRisk(e.target.value as any)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl p-1.5 text-[10.5px] text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white"
                        >
                          <option value="BAJO">BAJO</option>
                          <option value="MEDIO">MEDIO</option>
                          <option value="ALTO">ALTO</option>
                          <option value="EXTREMO">EXTREMO</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="text-[9px] font-bold text-slate-500 uppercase block mb-1">Reporte Meteorológico Oficial</label>
                      <input
                        type="text"
                        value={simDesc}
                        onChange={(e) => setSimDesc(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white"
                        required
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={simulatingWeather}
                      className="w-full py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[10px] font-black rounded-xl transition-all shadow-sm"
                    >
                      {simulatingWeather ? "Actualizando sensores..." : "Inyectar Evento Meteorológico"}
                    </button>
                  </form>
                </div>

              </div>

            </div>
          )}

          {/* TAB 2: STARTUP PITCH, BUSINESS PLAN & ODS */}
          {dashboardTab === "pitch" && (
            <div className="bg-white rounded-3xl border border-slate-200 p-6 space-y-8 overflow-y-auto max-h-[580px] scrollbar-thin text-left shadow-sm text-slate-700">
              
              {/* Value prop & branding */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center border-b border-slate-200 pb-6">
                <div>
                  <span className="text-[9px] font-black text-emerald-700 uppercase tracking-widest block mb-1">Innovación Social Tecnológica Peruana</span>
                  <h3 className="text-xl font-black text-slate-950 leading-tight">Urban Alert: Modelo de Escalamiento Regional</h3>
                  <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                    Sugerimos formalmente la marca <strong className="text-slate-900">URBAN ALERT</strong> como modelo piloto de exportación tecnológica para municipalidades de toda la región andina y amazónica propensas a desastres fluviales y huaicos.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <span className="bg-slate-100 text-slate-700 text-[10px] font-bold px-3 py-1 rounded-xl border border-slate-200 shadow-sm">Slogan: Identifica riesgos. Actúa a tiempo.</span>
                    <span className="bg-emerald-50 text-emerald-700 text-[10px] font-bold px-3 py-1 rounded-xl border border-emerald-150 shadow-sm">Mercado: B2G (SaaS Municipal) + INDECI</span>
                  </div>
                </div>

                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3 text-xs">
                  <h4 className="font-black text-slate-800 uppercase tracking-wider">Identidad Visual & Paleta Semáforo</h4>
                  <div className="grid grid-cols-4 gap-1.5 text-center text-[9px] font-bold">
                    <div className="p-2 bg-rose-600 rounded-lg text-white">#EF4444<br/>Alto Riesgo</div>
                    <div className="p-2 bg-amber-500 rounded-lg text-slate-950">#F59E0B<br/>Prevención</div>
                    <div className="p-2 bg-emerald-500 rounded-lg text-slate-950">#10B981<br/>Suelo Seguro</div>
                    <div className="p-2 bg-white border border-slate-200 rounded-lg text-slate-600">#F8FAFC<br/>Slate Claro</div>
                  </div>
                  <p className="text-[10px] text-slate-550 leading-relaxed">
                    Colores de alto contraste adaptados al reglamento técnico de INDECI y señaléticas de Defensa Civil, optimizados para rescates nocturnos en áreas sin suministro eléctrico.
                  </p>
                </div>
              </div>

              {/* Business Model Canvas */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-slate-900">
                  <TrendingUp className="w-5 h-5 text-emerald-600" />
                  <h4 className="text-sm font-black uppercase tracking-wider">Business Model Canvas para Gobiernos Locales</h4>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-5 gap-3.5 text-xs">
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 shadow-sm">
                    <h5 className="font-bold text-emerald-700 mb-1 uppercase text-[9px]">Socios Clave</h5>
                    <p className="text-[10.5px] text-slate-600 leading-relaxed">
                      • INDECI / SINPAD Perú.<br/>
                      • Municipalidades Provinciales.<br/>
                      • Cuerpo de Bomberos N° 71.<br/>
                      • Pronósticos SENAMHI.
                    </p>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 shadow-sm">
                    <h5 className="font-bold text-emerald-700 mb-1 uppercase text-[9px]">Actividades Clave</h5>
                    <p className="text-[10.5px] text-slate-600 leading-relaxed">
                      • Filtrado de Spam vía Gemini AI.<br/>
                      • Actualización de capas GIS.<br/>
                      • Campañas de sensibilización.<br/>
                      • Enlace de telefonía satelital.
                    </p>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 shadow-sm">
                    <h5 className="font-bold text-emerald-700 mb-1 uppercase text-[9px]">Propuesta de Valor</h5>
                    <p className="text-[10.5px] text-slate-600 font-bold leading-relaxed">
                      Ecosistema móvil que empodera al vecino de laderas para auto-consultar el semáforo de riesgo y actuar con antelación, agilizando la toma de decisiones con IA.
                    </p>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 shadow-sm">
                    <h5 className="font-bold text-emerald-700 mb-1 uppercase text-[9px]">Relación Ciudadano</h5>
                    <p className="text-[10.5px] text-slate-600 leading-relaxed">
                      • Gamificación vecinal.<br/>
                      • Incentivos comunitarios.<br/>
                      • Transparencia de Defensa Civil.<br/>
                      • Respuesta rápida.
                    </p>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 shadow-sm">
                    <h5 className="font-bold text-emerald-700 mb-1 uppercase text-[9px]">Segmentos Clave</h5>
                    <p className="text-[10.5px] text-slate-600 leading-relaxed">
                      • Pobladores en laderas de Atumpampa y La Banda.<br/>
                      • Funcionarios de Defensa Civil y Serenazgo.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 shadow-sm">
                    <h5 className="font-bold text-emerald-700 mb-2 uppercase tracking-wide">Estructura de Costos</h5>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      • Alojamiento en la nube server-side (Cloud Run de Google Cloud).<br/>
                      • Costos API Gemini para análisis semántico automático.<br/>
                      • Equipamiento de alarmas vecinales interconectadas.
                    </p>
                  </div>
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 shadow-sm">
                    <h5 className="font-bold text-emerald-700 mb-2 uppercase tracking-wide">Estrategia Financiera & SaaS Municipal</h5>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      • <strong>Licenciamiento SaaS Gubernamental:</strong> Suscripción anual para municipalidades con acceso a mapas de calor GIS e integración con alertas SMS automáticas.<br/>
                      • <strong>Suscripción de Constructoras:</strong> Acceso a la base de datos históricos de desastres de laderas para evaluar seguridad del suelo.
                    </p>
                  </div>
                </div>
              </div>

              {/* ODS Compliance */}
              <div className="space-y-4 pt-4 border-t border-slate-200">
                <div className="flex items-center gap-2 text-slate-900">
                  <CheckCircle className="w-5 h-5 text-emerald-600" />
                  <h4 className="text-sm font-black uppercase tracking-wider">Alineamiento de Impacto Social (Objetivos ODS)</h4>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 shadow-sm">
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className="w-6 h-6 rounded bg-emerald-500 text-white font-black flex items-center justify-center text-xs">11</span>
                      <h5 className="font-bold text-slate-800">ODS 11: Ciudades Sostenibles</h5>
                    </div>
                    <p className="text-[10.5px] text-slate-600 leading-relaxed">
                      Garantiza la seguridad reduciendo drásticamente las muertes causadas por desastres naturales y promoviendo la planificación participativa del territorio.
                    </p>
                  </div>

                  <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 shadow-sm">
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className="w-6 h-6 rounded bg-emerald-600 text-white font-black flex items-center justify-center text-xs">13</span>
                      <h5 className="font-bold text-slate-800">ODS 13: Acción por el Clima</h5>
                    </div>
                    <p className="text-[10.5px] text-slate-600 leading-relaxed">
                      Suma capacidades pluviales de alerta temprana preventiva en comunidades vulnerables ante el aumento de lluvias torrenciales por cambio climático.
                    </p>
                  </div>

                  <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 shadow-sm">
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className="w-6 h-6 rounded bg-indigo-500 text-white font-black flex items-center justify-center text-xs">9</span>
                      <h5 className="font-bold text-slate-800">ODS 9: Resiliencia e Innovación</h5>
                    </div>
                    <p className="text-[10.5px] text-slate-600 leading-relaxed">
                      Introduce Inteligencia Artificial aplicada en infraestructuras de prevención para mitigar riesgos en laderas inestables.
                    </p>
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* SERVER LOGS DRAWER */}
          <div className="bg-white p-4 rounded-3xl border border-slate-200 shrink-0 shadow-sm">
            <div className="flex items-center justify-between mb-2 text-[10px]">
              <h4 className="font-black text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-emerald-600 animate-spin" />
                <span>Auditoría de Logs del Servidor y Actividad Georreferenciada</span>
              </h4>
              <span className="text-slate-400 font-bold">LDPD Perú Compliant</span>
            </div>
            
            <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 h-24 overflow-y-auto font-mono text-[9.5px] text-slate-600 space-y-1 scrollbar-thin text-left shadow-inner">
              {db?.logs.map((log, idx) => (
                <div key={idx} className="leading-snug">
                  <span className="text-slate-400">[{new Date(log.timestamp).toLocaleTimeString()}]</span>{" "}
                  <span className="text-emerald-700 font-bold">{log.author}:</span> {log.action}
                </div>
              ))}
            </div>
          </div>

        </section>

      </main>

      {/* FOOTER */}
      <footer className="h-10 border-t border-slate-200 bg-white px-6 flex items-center justify-between shrink-0 text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-auto">
        <div>&copy; 2026 Urban Alert • San Martín, Perú</div>
        <div className="hidden sm:flex gap-6 items-center">
          <span>React + Node + Tailwind + Gemini-3.5-flash</span>
          <span className="text-emerald-600">Acreditado por Defensa Civil</span>
          <span>ODS 11, 13 & 9</span>
        </div>
      </footer>

    </div>
  );
}
