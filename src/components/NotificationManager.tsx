"use client";

import { useState, useEffect, useRef } from "react";

interface NotificationManagerProps {
  state: number;
  deviceId: string;
  onTriggerToast: (title: string, message: string, type: "success" | "info" | "warn") => void;
}

export default function NotificationManager({
  state,
  deviceId,
  onTriggerToast,
}: NotificationManagerProps) {
  const [permission, setPermission] = useState<NotificationPermission>(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      return Notification.permission;
    }
    return "default";
  });
  const [notifyOnPark, setNotifyOnPark] = useState(false);
  const [notifyOnArrived, setNotifyOnArrived] = useState(false);
  
  // Keep track of previous state to detect transitions
  const prevRef = useRef<number | null>(null);

  const requestPermission = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      onTriggerToast("System Alert", "Notifications not supported by this browser.", "warn");
      return;
    }

    try {
      const status = await Notification.requestPermission();
      setPermission(status);
      if (status === "granted") {
        onTriggerToast("System Push Active", "You will now receive desktop alerts for bus status changes.", "success");
      } else if (status === "denied") {
        onTriggerToast("Permissions Denied", "Enable desktop notifications in your browser settings.", "warn");
      }
    } catch {
      onTriggerToast("Error", "Could not request notification permissions.", "warn");
    }
  };

  const triggerNotification = (title: string, body: string) => {
    if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
      new Notification(title, {
        body,
        icon: "/favicon.ico",
      });
    }
  };

  // Monitor state changes to trigger alerts
  useEffect(() => {
    const prevState = prevRef.current;
    
    // Only trigger alerts on a valid transition (from a different state)
    if (prevState !== null && prevState !== state) {
      // 1 = AT PARK
      if (state === 1 && notifyOnPark) {
        triggerNotification(
          "Bus At Park",
          `Smart Tracker: ${deviceId} has successfully arrived back at the terminal park.`
        );
        onTriggerToast("Bus At Park", `${deviceId} is now at the starting terminal.`, "info");
      }
      
      // 3 = ARRIVED
      if (state === 3 && notifyOnArrived) {
        triggerNotification(
          "Bus Arrived",
          `Smart Tracker: ${deviceId} has reached its destination terminal.`
        );
        onTriggerToast("Bus Arrived", `${deviceId} has reached the destination!`, "success");
      }
    }
    
    // Update reference
    prevRef.current = state;
  }, [state, notifyOnPark, notifyOnArrived, deviceId, onTriggerToast]);

  const toggleParkNotification = () => {
    if (permission !== "granted" && !notifyOnPark) {
      requestPermission();
    }
    setNotifyOnPark(!notifyOnPark);
    onTriggerToast(
      !notifyOnPark ? "Subscribed" : "Unsubscribed",
      !notifyOnPark 
        ? "Alerts enabled for when the bus arrives at the Terminal Park."
        : "Alerts disabled for Terminal Park arrival.",
      "info"
    );
  };

  const toggleArrivalNotification = () => {
    if (permission !== "granted" && !notifyOnArrived) {
      requestPermission();
    }
    setNotifyOnArrived(!notifyOnArrived);
    onTriggerToast(
      !notifyOnArrived ? "Subscribed" : "Unsubscribed",
      !notifyOnArrived
        ? "Alerts enabled for when the bus reaches its Destination."
        : "Alerts disabled for Destination arrival.",
      "info"
    );
  };

  return (
    <div className="panel">
      <div className="panel-header">
        <h2 className="panel-title">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--color-purple)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
          </svg>
          Alert Manager
        </h2>
        {permission !== "granted" && (
          <button 
            onClick={requestPermission} 
            className="btn-secondary" 
            style={{ padding: "4px 8px", fontSize: "0.7rem", borderRadius: "6px" }}
          >
            Enable Push
          </button>
        )}
      </div>
      
      <p style={{ fontSize: "0.75rem", color: "var(--text-secondary)", margin: "0 0 4px 0" }}>
        Get system push alerts when a bus reaches target geofenced boundaries.
      </p>

      <div className="notif-btn-group">
        {/* Toggle Park Notification */}
        <button 
          onClick={toggleParkNotification}
          className={`notif-toggle-btn ${notifyOnPark ? "subscribed" : ""}`}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <span style={{ 
              width: "8px", 
              height: "8px", 
              borderRadius: "50%", 
              backgroundColor: "var(--color-blue)" 
            }} />
            <span>Notify when At Park</span>
          </div>
          <span className="notif-status-badge">
            {notifyOnPark ? "Active" : "Off"}
          </span>
        </button>

        {/* Toggle Arrival Notification */}
        <button 
          onClick={toggleArrivalNotification}
          className={`notif-toggle-btn ${notifyOnArrived ? "subscribed" : ""}`}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <span style={{ 
              width: "8px", 
              height: "8px", 
              borderRadius: "50%", 
              backgroundColor: "var(--color-purple)" 
            }} />
            <span>Notify when Arrived</span>
          </div>
          <span className="notif-status-badge">
            {notifyOnArrived ? "Active" : "Off"}
          </span>
        </button>
      </div>

      <div style={{ 
        fontSize: "0.7rem", 
        color: "var(--text-muted)", 
        display: "flex", 
        alignItems: "center", 
        gap: "4px",
        marginTop: "2px"
      }}>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="10"/>
          <line x1="12" y1="16" x2="12" y2="12"/>
          <line x1="12" y1="8" x2="12.01" y2="8"/>
        </svg>
        <span>Push status: <strong>{permission.toUpperCase()}</strong></span>
      </div>
    </div>
  );
}
