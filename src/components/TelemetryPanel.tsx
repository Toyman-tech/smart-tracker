"use client";

interface TelemetryPanelProps {
  speed: number;
  battery: number;
  signal: string;
  ignition: boolean;
}

export default function TelemetryPanel({
  speed,
  battery,
  signal,
  ignition,
}: TelemetryPanelProps) {
  // Determine Signal Icon Bars based on the strength string
  const renderSignalBars = (strength: string) => {
    const s = strength?.toLowerCase() || "";
    let activeBars = 0;
    if (s.includes("excellent")) activeBars = 4;
    else if (s.includes("good")) activeBars = 3;
    else if (s.includes("fair")) activeBars = 2;
    else if (s.includes("poor")) activeBars = 1;

    return (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 20h.01" style={{ opacity: activeBars >= 1 ? 1 : 0.2 }} stroke="var(--color-emerald)" strokeWidth="4" />
        <path d="M9 20v-4" style={{ opacity: activeBars >= 2 ? 1 : 0.2 }} stroke={activeBars >= 2 ? "var(--color-emerald)" : "currentColor"} />
        <path d="M14 20v-8" style={{ opacity: activeBars >= 3 ? 1 : 0.2 }} stroke={activeBars >= 3 ? "var(--color-emerald)" : "currentColor"} />
        <path d="M19 20V8" style={{ opacity: activeBars >= 4 ? 1 : 0.2 }} stroke={activeBars >= 4 ? "var(--color-emerald)" : "currentColor"} />
      </svg>
    );
  };

  // Determine battery color based on level
  const getBatteryColor = (level: number) => {
    if (level > 60) return "var(--color-emerald)";
    if (level > 20) return "var(--color-amber)";
    return "var(--color-rose)";
  };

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

      {/* BATTERY CARD */}
      <div className="panel telemetry-card purple">
        <div className="telemetry-icon-box">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="7" width="16" height="10" rx="2" ry="2" />
            <line x1="22" y1="11" x2="22" y2="13" />
            <rect 
              x="4" 
              y="9" 
              width={Math.max(1, Math.min(12, (battery / 100) * 12))} 
              height="6" 
              fill={getBatteryColor(battery)} 
              stroke="none"
            />
          </svg>
        </div>
        <div className="telemetry-content">
          <span className="telemetry-label">Battery</span>
          <div className="telemetry-value" style={{ color: getBatteryColor(battery) }}>
            {battery}
            <span className="telemetry-unit">%</span>
          </div>
        </div>
      </div>

      {/* SIGNAL STRENGTH CARD */}
      <div className="panel telemetry-card emerald">
        <div className="telemetry-icon-box">
          {renderSignalBars(signal)}
        </div>
        <div className="telemetry-content">
          <span className="telemetry-label">Signal</span>
          <div className="telemetry-value">
            {signal || "N/A"}
          </div>
        </div>
      </div>

      {/* IGNITION CARD */}
      <div className="panel telemetry-card blue">
        <div className="telemetry-icon-box" style={{ 
          boxShadow: ignition ? "0 0 12px var(--glow-cyan)" : "none",
          borderColor: ignition ? "var(--color-cyan)" : "rgba(255,255,255,0.05)"
        }}>
          <svg 
            width="24" 
            height="24" 
            viewBox="0 0 24 24" 
            fill="none" 
            stroke={ignition ? "var(--color-cyan)" : "var(--text-muted)"} 
            strokeWidth="2.5" 
            strokeLinecap="round" 
            strokeLinejoin="round"
            style={{ filter: ignition ? "drop-shadow(0 0 4px var(--color-cyan))" : "none" }}
          >
            <path d="M18.36 6.64a9 9 0 1 1-12.73 0" />
            <line x1="12" y1="2" x2="12" y2="12" />
          </svg>
        </div>
        <div className="telemetry-content">
          <span className="telemetry-label">Ignition</span>
          <div className="telemetry-value" style={{ color: ignition ? "var(--color-cyan)" : "var(--text-secondary)" }}>
            {ignition ? "ON" : "OFF"}
          </div>
        </div>
      </div>
    </div>
  );
}
