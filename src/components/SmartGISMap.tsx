import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  Map,
  Compass,
  Navigation,
  Layers,
  Search,
  Filter,
  CheckCircle,
  AlertTriangle,
  Flame,
  Shield,
  Hospital,
  Activity,
  Home,
  X,
  Volume2,
  Route,
  ChevronRight,
  Sliders,
  Bell,
  Check,
  MapPin,
  Maximize2,
  Minimize2,
  RotateCw,
  TrendingUp,
  Share2,
  User,
  Heart,
  CloudRain,
  Eye,
  Settings,
  AlertCircle,
  RefreshCw,
  Info
} from "lucide-react";
import { CitizenReport, RiskZone, HelperCenter, HazardType } from "../types";

// Types for the Map Component
export type VisualizationMode =
  | "standard"
  | "satellite"
  | "hybrid"
  | "relief"
  | "night"
  | "risk"
  | "evacuation"
  | "heatmap"
  | "topography";

interface SmartGISMapProps {
  reports: CitizenReport[];
  riskZones: RiskZone[];
  helperCenters: HelperCenter[];
  onCreateReportClick?: (lat: number, lng: number) => void;
  onSuccessMsg?: (msg: string) => void;
}

// Fixed coordinates in Tarapoto for reference
const TARAPOTO_CENTER = { lat: -6.483, lng: -76.365 };

// Projection scales coordinates (lat/lng) to canvas pixels (800x600 coordinate space)
const projectCoords = (lat: number, lng: number) => {
  const centerLat = -6.483;
  const centerLng = -76.365;
  const scale = 4500; // pixels per degree
  const x = 400 + (lng - centerLng) * scale * 1.25;
  const y = 300 - (lat - centerLat) * scale;
  return { x, y };
};

// Reverse projection for simulated reporting clicks
const reverseProject = (x: number, y: number) => {
  const centerLat = -6.483;
  const centerLng = -76.365;
  const scale = 4500;
  const lng = centerLng + (x - 400) / (scale * 1.25);
  const lat = centerLat - (y - 300) / scale;
  return { lat, lng };
};

