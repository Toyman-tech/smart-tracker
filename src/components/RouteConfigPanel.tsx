"use client";

import { useState } from "react";

interface Coords {
  lat: number;
  lng: number;
}

interface RouteConfigPanelProps {
  parkCoords: Coords;
  destCoords: Coords;
  onSave: (park: Coords, dest: Coords) => void;
  onTriggerToast: (title: string, message: string, type: "success" | "info" | "warn") => void;
}

export default function RouteConfigPanel({
  parkCoords,
  destCoords,
  onSave,
  onTriggerToast,
}: RouteConfigPanelProps) {
  const [parkLat, setParkLat] = useState(parkCoords.lat.toString());
  const [parkLng, setParkLng] = useState(parkCoords.lng.toString());
  const [destLat, setDestLat] = useState(destCoords.lat.toString());
  const [destLng, setDestLng] = useState(destCoords.lng.toString());

  const [prevParkCoords, setPrevParkCoords] = useState(parkCoords);
  const [prevDestCoords, setPrevDestCoords] = useState(destCoords);

  if (parkCoords.lat !== prevParkCoords.lat || parkCoords.lng !== prevParkCoords.lng ||
      destCoords.lat !== prevDestCoords.lat || destCoords.lng !== prevDestCoords.lng) {
    setParkLat(parkCoords.lat.toString());
    setParkLng(parkCoords.lng.toString());
    setDestLat(destCoords.lat.toString());
    setDestLng(destCoords.lng.toString());
    setPrevParkCoords(parkCoords);
    setPrevDestCoords(destCoords);
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const pLat = parseFloat(parkLat);
    const pLng = parseFloat(parkLng);
    const dLat = parseFloat(destLat);
    const dLng = parseFloat(destLng);

    // Coordinate validation
    if (isNaN(pLat) || pLat < -90 || pLat > 90) {
      onTriggerToast("Validation Error", "Park Latitude must be a number between -90 and 90.", "warn");
      return;
    }
    if (isNaN(pLng) || pLng < -180 || pLng > 180) {
      onTriggerToast("Validation Error", "Park Longitude must be a number between -180 and 180.", "warn");
      return;
    }
    if (isNaN(dLat) || dLat < -90 || dLat > 90) {
      onTriggerToast("Validation Error", "Destination Latitude must be a number between -90 and 90.", "warn");
      return;
    }
    if (isNaN(dLng) || dLng < -180 || dLng > 180) {
      onTriggerToast("Validation Error", "Destination Longitude must be a number between -180 and 180.", "warn");
      return;
    }

    onSave({ lat: pLat, lng: pLng }, { lat: dLat, lng: dLng });
  };

  return (
    <div className="panel">
      <h2 className="panel-title">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--color-cyan)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
          <circle cx="12" cy="10" r="3" />
        </svg>
        Route Configuration
      </h2>
      
      <p style={{ fontSize: "0.75rem", color: "var(--text-secondary)", margin: "0 0 4px 0" }}>
        Configure origin/destination geofences for hardware synchronization.
      </p>

      <form onSubmit={handleSubmit} className="settings-form">
        {/* PARK DETAILS */}
        <div className="form-group">
          <label style={{ color: "var(--color-blue)", fontWeight: 600 }}>Terminal Park (Origin)</label>
          <div className="form-row" style={{ display: "flex", gap: "8px" }}>
            <div style={{ flex: 1 }}>
              <input
                type="text"
                placeholder="Latitude"
                value={parkLat}
                onChange={(e) => setParkLat(e.target.value)}
                style={{ width: "100%" }}
              />
            </div>
            <div style={{ flex: 1 }}>
              <input
                type="text"
                placeholder="Longitude"
                value={parkLng}
                onChange={(e) => setParkLng(e.target.value)}
                style={{ width: "100%" }}
              />
            </div>
          </div>
        </div>

        {/* DESTINATION DETAILS */}
        <div className="form-group" style={{ marginTop: "4px" }}>
          <label style={{ color: "var(--color-purple)", fontWeight: 600 }}>Destination Park</label>
          <div className="form-row" style={{ display: "flex", gap: "8px" }}>
            <div style={{ flex: 1 }}>
              <input
                type="text"
                placeholder="Latitude"
                value={destLat}
                onChange={(e) => setDestLat(e.target.value)}
                style={{ width: "100%" }}
              />
            </div>
            <div style={{ flex: 1 }}>
              <input
                type="text"
                placeholder="Longitude"
                value={destLng}
                onChange={(e) => setDestLng(e.target.value)}
                style={{ width: "100%" }}
              />
            </div>
          </div>
        </div>

        <button type="submit" className="btn-primary" style={{ marginTop: "8px" }}>
          Save to Cloud
        </button>
      </form>
    </div>
  );
}
