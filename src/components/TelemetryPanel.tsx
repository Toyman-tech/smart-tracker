"use client";

interface TelemetryPanelProps {
  speed: number;
  distanceCovered: number;
  distanceRemaining: number;
  totalDistance: number;
}

export default function TelemetryPanel({
  speed,
  distanceCovered,
  distanceRemaining,
  totalDistance,
}: TelemetryPanelProps) {
  return (
    <div className="telemetry-grid">
      {/* SPEED CARD */}
      <div className="panel telemetry-card cyan">
        <div className="telemetry-icon-box">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
        </div>
        <div className="telemetry-content">
          <span className="telemetry-label">Speed</span>
          <div className="telemetry-value">
            {speed.toFixed(1)}
            <span className="telemetry-unit">km/h</span>
          </div>
        </div>
      </div>

      {/* DISTANCE COVERED CARD */}
      <div className="panel telemetry-card emerald">
        <div className="telemetry-icon-box">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="6" cy="6" r="3" />
            <circle cx="18" cy="18" r="3" />
            <path d="M6 9a9 9 0 0 0 9 9h3" />
          </svg>
        </div>
        <div className="telemetry-content">
          <span className="telemetry-label">Distance Covered</span>
          <div className="telemetry-value">
            {distanceCovered.toFixed(2)}
            <span className="telemetry-unit">km</span>
          </div>
        </div>
      </div>

      {/* REMAINING / TOTAL DISTANCE CARD */}
      <div className="panel telemetry-card purple">
        <div className="telemetry-icon-box">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
            <line x1="4" y1="22" x2="4" y2="15" />
          </svg>
        </div>
        <div className="telemetry-content">
          <span className="telemetry-label">Remaining / Total</span>
          <div className="telemetry-value">
            {distanceRemaining.toFixed(2)}
            <span className="telemetry-unit" style={{ fontSize: "0.75rem", fontWeight: 500, opacity: 0.8 }}>
              {" "}/ {totalDistance.toFixed(2)} km
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
