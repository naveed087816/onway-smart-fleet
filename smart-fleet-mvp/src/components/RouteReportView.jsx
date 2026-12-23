import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import html2pdf from "html2pdf.js";

export default function RouteReportView({ vehicle, lang = "ur", onBack }) {
  const mapRef = useRef(null);
  const mapInstance = useRef(null);
  const reportContentRef = useRef(null);
  const [downloading, setDownloading] = useState(false);

  const history =
    vehicle.routeHistory && vehicle.routeHistory.length > 0
      ? vehicle.routeHistory
      : [
          {
            locationUr: "بادامی باغ اڈا، لاہور (روانگی)",
            locationEn: "Badami Bagh Adda, Lahore (Start)",
            speed: 0,
            lat: 31.5925,
            lng: 74.3095,
            timestamp: new Date(Date.now() - 3600 * 1000 * 3),
          },
          {
            locationUr: "کلمہ چوک، فیروزپور روڈ",
            locationEn: "Kalma Chowk, Ferozepur Road",
            speed: 48,
            lat: 31.5035,
            lng: 74.3318,
            timestamp: new Date(Date.now() - 3600 * 1000 * 1.5),
          },
          {
            locationUr: vehicle.locationUr,
            locationEn: vehicle.locationEn,
            speed: vehicle.speed,
            lat: vehicle.lat || 31.4712,
            lng: vehicle.lng || 74.2423,
            timestamp: vehicle.lastUpdated || new Date(),
          },
        ];

  useEffect(() => {
    if (!mapRef.current || mapInstance.current) return;

    const coords = history.map((pt) => [pt.lat, pt.lng]);
    const center = coords[coords.length - 1] || [31.5204, 74.3587];

    const map = L.map(mapRef.current).setView(center, 12);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap",
      crossOrigin: true,
    }).addTo(map);

    if (coords.length > 1) {
      const polyline = L.polyline(coords, {
        color: "#0284c7",
        weight: 5,
      }).addTo(map);
      map.fitBounds(polyline.getBounds(), { padding: [30, 30] });
    }

    const startPt = coords[0];
    const endPt = coords[coords.length - 1];

    L.circleMarker(startPt, {
      radius: 8,
      fillColor: "#16a34a",
      color: "#fff",
      weight: 2,
      fillOpacity: 1,
    }).addTo(map);

    L.circleMarker(endPt, {
      radius: 9,
      fillColor: "#dc2626",
      color: "#fff",
      weight: 2,
      fillOpacity: 1,
    }).addTo(map);

    mapInstance.current = map;

    return () => {
      map.remove();
      mapInstance.current = null;
    };
  }, []);

  // Direct .PDF File Download Handler
  const handleDownloadPDF = async () => {
    if (!reportContentRef.current) return;
    try {
      setDownloading(true);
      const element = reportContentRef.current;
      const today = new Date().toISOString().slice(0, 10);

      const options = {
        margin: 10,
        filename: `OnWay_${vehicle.plate}_Route_Report_${today}.pdf`,
        image: { type: "jpeg", quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, logging: false },
        jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
      };

      await html2pdf().set(options).from(element).save();
    } catch (err) {
      console.error("PDF generation error:", err);
      window.print(); // Fallback
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      className="screen-container"
      style={{
        direction: lang === "ur" ? "rtl" : "ltr",
        background: "#ffffff",
        minHeight: "100vh",
      }}
    >
      {/* Top Action Bar */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "10px",
          marginBottom: "16px",
          padding: "12px",
          background: "#f1f5f9",
          borderRadius: "12px",
        }}
      >
        <button
          onClick={onBack}
          style={{
            padding: "9px 14px",
            borderRadius: "8px",
            border: "1px solid #cbd5e1",
            background: "white",
            fontWeight: "700",
            cursor: "pointer",
          }}
        >
          {lang === "ur" ? "⬅️ واپس جائیں" : "⬅️ Back"}
        </button>

        <button
          onClick={handleDownloadPDF}
          disabled={downloading}
          style={{
            padding: "10px 18px",
            borderRadius: "8px",
            border: "none",
            background: downloading ? "#64748b" : "#dc2626",
            color: "white",
            fontWeight: "800",
            fontSize: "14px",
            cursor: downloading ? "default" : "pointer",
          }}
        >
          {downloading
            ? lang === "ur"
              ? "⏳ PDF بن رہی ہے..."
              : "⏳ Generating PDF..."
            : lang === "ur"
            ? "📥 PDF ڈاؤن لوڈ کریں"
            : "📥 Download PDF"}
        </button>
      </div>

      {/* Printable PDF Area */}
      <div
        ref={reportContentRef}
        style={{
          background: "#ffffff",
          padding: "16px",
          borderRadius: "12px",
          border: "1px solid #e2e8f0",
        }}
      >
        {/* Report Header */}
        <div
          style={{
            borderBottom: "3px solid #0f172a",
            paddingBottom: "12px",
            marginBottom: "16px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div>
            <h1 style={{ margin: 0, fontSize: "20px", color: "#0f172a" }}>
              {lang === "ur"
                ? `OnWay — 24 گھنٹے کی گاڑی روٹ رپورٹ`
                : `OnWay — 24-Hour Vehicle Route Report`}
            </h1>
            <p style={{ margin: "4px 0 0", color: "#475569", fontSize: "13px" }}>
              {lang === "ur" ? "تاریخ:" : "Date:"}{" "}
              {new Date().toLocaleDateString("en-PK", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </p>
          </div>
          <div style={{ textAlign: lang === "ur" ? "left" : "right" }}>
            <strong style={{ fontSize: "20px", color: "#0284c7" }}>🚚 {vehicle.plate}</strong>
            <div style={{ fontSize: "12px", color: "#64748b" }}>
              {lang === "ur" ? vehicle.typeUr : vehicle.typeEn}
            </div>
          </div>
        </div>

        {/* 4 Summary Boxes */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(2, 1fr)",
            gap: "10px",
            marginBottom: "16px",
          }}
        >
          <div style={{ background: "#f8fafc", padding: "12px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
            <div style={{ fontSize: "12px", color: "#64748b" }}>
              {lang === "ur" ? "ڈرائیور کا نام" : "Driver Name"}
            </div>
            <strong style={{ fontSize: "15px" }}>{vehicle.driverName || "Ustad Bashir"}</strong>
          </div>

          <div style={{ background: "#f0f9ff", padding: "12px", borderRadius: "10px", border: "1px solid #bae6fd" }}>
            <div style={{ fontSize: "12px", color: "#0369a1" }}>
              {lang === "ur" ? "24 گھنٹے کا کل سفر" : "Total 24h Distance"}
            </div>
            <strong style={{ fontSize: "17px", color: "#0284c7" }}>
              {vehicle.dailyDistance ?? 0} {lang === "ur" ? "کلومیٹر (km)" : "km"}
            </strong>
          </div>

          <div style={{ background: "#f8fafc", padding: "12px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
            <div style={{ fontSize: "12px", color: "#64748b" }}>
              {lang === "ur" ? "موجودہ فیول" : "Current Fuel"}
            </div>
            <strong style={{ fontSize: "15px", color: "#16a34a" }}>{vehicle.fuelLevel ?? 75}%</strong>
          </div>

          <div style={{ background: "#f8fafc", padding: "12px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
            <div style={{ fontSize: "12px", color: "#64748b" }}>
              {lang === "ur" ? "موجودہ مقام" : "Current Location"}
            </div>
            <strong style={{ fontSize: "13px" }}>
              {lang === "ur" ? vehicle.locationUr : vehicle.locationEn}
            </strong>
          </div>
        </div>

        {/* 24-Hour Route Map */}
        <div style={{ marginBottom: "18px" }}>
          <h3 style={{ fontSize: "15px", marginBottom: "8px" }}>
            🗺️ {lang === "ur" ? "گاڑی کا 24 گھنٹے کا مکمل روٹ نقشہ" : "24-Hour Route Map"}
          </h3>
          <div
            ref={mapRef}
            style={{
              width: "100%",
              height: "230px",
              borderRadius: "12px",
              border: "1px solid #cbd5e1",
            }}
          />
        </div>

        {/* Step-by-Step 24h Route History Timeline */}
        <div>
          <h3 style={{ fontSize: "15px", marginBottom: "10px" }}>
            🕒{" "}
            {lang === "ur"
              ? "تفصیلی روٹ ہسٹری (گاڑی کہاں کہاں گئی)"
              : "Detailed 24-Hour Route History"}
          </h3>

          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {history
              .slice()
              .reverse()
              .map((stop, idx) => (
                <div
                  key={idx}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "10px 12px",
                    background: idx === 0 ? "#f0fdf4" : "#f8fafc",
                    borderRadius: "8px",
                    borderRight: lang === "ur" ? "4px solid #0284c7" : "none",
                    borderLeft: lang === "en" ? "4px solid #0284c7" : "none",
                  }}
                >
                  <div>
                    <strong style={{ fontSize: "13px", display: "block" }}>
                      📍 {lang === "ur" ? stop.locationUr : stop.locationEn}
                    </strong>
                    <span style={{ fontSize: "11px", color: "#64748b" }}>
                      {lang === "ur"
                        ? `رفتار: ${stop.speed} کلومیٹر فی گھنٹہ`
                        : `Speed: ${stop.speed} km/h`}
                    </span>
                  </div>

                  <div style={{ fontSize: "12px", fontWeight: "700", color: "#334155" }}>
                    {new Date(stop.timestamp).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </div>
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}