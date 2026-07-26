"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import "@/styles/dashboard.css";
import RouteConfigPanel from "@/components/RouteConfigPanel";
import { initializeApp, getApps, getApp } from "firebase/app";
import { getDatabase, ref, onValue, set, type Database } from "firebase/database";
import { MOCK_BUSES } from "@/utils/simulator";

interface Toast {
  id: string;
  title: string;
  message: string;
  type: "success" | "info" | "warn";
}

let databaseInstance: Database | null = null;

const getFirebaseDatabase = () => {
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

export default function ConfigPage() {
  const [selectedBusId, setSelectedBusId] = useState("BUS001");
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
  const [toasts, setToasts] = useState<Toast[]>([]);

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

  // Toast Helper
  const triggerToast = (
    title: string,
    message: string,
    type: "success" | "info" | "warn" = "info"
  ) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, title, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  // Sync state from Firebase on selectedBusId change
  useEffect(() => {
    const db = getFirebaseDatabase();
    if (!db) return;

    const configRef = ref(db, `/bus/${selectedBusId}/config`);
    const unsubscribe = onValue(configRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        if (data.park && typeof data.park.lat === "number" && typeof data.park.lng === "number") {
          setParkCoords(data.park);
        }
        if (data.destination && typeof data.destination.lat === "number" && typeof data.destination.lng === "number") {
          setDestCoords(data.destination);
        }
      }
    });

    return () => unsubscribe();
  }, [selectedBusId]);

  // Save Config Handler
  const handleSaveConfig = async (
    newPark: typeof parkCoords,
    newDest: typeof destCoords
  ) => {
    setParkCoords(newPark);
    setDestCoords(newDest);

    // Write to LocalStorage
    localStorage.setItem(`parkCoords_${selectedBusId}`, JSON.stringify(newPark));
    localStorage.setItem(`destCoords_${selectedBusId}`, JSON.stringify(newDest));

    const db = getFirebaseDatabase();
    if (!db) {
      triggerToast(
        "Saved Locally",
        "Coordinates saved locally (Firebase credentials missing in .env.local).",
        "success"
      );
      return;
    }

    try {
      const configRef = ref(db, `/bus/${selectedBusId}/config`);
      await set(configRef, {
        park: newPark,
        destination: newDest,
      });
      triggerToast(
        "Cloud Saved",
        `Geofences updated in Firebase for ${selectedBusId}.`,
        "success"
      );
    } catch (e: unknown) {
      console.error("Firebase config write error:", e);
      const errMsg = e instanceof Error ? e.message : "Failed to save to Firebase.";
      triggerToast("Sync Failed", errMsg, "warn");
    }
  };

  return (
    <div className="app-container" style={{ minHeight: "100vh", height: "auto", overflow: "visible" }}>
      {/* HEADER BAR */}
      <header className="dashboard-header">
        <div className="brand-section">
          <div className="brand-logo">⚙️</div>
          <div className="brand-title-group">
            <h1>Route Configuration</h1>
            <p>Geofence limits setup for hardware devices</p>
          </div>
        </div>

        <div className="header-meta">
          <Link href="/" className="btn-secondary" style={{ display: "flex", alignItems: "center", gap: "8px", textDecoration: "none" }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
            Back to Dashboard
          </Link>
        </div>
      </header>

      {/* CONFIGURATION CONTAINER */}
      <main className="dashboard-grid" style={{ display: "grid", gridTemplateColumns: "1fr", gap: "1.5rem", marginTop: "1rem" }}>
        <div style={{ maxWidth: "600px", margin: "0 auto", width: "100%", display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          
          {/* BUS SELECTION SELECTOR */}
          <div className="panel">
            <h2 className="panel-title">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--color-cyan)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="9" y1="9" x2="15" y2="9" />
                <line x1="9" y1="13" x2="15" y2="13" />
                <line x1="9" y1="17" x2="15" y2="17" />
              </svg>
              Select Vehicle to Configure
            </h2>
            <div className="form-group" style={{ marginTop: "4px" }}>
              <label>Active Fleet Asset ID</label>
              <select
                value={selectedBusId}
                onChange={(e) => setSelectedBusId(e.target.value)}
                style={{
                  padding: "10px 14px",
                  background: "rgba(0, 0, 0, 0.2)",
                  border: "1px solid rgba(255, 255, 255, 0.08)",
                  borderRadius: "8px",
                  color: "#fff",
                  fontFamily: "inherit",
                  fontSize: "0.85rem",
                  width: "100%",
                  cursor: "pointer",
                  outline: "none"
                }}
              >
                {MOCK_BUSES.map((bus) => (
                  <option 
                    key={bus.id} 
                    value={bus.id} 
                    style={{ background: "#0f172a", color: "#fff" }}
                  >
                    {bus.id} - {bus.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* CONFIGURATION INPUT FIELDS */}
          <RouteConfigPanel
            parkCoords={parkCoords}
            destCoords={destCoords}
            onSave={handleSaveConfig}
            onTriggerToast={triggerToast}
          />
        </div>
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
