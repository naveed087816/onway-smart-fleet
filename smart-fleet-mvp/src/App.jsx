import React, { useEffect, useRef, useState } from "react";
import "./App.css";
import LoginScreen from "./components/LoginScreen";
import MapVoiceView from "./components/MapVoiceView";
import FullFleetMap from "./components/FullFleetMap";
import AdminDashboard from "./components/AdminDashboard";
import SandboxCheckout from "./components/SandboxCheckout";
import RouteReportView from "./components/RouteReportView";
import {
  formatTimeAgo,
  speakAlertWarning,
  speakAllSummary,
  speakVehicleStatus,
} from "./utils/voiceHelper";

const API_BASE = import.meta.env.VITE_API_URL || "https://onway-smart-fleet.vercel.app";

export default function App() {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem("onway_user");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [lang, setLang] = useState("ur");
  const [vehicles, setVehicles] = useState([]);
  const [selectedVehicleId, setSelectedVehicleId] = useState(null);
  const [showFullMap, setShowFullMap] = useState(false);
  const [reportVehicleId, setReportVehicleId] = useState(null);
  const [speakingId, setSpeakingId] = useState(null);
  const [refuelingId, setRefuelingId] = useState(null);
  const [showAdmin, setShowAdmin] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);

  // GPS Tracker IMEI Edit States
  const [editingImeiId, setEditingImeiId] = useState(null);
  const [imeiInput, setImeiInput] = useState("");
  const [savingImei, setSavingImei] = useState(false);

  // Smart Alerts & Auto Voice States
  const [autoVoiceAlerts, setAutoVoiceAlerts] = useState(false);
  const [activeAlerts, setActiveAlerts] = useState([]);
  const alertedKeysRef = useRef(new Set());

  const fetchVehicles = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/vehicles`);
      const data = await res.json();

      const formatted = data.map((v) => {
        const diffSec = Math.max(
          1,
          Math.floor((Date.now() - new Date(v.lastUpdated).getTime()) / 1000)
        );
        return {
          ...v,
          id: v._id,
          secondsAgo: diffSec,
        };
      });

      setVehicles(formatted);
      evaluateSmartAlerts(formatted);
    } catch (err) {
      console.error("Failed to fetch vehicles:", err);
    }
  };

  const evaluateSmartAlerts = (list) => {
    const detected = [];

    list.forEach((v) => {
      const fuel = v.fuelLevel ?? 75;

      if (v.status === "moving" && v.speed > 80) {
        const key = `speed-${v.id}`;
        const msgUr = `خبردار! گاڑی ${v.plate} تیز رفتاری (${v.speed} کلومیٹر فی گھنٹہ) کر رہی ہے`;
        const msgEn = `Warning! Vehicle ${v.plate} is over-speeding at ${v.speed} km/h`;
        const voiceText =
          lang === "ur"
            ? `Khabardar! Gaari number ${v.plate} tez raftari, ${v.speed} kilometer fi ghanta ki speed se chal rahi hai.`
            : msgEn;
        detected.push({ id: key, type: "speed", plate: v.plate, msgUr, msgEn, voiceText });

        if (autoVoiceAlerts && !alertedKeysRef.current.has(key)) {
          alertedKeysRef.current.add(key);
          speakAlertWarning(voiceText, lang);
        }
      } else {
        alertedKeysRef.current.delete(`speed-${v.id}`);
      }

      if (fuel <= 20) {
        const key = `fuel-${v.id}`;
        const msgUr = `توجہ فرمائیں! گاڑی ${v.plate} کا فیول کم (${fuel} فیصد) رہ گیا ہے`;
        const msgEn = `Low Fuel Alert! Vehicle ${v.plate} fuel is down to ${fuel}%`;
        const voiceText =
          lang === "ur"
            ? `Tawajjah farmayein! Gaari number ${v.plate} ka fuel kam ho kar sirf ${fuel} feesad reh gaya hai.`
            : msgEn;
        detected.push({ id: key, type: "fuel", plate: v.plate, msgUr, msgEn, voiceText });

        if (autoVoiceAlerts && !alertedKeysRef.current.has(key)) {
          alertedKeysRef.current.add(key);
          speakAlertWarning(voiceText, lang);
        }
      } else {
        alertedKeysRef.current.delete(`fuel-${v.id}`);
      }
    });

    setActiveAlerts(detected);
  };

  useEffect(() => {
    if (!user) return;
    fetchVehicles();
    const poll = setInterval(fetchVehicles, 5000);
    return () => clearInterval(poll);
  }, [user, autoVoiceAlerts, lang]);

  if (!user) {
    return (
      <LoginScreen
        onLogin={(loggedInUser) => {
          localStorage.setItem("onway_user", JSON.stringify(loggedInUser));
          setUser(loggedInUser);
        }}
      />
    );
  }

  // E-36: Store / Admin Dashboard
  if (showAdmin) {
    return <AdminDashboard onBack={() => setShowAdmin(false)} />;
  }

  // E-37: Test Payment / Sign-Up Checkout
  if (showCheckout) {
    return (
      <div style={{ padding: 16 }}>
        <button
          onClick={() => setShowCheckout(false)}
          style={{
            padding: "8px 14px",
            borderRadius: 8,
            border: "1px solid #cbd5e1",
            background: "#fff",
            cursor: "pointer",
            fontWeight: 700,
          }}
        >
          ← {lang === "ur" ? "واپس" : "Back"}
        </button>
        <SandboxCheckout />
      </div>
    );
  }

  // 1. Single Vehicle Map View
  const selectedVehicle = vehicles.find((v) => v.id === selectedVehicleId);
  if (selectedVehicle) {
    return (
      <MapVoiceView
        vehicle={selectedVehicle}
        lang={lang}
        onBack={() => setSelectedVehicleId(null)}
      />
    );
  }

  // 2. Full Fleet Live Map View
  if (showFullMap) {
    return (
      <FullFleetMap
        vehicles={vehicles}
        lang={lang}
        onBack={() => setShowFullMap(false)}
      />
    );
  }

  // 3. 24-Hour Urdu Route & PDF Report View
  const reportVehicle = vehicles.find((v) => v.id === reportVehicleId);
  if (reportVehicle) {
    return (
      <RouteReportView
        vehicle={reportVehicle}
        lang={lang}
        onBack={() => setReportVehicleId(null)}
      />
    );
  }

  const totalCount = vehicles.length;
  const movingCount = vehicles.filter((v) => v.status === "moving").length;
  const parkedCount = vehicles.filter((v) => v.status !== "moving").length;

  const getBadgeStyle = (status) => {
    if (status === "moving") {
      return {
        text: lang === "ur" ? "چل رہی ہے 🟢" : "Moving 🟢",
        bg: "#dcfce7",
        color: "#15803d",
        border: "#22c55e",
      };
    }
    if (status === "idle") {
      return {
        text: lang === "ur" ? "اسٹارٹ کھڑی ہے 🟡" : "Idle 🟡",
        bg: "#fef9c3",
        color: "#a16207",
        border: "#eab308",
      };
    }
    return {
      text: lang === "ur" ? "کھڑی ہے 🔴" : "Parked 🔴",
      bg: "#fee2e2",
      color: "#b91c1c",
      border: "#ef4444",
    };
  };

  const getFuelColor = (level) => {
    if (level <= 20) return "#dc2626";
    if (level <= 45) return "#f59e0b";
    return "#16a34a";
  };

  const handleCardVoice = (vehicle) => {
    setSpeakingId(vehicle.id);
    speakVehicleStatus(vehicle, lang, null, () => setSpeakingId(null));
  };

  const handleRefuel = async (vehicleId) => {
    try {
      setRefuelingId(vehicleId);
      await fetch(`${API_BASE}/api/vehicles/${vehicleId}/refuel`, {
        method: "PUT",
      });
      await fetchVehicles();
    } catch (err) {
      console.error("Refuel failed:", err);
    } finally {
      setRefuelingId(null);
    }
  };

  const handleSaveImei = async (vehicleId) => {
    try {
      setSavingImei(true);
      await fetch(`${API_BASE}/api/vehicles/${vehicleId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imei: imeiInput.trim() }),
      });
      setEditingImeiId(null);
      setImeiInput("");
      await fetchVehicles();
    } catch (err) {
      console.error("Failed to save IMEI:", err);
    } finally {
      setSavingImei(false);
    }
  };

  return (
    <div className="screen-container">
      {/* Top Bar */}
      <header className="top-bar">
        <div>
          <p className="welcome-sub">
            {lang === "ur" ? `خوش آمدید، ${user.nameUr}` : `Welcome, ${user.nameEn}`}
          </p>
          <h1 className="brand-heading">
            {lang === "ur" ? "OnWay — آن وے ٹریکر" : "OnWay Fleet Tracker"}
          </h1>
        </div>
        <div
          className="top-actions"
          style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}
        >
          <button
            onClick={() => setShowCheckout(true)}
            style={{
              padding: "7px 12px",
              borderRadius: "20px",
              border: "none",
              fontWeight: "700",
              fontSize: "12px",
              cursor: "pointer",
              background: "#15803d",
              color: "#ffffff",
            }}
          >
            💳 {lang === "ur" ? "پلان خریدیں" : "Buy Plan"}
          </button>

          <button
            onClick={() => setShowAdmin(true)}
            style={{
              padding: "7px 12px",
              borderRadius: "20px",
              border: "none",
              fontWeight: "700",
              fontSize: "12px",
              cursor: "pointer",
              background: "#0f2537",
              color: "#ffffff",
            }}
          >
            🛠️ Admin
          </button>

          <button
            onClick={() => setAutoVoiceAlerts(!autoVoiceAlerts)}
            style={{
              padding: "7px 12px",
              borderRadius: "20px",
              border: "none",
              fontWeight: "700",
              fontSize: "12px",
              cursor: "pointer",
              background: autoVoiceAlerts ? "#dcfce7" : "#f1f5f9",
              color: autoVoiceAlerts ? "#15803d" : "#64748b",
            }}
          >
            {autoVoiceAlerts
              ? lang === "ur"
                ? "🔔 آٹو الرٹ آن"
                : "🔔 Alerts ON"
              : lang === "ur"
              ? "🔕 آٹو الرٹ بند"
              : "🔕 Alerts OFF"}
          </button>

          <button
            className="btn-lang-toggle"
            onClick={() => setLang(lang === "ur" ? "en" : "ur")}
          >
            {lang === "ur" ? "English" : "اردو"}
          </button>
          <button
            className="btn-logout-mini"
            onClick={() => {
              localStorage.removeItem("onway_user");
              setUser(null);
            }}
            title="Logout"
          >
            🚪
          </button>
        </div>
      </header>

      {/* LIVE SMART ALERTS BANNER */}
      {activeAlerts.length > 0 && (
        <section
          style={{
            background: "#fef2f2",
            border: "2px solid #dc2626",
            borderRadius: "12px",
            padding: "12px 16px",
            marginBottom: "14px",
            display: "flex",
            flexDirection: "column",
            gap: "8px",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <strong style={{ color: "#b91c1c", fontSize: "14px" }}>
              🚨{" "}
              {lang === "ur"
                ? `لائیو سمارٹ الرٹس (${activeAlerts.length})`
                : `Live Smart Alerts (${activeAlerts.length})`}
            </strong>
            <button
              onClick={() =>
                speakAlertWarning(activeAlerts.map((a) => a.voiceText).join(" "), lang)
              }
              style={{
                background: "#dc2626",
                color: "white",
                border: "none",
                borderRadius: "8px",
                padding: "4px 10px",
                fontSize: "12px",
                fontWeight: "700",
                cursor: "pointer",
              }}
            >
              🔊 {lang === "ur" ? "الرٹ سنیں" : "Hear Alert"}
            </button>
          </div>

          {activeAlerts.map((alert) => (
            <div
              key={alert.id}
              style={{
                background: "#ffffff",
                padding: "8px 12px",
                borderRadius: "8px",
                fontSize: "13px",
                fontWeight: "700",
                color: "#991b1b",
                borderLeft: "4px solid #dc2626",
              }}
            >
              {alert.type === "speed" ? "⚡ " : "⛽ "}
              {lang === "ur" ? alert.msgUr : alert.msgEn}
            </div>
          ))}
        </section>
      )}

      {/* 3-Box Summary Strip */}
      <section className="summary-strip">
        <div className="summary-card">
          <span className="sum-title">{lang === "ur" ? "کل گاڑیاں" : "Total"}</span>
          <strong className="sum-num">{totalCount}</strong>
        </div>
        <div className="summary-card sum-green">
          <span className="sum-title">{lang === "ur" ? "چل رہی ہیں" : "Moving"}</span>
          <strong className="sum-num">{movingCount}</strong>
        </div>
        <div className="summary-card sum-red">
          <span className="sum-title">{lang === "ur" ? "کھڑی ہیں" : "Parked"}</span>
          <strong className="sum-num">{parkedCount}</strong>
        </div>
      </section>

      {/* Top Action Buttons: Voice Summary + Full Fleet Map */}
      <div className="all-voice-wrap" style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
        <button
          className="btn-all-voice"
          style={{ flex: 1 }}
          onClick={() => speakAllSummary(vehicles, lang)}
        >
          🔊{" "}
          {lang === "ur"
            ? "پوری فلیٹ کا حال اردو میں سنیں"
            : "Hear Full Fleet Summary (Urdu)"}
        </button>

        <button
          onClick={() => setShowFullMap(true)}
          style={{
            flex: 1,
            padding: "12px 16px",
            borderRadius: "12px",
            border: "none",
            background: "#0f172a",
            color: "#ffffff",
            fontWeight: "800",
            fontSize: "14px",
            cursor: "pointer",
          }}
        >
          🗺️{" "}
          {lang === "ur"
            ? "پوری فلیٹ کا لائیو نقشہ"
            : "Full Fleet Live Map"}
        </button>
      </div>

      {/* Vehicle Cards */}
      <main className="cards-list">
        {vehicles.map((vehicle) => {
          const badge = getBadgeStyle(vehicle.status);
          const isSpeaking = speakingId === vehicle.id;
          const fuel = vehicle.fuelLevel ?? 75;
          const isIgnitionOn = vehicle.ignition ?? vehicle.status !== "parked";
          const dailyKm = vehicle.dailyDistance ?? 0;
          const isOverSpeed = vehicle.status === "moving" && vehicle.speed > 80;

          return (
            <div
              key={vehicle.id}
              className="vehicle-card"
              style={isOverSpeed || fuel <= 20 ? { border: "2px solid #dc2626" } : {}}
            >
              <div className="card-top-row">
                <div>
                  <h2 className="plate-num">
                    {vehicle.plate} {isOverSpeed && "⚡"}
                  </h2>
                  <span className="vehicle-type">
                    {lang === "ur" ? vehicle.typeUr : vehicle.typeEn} •{" "}
                    {vehicle.driverName || "Ustad Bashir"}
                  </span>
                </div>
                <div style={{ textAlign: "right" }}>
                  <span
                    className="status-pill"
                    style={{
                      backgroundColor: badge.bg,
                      color: badge.color,
                      borderColor: badge.border,
                    }}
                  >
                    {badge.text}
                  </span>
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: "700",
                      marginTop: "4px",
                      display: "block",
                      color: vehicle.isOnline === false ? "#dc2626" : "#16a34a",
                    }}
                  >
                    {vehicle.isOnline === false
                      ? lang === "ur"
                        ? "⚫ آف لائن"
                        : "⚫ Offline"
                      : vehicle.dataSource === "hardware"
                      ? lang === "ur"
                        ? "📡 لائیو GPS"
                        : "📡 Live GPS"
                      : lang === "ur"
                      ? "🟢 آن لائن"
                      : "🟢 Online"}
                  </span>
                </div>
              </div>

              {/* Telemetry Strip */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(3, 1fr)",
                  gap: "8px",
                  background: "#f8fafc",
                  padding: "10px",
                  borderRadius: "10px",
                  margin: "10px 0",
                  textAlign: "center",
                  border: "1px solid #e2e8f0",
                }}
              >
                <div>
                  <div style={{ fontSize: "11px", color: "#64748b" }}>
                    {lang === "ur" ? "انجن" : "Ignition"}
                  </div>
                  <strong
                    style={{
                      fontSize: "13px",
                      color: isIgnitionOn ? "#16a34a" : "#64748b",
                    }}
                  >
                    {isIgnitionOn
                      ? lang === "ur"
                        ? "🟢 آن (ON)"
                        : "🟢 ON"
                      : lang === "ur"
                      ? "⚫ بند (OFF)"
                      : "⚫ OFF"}
                  </strong>
                </div>

                <div>
                  <div style={{ fontSize: "11px", color: "#64748b" }}>
                    {lang === "ur" ? "رفتار" : "Speed"}
                  </div>
                  <strong
                    style={{
                      fontSize: "13px",
                      color: isOverSpeed ? "#dc2626" : "#0f172a",
                    }}
                  >
                    {vehicle.speed} km/h
                  </strong>
                </div>

                <div>
                  <div style={{ fontSize: "11px", color: "#64748b" }}>
                    {lang === "ur" ? "آج کا سفر" : "Today"}
                  </div>
                  <strong style={{ fontSize: "13px", color: "#0284c7" }}>
                    {dailyKm} km
                  </strong>
                </div>
              </div>

              {/* Fuel Level Progress Bar */}
              <div style={{ marginBottom: "10px" }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: "13px",
                    marginBottom: "4px",
                  }}
                >
                  <span style={{ fontWeight: "600", color: "#334155" }}>
                    ⛽ {lang === "ur" ? "فیول لیول" : "Fuel Level"}
                  </span>
                  <strong style={{ color: getFuelColor(fuel) }}>
                    {fuel}% {fuel <= 20 ? (lang === "ur" ? "(کم فیول!)" : "(Low!)") : ""}
                  </strong>
                </div>
                <div
                  style={{
                    width: "100%",
                    height: "9px",
                    background: "#e2e8f0",
                    borderRadius: "999px",
                    overflow: "hidden",
                  }}
                >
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

              <p className="location-line">
                📍 {lang === "ur" ? vehicle.locationUr : vehicle.locationEn}
              </p>

              <div className="update-strip">
                🕒 {lang === "ur" ? "اپڈیٹ: " : "Updated: "}
                <strong>{formatTimeAgo(vehicle.secondsAgo, lang)}</strong>
              </div>

              {/* Action Buttons */}
              <div className="card-btn-row" style={{ flexWrap: "wrap", gap: "8px" }}>
                <button
                  className={`btn-action-voice ${isSpeaking ? "speaking-pulse" : ""}`}
                  onClick={() => handleCardVoice(vehicle)}
                >
                  🔊{" "}
                  {isSpeaking
                    ? lang === "ur"
                      ? "بول رہا ہے..."
                      : "Speaking..."
                    : lang === "ur"
                    ? "آواز میں سنیں"
                    : "Read Aloud"}
                </button>

                <button
                  className="btn-action-map"
                  onClick={() => setSelectedVehicleId(vehicle.id)}
                >
                  📍 {lang === "ur" ? "نقشہ دیکھیں" : "View Map"}
                </button>

                {/* 24h Urdu Route & PDF Report Button */}
                <button
                  onClick={() => setReportVehicleId(vehicle.id)}
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    borderRadius: "10px",
                    border: "1.5px solid #dc2626",
                    background: "#fef2f2",
                    color: "#b91c1c",
                    fontWeight: "800",
                    fontSize: "13px",
                    cursor: "pointer",
                  }}
                >
                  📄{" "}
                  {lang === "ur"
                    ? "24 گھنٹے کی اردو رپورٹ / PDF"
                    : "24h Route Report / PDF"}
                </button>

                {/* 1-Click Refuel Button */}
                <button
                  onClick={() => handleRefuel(vehicle.id)}
                  disabled={refuelingId === vehicle.id || fuel >= 100}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: "10px",
                    border: "none",
                    background: fuel >= 100 ? "#e2e8f0" : "#0284c7",
                    color: fuel >= 100 ? "#64748b" : "#ffffff",
                    fontWeight: "700",
                    fontSize: "13px",
                    cursor: fuel >= 100 ? "default" : "pointer",
                  }}
                >
                  {refuelingId === vehicle.id
                    ? "..."
                    : fuel >= 100
                    ? lang === "ur"
                      ? "✅ ٹینک 100% فل ہے"
                      : "✅ Tank 100% Full"
                    : lang === "ur"
                    ? "⛽ ٹینک فل کریں (Refuel 100%)"
                    : "⛽ Refuel Tank (100%)"}
                </button>

                {/* Add / Edit GPS Tracker IMEI */}
                {editingImeiId === vehicle.id ? (
                  <div style={{ width: "100%", display: "flex", gap: "6px", marginTop: "4px" }}>
                    <input
                      type="text"
                      value={imeiInput}
                      onChange={(e) => setImeiInput(e.target.value)}
                      placeholder="15-digit IMEI"
                      style={{
                        flex: 1,
                        padding: "8px 10px",
                        borderRadius: "8px",
                        border: "1.5px solid #cbd5e1",
                        fontSize: "13px",
                      }}
                    />
                    <button
                      onClick={() => handleSaveImei(vehicle.id)}
                      disabled={savingImei}
                      style={{
                        padding: "8px 12px",
                        borderRadius: "8px",
                        border: "none",
                        background: "#16a34a",
                        color: "#fff",
                        fontWeight: "700",
                        cursor: "pointer",
                      }}
                    >
                      {savingImei ? "..." : lang === "ur" ? "محفوظ" : "Save"}
                    </button>
                    <button
                      onClick={() => setEditingImeiId(null)}
                      style={{
                        padding: "8px 10px",
                        borderRadius: "8px",
                        border: "none",
                        background: "#e2e8f0",
                        color: "#334155",
                        fontWeight: "700",
                        cursor: "pointer",
                      }}
                    >
                      ✕
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      setEditingImeiId(vehicle.id);
                      setImeiInput(vehicle.imei || "");
                    }}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: "10px",
                      border: "1px dashed #64748b",
                      background: "#f8fafc",
                      color: "#334155",
                      fontWeight: "700",
                      fontSize: "12px",
                      cursor: "pointer",
                    }}
                  >
                    📡{" "}
                    {vehicle.imei
                      ? `${lang === "ur" ? "IMEI بدلیں" : "Edit IMEI"}: ${vehicle.imei}`
                      : lang === "ur"
                      ? "GPS ٹریکر IMEI جوڑیں"
                      : "Link GPS Tracker IMEI"}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </main>
    </div>
  );
}