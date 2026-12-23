import React, { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { speakVehicleStatus } from "../utils/voiceHelper";

export default function FullFleetMap({ vehicles, lang = "ur", onBack }) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersRef = useRef({});
  const trailsRef = useRef({}); // Route history coordinates store

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    // Lahore Center Initialize
    const map = L.map(mapContainerRef.current).setView([31.5204, 74.3587], 12);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
    }).addTo(map);

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Update Markers & Live Route Trails whenever vehicles update (every 5s)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !vehicles.length) return;

    vehicles.forEach((v) => {
      const lat = v.lat || 31.5204;
      const lng = v.lng || 74.3587;
      const isOverSpeed = v.status === "moving" && v.speed > 80;

      // Pin Color based on status
      const pinColor = isOverSpeed
        ? "#dc2626"
        : v.status === "moving"
        ? "#16a34a"
        : v.status === "idle"
        ? "#eab308"
        : "#64748b";

      const customIcon = L.divIcon({
        className: "custom-fleet-pin",
        html: `
          <div style="
            background: ${pinColor};
            color: white;
            font-weight: 800;
            font-size: 11px;
            padding: 4px 8px;
            border-radius: 12px;
            border: 2px solid white;
            box-shadow: 0 3px 10px rgba(0,0,0,0.35);
            white-space: nowrap;
            text-align: center;
          ">
            🚚 ${v.plate}
          </div>
        `,
        iconSize: [90, 28],
        iconAnchor: [45, 14],
      });

      const popupHtml = `
        <div style="font-family: sans-serif; min-width: 170px;">
          <strong style="font-size: 15px;">🚚 ${v.plate}</strong><br/>
          <span style="color: #475569; font-size: 12px;">${
            lang === "ur" ? v.typeUr : v.typeEn
          } • ${v.driverName || "Ustad Bashir"}</span><br/><br/>
          <div>📍 <b>${lang === "ur" ? v.locationUr : v.locationEn}</b></div>
          <div>⚡ Speed: <b>${v.speed} km/h</b></div>
          <div>⛽ Fuel: <b>${v.fuelLevel ?? 75}%</b></div>
          <div>🛣️ Today: <b>${v.dailyDistance ?? 0} km</b></div>
        </div>
      `;

      // Update or Create Marker
      if (markersRef.current[v.id]) {
        markersRef.current[v.id].setLatLng([lat, lng]);
        markersRef.current[v.id].setIcon(customIcon);
        markersRef.current[v.id].setPopupContent(popupHtml);
      } else {
        const marker = L.marker([lat, lng], { icon: customIcon })
          .addTo(map)
          .bindPopup(popupHtml);
        markersRef.current[v.id] = marker;
      }

      // Record Route Trail History (Last 20 GPS points)
      if (!trailsRef.current[v.id]) {
        trailsRef.current[v.id] = {
          coords: [[lat, lng]],
          polyline: L.polyline([[lat, lng]], {
            color: pinColor,
            weight: 4,
            opacity: 0.7,
            dashArray: "6, 6",
          }).addTo(map),
        };
      } else {
        const trail = trailsRef.current[v.id];
        const lastCoord = trail.coords[trail.coords.length - 1];
        if (lastCoord[0] !== lat || lastCoord[1] !== lng) {
          trail.coords.push([lat, lng]);
          if (trail.coords.length > 20) trail.coords.shift();
          trail.polyline.setLatLngs(trail.coords);
          trail.polyline.setStyle({ color: pinColor });
        }
      }
    });
  }, [vehicles, lang]);

  return (
    <div className="screen-container">
      {/* Header */}
      <header className="top-bar">
        <div>
          <p className="welcome-sub">
            {lang === "ur" ? "لاہور لائیو GPS ٹریکنگ" : "Lahore Live GPS Tracking"}
          </p>
          <h1 className="brand-heading">
            🗺️ {lang === "ur" ? "پوری فلیٹ کا لائیو نقشہ" : "Full Fleet Live Map"}
          </h1>
        </div>
        <button
          onClick={onBack}
          style={{
            padding: "9px 16px",
            borderRadius: "10px",
            border: "none",
            background: "#0f172a",
            color: "white",
            fontWeight: "700",
            cursor: "pointer",
          }}
        >
          ⬅️ {lang === "ur" ? "ڈیش بورڈ پر واپس" : "Back to Dashboard"}
        </button>
      </header>

      {/* Legend Strip */}
      <div
        style={{
          display: "flex",
          gap: "12px",
          flexWrap: "wrap",
          background: "white",
          padding: "10px 14px",
          borderRadius: "10px",
          marginBottom: "12px",
          fontSize: "12px",
          fontWeight: "700",
          border: "1px solid #e2e8f0",
        }}
      >
        <span style={{ color: "#16a34a" }}>🟢 {lang === "ur" ? "چل رہی ہے" : "Moving"}</span>
        <span style={{ color: "#eab308" }}>🟡 {lang === "ur" ? "اسٹارٹ کھڑی" : "Idle"}</span>
        <span style={{ color: "#64748b" }}>⚫ {lang === "ur" ? "پارک" : "Parked"}</span>
        <span style={{ color: "#dc2626" }}>🔴 {lang === "ur" ? "تیز رفتاری (>80)" : "Over-Speed"}</span>
      </div>

      {/* Interactive Leaflet Map Container */}
      <div
        ref={mapContainerRef}
        style={{
          width: "100%",
          height: "430px",
          borderRadius: "14px",
          overflow: "hidden",
          border: "2px solid #cbd5e1",
          boxShadow: "0 6px 18px rgba(0,0,0,0.08)",
        }}
      />

      {/* Quick Vehicle Selector Chips below Map */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
          gap: "8px",
          marginTop: "14px",
        }}
      >
        {vehicles.map((v) => (
          <button
            key={v.id}
            onClick={() => {
              if (mapInstanceRef.current) {
                mapInstanceRef.current.flyTo([v.lat, v.lng], 15);
                markersRef.current[v.id]?.openPopup();
              }
              speakVehicleStatus(v, lang);
            }}
            style={{
              background: "white",
              border: "1px solid #cbd5e1",
              borderRadius: "10px",
              padding: "10px",
              textAlign: "left",
              cursor: "pointer",
              fontWeight: "700",
              fontSize: "13px",
            }}
          >
            <div>🚚 {v.plate}</div>
            <div style={{ fontSize: "11px", color: "#64748b", fontWeight: "500" }}>
              {v.speed} km/h • ⛽ {v.fuelLevel ?? 75}%
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}