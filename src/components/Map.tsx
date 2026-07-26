"use client";

import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

interface MapProps {
  latitude: number;
  longitude: number;
  heading: number;
  state: number;
  deviceId: string;
  routePoints: Array<{ lat: number; lng: number }>;
  parkCoords?: { lat: number; lng: number };
  destCoords?: { lat: number; lng: number };
}

type MapLayerType = "dark" | "satellite" | "streets";

// Custom pins for Park (Origin) and Destination
const getParkIcon = () => {
  return L.divIcon({
    html: `
      <div style="display: flex; flex-direction: column; align-items: center; transform: translate(-50%, -100%); position: absolute;">
        <div style="background: #3b82f6; border: 2px solid #ffffff; width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 10px rgba(0,0,0,0.5);">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
            <polyline points="9 22 9 12 15 12 15 22"/>
          </svg>
        </div>
        <div style="width: 2px; height: 8px; background: #3b82f6; box-shadow: 0 4px 6px rgba(0,0,0,0.3);"></div>
        <div style="background: rgba(15, 23, 42, 0.85); backdrop-filter: blur(4px); border: 1px solid rgba(255,255,255,0.1); border-radius: 4px; padding: 2px 6px; font-size: 10px; font-weight: 600; color: #ffffff; white-space: nowrap; margin-top: 2px;">
          PARK (START)
        </div>
      </div>
    `,
    className: "custom-park-pin",
    iconSize: [0, 0],
  });
};

const getDestIcon = () => {
  return L.divIcon({
    html: `
      <div style="display: flex; flex-direction: column; align-items: center; transform: translate(-50%, -100%); position: absolute;">
        <div style="background: #a855f7; border: 2px solid #ffffff; width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 10px rgba(0,0,0,0.5);">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="10" r="3"/>
            <path d="M12 21.7c-3.1-3.6-7-8.2-7-11.7A7 7 0 0 1 19 10c0 3.5-3.9 8.1-7 11.7z"/>
          </svg>
        </div>
        <div style="width: 2px; height: 8px; background: #a855f7; box-shadow: 0 4px 6px rgba(0,0,0,0.3);"></div>
        <div style="background: rgba(15, 23, 42, 0.85); backdrop-filter: blur(4px); border: 1px solid rgba(255,255,255,0.1); border-radius: 4px; padding: 2px 6px; font-size: 10px; font-weight: 600; color: #ffffff; white-space: nowrap; margin-top: 2px;">
          DESTINATION
        </div>
      </div>
    `,
    className: "custom-dest-pin",
    iconSize: [0, 0],
  });
};

