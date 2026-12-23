import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { formatTimeAgo, speakVehicleStatus } from "../utils/voiceHelper";

export default function MapVoiceView({ vehicle, lang, onBack }) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerRef = useRef(null);
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Initialize Leaflet Map once
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current).setView(
      [vehicle.lat, vehicle.lng],
      15
    );

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap",
    }).addTo(map);

    const truckIcon = L.divIcon({
      className: "custom-truck-pin",
      html: `<div class="pin-badge">🚛 ${vehicle.plate}</div>`,
      iconSize: [120, 40],
      iconAnchor: [60, 20],
    });

    const marker = L.marker([vehicle.lat, vehicle.lng], {
      icon: truckIcon,
    }).addTo(map);

    mapInstanceRef.current = map;
    markerRef.current = marker;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Update pin when simulated coordinates move
  useEffect(() => {
    if (mapInstanceRef.current && markerRef.current) {
      markerRef.current.setLatLng([vehicle.lat, vehicle.lng]);
      mapInstanceRef.current.panTo([vehicle.lat, vehicle.lng]);
    }
  }, [vehicle.lat, vehicle.lng]);

  const handleVoiceClick = () => {
    speakVehicleStatus(
      vehicle,
      lang,
      () => setIsSpeaking(true),
      () => setIsSpeaking(false)
    );
  };

  const statusConfig = {
    moving: {
      bg: "#DCFCE7",
      border: "#16A34A",
      color: "#15803D",
      label: lang === "ur" ? "🟢 چل رہی ہے" : "🟢 Moving",
    },
    idle: {
      bg: "#FEF9C3",
      border: "#CA8A04",
      color: "#854D0E",
      label: lang === "ur" ? "🟡 اسٹارٹ کھڑی ہے" : "🟡 Idle",
    },
    parked: {
      bg: "#FEE2E2",
      border: "#DC2626",
      color: "#B91C1C",
      label: lang === "ur" ? "🔴 کھڑی ہے" : "🔴 Parked",
    },
  }[vehicle.status];

  return (
    <div className="screen-container">
      {/* Top Bar with Big Back Button */}
      <div className="top-bar">
        <button className="btn-back" onClick={onBack}>
          {lang === "ur" ? "← واپس جائیں" : "← Back"}
        </button>
        <span className="header-plate">{vehicle.plate}</span>
      </div>

      {/* Interactive Map Canvas */}
      <div className="map-wrapper">
        <div ref={mapContainerRef} className="leaflet-map-box" />
      </div>

      {/* Bottom Details & Full-Width Voice Card */}
      <div className="map-bottom-card">
        <div className="two-col-stats">
          <div
            className="stat-box"
            style={{
              backgroundColor: statusConfig.bg,
              borderColor: statusConfig.border,
            }}
          >
            <span className="stat-label">
              {lang === "ur" ? "حالت / Status" : "Status"}
            </span>
            <strong style={{ color: statusConfig.color, fontSize: "16px" }}>
              {statusConfig.label}
            </strong>
          </div>

          <div className="stat-box">
            <span className="stat-label">
              {lang === "ur" ? "رفتار / Speed" : "Speed"}
            </span>
            <strong style={{ color: "#0F172A", fontSize: "16px" }}>
              {vehicle.speed} km/h
            </strong>
          </div>
        </div>

        <p className="detail-location">
          📍 {lang === "ur" ? vehicle.locationUr : vehicle.locationEn}
        </p>
        <p className="detail-time">
          🕒 {lang === "ur" ? "آخری اپڈیٹ:" : "Last Updated:"}{" "}
          {formatTimeAgo(vehicle.secondsAgo, lang)}
        </p>

        <button
          className={`btn-voice-full ${isSpeaking ? "speaking-pulse" : ""}`}
          onClick={handleVoiceClick}
        >
          <span>
            {isSpeaking
              ? lang === "ur"
                ? "🔊 آواز چل رہی ہے..."
                : "🔊 Speaking..."
              : lang === "ur"
              ? "🔊 گاڑی کا حال سنیں"
              : "🔊 Read Status Aloud"}
          </span>
          <small>(Read Status Aloud)</small>
        </button>
      </div>
    </div>
  );
}