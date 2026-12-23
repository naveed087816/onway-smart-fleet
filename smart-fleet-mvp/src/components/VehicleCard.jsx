import React, { useState } from "react";

export default function VehicleCard({ vehicle, lang = "ur", onRefresh, onDelete }) {
  const [refueling, setRefueling] = useState(false);

  const fuel = vehicle.fuelLevel ?? 75;
  const isIgnitionOn = vehicle.ignition ?? vehicle.status === "moving";
  const dailyKm = vehicle.dailyDistance ?? 0;

  // Fuel bar color logic
  const getFuelColor = (level) => {
    if (level <= 20) return "#dc2626"; // Red (Low Fuel)
    if (level <= 45) return "#f59e0b"; // Amber
    return "#16a34a"; // Green
  };

  // Status badge color
  const getStatusStyle = (status) => {
    if (status === "moving") return { bg: "#dcfce7", color: "#15803d", labelUr: "چل رہی ہے", labelEn: "Moving" };
    if (status === "idle") return { bg: "#fef3c7", color: "#b45309", labelUr: "کھڑی (انجن آن)", labelEn: "Idle" };
    return { bg: "#f3f4f6", color: "#374151", labelUr: "پارک ہے", labelEn: "Parked" };
  };

  const statusInfo = getStatusStyle(vehicle.status);

  // 1-Click Refuel Handler
  const handleRefuel = async () => {
    try {
      setRefueling(true);
      await fetch(`http://localhost:5000/api/vehicles/${vehicle._id}/refuel`, {
        method: "PUT",
      });
      if (onRefresh) onRefresh();
    } catch (err) {
      console.error("Refuel failed:", err);
    } finally {
      setRefueling(false);
    }
  };

  return (
    <div
      style={{
        background: "#ffffff",
        borderRadius: "14px",
        padding: "20px",
        border: fuel <= 20 ? "2px solid #dc2626" : "1px solid #e5e7eb",
        boxShadow: "0 4px 12px rgba(0,0,0,0.05)",
        display: "flex",
        flexDirection: "column",
        gap: "12px",
      }}
    >
      {/* Top Row: Plate + Status */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h3 style={{ margin: 0, fontSize: "20px", fontWeight: "800", color: "#111827" }}>
            🚚 {vehicle.plate}
          </h3>
          <span style={{ fontSize: "13px", color: "#6b7280" }}>
            {lang === "ur" ? vehicle.typeUr : vehicle.typeEn} • {vehicle.driverName || "Ustad Bashir"}
          </span>
        </div>

        <span
          style={{
            background: statusInfo.bg,
            color: statusInfo.color,
            padding: "5px 12px",
            borderRadius: "20px",
            fontSize: "12px",
            fontWeight: "700",
          }}
        >
          {lang === "ur" ? statusInfo.labelUr : statusInfo.labelEn}
        </span>
      </div>

      {/* Telemetry Row: Ignition + Speed + Daily KM */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
          gap: "8px",
          background: "#f9fafb",
          padding: "10px",
          borderRadius: "10px",
          textAlign: "center",
        }}
      >
        <div>
          <div style={{ fontSize: "11px", color: "#6b7280" }}>
            {lang === "ur" ? "انجن" : "Ignition"}
          </div>
          <div
            style={{
              fontWeight: "800",
              fontSize: "13px",
              color: isIgnitionOn ? "#16a34a" : "#6b7280",
            }}
          >
            {isIgnitionOn ? "🟢 ON" : "⚫ OFF"}
          </div>
        </div>

        <div>
          <div style={{ fontSize: "11px", color: "#6b7280" }}>
            {lang === "ur" ? "رفتار" : "Speed"}
          </div>
          <div style={{ fontWeight: "800", fontSize: "13px", color: "#111827" }}>
            {vehicle.speed} km/h
          </div>
        </div>

        <div>
          <div style={{ fontSize: "11px", color: "#6b7280" }}>
            {lang === "ur" ? "آج کا سفر" : "Today"}
          </div>
          <div style={{ fontWeight: "800", fontSize: "13px", color: "#0284c7" }}>
            {dailyKm} km
          </div>
        </div>
      </div>

      {/* Fuel Level Bar */}
      <div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", marginBottom: "5px" }}>
          <span style={{ fontWeight: "600", color: "#374151" }}>
            ⛽ {lang === "ur" ? "فیول لیول" : "Fuel Level"}
          </span>
          <span style={{ fontWeight: "800", color: getFuelColor(fuel) }}>
            {fuel}% {fuel <= 20 ? (lang === "ur" ? "(کم فیول!)" : "(Low!)") : ""}
          </span>
        </div>

        <div style={{ width: "100%", height: "10px", background: "#e5e7eb", borderRadius: "999px", overflow: "hidden" }}>
          <div
            style={{
              width: `${fuel}%`,
              height: "100%",
              background: getFuelColor(fuel),
              transition: "width 0.4s ease",
            }}
          />
        </div>
      </div>

      {/* Location */}
      <div style={{ fontSize: "13px", color: "#4b5563" }}>
        📍 <strong>{lang === "ur" ? vehicle.locationUr : vehicle.locationEn}</strong>
      </div>

      {/* Action Buttons: 1-Click Refuel + Delete */}
      <div style={{ display: "flex", gap: "8px", marginTop: "4px" }}>
        <button
          onClick={handleRefuel}
          disabled={refueling || fuel >= 100}
          style={{
            flex: 1,
            padding: "8px 12px",
            borderRadius: "8px",
            border: "none",
            background: fuel >= 100 ? "#e5e7eb" : "#0284c7",
            color: fuel >= 100 ? "#6b7280" : "#ffffff",
            fontWeight: "700",
            fontSize: "13px",
            cursor: fuel >= 100 ? "default" : "pointer",
          }}
        >
          {refueling
            ? "..."
            : fuel >= 100
            ? lang === "ur"
              ? "✅ ٹینک فل ہے"
              : "✅ Tank Full"
            : lang === "ur"
            ? "⛽ ٹینک فل کریں (100%)"
            : "⛽ Refuel 100%"}
        </button>

        {onDelete && (
          <button
            onClick={() => onDelete(vehicle._id)}
            style={{
              padding: "8px 12px",
              borderRadius: "8px",
              border: "1px solid #fecaca",
              background: "#fef2f2",
              color: "#dc2626",
              fontWeight: "700",
              fontSize: "13px",
              cursor: "pointer",
            }}
          >
            🗑️
          </button>
        )}
      </div>
    </div>
  );
}