export default function Map({
  latitude,
  longitude,
  heading,
  state,
  deviceId,
  routePoints,
  parkCoords,
  destCoords,
}: MapProps) {
  const mapRef = useRef<L.Map | null>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const busMarkerRef = useRef<L.Marker | null>(null);
  const parkMarkerRef = useRef<L.Marker | null>(null);
  const destMarkerRef = useRef<L.Marker | null>(null);
  const glowPolylineRef = useRef<L.Polyline | null>(null);
  const corePolylineRef = useRef<L.Polyline | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);

  const [activeLayer, setActiveLayer] = useState<MapLayerType>("dark");
  const [mapReady, setMapReady] = useState(false);

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    // Create Leaflet Map Instance centered around Ilorin, Nigeria
    const map = L.map(mapContainerRef.current, {
      zoomControl: false, // Hide default zoom control to customize placement
      attributionControl: true,
    }).setView([8.489, 4.677], 15);

    // Add zoom control at the bottom right for better spacing
    L.control.zoom({ position: "bottomright" }).addTo(map);

    // Initial Tile Layer: Dark Mode
    const darkTile = L.tileLayer(
      "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
      {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: "abcd",
        maxZoom: 20,
      }
    ).addTo(map);

    tileLayerRef.current = darkTile;
    mapRef.current = map;
    setMapReady(true);

    if (routePoints.length > 0) {
      // Create a gorgeous dual-stroke glowing route polyline path
      const latlngs = routePoints.map((p) => [p.lat, p.lng] as L.LatLngExpression);
      
      // Bottom glow line
      const glowPolyline = L.polyline(latlngs, {
        color: "#06b6d4",
        weight: 8,
        opacity: 0.25,
      }).addTo(map);
      glowPolylineRef.current = glowPolyline;

      // Top core line
      const corePolyline = L.polyline(latlngs, {
        color: "#22d3ee",
        weight: 3.5,
        opacity: 0.8,
        dashArray: "2, 8", // Elegant dashed pattern
      }).addTo(map);
      corePolylineRef.current = corePolyline;

      // Fit map bounds to show full route initially
      map.fitBounds(corePolyline.getBounds(), { padding: [50, 50] });
    }

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        setMapReady(false);
      }
    };
  }, [routePoints]);

  // Handle Park and Destination Markers dynamically
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    const pCoords = parkCoords || (routePoints.length > 0 ? { lat: routePoints[0].lat, lng: routePoints[0].lng } : null);
    const dCoords = destCoords || (routePoints.length > 0 ? { lat: routePoints[routePoints.length - 1].lat, lng: routePoints[routePoints.length - 1].lng } : null);

    const parkIcon = getParkIcon();
    const destIcon = getDestIcon();

    if (pCoords && parkIcon) {
      if (parkMarkerRef.current) {
        parkMarkerRef.current.setLatLng([pCoords.lat, pCoords.lng]);
      } else {
        parkMarkerRef.current = L.marker([pCoords.lat, pCoords.lng], { icon: parkIcon }).addTo(map);
      }
    }

    if (dCoords && destIcon) {
      if (destMarkerRef.current) {
        destMarkerRef.current.setLatLng([dCoords.lat, dCoords.lng]);
      } else {
        destMarkerRef.current = L.marker([dCoords.lat, dCoords.lng], { icon: destIcon }).addTo(map);
      }
    }
  }, [parkCoords, destCoords, routePoints, mapReady]);

  // Handle Layer Toggle changes
  const handleLayerChange = (layer: MapLayerType) => {
    setActiveLayer(layer);
    const map = mapRef.current;
    if (!map) return;

    // Remove existing tile layer
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    let url = "";
    let attr = "";
    let maxZoom = 20;

    switch (layer) {
      case "satellite":
        url = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
        attr = "Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community";
        maxZoom = 19;
        break;
      case "streets":
        url = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
        attr = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
        maxZoom = 19;
        break;
      case "dark":
      default:
        url = "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png";
        attr = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>';
        maxZoom = 20;
        break;
    }

    const newTile = L.tileLayer(url, {
      attribution: attr,
      maxZoom: maxZoom,
    }).addTo(map);

    tileLayerRef.current = newTile;

    // Update path colors to match satellite view visibility
    if (glowPolylineRef.current && corePolylineRef.current) {
      if (layer === "satellite") {
        glowPolylineRef.current.setStyle({ color: "#f43f5e", opacity: 0.35, weight: 10 });
        corePolylineRef.current.setStyle({ color: "#ffffff", opacity: 0.95, weight: 4 });
      } else {
        glowPolylineRef.current.setStyle({ color: "#06b6d4", opacity: 0.25, weight: 8 });
        corePolylineRef.current.setStyle({ color: "#22d3ee", opacity: 0.8, weight: 3.5 });
      }
    }
  };

  // Handle Updates to Live Bus Position & Orientation
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // Get color status based on bus state
    let stateColor = "#f59e0b"; // booting
    if (state === 1) stateColor = "#3b82f6"; // at park
    if (state === 2) stateColor = "#10b981"; // en route
    if (state === 3) stateColor = "#a855f7"; // arrived

    // Custom DivIcon for the bus marker which contains the rotating SVG arrow
    const busIcon = L.divIcon({
      html: `
        <div class="bus-marker-wrapper">
          <div class="bus-marker-shadow" style="border-color: ${stateColor}; background: ${stateColor}33;"></div>
          <div style="transform: rotate(${heading}deg); transition: transform 0.6s cubic-bezier(0.25, 0.8, 0.25, 1); display: flex; align-items: center; justify-content: center; z-index: 2;">
            <svg width="34" height="34" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="arrowGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#ffffff" />
                  <stop offset="100%" stop-color="${stateColor}" />
                </linearGradient>
                <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
                  <feDropShadow dx="0" dy="2" stdDeviation="2" flood-opacity="0.5"/>
                </filter>
              </defs>
              <!-- Sleek directional aircraft/jet arrowhead pointing straight UP (0deg) -->
              <polygon points="12,2 21,20 12,16 3,20" fill="url(#arrowGrad)" stroke="#ffffff" stroke-width="1.5" filter="url(#shadow)"/>
            </svg>
          </div>
        </div>
      `,
      className: "bus-marker-icon",
      iconSize: [40, 40],
      iconAnchor: [20, 20],
    });

    if (busMarkerRef.current) {
      // Update position
      busMarkerRef.current.setLatLng([latitude, longitude]);
      // Update icon (which contains the updated heading rotation and colors)
      busMarkerRef.current.setIcon(busIcon);
    } else {
      // Create new marker
      const marker = L.marker([latitude, longitude], { icon: busIcon }).addTo(map);
      
      // Bind popup showing deviceId and state
      marker.bindPopup(`
        <div style="color: #ffffff; font-family: sans-serif; font-size: 12px; padding: 2px;">
          <strong style="color: #06b6d4; font-size: 14px;">${deviceId}</strong><br/>
          <div style="margin-top: 4px; display: flex; align-items: center; gap: 4px;">
            <span style="display:inline-block; width:8px; height:8px; border-radius:50%; background: ${stateColor};"></span>
            <span>Status: ${state === 0 ? "Booting" : state === 1 ? "At Park" : state === 2 ? "En Route" : "Arrived"}</span>
          </div>
        </div>
      `, {
        closeButton: false,
        className: "custom-map-popup"
      });

      busMarkerRef.current = marker;
    }

    // Pan map to follow bus if it's En Route
    if (state === 2) {
      map.panTo([latitude, longitude], { animate: true, duration: 0.8 });
    }
  }, [latitude, longitude, heading, state, deviceId]);

  return (
    <div className="panel map-panel">
      {/* Device Info overlay */}
      <div className="map-overlay-badge">
        <span className="status-dot active"></span>
        <span>Device ID: <strong>{deviceId}</strong></span>
      </div>

      {/* Layer selector bar */}
      <div className="map-layer-selector">
        <button
          onClick={() => handleLayerChange("dark")}
          className={activeLayer === "dark" ? "active" : ""}
          title="Dark Map"
        >
          🌌 Dark
        </button>
        <button
          onClick={() => handleLayerChange("satellite")}
          className={activeLayer === "satellite" ? "active" : ""}
          title="Satellite Imagery"
        >
          🛰️ Satellite
        </button>
        <button
          onClick={() => handleLayerChange("streets")}
          className={activeLayer === "streets" ? "active" : ""}
          title="Streets"
        >
          🗺️ Streets
        </button>
      </div>

      <div ref={mapContainerRef} className="map-wrapper" />
      <style jsx global>{`
        /* Floating Layer Selector styles */
        .map-layer-selector {
          position: absolute;
          top: 16px;
          left: 16px;
          z-index: 999;
          background: rgba(15, 23, 42, 0.85);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          border: 1px solid rgba(255, 255, 255, 0.1);
          padding: 4px;
          border-radius: 12px;
          display: flex;
          gap: 4px;
          box-shadow: 0 4px 15px rgba(0, 0, 0, 0.4);
        }

        .map-layer-selector button {
          background: transparent;
          border: none;
          color: var(--text-secondary);
          padding: 6px 12px;
          border-radius: 8px;
          font-family: var(--font-sans);
          font-size: 0.75rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s ease;
          display: flex;
          align-items: center;
          gap: 4px;
        }

        .map-layer-selector button:hover {
          color: #fff;
          background: rgba(255, 255, 255, 0.05);
        }

        .map-layer-selector button.active {
          color: #fff;
          background: linear-gradient(135deg, var(--color-cyan), var(--color-blue));
          box-shadow: 0 2px 8px rgba(6, 182, 212, 0.35);
        }

        /* Map Popup Styling override to match our dark theme */
        .custom-map-popup .leaflet-popup-content-wrapper {
          background: rgba(15, 23, 42, 0.95) !important;
          border: 1px solid rgba(255, 255, 255, 0.12) !important;
          backdrop-filter: blur(8px) !important;
          border-radius: 8px !important;
          box-shadow: 0 4px 15px rgba(0, 0, 0, 0.5) !important;
        }
        .custom-map-popup .leaflet-popup-tip {
          background: rgba(15, 23, 42, 0.95) !important;
          border-left: 1px solid rgba(255, 255, 255, 0.12) !important;
          border-bottom: 1px solid rgba(255, 255, 255, 0.12) !important;
        }

        /* Make marker movement transition smooth */
        .bus-marker-icon {
          transition: transform 0.8s cubic-bezier(0.25, 0.8, 0.25, 1) !important;
        }
      `}</style>
    </div>
  );
}