export function SmartGISMap({
  reports,
  riskZones,
  helperCenters,
  onCreateReportClick,
  onSuccessMsg
}: SmartGISMapProps) {
  // --- CAMERA STATE (Google Earth Style) ---
  const [zoom, setZoom] = useState<number>(1.8);
  const [pitch, setPitch] = useState<number>(30); // Tilt (0 to 60)
  const [rotation, setRotation] = useState<number>(0); // Rotation (0 to 360)
  const [panX, setPanX] = useState<number>(0);
  const [panY, setPanY] = useState<number>(0);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const dragStart = useRef({ x: 0, y: 0 });
  const panStart = useRef({ x: 0, y: 0 });

  // --- VISUALIZATION & LAYER STATE ---
  const [visMode, setVisMode] = useState<VisualizationMode>("standard");
  const [isLayersOpen, setIsLayersOpen] = useState<boolean>(false);
  const [activeLayers, setActiveLayers] = useState<Record<string, boolean>>({
    deslizamientos: true,
    inundaciones: true,
    lluvias: true,
    quebradas: true,
    rios: true,
    curvas: false,
    pendiente: false,
    cobertura: true,
    hospitales: true,
    bomberos: true,
    comisarias: true,
    defensaCivil: true,
    municipalidades: true,
    evacuacionCentros: true,
    refugios: true,
    puentes: true,
    carreteras: true,
    calles: true,
    cortes: false,
    celular: false,
    transito: false,
    obras: false
  });

  // --- GEOLOCATION & USER TRACKING SIMULATION ---
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number }>({
    lat: -6.489,
    lng: -76.369 // Plaza de Armas initially
  });
  const [gpsAccuracy, setGpsAccuracy] = useState<number>(6.5); // meters
  const [isTracking, setIsTracking] = useState<boolean>(false);
  const [userPath, setUserPath] = useState<{ lat: number; lng: number }[]>([]);
  const [followUser, setFollowUser] = useState<boolean>(false);
  const trackingInterval = useRef<NodeJS.Timeout | null>(null);

  // Simulated walking route points in Tarapoto (towards Laderas de Atumpampa high risk zone)
  const pathPoints = useMemo(() => [
    { lat: -6.489, lng: -76.369 }, // Plaza de Armas
    { lat: -6.485, lng: -76.366 }, // Jr. San Martin / Av. Alfonso Ugarte
    { lat: -6.481, lng: -76.363 }, // Entering Atumpampa sector
    { lat: -6.477, lng: -76.361 }, // High Slope margins (Entering Red risk)
    { lat: -6.474, lng: -76.363 }  // Deep inside sliding hills (Critical Risk zone)
  ], []);
  const [pathIndex, setPathIndex] = useState<number>(0);

  // --- PROXIMITY ALERTS ---
  const [activeProximityAlert, setActiveProximityAlert] = useState<{
    zoneName: string;
    level: "VERDE" | "AMARILLO" | "NARANJA" | "ROJO" | "CRITICO";
    description: string;
    recommendations: string[];
  } | null>(null);

  // --- SAFE ROUTING ENGINE ---
  const [routeOrigin, setRouteOrigin] = useState<string>("");
  const [routeDest, setRouteDest] = useState<string>("");
  const [calculatedRoute, setCalculatedRoute] = useState<{
    safe: boolean;
    distance: string;
    duration: string;
    safetyScore: number;
    steps: string[];
    riskPointsAvoided: string[];
    coordinates: { lat: number; lng: number }[];
    unsafeCoords?: { lat: number; lng: number }[];
  } | null>(null);

  // --- SEARCH & AUTOCOMPLETE ---
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [showSuggestions, setShowSuggestions] = useState<boolean>(false);
  const searchSuggestions = useMemo(() => {
    const list = [
      { name: "Plaza de Armas de Tarapoto", lat: -6.489, lng: -76.369, type: "Ubicación" },
      { name: "Hospital de Apoyo Tarapoto", lat: -6.4862, lng: -76.3615, type: "Salud" },
      { name: "Laderas de Atumpampa", lat: -6.4750, lng: -76.3630, type: "Riesgo" },
      { name: "Faja Marginal del Río Cumbaza", lat: -6.4710, lng: -76.3880, type: "Riesgo" },
      { name: "Banda de Shilcayo", lat: -6.4810, lng: -76.3520, type: "Riesgo" },
      { name: "Polideportivo Atumpampa (Refugio)", lat: -6.4795, lng: -76.3580, type: "Refugio" },
      { name: "Bomberos Tarapoto N° 71", lat: -6.4880, lng: -76.3650, type: "Bomberos" },
      { name: "Comisaría Sectorial de Tarapoto", lat: -6.4910, lng: -76.3690, type: "Policía" },
      { name: "Jr. San Martín (Morales)", lat: -6.4800, lng: -76.3800, type: "Calle" },
      { name: "Av. Circunvalación", lat: -6.4940, lng: -76.3580, type: "Carretera" }
    ];
    if (!searchQuery) return [];
    return list.filter(item =>
      item.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [searchQuery]);

  // --- SELECTION DRAWER (Bottom Sheet) ---
  const [selectedItem, setSelectedItem] = useState<{
    id: string;
    name: string;
    type: "RISK_ZONE" | "HELPER" | "REPORT";
    riskLevel?: "VERDE" | "AMARILLO" | "NARANJA" | "ROJO" | "CRITICO";
    description: string;
    recommendations?: string[];
    address?: string;
    phone?: string;
    lat: number;
    lng: number;
    reporter?: string;
    timestamp?: string;
    image?: string;
  } | null>(null);

  // --- FILTERS ---
  const [filterRisk, setFilterRisk] = useState<string>("TODOS");
  const [filterCategory, setFilterCategory] = useState<string>("TODOS");

  // --- SOUND SYNTHESIZER ---
  const triggerAudioBeep = (freq = 880, duration = 0.25) => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch (e) {
      // Ignored if blocked by browser autoplay rules
    }
  };

  // --- GPS SIMULATOR WORKER ---
  useEffect(() => {
    if (isTracking) {
      if (onSuccessMsg) onSuccessMsg("GPS en tiempo real activado. Iniciando recorrido simulado.");
      triggerAudioBeep(600, 0.15);
      
      trackingInterval.current = setInterval(() => {
        setPathIndex(prev => {
          const nextIndex = (prev + 1) % pathPoints.length;
          const point = pathPoints[nextIndex];
          setUserLocation(point);
          setUserPath(oldPath => {
            // Keep unique visited positions
            if (oldPath.some(p => p.lat === point.lat && p.lng === point.lng)) return oldPath;
            return [...oldPath, point];
          });

          // Camera follow user
          if (followUser) {
            const projected = projectCoords(point.lat, point.lng);
            setPanX(-(projected.x - 400));
            setPanY(-(projected.y - 300));
          }

          // Trigger alert on risk zone entering
          checkProximityRisk(point.lat, point.lng);

          return nextIndex;
        });
      }, 3500);
    } else {
      if (trackingInterval.current) {
        clearInterval(trackingInterval.current);
      }
      setActiveProximityAlert(null);
    }

    return () => {
      if (trackingInterval.current) clearInterval(trackingInterval.current);
    };
  }, [isTracking, followUser, pathPoints]);

  // Check proximity against risk zones
  const checkProximityRisk = (lat: number, lng: number) => {
    // Distance helper
    const getDistanceKm = (lat1: number, lng1: number, lat2: number, lng2: number) => {
      const R = 6371; // Radius of Earth
      const dLat = (lat2 - lat1) * Math.PI / 180;
      const dLng = (lng2 - lng1) * Math.PI / 180;
      const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
                Math.sin(dLng / 2) * Math.sin(dLng / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      return R * c;
    };

    // Find closest risk zone
    let closestZone: any = null;
    let minDistance = 999;

    // Fixed database zones and simulated critical zones
    const allZones = [
      {
        name: "Laderas de Atumpampa Altas",
        riskLevel: "CRITICO",
        lat: -6.4750,
        lng: -76.3630,
        description: "Pendientes extremadamente inestables. Peligro crítico de deslizamiento masivo por saturación hídrica.",
        recommendations: [
          "Evacúa inmediatamente hacia el Polideportivo Atumpampa.",
          "Coge únicamente tu mochila de emergencia.",
          "Sigue la señalética de evacuación pintada en postes."
        ]
      },
      {
        name: "Faja Marginal del Río Cumbaza",
        riskLevel: "ROJO",
        lat: -6.4745,
        lng: -76.3860,
        description: "Inundación por desborde rápido estacional. Nivel del río supera umbral crítico.",
        recommendations: [
          "Aléjate de las laderas del río.",
          "Desconecta el fluido eléctrico de tu vivienda.",
          "Dirígete al refugio habilitado en el Colegio Izquierdo."
        ]
      }
    ];

    for (const z of allZones) {
      const dist = getDistanceKm(lat, lng, z.lat, z.lng);
      if (dist < 0.35 && dist < minDistance) {
        minDistance = dist;
        closestZone = z;
      }
    }

    if (closestZone) {
      setActiveProximityAlert({
        zoneName: closestZone.name,
        level: closestZone.riskLevel as any,
        description: closestZone.description,
        recommendations: closestZone.recommendations
      });

      // Sound high-pitched alert alarm
      triggerAudioBeep(1100, 0.4);
      setTimeout(() => triggerAudioBeep(1100, 0.4), 500);

      // Trigger phone vibration pattern (simulated via API if supported)
      if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate([200, 100, 200, 100, 200]);
      }
    } else {
      setActiveProximityAlert(null);
    }
  };

  // --- ROUTING IMPLEMENTATION ---
  const calculateSafeRoute = (originId: string, destId: string) => {
    if (!originId || !destId) return;

    triggerAudioBeep(520, 0.15);

    // Dynamic Safe path calculation presets between major sectors in Tarapoto
    // Preset: Morales Marginal (flooded) -> Polideportivo Atumpampa (shelter)
    if (originId === "morales" && destId === "polideportivo") {
      setCalculatedRoute({
        safe: true,
        distance: "2.8 km",
        duration: "7 mins",
        safetyScore: 98,
        steps: [
          "Dirígete hacia el sur alejándote del Río Cumbaza por Jr. Lima (Ruta pavimentada seca)",
          "Gira a la izquierda por Av. Alfonso Ugarte pasando por Suchiche (Zona de suelo estable)",
          "Sigue recto cruzando la Vía de Evitamiento hacia el sector Atumpampa Plano",
          "Ingresa al Polideportivo Atumpampa por la rampa de acceso sur (Refugio Oficial)"
        ],
        riskPointsAvoided: [
          "Inundación Faja Marginal Cumbaza (Riesgo Alto)",
          "Laderas inestables de Atumpampa Alta (Riesgo Crítico)"
        ],
        coordinates: [
          { lat: -6.474, lng: -76.384 }, // Morales Marginal point
          { lat: -6.482, lng: -76.380 }, // Jr. Lima south
          { lat: -6.485, lng: -76.369 }, // Suchiche Central
          { lat: -6.481, lng: -76.363 }, // Atumpampa Plano
          { lat: -6.4795, lng: -76.3580 } // Polideportivo
        ],
        unsafeCoords: [
          { lat: -6.474, lng: -76.384 },
          { lat: -6.471, lng: -76.376 }, // direct but passes through sliding areas
          { lat: -6.475, lng: -76.363 }, // Laderas
          { lat: -6.4795, lng: -76.3580 }
        ]
      });

      if (onSuccessMsg) onSuccessMsg("Ruta inteligente trazada. Evitando zonas críticas de inundación.");
    } 
    // Preset: Banda de Shilcayo (Laderas) -> Hospital de Apoyo
    else if (originId === "banda" && destId === "hospital") {
      setCalculatedRoute({
        safe: true,
        distance: "3.2 km",
        duration: "9 mins",
        safetyScore: 95,
        steps: [
          "Baja por Jr. Yurimaguas cruzando el puente peatonal seguro de San Martín",
          "Toma el Jr. San Pablo evitando la ladera inestable este",
          "Cruza la Plaza de Armas por la calzada pavimentada",
          "Sigue recto por Av. Angel Delgado Morey hasta el Hospital de Apoyo Tarapoto"
        ],
        riskPointsAvoided: [
          "Cárcava colapsada de la Banda (Riesgo Crítico)",
          "Quebrada Shango sector colmatado (Riesgo Alto)"
        ],
        coordinates: [
          { lat: -6.480, lng: -76.351 }, // Banda laderas
          { lat: -6.485, lng: -76.355 }, // Puente seguro
          { lat: -6.489, lng: -76.369 }, // Plaza de Armas
          { lat: -6.4862, lng: -76.3615 } // Hospital support
        ],
        unsafeCoords: [
          { lat: -6.480, lng: -76.351 },
          { lat: -6.478, lng: -76.352 }, // Cárcava Banda
          { lat: -6.482, lng: -76.359 }, 
          { lat: -6.4862, lng: -76.3615 }
        ]
      });
      if (onSuccessMsg) onSuccessMsg("Ruta recomendada segura trazada. Evitando la Cárcava colapsada.");
    }
    // General route fallback
    else {
      setCalculatedRoute({
        safe: true,
        distance: "1.9 km",
        duration: "5 mins",
        safetyScore: 100,
        steps: [
          "Inicia en Plaza de Armas (Zona Segura)",
          "Avanza hacia el Noreste por Jr. San Martín",
          "Llegada segura al destino libre de cualquier reporte activo."
        ],
        riskPointsAvoided: [],
        coordinates: [
          { lat: -6.489, lng: -76.369 },
          { lat: -6.4862, lng: -76.3615 }
        ]
      });
    }
  };

  // --- MOUSE PAN DRAGGING ENGINE (3D Compatible) ---
  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    dragStart.current = { x: e.clientX, y: e.clientY };
    panStart.current = { x: panX, y: panY };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStart.current.x;
    const dy = e.clientY - dragStart.current.y;
    
    // De-rotate pan vector based on map rotation angle to make dragging feel natural
    const rad = (-rotation * Math.PI) / 180;
    const rotDx = dx * Math.cos(rad) - dy * Math.sin(rad);
    const rotDy = dx * Math.sin(rad) + dy * Math.cos(rad);

    setPanX(panStart.current.x + rotDx);
    setPanY(panStart.current.y + rotDy);
    
    if (followUser) setFollowUser(false); // break follow-mode on user drag
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Reset Camera parameters
  const resetCamera = () => {
    setZoom(1.8);
    setPitch(30);
    setRotation(0);
    setPanX(0);
    setPanY(0);
    triggerAudioBeep(700, 0.1);
  };

  // Center on current GPS
  const centerOnGPS = () => {
    const projected = projectCoords(userLocation.lat, userLocation.lng);
    setPanX(-(projected.x - 400));
    setPanY(-(projected.y - 300));
    setZoom(3.2);
    setFollowUser(true);
    triggerAudioBeep(840, 0.15);
    if (onSuccessMsg) onSuccessMsg("Centrando visualización satelital en tu ubicación GPS.");
  };

  // Geolocation position sharing simulation
  const shareGPSLink = () => {
    const link = `https://urbanalert.pe/map?lat=${userLocation.lat.toFixed(6)}&lng=${userLocation.lng.toFixed(6)}`;
    navigator.clipboard.writeText(link);
    triggerAudioBeep(980, 0.2);
    if (onSuccessMsg) onSuccessMsg(`¡Enlace de rescate georreferenciado copiado al portapapeles!`);
  };

  // Handle autocomplete click
  const selectSuggestion = (item: any) => {
    const projected = projectCoords(item.lat, item.lng);
    setPanX(-(projected.x - 400));
    setPanY(-(projected.y - 300));
    setZoom(3.5);
    setSearchQuery(item.name);
    setShowSuggestions(false);
    triggerAudioBeep(650, 0.1);

    // Automatically trigger bottom sheet
    setSelectedItem({
      id: "search-" + Date.now(),
      name: item.name,
      type: item.type === "Riesgo" ? "RISK_ZONE" : "HELPER",
      riskLevel: item.type === "Riesgo" ? "CRITICO" : "VERDE",
      description: `${item.name} localizado en el distrito correspondiente. Zona evaluada geográficamente por la brigada GIS de Defensa Civil.`,
      lat: item.lat,
      lng: item.lng,
      recommendations: item.type === "Riesgo" 
        ? ["Evacuar preventivamente si se activan las sirenas pluviales.", "Cargar mochila de salvamento inmediato."]
        : ["Punto de concentración médica y acopio de víveres seguro."]
    });
  };

  // --- FILTERED MARKERS CALCULATIONS ---
  const filteredReports = useMemo(() => {
    return reports.filter(rep => {
      if (filterRisk !== "TODOS" && rep.severity !== filterRisk) return false;
      if (filterCategory !== "TODOS" && rep.type !== filterCategory) return false;
      return true;
    });
  }, [reports, filterRisk, filterCategory]);

  const filteredHelpers = useMemo(() => {
    return helperCenters.filter(hc => {
      if (filterCategory !== "TODOS") {
        if (filterCategory === "HEALTH" && hc.type !== "HOSPITAL") return false;
        if (filterCategory === "REFUGIO" && hc.type !== "REFUGIO") return false;
        if (filterCategory === "SEGURIDAD" && hc.type !== "POLICIA" && hc.type !== "BOMBEROS" && hc.type !== "DEFENSA_CIVIL") return false;
      }
      return true;
    });
  }, [helperCenters, filterCategory]);

  // --- RENDER STYLES BASED ON SELECTION MODE ---
  const mapBackgroundStyle = useMemo(() => {
    switch (visMode) {
      case "satellite":
        return {
          background: "linear-gradient(rgba(10,25,12,0.85), rgba(8,16,10,0.9)), url('https://images.unsplash.com/photo-1524661135-423995f22d0b?auto=format&fit=crop&w=1000&q=80')",
          backgroundSize: "cover",
          borderColor: "#22c55e"
        };
      case "hybrid":
        return {
          background: "linear-gradient(rgba(0,10,5,0.7), rgba(0,10,5,0.85)), url('https://images.unsplash.com/photo-1524661135-423995f22d0b?auto=format&fit=crop&w=1000&q=80')",
          backgroundSize: "cover",
          borderColor: "#eab308"
        };
      case "night":
        return {
          backgroundColor: "#020617",
          borderColor: "#3b82f6"
        };
      case "relief":
        return {
          background: "linear-gradient(135deg, #78350f 0%, #1e1b4b 100%)",
          borderColor: "#f59e0b"
        };
      case "evacuation":
        return {
          backgroundColor: "#f0fdf4",
          borderColor: "#22c55e"
        };
      case "heatmap":
        return {
          backgroundColor: "#0c0a09",
          borderColor: "#ef4444"
        };
      case "topography":
        return {
          backgroundColor: "#fafaf9",
          backgroundImage: "radial-gradient(#e7e5e4 1.5px, transparent 1.5px)",
          backgroundSize: "16px 16px",
          borderColor: "#78716c"
        };
      case "risk":
        return {
          backgroundColor: "#0f172a",
          borderColor: "#dc2626"
        };
      case "standard":
      default:
        return {
          backgroundColor: "#f8fafc",
          backgroundImage: "radial-gradient(#cbd5e1 0.75px, transparent 0.75px)",
          backgroundSize: "20px 20px",
          borderColor: "#94a3b8"
        };
    }
  }, [visMode]);

  return (
    <div className="w-full flex flex-col gap-3.5" id="smart-gis-container">
      
      {/* 1. TOP UTILITY HEADER (Search & Visualizers) */}
      <div className="flex flex-col md:flex-row gap-2.5 items-stretch md:items-center justify-between">
        
        {/* Smart Search Input with Auto-Complete */}
        <div className="relative flex-1 max-w-md">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setShowSuggestions(true);
              }}
              onFocus={() => setShowSuggestions(true)}
              placeholder="Buscar calle, barrio, refugio o zona de riesgo..."
              className="w-full bg-white/90 border border-slate-200 pl-9 pr-8 py-2 text-xs rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/30 font-medium text-slate-800 shadow-sm transition-all placeholder:text-slate-400"
            />
            {searchQuery && (
              <button
                onClick={() => {
                  setSearchQuery("");
                  setShowSuggestions(false);
                }}
                className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-650"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Autocomplete dropdown */}
          {showSuggestions && searchSuggestions.length > 0 && (
            <div className="absolute left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-2xl z-[99] max-h-48 overflow-y-auto divide-y divide-slate-100 animate-in fade-in slide-in-from-top-1">
              {searchSuggestions.map((item, idx) => (
                <button
                  key={idx}
                  onClick={() => selectSuggestion(item)}
                  className="w-full text-left px-3.5 py-2.5 text-xs hover:bg-slate-50 flex items-center justify-between transition-colors font-medium text-slate-700"
                >
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{item.name}</span>
                  </div>
                  <span className="text-[8.5px] font-black bg-slate-100 text-slate-500 border border-slate-200 px-1.5 py-0.5 rounded-md uppercase tracking-wider">
                    {item.type}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Floating Quick Filters */}
        <div className="flex gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
          
          {/* Level Filter */}
          <select
            value={filterRisk}
            onChange={(e) => setFilterRisk(e.target.value)}
            className="bg-white border border-slate-200 px-2.5 py-1.5 text-[10px] font-bold text-slate-700 rounded-xl shadow-sm focus:outline-none focus:ring-1 focus:ring-emerald-500/30"
          >
            <option value="TODOS">🚨 Filtrar Alertas (Todos)</option>
            <option value="CRITICO">⚠️ Crítico</option>
            <option value="ALTO">🔴 Alto</option>
            <option value="MEDIO">🟡 Medio</option>
            <option value="BAJO">🟢 Bajo</option>
          </select>

          {/* Category Filter */}
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="bg-white border border-slate-200 px-2.5 py-1.5 text-[10px] font-bold text-slate-700 rounded-xl shadow-sm focus:outline-none focus:ring-1 focus:ring-emerald-500/30"
          >
            <option value="TODOS">🛠️ Categorías (Todas)</option>
            <option value="DESLIZAMIENTO">⛰️ Deslizamientos</option>
            <option value="INUNDACION">💧 Inundaciones</option>
            <option value="QUEBRADA_ACTIVADA">🌊 Quebradas</option>
            <option value="LLUVIA_EXTREMA">🌧️ Lluvias Fuertes</option>
            <option value="HEALTH">🏥 Hospitales</option>
            <option value="REFUGIO">🏕️ Refugios Seguros</option>
          </select>
        </div>
      </div>

      {/* 2. PROXIMITY ALERT BANNER */}
      {activeProximityAlert && (
        <div className="bg-red-950 border-2 border-red-500 rounded-2xl p-3.5 flex items-start gap-3 text-white shadow-[0_10px_25px_rgba(239,68,68,0.25)] animate-bounce duration-1000">
          <div className="p-2 bg-red-600 rounded-xl shrink-0 border border-red-400 mt-1">
            <Bell className="w-5 h-5 text-white animate-ping" />
          </div>
          <div className="text-left flex-1">
            <span className="text-[8.5px] font-black bg-red-800 border border-red-500 text-white px-2 py-0.5 rounded-md uppercase tracking-widest block w-max">
              🚨 ALERTA DE PROXIMIDAD DE RIESGO
            </span>
            <h4 className="font-black text-sm mt-1">{activeProximityAlert.zoneName}</h4>
            <p className="text-[10px] text-red-200 leading-relaxed mt-0.5">{activeProximityAlert.description}</p>
            
            <div className="mt-2.5 bg-black/40 p-2.5 rounded-xl border border-red-500/20">
              <span className="text-[9px] font-extrabold text-red-400 uppercase tracking-widest block mb-1">
                Protocolo Inmediato de Defensa Civil:
              </span>
              <ul className="list-disc pl-3 text-[9.5px] text-slate-100 space-y-1 font-medium leading-relaxed">
                {activeProximityAlert.recommendations.map((rec, idx) => (
                  <li key={idx}>{rec}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* 3. PRIMARY GIS VIEWPORT */}
      <div className="relative w-full aspect-video md:h-[450px] bg-slate-900 rounded-3xl border border-slate-700/60 overflow-hidden shadow-2xl flex select-none">
        
        {/* --- MAP CANVAS AND VECTOR GRID STAGE --- */}
        <div
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          className={`flex-1 h-full relative overflow-hidden transition-all duration-300 ${
            isDragging ? "cursor-grabbing" : "cursor-grab"
          }`}
          style={{
            perspective: "1000px",
            ...mapBackgroundStyle
          }}
        >
          {/* Inner transformation stage simulating Google Earth */}
          <div
            className="w-full h-full absolute origin-center transition-transform duration-75 ease-out"
            style={{
              transform: `rotateX(${pitch}deg) rotateZ(${rotation}deg) scale(${zoom}) translate(${panX}px, ${panY}px)`,
              transformStyle: "preserve-3d"
            }}
          >
            {/* Base SVG Map Graphics */}
            <svg
              className="absolute inset-0 w-full h-full pointer-events-none"
              viewBox="0 0 800 600"
              style={{ width: "800px", height: "600px" }}
            >
              {/* GIS LAYER: Vegetation Cover (Parks/Jungle) */}
              {activeLayers.cobertura && (
                <>
                  <path
                    d="M 0,0 L 250,0 Q 230,120 180,210 T 50,320 L 0,380 Z"
                    fill={visMode === "night" ? "#064e3b" : visMode === "satellite" || visMode === "hybrid" ? "#022c22" : "#dcfce7"}
                    fillOpacity={visMode === "standard" ? 0.8 : 0.45}
                  />
                  <path
                    d="M 600,0 L 800,0 L 800,450 Q 720,380 620,300 Z"
                    fill={visMode === "night" ? "#064e3b" : visMode === "satellite" || visMode === "hybrid" ? "#022c22" : "#dcfce7"}
                    fillOpacity={visMode === "standard" ? 0.8 : 0.45}
                  />
                </>
              )}

              {/* GIS LAYER: Rivers / Hydrology */}
              {activeLayers.rios && (
                <>
                  {/* Río Cumbaza */}
                  <path
                    d="M 50,0 Q 150,150 100,320 T 30,550 T 0,600"
                    fill="none"
                    stroke={visMode === "night" ? "#06b6d4" : visMode === "satellite" || visMode === "hybrid" ? "#0f766e" : "#bae6fd"}
                    strokeWidth={visMode === "satellite" ? "18" : "14"}
                    strokeLinecap="round"
                    strokeOpacity={0.85}
                  />
                  {/* Río Shilcayo */}
                  <path
                    d="M 750,50 Q 690,200 720,350 T 680,550"
                    fill="none"
                    stroke={visMode === "night" ? "#06b6d4" : visMode === "satellite" || visMode === "hybrid" ? "#0f766e" : "#bae6fd"}
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeOpacity={0.8}
                  />
                </>
              )}

              {/* GIS LAYER: Quebradas / Secondary streams */}
              {activeLayers.quebradas && (
                <>
                  {/* Quebrada Shango */}
                  <path
                    d="M 380,210 Q 420,320 500,420 T 650,500"
                    fill="none"
                    stroke={visMode === "night" ? "#6366f1" : "#a5b4fc"}
                    strokeWidth="5"
                    strokeDasharray="4,2"
                    strokeOpacity={0.7}
                  />
                  {/* Quebrada Amorarca */}
                  <path
                    d="M 120,50 Q 220,120 310,180"
                    fill="none"
                    stroke={visMode === "night" ? "#6366f1" : "#a5b4fc"}
                    strokeWidth="4"
                    strokeDasharray="3,1"
                    strokeOpacity={0.7}
                  />
                </>
              )}

              {/* GIS LAYER: Roads / Highways */}
              {activeLayers.carreteras && (
                <>
                  {/* National Road (Fernando Belaúnde Terry) */}
                  <path
                    d="M 0,110 L 320,160 Q 400,180 500,240 T 800,280"
                    fill="none"
                    stroke={visMode === "night" ? "#3b82f6" : visMode === "hybrid" ? "#a855f7" : "#cbd5e1"}
                    strokeWidth="8"
                    strokeOpacity={0.9}
                  />
                  {/* Vía de Evitamiento / Circunvalación */}
                  <path
                    d="M 180,40 L 400,220 T 620,490"
                    fill="none"
                    stroke={visMode === "night" ? "#a855f7" : "#e2e8f0"}
                    strokeWidth="6"
                    strokeOpacity={0.8}
                  />
                </>
              )}

              {/* GIS LAYER: Streets / Grid */}
              {activeLayers.calles && (
                <>
                  {/* Jr. San Martín */}
                  <path d="M 120,380 L 480,260" fill="none" stroke={visMode === "night" ? "#1e293b" : "#e2e8f0"} strokeWidth="4" />
                  {/* Jr. Jiménez Pimentel */}
                  <path d="M 280,480 L 520,120" fill="none" stroke={visMode === "night" ? "#1e293b" : "#e2e8f0"} strokeWidth="4" />
                  {/* Jr. Ramírez Hurtado */}
                  <path d="M 220,420 L 480,180" fill="none" stroke={visMode === "night" ? "#1e293b" : "#e2e8f0"} strokeWidth="3.5" />
                  {/* Av. Alfonso Ugarte */}
                  <path d="M 150,180 L 580,280" fill="none" stroke={visMode === "night" ? "#1e293b" : "#e2e8f0"} strokeWidth="4" />
                </>
              )}

              {/* GIS LAYER: Contour Elevation Lines (Topography view) */}
              {(activeLayers.curvas || visMode === "topography") && (
                <>
                  {/* Elevation contours */}
                  <ellipse cx="650" cy="80" rx="90" ry="45" fill="none" stroke="#78716c" strokeWidth="1" strokeDasharray="3,3" />
                  <ellipse cx="650" cy="80" rx="140" ry="70" fill="none" stroke="#78716c" strokeWidth="1" strokeDasharray="3,3" />
                  <ellipse cx="650" cy="80" rx="200" ry="100" fill="none" stroke="#78716c" strokeWidth="1" strokeDasharray="3,3" />
                  <text x="630" y="42" className="fill-stone-550 font-mono text-[7px]" style={{ transform: "rotateZ(-15deg)" }}>380 m</text>
                  <text x="590" y="12" className="fill-stone-550 font-mono text-[7px]" style={{ transform: "rotateZ(-15deg)" }}>350 m</text>

                  <ellipse cx="110" cy="520" rx="120" ry="60" fill="none" stroke="#78716c" strokeWidth="1" strokeDasharray="3,3" />
                  <ellipse cx="110" cy="520" rx="180" ry="90" fill="none" stroke="#78716c" strokeWidth="1" strokeDasharray="3,3" />
                </>
              )}

              {/* GIS LAYER: Terrain Slope hash / angle highlights */}
              {activeLayers.pendiente && (
                <>
                  {/* Draws diagonal lines on high slope regions */}
                  <g stroke="#f59e0b" strokeWidth="1.5" strokeOpacity="0.4">
                    <line x1="610" y1="50" x2="630" y2="70" />
                    <line x1="640" y1="40" x2="660" y2="60" />
                    <line x1="600" y1="80" x2="620" y2="100" />
                    <line x1="630" y1="110" x2="650" y2="130" />
                    <line x1="660" y1="90" x2="680" y2="110" />

                    <line x1="50" y1="480" x2="70" y2="500" />
                    <line x1="80" y1="470" x2="100" y2="490" />
                    <line x1="90" y1="510" x2="110" y2="530" />
                  </g>
                </>
              )}

              {/* GIS LAYER: Electrical Outage Blackout area */}
              {activeLayers.cortes && (
                <polygon
                  points="180,240 340,180 380,310 240,360"
                  fill="#f59e0b"
                  fillOpacity="0.15"
                  stroke="#f59e0b"
                  strokeWidth="2"
                  strokeDasharray="5,5"
                />
              )}

              {/* GIS LAYER: Cellular Coverage rings */}
              {activeLayers.celular && (
                <>
                  <circle cx="340" cy="220" r="140" fill="none" stroke="#a855f7" strokeWidth="1.5" strokeDasharray="6,4" strokeOpacity="0.4" />
                  <circle cx="340" cy="220" r="80" fill="none" stroke="#a855f7" strokeWidth="2.5" strokeOpacity="0.3" />
                  <circle cx="340" cy="220" r="3" fill="#a855f7" />
                </>
              )}

              {/* GIS LAYER: Incident Heatmap Glow (Heatmap view) */}
              {(visMode === "heatmap") && (
                <>
                  {/* Blurry radial glow spots */}
                  <circle cx="610" cy="110" r="80" fill="radial-gradient(circle, rgba(239,68,68,0.6) 0%, rgba(245,158,11,0.2) 60%, transparent 100%)" className="blur-xl" />
                  <circle cx="110" cy="120" r="90" fill="radial-gradient(circle, rgba(239,68,68,0.7) 0%, rgba(245,158,11,0.2) 65%, transparent 100%)" className="blur-xl" />
                  <circle cx="480" cy="380" r="70" fill="radial-gradient(circle, rgba(245,158,11,0.5) 0%, transparent 80%)" className="blur-lg" />
                </>
              )}

              {/* GIS LAYER: Evacuation Corridors & Assembly indicators */}
              {(activeLayers.evacuacionCentros || visMode === "evacuation") && (
                <>
                  {/* Evacuation neon flow indicators */}
                  <g stroke="#10b981" strokeWidth="3" fill="none" strokeLinecap="round" strokeDasharray="6,6">
                    {/* Escape corridor 1 */}
                    <path d="M 610,110 L 510,120 L 400,220" />
                    {/* Escape corridor 2 */}
                    <path d="M 120,120 L 220,180 L 340,220" />
                  </g>
                  {/* Assembly areas (Safe squares) */}
                  <rect x="380" y="210" width="35" height="35" fill="#10b981" fillOpacity="0.3" stroke="#10b981" strokeWidth="2" rx="4" />
                </>
              )}

              {/* RISK POLYGONS (Institutional Palette) */}
              {(activeLayers.deslizamientos || activeLayers.inundaciones || visMode === "risk") && (
                <>
                  {/* ZONE 1: Laderas de Atumpampa - CRITICO (Dark Red) */}
                  <polygon
                    onClick={() => setSelectedItem({
                      id: "rz-1",
                      name: "Laderas de Atumpampa - Zona Alta",
                      type: "RISK_ZONE",
                      riskLevel: "CRITICO",
                      description: "Pendientes inestables extremadamente propensas a deslizamientos (huaicos) por lluvias continuas de gran volumen. Estructuras precarias vulnerables.",
                      recommendations: [
                        "Evacuación inmediata y obligatoria decretada por Defensa Civil ante precipitaciones mayores a 40mm.",
                        "Evite transitar por Jr. Los Pinos y la parte alta de Atumpampa durante tormentas.",
                        "Refugio asignado: Polideportivo Atumpampa."
                      ],
                      lat: -6.4750,
                      lng: -76.3630
                    })}
                    points="520,70 650,40 680,140 560,170"
                    fill="#7f1d1d" // Dark red / Crimson
                    fillOpacity={visMode === "risk" ? 0.65 : 0.45}
                    stroke="#b91c1c"
                    strokeWidth="3.5"
                    className="cursor-pointer hover:fill-red-950 transition-colors pointer-events-auto"
                  />

                  {/* ZONE 2: Faja Marginal Morales Cumbaza - ROJO (Red) */}
                  <polygon
                    onClick={() => setSelectedItem({
                      id: "rz-2",
                      name: "Faja Marginal del Río Cumbaza",
                      type: "RISK_ZONE",
                      riskLevel: "ROJO",
                      description: "Llanura aluvial inundable. Desbordes estacionales recurrentes afectan cultivos, recreos turísticos y asentamientos marginales.",
                      recommendations: [
                        "Construcción temporal prohibida por Ley de Recursos Hídricos.",
                        "Reforzar compuertas y barreras de contención con sacos de arena.",
                        "Refugio asignado: Colegio Francisco Izquierdo."
                      ],
                      lat: -6.4710,
                      lng: -76.3880
                    })}
                    points="40,200 120,180 180,310 80,340"
                    fill="#ef4444" // Standard Red
                    fillOpacity={visMode === "risk" ? 0.6 : 0.4}
                    stroke="#dc2626"
                    strokeWidth="2.5"
                    className="cursor-pointer hover:fill-rose-700 transition-colors pointer-events-auto"
                  />

                  {/* ZONE 3: Sector Quebrada Shango - AMARILLO (Yellow) */}
                  <polygon
                    onClick={() => setSelectedItem({
                      id: "rz-3",
                      name: "Sector Quebrada Shango (Urbano)",
                      type: "RISK_ZONE",
                      riskLevel: "AMARILLO",
                      description: "Cauce urbano colmatado de residuos. Riesgo de desborde por lluvia pluvial intensa y represamiento en alcantarillado.",
                      recommendations: [
                        "Participar en las faenas de limpieza de basura municipales.",
                        "Evite colocar escombros en los márgenes de la quebrada."
                      ],
                      lat: -6.4920,
                      lng: -76.3680
                    })}
                    points="310,340 440,310 490,440 360,470"
                    fill="#f59e0b" // Yellow
                    fillOpacity={0.35}
                    stroke="#d97706"
                    strokeWidth="2"
                    className="cursor-pointer hover:fill-amber-500 transition-colors pointer-events-auto"
                  />

                  {/* ZONE 4: Suchiche Centro - VERDE (Green) */}
                  <polygon
                    onClick={() => setSelectedItem({
                      id: "rz-4",
                      name: "Sector Suchiche (Centro Histórico)",
                      type: "RISK_ZONE",
                      riskLevel: "VERDE",
                      description: "Suelo arcilloso-arenoso estable, plano. Libre de deslizamientos y desbordes de laderas.",
                      recommendations: [
                        "Establecido como centro de acopio seguro provincial.",
                        "Vías amplias de acceso para ambulancias y cisternas."
                      ],
                      lat: -6.4830,
                      lng: -76.3690
                    })}
                    points="220,180 340,160 380,260 260,280"
                    fill="#10b981" // Institutional Green
                    fillOpacity={0.25}
                    stroke="#059669"
                    strokeWidth="1.5"
                    className="cursor-pointer hover:fill-emerald-450 transition-colors pointer-events-auto"
                  />
                </>
              )}
            </svg>

            {/* --- SAFE ROUTE GLOWING POLYLINE --- */}
            {calculatedRoute && (
              <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 800 600">
                {/* Unsafe Path crossed (Dotted red line) */}
                {calculatedRoute.unsafeCoords && (
                  <path
                    d={calculatedRoute.unsafeCoords.map((coord, i) => {
                      const proj = projectCoords(coord.lat, coord.lng);
                      return `${i === 0 ? "M" : "L"} ${proj.x} ${proj.y}`;
                    }).join(" ")}
                    fill="none"
                    stroke="#ef4444"
                    strokeWidth="4"
                    strokeDasharray="6,6"
                    strokeOpacity="0.7"
                  />
                )}

                {/* Recommended Safe Path (Glowing emerald line) */}
                <path
                  d={calculatedRoute.coordinates.map((coord, i) => {
                    const proj = projectCoords(coord.lat, coord.lng);
                    return `${i === 0 ? "M" : "L"} ${proj.x} ${proj.y}`;
                  }).join(" ")}
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="animate-pulse shadow-lg"
                  style={{
                    filter: "drop-shadow(0 0 8px rgba(16, 185, 129, 0.8))"
                  }}
                />
                
                {/* Inner arrows moving along path */}
                <path
                  d={calculatedRoute.coordinates.map((coord, i) => {
                    const proj = projectCoords(coord.lat, coord.lng);
                    return `${i === 0 ? "M" : "L"} ${proj.x} ${proj.y}`;
                  }).join(" ")}
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray="12,12"
                  className="animate-[dash_3s_linear_infinite]"
                  style={{
                    strokeDashoffset: 100
                  }}
                />
              </svg>
            )}

            {/* --- MARKERS & PINS (Material Look, Shadow, Zoom-adaptive) --- */}
            
            {/* 1. CITIZEN REPORTS PINS */}
            {filteredReports.map(rep => {
              const proj = projectCoords(rep.latitude, rep.longitude);
              const color =
                rep.severity === "CRITICO" ? "bg-red-950 border-red-500 text-red-400" :
                rep.severity === "ALTO" ? "bg-red-600 border-white text-white" :
                rep.severity === "MEDIO" ? "bg-amber-500 border-white text-white" :
                "bg-emerald-500 border-white text-white";

              return (
                <div
                  key={rep.id}
                  onClick={() => setSelectedItem({
                    id: rep.id,
                    name: rep.locationName,
                    type: "REPORT",
                    riskLevel: rep.severity as any,
                    description: rep.description,
                    lat: rep.latitude,
                    lng: rep.longitude,
                    reporter: rep.reporterName,
                    timestamp: rep.timestamp,
                    recommendations: [
                      "Apoya reportes confirmando el agrietamiento o nivel del río en el Foro.",
                      "Mantén los teléfonos celulares listos con cargadores portátiles."
                    ]
                  })}
                  className="absolute pointer-events-auto cursor-pointer flex flex-col items-center group transition-all"
                  style={{
                    top: `${proj.y}px`,
                    left: `${proj.x}px`,
                    transform: "translate(-50%, -100%) translateZ(10px)",
                    transformStyle: "preserve-3d"
                  }}
                >
                  {/* Floating Marker Frame */}
                  <div className={`p-1.5 rounded-full shadow-[0_6px_14px_rgba(0,0,0,0.4)] border-2 transition-transform group-hover:scale-125 group-hover:-translate-y-1 duration-200 ${color}`}>
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                  </div>
                  {/* Anchor Point shadow */}
                  <div className="w-2.5 h-1 bg-black/45 rounded-full filter blur-xs -mt-0.5 opacity-60"></div>
                  
                  {/* Dynamic Zoom Tag (Only shows if zoom > 1.5) */}
                  {zoom > 1.5 && (
                    <span className="mt-1 text-[8px] bg-slate-950/90 text-white border border-slate-700/80 px-1 py-0.5 rounded-md font-bold tracking-tight shadow-md uppercase">
                      {rep.type}
                    </span>
                  )}
                </div>
              );
            })}

            {/* 2. HELPER/EMERGENCY STATIONS PINS */}
            {filteredHelpers.map(hc => {
              const proj = projectCoords(hc.latitude, hc.longitude);
              
              // Custom icons based on helper type
              const renderHelperIcon = () => {
                switch (hc.type) {
                  case "HOSPITAL":
                    return <Hospital className="w-3.5 h-3.5" />;
                  case "BOMBEROS":
                    return <Flame className="w-3.5 h-3.5" />;
                  case "POLICIA":
                    return <Shield className="w-3.5 h-3.5" />;
                  case "DEFENSA_CIVIL":
                    return <Activity className="w-3.5 h-3.5" />;
                  case "REFUGIO":
                  default:
                    return <Home className="w-3.5 h-3.5" />;
                }
              };

              const color =
                hc.type === "REFUGIO" ? "bg-emerald-600 border-white text-white shadow-[0_0_12px_rgba(16,185,129,0.5)]" :
                hc.type === "HOSPITAL" ? "bg-rose-600 border-white text-white" :
                hc.type === "BOMBEROS" ? "bg-orange-500 border-white text-white" :
                "bg-blue-600 border-white text-white";

              return (
                <div
                  key={hc.id}
                  onClick={() => setSelectedItem({
                    id: hc.id,
                    name: hc.name,
                    type: "HELPER",
                    riskLevel: "VERDE",
                    description: `Punto de soporte estratégico. Dirección: ${hc.address}. Teléfono directo de rescate y auxilio rápido para emergencias.`,
                    lat: hc.latitude,
                    lng: hc.longitude,
                    phone: hc.phone,
                    address: hc.address,
                    recommendations: [
                      "Estación con equipamiento de comunicaciones VHF.",
                      "Almacén de mochilas de emergencia e insumos de primeros auxilios."
                    ]
                  })}
                  className="absolute pointer-events-auto cursor-pointer flex flex-col items-center group transition-all"
                  style={{
                    top: `${proj.y}px`,
                    left: `${proj.x}px`,
                    transform: "translate(-50%, -100%) translateZ(8px)",
                    transformStyle: "preserve-3d"
                  }}
                >
                  <div className={`p-1.5 rounded-xl shadow-[0_5px_12px_rgba(0,0,0,0.35)] border-2 transition-transform group-hover:scale-125 group-hover:-translate-y-1 duration-200 ${color}`}>
                    {renderHelperIcon()}
                  </div>
                  <div className="w-2 h-1 bg-black/40 rounded-full filter blur-xs -mt-0.5 opacity-50"></div>
                  
                  {zoom > 1.6 && (
                    <span className="mt-1 text-[7.5px] bg-slate-950/80 text-emerald-400 border border-emerald-500/30 px-1 py-0.5 rounded-md font-extrabold tracking-tight shadow">
                      {hc.type}
                    </span>
                  )}
                </div>
              );
            })}

            {/* 3. SIMULATED ACTIVE GPS USER POSITION */}
            {userLocation && (
              <div
                className="absolute flex flex-col items-center pointer-events-none"
                style={{
                  top: `${projectCoords(userLocation.lat, userLocation.lng).y}px`,
                  left: `${projectCoords(userLocation.lat, userLocation.lng).x}px`,
                  transform: "translate(-50%, -100%) translateZ(12px)"
                }}
              >
                {/* Glowing Accuracy Translucent Circle */}
                <div
                  className="absolute rounded-full bg-blue-500/20 border border-blue-400/50 -translate-x-1/2 -translate-y-1/2"
                  style={{
                    width: `${gpsAccuracy * 11}px`,
                    height: `${gpsAccuracy * 11}px`,
                    top: "100%",
                    left: "50%"
                  }}
                ></div>

                {/* Floating GPS Shield Badge */}
                <div className="relative p-1.5 bg-blue-600 border-2 border-white text-white rounded-full shadow-[0_6px_18px_rgba(37,99,235,0.6)] animate-pulse">
                  <User className="w-3.5 h-3.5" />
                </div>
                
                {/* Pointer pointer */}
                <div className="w-2 h-2 bg-blue-600 rotate-45 -mt-1 border-b border-r border-white"></div>
                
                <span className="mt-1 text-[7.5px] font-black bg-blue-950 border border-blue-400 text-blue-200 px-1 py-0.5 rounded shadow">
                  TÚ (GPS ±{gpsAccuracy.toFixed(1)}m)
                </span>
              </div>
            )}

            {/* 4. VISITED PATH TRAILING DOTS */}
            {userPath.map((pt, idx) => {
              const proj = projectCoords(pt.lat, pt.lng);
              return (
                <div
                  key={idx}
                  className="absolute w-2 h-2 bg-emerald-400 rounded-full border border-white shadow opacity-60 pointer-events-none"
                  style={{
                    top: `${proj.y}px`,
                    left: `${proj.x}px`,
                    transform: "translate(-50%, -50%) translateZ(1px)"
                  }}
                ></div>
              );
            })}

          </div>
        </div>

        {/* --- COMPASS ROTATOR (Top Right Floating) --- */}
        <div className="absolute top-3 right-3 flex flex-col gap-2 z-[40]">
          
          {/* Compass Icon */}
          <button
            onClick={() => setRotation(0)}
            className="w-10 h-10 bg-slate-950/75 border border-white/20 text-white rounded-2xl flex items-center justify-center backdrop-blur-md shadow-xl active:scale-90 transition-transform duration-300"
            title="Alinear al Norte"
            style={{ transform: `rotateZ(${-rotation}deg)` }}
          >
            <Compass className="w-5 h-5 text-emerald-400 fill-emerald-500/10" />
          </button>

          {/* Camera tilt button */}
          <button
            onClick={() => setPitch(prev => (prev === 0 ? 45 : prev === 45 ? 60 : 0))}
            className="w-10 h-10 bg-slate-950/75 border border-white/20 text-white rounded-2xl flex flex-col items-center justify-center backdrop-blur-md shadow-xl active:scale-95 transition-all text-[8px] font-bold"
            title="Cambiar Inclinación 3D"
          >
            <Sliders className="w-3.5 h-3.5 text-slate-300" />
            <span className="text-[7px] text-emerald-400 mt-0.5">{pitch}°</span>
          </button>
        </div>

        {/* --- MAP NAVIGATION CONTROLS (Bottom Right Floating) --- */}
        <div className="absolute bottom-3 right-3 flex flex-col gap-1.5 z-[40]">
          <button
            onClick={() => setZoom(z => Math.min(6, z + 0.3))}
            className="w-9 h-9 bg-slate-950/75 border border-white/25 text-white rounded-xl flex items-center justify-center backdrop-blur-md shadow-lg font-black text-sm active:scale-90"
          >
            +
          </button>
          <button
            onClick={() => setZoom(z => Math.max(0.6, z - 0.3))}
            className="w-9 h-9 bg-slate-950/75 border border-white/25 text-white rounded-xl flex items-center justify-center backdrop-blur-md shadow-lg font-black text-sm active:scale-90"
          >
            -
          </button>
          <button
            onClick={resetCamera}
            className="w-9 h-9 bg-slate-950/75 border border-white/25 text-white rounded-xl flex items-center justify-center backdrop-blur-md shadow-lg active:scale-90"
            title="Reiniciar Cámara"
          >
            <RefreshCw className="w-3.5 h-3.5 text-slate-300" />
          </button>
        </div>

        {/* --- MAP MODES SELECTOR (Bottom Left Floating Glassmorphism) --- */}
        <div className="absolute bottom-3 left-3 flex items-center gap-1.5 bg-slate-950/80 p-1.5 rounded-2xl border border-white/20 backdrop-blur-md shadow-2xl z-[40]">
          <span className="text-[8px] font-black text-emerald-400 uppercase tracking-widest pl-1">MODO:</span>
          <select
            value={visMode}
            onChange={(e) => {
              setVisMode(e.target.value as VisualizationMode);
              triggerAudioBeep(640, 0.1);
            }}
            className="bg-transparent text-white text-[9.5px] font-black uppercase tracking-wider focus:outline-none cursor-pointer pr-1"
          >
            <option value="standard" className="text-slate-950">🗺️ Estándar</option>
            <option value="satellite" className="text-slate-950">🛰️ Satélite</option>
            <option value="hybrid" className="text-slate-950">🌍 Híbrido</option>
            <option value="relief" className="text-slate-950">⛰️ Relieve</option>
            <option value="night" className="text-slate-950">🌃 Nocturna</option>
            <option value="risk" className="text-slate-950">🚨 Riesgo GIS</option>
            <option value="evacuation" className="text-slate-950">🟢 Evacuación</option>
            <option value="heatmap" className="text-slate-950">🔥 Heatmap</option>
            <option value="topography" className="text-slate-950">📐 Topográfica</option>
          </select>
        </div>

        {/* --- GIS LAYERS FLOATING SIDEBAR (Slide-out Panel) --- */}
        <div className="absolute top-3 left-3 z-[40]">
          <button
            onClick={() => {
              setIsLayersOpen(!isLayersOpen);
              triggerAudioBeep(580, 0.1);
            }}
            className="w-10 h-10 bg-slate-950/75 border border-white/20 text-white rounded-2xl flex items-center justify-center backdrop-blur-md shadow-xl active:scale-90"
            title="Capas GIS"
          >
            <Layers className="w-5 h-5 text-emerald-400" />
          </button>

          {isLayersOpen && (
            <div className="absolute left-12 top-0 bg-slate-950/95 border border-white/15 p-3 rounded-2xl w-56 shadow-2xl backdrop-blur-xl z-[99] text-left text-white animate-in slide-in-from-left-3 duration-200">
              <div className="flex items-center justify-between border-b border-white/10 pb-1.5 mb-2">
                <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">
                  Capas Cartográficas (GIS)
                </span>
                <button onClick={() => setIsLayersOpen(false)} className="text-slate-400 hover:text-white">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Layers toggles list */}
              <div className="space-y-2 max-h-[280px] overflow-y-auto divide-y divide-white/5 pr-1">
                
                {/* Category 1: Riesgos */}
                <div className="pt-1.5">
                  <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest block mb-1">Peligros de la Naturaleza</span>
                  <div className="space-y-1">
                    {[
                      { id: "deslizamientos", label: "⛰️ Deslizamientos" },
                      { id: "inundaciones", label: "💧 Inundaciones" },
                      { id: "lluvias", label: "🌧️ Lluvias Extremas" }
                    ].map(lay => (
                      <label key={lay.id} className="flex items-center gap-2 text-[9.5px] cursor-pointer hover:text-emerald-400 transition-colors">
                        <input
                          type="checkbox"
                          checked={activeLayers[lay.id]}
                          onChange={() => setActiveLayers(p => ({ ...p, [lay.id]: !p[lay.id] }))}
                          className="rounded border-slate-750 text-emerald-500 focus:ring-0"
                        />
                        <span>{lay.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Category 2: Hidrografía */}
                <div className="pt-2">
                  <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest block mb-1">Hidrografía</span>
                  <div className="space-y-1">
                    {[
                      { id: "quebradas", label: "🌊 Quebradas urbanas" },
                      { id: "rios", label: "🔵 Ríos principales" }
                    ].map(lay => (
                      <label key={lay.id} className="flex items-center gap-2 text-[9.5px] cursor-pointer hover:text-emerald-400 transition-colors">
                        <input
                          type="checkbox"
                          checked={activeLayers[lay.id]}
                          onChange={() => setActiveLayers(p => ({ ...p, [lay.id]: !p[lay.id] }))}
                          className="rounded border-slate-750 text-emerald-500 focus:ring-0"
                        />
                        <span>{lay.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Category 3: Topografía */}
                <div className="pt-2">
                  <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest block mb-1">Topografía</span>
                  <div className="space-y-1">
                    {[
                      { id: "curvas", label: "📈 Curvas de nivel" },
                      { id: "pendiente", label: "📐 Pendiente del terreno" },
                      { id: "cobertura", label: "🌳 Cobertura vegetal" }
                    ].map(lay => (
                      <label key={lay.id} className="flex items-center gap-2 text-[9.5px] cursor-pointer hover:text-emerald-400 transition-colors">
                        <input
                          type="checkbox"
                          checked={activeLayers[lay.id]}
                          onChange={() => setActiveLayers(p => ({ ...p, [lay.id]: !p[lay.id] }))}
                          className="rounded border-slate-750 text-emerald-500 focus:ring-0"
                        />
                        <span>{lay.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Category 4: Apoyo */}
                <div className="pt-2">
                  <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest block mb-1">Infraestructura Crítica</span>
                  <div className="grid grid-cols-1 gap-1">
                    {[
                      { id: "hospitales", label: "🏥 Hospitales" },
                      { id: "bomberos", label: "🚒 Bomberos" },
                      { id: "comisarias", label: "👮 Comisarías" },
                      { id: "defensaCivil", label: "🛡️ Defensa Civil" },
                      { id: "municipalidades", label: "🏛️ Municipalidades" },
                      { id: "evacuacionCentros", label: "📍 Puntos Evacuación" },
                      { id: "refugios", label: "🏕️ Refugios Temporales" }
                    ].map(lay => (
                      <label key={lay.id} className="flex items-center gap-2 text-[9.5px] cursor-pointer hover:text-emerald-400 transition-colors">
                        <input
                          type="checkbox"
                          checked={activeLayers[lay.id]}
                          onChange={() => setActiveLayers(p => ({ ...p, [lay.id]: !p[lay.id] }))}
                          className="rounded border-slate-750 text-emerald-500 focus:ring-0"
                        />
                        <span>{lay.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Category 5: Redes y Estado */}
                <div className="pt-2 pb-1">
                  <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest block mb-1">Estado de Servicios</span>
                  <div className="space-y-1">
                    {[
                      { id: "cortes", label: "⚡ Cortes de luz" },
                      { id: "celular", label: "📱 Señal celular 5G/4G" },
                      { id: "transito", label: "🚗 Tránsito pesado" },
                      { id: "obras", label: "🚧 Obras en vías" }
                    ].map(lay => (
                      <label key={lay.id} className="flex items-center gap-2 text-[9.5px] cursor-pointer hover:text-emerald-400 transition-colors">
                        <input
                          type="checkbox"
                          checked={activeLayers[lay.id]}
                          onChange={() => setActiveLayers(p => ({ ...p, [lay.id]: !p[lay.id] }))}
                          className="rounded border-slate-750 text-emerald-500 focus:ring-0"
                        />
                        <span>{lay.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

              </div>
            </div>
          )}
        </div>

      </div>

      {/* 4. GEOLOCATION AND TRACKING ENGINE DRAWER */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3 flex flex-wrap gap-2 items-center justify-between shadow-sm">
        
        {/* Telemetry data feedback */}
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-pulse"></div>
          <div className="text-left text-[10px]">
            <span className="text-slate-400 block uppercase font-bold text-[8.5px]">Coordenadas GPS Actuales:</span>
            <span className="font-mono text-slate-800 font-bold">
              {userLocation.lat.toFixed(6)}°S , {userLocation.lng.toFixed(6)}°O
            </span>
          </div>
        </div>

        {/* Control triggers */}
        <div className="flex gap-1.5 flex-wrap">
          
          {/* Real-time walk path simulation */}
          <button
            onClick={() => setIsTracking(!isTracking)}
            className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 shadow-sm transition-all ${
              isTracking 
                ? "bg-rose-50 border border-rose-200 text-rose-600 hover:bg-rose-100" 
                : "bg-emerald-600 text-white hover:bg-emerald-500"
            }`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isTracking ? "animate-spin" : ""}`} />
            <span>{isTracking ? "Simulando Recorrido..." : "Iniciar Recorrido"}</span>
          </button>

          {/* Follow toggle */}
          <button
            onClick={() => setFollowUser(!followUser)}
            className={`px-3 py-1.5 rounded-xl text-[10px] font-extrabold uppercase tracking-wider border transition-all ${
              followUser 
                ? "bg-indigo-50 border-indigo-200 text-indigo-600" 
                : "bg-white border-slate-200 text-slate-500 hover:text-slate-800"
            }`}
            disabled={!isTracking}
          >
            <span>Seguir Cámara</span>
          </button>

          {/* Center position */}
          <button
            onClick={centerOnGPS}
            className="px-3 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-extrabold rounded-xl text-[10px] uppercase tracking-wider flex items-center gap-1 shadow-sm transition-all"
          >
            <Navigation className="w-3 h-3 rotate-45 text-emerald-600" />
            <span>Centrar GPS</span>
          </button>

          {/* Share position */}
          <button
            onClick={shareGPSLink}
            className="p-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 rounded-xl hover:text-slate-900 transition-colors"
            title="Compartir enlace de rescate"
          >
            <Share2 className="w-4 h-4 text-emerald-600" />
          </button>
        </div>
      </div>

      {/* 5. SAFE ROUTING CONTROLS */}
      <div className="bg-slate-50 rounded-2xl border border-slate-200 p-3.5 text-left shadow-inner">
        <div className="flex items-center gap-1.5 border-b border-slate-200/60 pb-1.5 mb-2.5">
          <Route className="w-4 h-4 text-[#2E7D32]" />
          <h4 className="text-[10px] font-black text-[#2E7D32] uppercase tracking-widest">
            Calculador de Rutas Preventivo INDECI
          </h4>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          
          {/* Origin selector */}
          <div>
            <label className="text-[8.5px] font-black text-slate-500 uppercase tracking-widest block mb-1">
              Punto de Partida (Origen)
            </label>
            <select
              value={routeOrigin}
              onChange={(e) => {
                setRouteOrigin(e.target.value);
                setCalculatedRoute(null);
              }}
              className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs text-slate-800 font-medium focus:outline-none"
            >
              <option value="">-- Seleccionar punto de origen --</option>
              <option value="morales">💧 Morales Marginal (Inundación)</option>
              <option value="banda">⛰️ Banda de Shilcayo (Laderas)</option>
              <option value="plaza">✅ Plaza de Armas (Zona Segura)</option>
            </select>
          </div>

          {/* Destination selector */}
          <div>
            <label className="text-[8.5px] font-black text-slate-500 uppercase tracking-widest block mb-1">
              Destino Autorizado (Refugio/Salud)
            </label>
            <select
              value={routeDest}
              onChange={(e) => {
                setRouteDest(e.target.value);
                setCalculatedRoute(null);
              }}
              className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs text-slate-800 font-medium focus:outline-none"
            >
              <option value="">-- Seleccionar refugio/hospital --</option>
              <option value="polideportivo">🏕️ Polideportivo Atumpampa (Refugio)</option>
              <option value="hospital">🏥 Hospital de Apoyo Tarapoto</option>
            </select>
          </div>

        </div>

        <button
          onClick={() => calculateSafeRoute(routeOrigin, routeDest)}
          disabled={!routeOrigin || !routeDest}
          className="w-full mt-3 py-2 bg-[#2E7D32] hover:bg-[#43A047] disabled:bg-slate-200 disabled:text-slate-400 text-white font-black rounded-xl text-[10.5px] uppercase tracking-wider transition-all shadow-md active:scale-95 duration-200 flex items-center justify-center gap-1.5"
        >
          <Route className="w-3.5 h-3.5" />
          <span>Calcular Ruta Segura</span>
        </button>

        {/* Route results analysis */}
        {calculatedRoute && (
          <div className="mt-3.5 pt-3 border-t border-slate-200/60 grid grid-cols-1 md:grid-cols-3 gap-3">
            
            {/* Health Score metrics */}
            <div className="bg-white p-2.5 rounded-xl border border-emerald-100 flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center font-black text-xs shrink-0 border border-emerald-100">
                {calculatedRoute.safetyScore}%
              </div>
              <div className="text-left">
                <span className="text-[8px] text-slate-400 block uppercase font-bold">Nivel Seguridad:</span>
                <span className="text-[10px] font-bold text-emerald-700">Ruta Recomendada</span>
                <span className="text-[9px] text-slate-500 block">Dist: {calculatedRoute.distance} | {calculatedRoute.duration}</span>
              </div>
            </div>

            {/* Avoided danger cards */}
            <div className="bg-emerald-50/50 p-2.5 rounded-xl border border-emerald-100 md:col-span-2 text-left">
              <span className="text-[8.5px] text-emerald-700 font-extrabold uppercase tracking-widest block mb-1">
                🛡️ Amenazas Georreferenciadas Evitadas:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {calculatedRoute.riskPointsAvoided.length > 0 ? (
                  calculatedRoute.riskPointsAvoided.map((pt, idx) => (
                    <span key={idx} className="bg-emerald-100 text-emerald-800 text-[8.5px] px-2 py-0.5 rounded-md font-bold border border-emerald-200/50">
                      ✓ Evitado: {pt}
                    </span>
                  ))
                ) : (
                  <span className="text-[9px] text-slate-500">Ningún punto de riesgo crítico en esta ruta.</span>
                )}
              </div>
              
              {/* Steps drawer */}
              <div className="mt-2 bg-white/70 p-2 rounded-lg border border-slate-150">
                <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest block mb-1">Indicaciones Paso a Paso:</span>
                <ol className="list-decimal pl-4 text-[9px] text-slate-700 space-y-0.5 leading-snug">
                  {calculatedRoute.steps.map((st, i) => (
                    <li key={i}>{st}</li>
                  ))}
                </ol>
              </div>
            </div>

          </div>
        )}

      </div>

      {/* 6. BOTTOM DETAIL SLIDABLE PANEL (Bottom Sheet Drawer on marker clicked) */}
      {selectedItem && (
        <div className="bg-white border-2 border-emerald-500/40 rounded-3xl p-4 text-left shadow-[0_15px_40px_rgba(0,0,0,0.15)] relative animate-in fade-in zoom-in-95 duration-200">
          <button
            onClick={() => setSelectedItem(null)}
            className="absolute top-3 right-3 text-slate-400 hover:text-slate-700 p-1 bg-slate-100 hover:bg-slate-200 rounded-full transition-colors"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Type Badge header */}
          <div className="flex flex-wrap gap-2 items-center mb-2.5">
            <span className="text-[8.5px] font-black bg-emerald-50 text-[#2E7D32] border border-[#81C784]/40 px-2 py-0.5 rounded-md uppercase tracking-wider">
              {selectedItem.type === "RISK_ZONE" ? "Suelo de Riesgo Distrital" : selectedItem.type === "HELPER" ? "Refugio / Asistencia Civil" : "Reporte Ciudadano Auditado"}
            </span>
            {selectedItem.riskLevel && (
              <span className={`text-[8.5px] px-2 py-0.5 rounded-md font-black border ${
                selectedItem.riskLevel === "CRITICO" ? "bg-red-950 border-red-500 text-red-400" :
                selectedItem.riskLevel === "ROJO" ? "bg-rose-50 border-rose-200 text-rose-600" :
                selectedItem.riskLevel === "AMARILLO" ? "bg-amber-50 border-amber-200 text-amber-600" :
                "bg-emerald-50 border-emerald-200 text-emerald-600"
              }`}>
                RIESGO {selectedItem.riskLevel}
              </span>
            )}
          </div>

          <h3 className="font-black text-slate-900 text-sm leading-snug">{selectedItem.name}</h3>
          
          <div className="mt-2 text-slate-600 text-[10.5px] leading-relaxed">
            <p className="font-medium text-slate-700">{selectedItem.description}</p>
          </div>

          {/* Details metadata */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3 pt-3 border-t border-slate-150">
            
            {/* General recommendations */}
            {selectedItem.recommendations && (
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                <span className="text-[8.5px] font-extrabold text-emerald-700 uppercase tracking-widest block mb-1">
                  Acciones clave sugeridas:
                </span>
                <ul className="list-disc pl-3 text-[9.5px] text-slate-700 space-y-0.5 font-medium leading-relaxed">
                  {selectedItem.recommendations.map((rec, i) => (
                    <li key={i}>{rec}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Address & Tel metadata or Report metadata */}
            <div className="text-[10px] space-y-1.5">
              {selectedItem.address && (
                <div>
                  <span className="text-slate-400 block font-bold text-[8.5px] uppercase">Dirección Física:</span>
                  <strong className="text-slate-800">{selectedItem.address}</strong>
                </div>
              )}
              {selectedItem.phone && (
                <div>
                  <span className="text-slate-400 block font-bold text-[8.5px] uppercase">Línea de Auxilio:</span>
                  <a href={`tel:${selectedItem.phone}`} className="text-emerald-700 hover:underline font-black">
                    ☎️ {selectedItem.phone}
                  </a>
                </div>
              )}
              {selectedItem.reporter && (
                <div>
                  <span className="text-slate-400 block font-bold text-[8.5px] uppercase">Vecino que reportó:</span>
                  <strong className="text-slate-800">{selectedItem.reporter}</strong>
                  <span className="text-slate-400 block text-[9px]">Sometido a validación comunitaria.</span>
                </div>
              )}
              {selectedItem.timestamp && (
                <div>
                  <span className="text-slate-400 block font-bold text-[8.5px] uppercase">Fecha de Actualización:</span>
                  <span className="font-mono text-slate-600">{new Date(selectedItem.timestamp).toLocaleString("es-PE")}</span>
                </div>
              )}
            </div>

          </div>

          {/* Action buttons inside drawer */}
          <div className="flex gap-2 mt-4 pt-3 border-t border-slate-150">
            <button
              onClick={() => {
                if (onCreateReportClick) onCreateReportClick(selectedItem.lat, selectedItem.lng);
              }}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-black rounded-xl text-[10px] uppercase tracking-wider shadow-sm active:scale-95 transition-all"
            >
              Reportar incidente en esta zona
            </button>
            <button
              onClick={() => {
                navigator.clipboard.writeText(`Ubicación georreferenciada: https://urbanalert.pe/map?lat=${selectedItem.lat}&lng=${selectedItem.lng}`);
                triggerAudioBeep(880, 0.15);
                if (onSuccessMsg) onSuccessMsg("¡Ubicación de zona copiada al portapapeles!");
              }}
              className="px-4 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-100 font-black rounded-xl text-[10px] uppercase tracking-wider active:scale-95 transition-all"
            >
              Compartir Ubicación
            </button>
          </div>

        </div>
      )}

    </div>
  );
}
