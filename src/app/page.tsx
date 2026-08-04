"use client";

import { useState, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import "@/styles/dashboard.css";
import TelemetryPanel from "@/components/TelemetryPanel";
import NotificationManager from "@/components/NotificationManager";
import { initializeApp, getApps, getApp } from "firebase/app";
import { getDatabase, ref, onValue, type Database } from "firebase/database";
import { getNextTelemetry, MOCK_BUSES, SIMULATION_ROUTE, BusTelemetry } from "@/utils/simulator";
import { calculateDistance } from "@/utils/geo";

// Dynamically import the Map component to prevent SSR crashes (Leaflet requires 'window' object)
const DynamicMap = dynamic(() => import("@/components/Map"), {
  ssr: false,
  loading: () => (
    <div 
      className="panel map-panel" 
      style={{ 
        display: "flex", 
        flexDirection: "column",
        alignItems: "center", 
        justifyContent: "center",
        minHeight: "480px"
      }}
    >
      <div 
        className="status-dot simulating" 
        style={{ 
          width: "24px", 
          height: "24px", 
          marginBottom: "12px" 
        }} 
      />
      <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem", fontWeight: 500 }}>
        Loading Geo-Tracking Core...
      </p>
    </div>
  ),
});

interface Toast {
  id: string;
  title: string;
  message: string;
  type: "success" | "info" | "warn";
}

// Global Firebase database instance helper
let databaseInstance: Database | null = null;

const getFirebaseDatabase = (): Database | null => {
  if (databaseInstance) return databaseInstance;

  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  const databaseURL = process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL;

  if (!apiKey || !databaseURL) {
    return null;
  }

  try {
    const firebaseConfig = {
      apiKey,
      databaseURL,
      projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || undefined,
      appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || undefined,
    };

    const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    databaseInstance = getDatabase(app);
    return databaseInstance;
  } catch (e) {
    console.error("Firebase Database Init Error:", e);
    return null;
  }
};

export default function Dashboard() {
  const [selectedBusId, setSelectedBusId] = useState("BUS001");
  const [isSimulatorActive, setIsSimulatorActive] = useState(true);
  const [connectionState, setConnectionState] = useState<"disconnected" | "connecting" | "connected" | "error">("disconnected");
  
  // Custom geofence coordinates for Park and Destination
  const [parkCoords, setParkCoords] = useState<{ lat: number; lng: number }>(() => {
    if (typeof window !== "undefined") {
      const localPark = localStorage.getItem("parkCoords_BUS001");
      if (localPark) {
        try { return JSON.parse(localPark); } catch {}
      }
    }
    return { lat: 8.484754, lng: 4.677777 };
  });
  const [destCoords, setDestCoords] = useState<{ lat: number; lng: number }>(() => {
    if (typeof window !== "undefined") {
      const localDest = localStorage.getItem("destCoords_BUS001");
      if (localDest) {
        try { return JSON.parse(localDest); } catch {}
      }
    }
    return { lat: 8.495200, lng: 4.679800 };
  });

  // Simulation step state per bus
  const [simStep, setSimStep] = useState(0);
  const [battery, setBattery] = useState(82);

  // Main Telemetry State
  const [telemetry, setTelemetry] = useState<BusTelemetry>({
    deviceId: "BUS001",
    latitude: 8.484754,
    longitude: 4.677777,
    speed: 0,
    heading: 0,
    timestamp: "",
    battery: 82,
    signal: "Good",
    ignition: false,
    state: 0,
  });

  // Toasts Alert Feed State
  const [toasts, setToasts] = useState<Toast[]>([]);

  // Keep ref to previous telemetry state
  const telemetryRef = useRef(telemetry);
  
  // Track simStep and battery for the simulator useEffect dependencies issue
  const simStepRef = useRef(simStep);
  const batteryRef = useRef(battery);

  // Sync refs safely inside useEffect
  useEffect(() => {
    telemetryRef.current = telemetry;
  }, [telemetry]);

  useEffect(() => {
    simStepRef.current = simStep;
    batteryRef.current = battery;
  }, [simStep, battery]);

  const [prevBusId, setPrevBusId] = useState(selectedBusId);

  if (selectedBusId !== prevBusId) {
    setPrevBusId(selectedBusId);
    let park = { lat: 8.484754, lng: 4.677777 };
    let dest = { lat: 8.495200, lng: 4.679800 };
    if (typeof window !== "undefined") {
      const localPark = localStorage.getItem(`parkCoords_${selectedBusId}`);
      const localDest = localStorage.getItem(`destCoords_${selectedBusId}`);
      if (localPark) {
        try { park = JSON.parse(localPark); } catch {}
      }
      if (localDest) {
        try { dest = JSON.parse(localDest); } catch {}
      }
    }
    setParkCoords(park);
    setDestCoords(dest);
  }

  // Add toast helper
  const triggerToast = (
    title: string,
    message: string,
    type: "success" | "info" | "warn" = "info"
  ) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, title, message, type }]);
    
    // Auto-dismiss after 4 seconds
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  // Switch active bus tracker
  const handleBusSelect = (busId: string) => {
    setSelectedBusId(busId);
    setSimStep(0);
    setBattery(82);
    
    // Set baseline telemetry for the selected bus
    const initialData = getNextTelemetry(0, 82, busId);
    setTelemetry(initialData);
    
    triggerToast(
      "Vehicle Selected",
      `Viewing active telemetry channel for ${busId}.`,
      "info"
    );
  };

  // Run Simulation Loop when active
  useEffect(() => {
    if (!isSimulatorActive) return;

    // Trigger initial simulation data update
    const initData = getNextTelemetry(simStepRef.current, batteryRef.current, selectedBusId);
    const maxSteps = SIMULATION_ROUTE.length;
    const currentStep = simStepRef.current % maxSteps;
    if (currentStep === 0) {
      initData.latitude = parkCoords.lat;
      initData.longitude = parkCoords.lng;
    } else if (currentStep === maxSteps - 1) {
      initData.latitude = destCoords.lat;
      initData.longitude = destCoords.lng;
    }
    
    const handle = setTimeout(() => {
      setTelemetry(initData);
    }, 0);

    const interval = setInterval(() => {
      setSimStep((prevStep) => {
        const nextStep = prevStep + 1;
        const nextData = getNextTelemetry(nextStep, telemetryRef.current.battery, selectedBusId);
        const currentSimStep = nextStep % maxSteps;
        if (currentSimStep === 0) {
          nextData.latitude = parkCoords.lat;
          nextData.longitude = parkCoords.lng;
        } else if (currentSimStep === maxSteps - 1) {
          nextData.latitude = destCoords.lat;
          nextData.longitude = destCoords.lng;
        }
        setTelemetry(nextData);
        return nextStep;
      });
    }, 3000); // Update every 3 seconds

    return () => {
      clearTimeout(handle);
      clearInterval(interval);
    };
  }, [isSimulatorActive, selectedBusId, parkCoords, destCoords]);

  // Listen to cloud config changes for the selected bus route geofences
  useEffect(() => {
    // Fetch and subscribe from Firebase if configured
    const db = getFirebaseDatabase();
    if (!db) return;

    const configRef = ref(db, `/bus/${selectedBusId}/config`);
    const unsubscribe = onValue(configRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        if (data.park && typeof data.park.lat === "number" && typeof data.park.lng === "number") {
          const fetchedPark = data.park;
          setParkCoords(fetchedPark);
          localStorage.setItem(`parkCoords_${selectedBusId}`, JSON.stringify(fetchedPark));
        }
        if (data.destination && typeof data.destination.lat === "number" && typeof data.destination.lng === "number") {
          const fetchedDest = data.destination;
          setDestCoords(fetchedDest);
          localStorage.setItem(`destCoords_${selectedBusId}`, JSON.stringify(fetchedDest));
        }
      }
    });

    return () => unsubscribe();
  }, [selectedBusId]);

  // Run Background Firebase listener when Simulator is disabled
  useEffect(() => {
    if (isSimulatorActive) return;

    const db = getFirebaseDatabase();

    if (!db) {
      setTimeout(() => {
        setConnectionState("error");
        triggerToast(
          "Credentials Missing",
          "Unable to start live feed. Check your environment settings (.env.local).",
          "warn"
        );
      }, 0);
      return;
    }

    try {
      const busPathRef = ref(db, `/bus/${selectedBusId}`);
      setTimeout(() => {
        triggerToast("Connecting Live Feed", `Syncing with RTDB: /bus/${selectedBusId}`, "info");
      }, 0);

      const unsubscribe = onValue(
        busPathRef,
        (snapshot) => {
          if (snapshot.exists()) {
            const data = snapshot.val();
            if (data.deviceId && data.latitude && data.longitude) {
              setTelemetry(data as BusTelemetry);
              setConnectionState("connected");
            } else {
              triggerToast(
                "Sync Error",
                "Data received does not match expected telemetry schema.",
                "warn"
              );
              setConnectionState("error");
            }
          } else {
            triggerToast(
              "No Active Data",
              `Path /bus/${selectedBusId} is currently empty in the database.`,
              "warn"
            );
            setConnectionState("error");
          }
        },
        (error) => {
          console.error("Firebase subscription error:", error);
          triggerToast("Sync Failed", error.message, "warn");
          setConnectionState("error");
        }
      );

      return () => unsubscribe();
    } catch (e: unknown) {
      console.error("Firebase connection error:", e);
      const errMsg = e instanceof Error ? e.message : "Failed to initialize Firebase stream.";
      setTimeout(() => {
        triggerToast("Connection Failed", errMsg, "warn");
        setConnectionState("error");
      }, 0);
    }
  }, [isSimulatorActive, selectedBusId]);

  // Format states to human-readable strings and badges
  const getStateBadge = (stateVal: number) => {
    switch (stateVal) {
      case 0:
        return <span className="journey-state-badge state-0">BOOTING</span>;
      case 1:
        return <span className="journey-state-badge state-1">AT PARK</span>;
      case 2:
        return <span className="journey-state-badge state-2">EN ROUTE</span>;
      case 3:
        return <span className="journey-state-badge state-3">ARRIVED</span>;
      default:
        return <span className="journey-state-badge">UNKNOWN</span>;
    }
  };

  // Display absolute time
  const formatLastUpdated = (isoString: string) => {
    if (!isoString) return "Loading...";
    try {
      const date = new Date(isoString);
      if (isNaN(date.getTime())) return "Invalid Time";
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    } catch {
      return "N/A";
    }
  };

  // Render a clean, non-editable database status pill in the header
  const renderDbStatusPill = () => {
    let dotClass = "disconnected";
    let text = "Simulation Mode";
    
    if (connectionState === "connected") {
      dotClass = "active";
      text = "Live RTDB Stream";
    } else if (connectionState === "connecting") {
      dotClass = "simulating";
      text = "Syncing Feed...";
    } else if (connectionState === "error") {
      dotClass = "error";
      text = "Sync Error";
    }

    return (
      <div className="db-status-bar" style={{ border: "none", background: "rgba(255,255,255,0.02)", padding: "6px 12px", borderRadius: "99px" }}>
        <span className={`status-dot ${dotClass}`} />
        <span style={{ fontSize: "0.75rem", fontWeight: 600 }}>{text}</span>
      </div>
    );
  };

  return (
    <div className="app-container">
      {/* HEADER BAR */}
      <header className="dashboard-header">
        <div className="brand-section">
          <div className="brand-logo">🚍</div>
          <div className="brand-title-group">
            <h1>Smart Bus IoT Tracker</h1>
            <p>Real-time geofenced tracking dashboard</p>
          </div>
        </div>

        <div className="header-meta">
          {/* Route Config Link */}
          <Link href="/config" className="btn-secondary" style={{ display: "flex", alignItems: "center", gap: "6px", textDecoration: "none", fontSize: "0.75rem", padding: "6px 12px" }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.1a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
            Route Settings
          </Link>

          {/* Realtime Stream Status */}
          {renderDbStatusPill()}

          {/* Simulator Toggle */}
          <div className="sim-toggle-wrapper">
            <span>Simulation Mode</span>
            <label className="switch">
              <input
                type="checkbox"
                checked={isSimulatorActive}
                onChange={(e) => {
                  const checkVal = e.target.checked;
                  setIsSimulatorActive(checkVal);
                  if (checkVal) {
                    setConnectionState("disconnected");
                    triggerToast("Simulator Active", "Local GPS track simulation running.", "success");
                  } else {
                    setConnectionState("connecting");
                    triggerToast("Live Feed Activated", "Switching to background Firebase stream...", "info");
                    if (selectedBusId !== "BUS001") {
                      handleBusSelect("BUS001");
                    }
                  }
                }}
              />
              <span className="slider"></span>
            </label>
          </div>

          {/* Journey Status Badge */}
          {getStateBadge(telemetry.state)}

          {/* Last Updated Timer */}
          <div className="last-updated">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
            <span>Updated: <strong suppressHydrationWarning>{formatLastUpdated(telemetry.timestamp)}</strong></span>
          </div>
        </div>
      </header>

      {/* DASHBOARD GRID */}
      <main className="dashboard-grid">
        {/* SIDEBAR */}
        <section className="sidebar">
          {/* BUS SELECTOR PANEL */}
          <div className="panel">
            <h2 className="panel-title">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--color-cyan)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="9" y1="9" x2="15" y2="9" />
                <line x1="9" y1="13" x2="15" y2="13" />
                <line x1="9" y1="17" x2="15" y2="17" />
              </svg>
              Active Fleet Assets
            </h2>
            {!isSimulatorActive && (
              <p style={{ fontSize: "0.75rem", color: "var(--text-secondary)", margin: "-4px 0 0 0", lineHeight: "1.3" }}>
                Only BUS001 has active live telemetry stream. Other assets are disabled.
              </p>
            )}
            <div className="bus-list">
              {MOCK_BUSES.map((bus) => {
                const isBusDisabled = !isSimulatorActive && bus.id !== "BUS001";
                return (
                  <div
                    key={bus.id}
                    onClick={() => !isBusDisabled && handleBusSelect(bus.id)}
                    className={`bus-item ${selectedBusId === bus.id ? "active" : ""} ${isBusDisabled ? "disabled" : ""}`}
                  >
                    <div className="bus-info">
                      <span className="bus-id">{bus.id}</span>
                      <span className="bus-route">{bus.route}</span>
                    </div>
                    {/* Status Indicator */}
                    <span 
                      style={{ 
                        width: "8px", 
                        height: "8px", 
                        borderRadius: "50%", 
                        backgroundColor: isBusDisabled
                          ? "rgba(255,255,255,0.15)"
                          : selectedBusId === bus.id
                            ? (telemetry.state === 2 ? "var(--color-emerald)" : telemetry.state === 3 ? "var(--color-purple)" : "var(--color-amber)")
                            : "var(--text-muted)"
                      }} 
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* NOTIFICATION MANAGER */}
          <NotificationManager
            state={telemetry.state}
            deviceId={selectedBusId}
            onTriggerToast={triggerToast}
          />
        </section>

        {/* MAIN PANEL CONTENT (MAP & METRICS) */}
        <section className="main-content">
          {/* LIVE MAP MARKER */}
          <DynamicMap
            latitude={telemetry.latitude}
            longitude={telemetry.longitude}
            heading={telemetry.heading}
            state={telemetry.state}
            deviceId={selectedBusId}
            routePoints={SIMULATION_ROUTE}
            parkCoords={parkCoords}
            destCoords={destCoords}
          />

          {/* METRICS PANEL */}
          <TelemetryPanel
            speed={telemetry.speed}
            distanceCovered={calculateDistance(
              parkCoords.lat,
              parkCoords.lng,
              telemetry.latitude,
              telemetry.longitude
            )}
            distanceRemaining={calculateDistance(
              telemetry.latitude,
              telemetry.longitude,
              destCoords.lat,
              destCoords.lng
            )}
            totalDistance={calculateDistance(
              parkCoords.lat,
              parkCoords.lng,
              destCoords.lat,
              destCoords.lng
            )}
          />
        </section>
      </main>

      {/* DYNAMIC TOAST CONTAINER */}
      <div className="toast-container">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast ${toast.type}`}>
            <div className="toast-icon">
              {toast.type === "success" && (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--color-emerald)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                  <polyline points="22 4 12 14.01 9 11.01"/>
                </svg>
              )}
              {toast.type === "info" && (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--color-blue)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="16" x2="12" y2="12" />
                  <line x1="12" y1="8" x2="12.01" y2="8" />
                </svg>
              )}
              {toast.type === "warn" && (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--color-rose)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                  <line x1="12" y1="9" x2="12" y2="13" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
              )}
            </div>
            <div className="toast-content">
              <h4 className="toast-title">{toast.title}</h4>
              <p className="toast-message">{toast.message}</p>
            </div>
            <button 
              onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))} 
              className="toast-close"
            >
              &times;
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
