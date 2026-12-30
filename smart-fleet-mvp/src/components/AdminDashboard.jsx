import React, { useEffect, useState } from "react";

const API_BASE =
  import.meta.env.VITE_API_URL || "https://onway-smart-fleet.vercel.app";

export default function AdminDashboard({ onBack }) {
  const [vehicles, setVehicles] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      const [vRes, oRes] = await Promise.all([
        fetch(`${API_BASE}/api/vehicles`),
        fetch(`${API_BASE}/api/orders`),
      ]);
      const vData = await vRes.json();
      const oData = await oRes.json();
      setVehicles(Array.isArray(vData) ? vData : []);
      setOrders(Array.isArray(oData) ? oData : []);
    } catch (err) {
      console.error("Admin fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const timer = setInterval(loadData, 10000);
    return () => clearInterval(timer);
  }, []);

  const updateOrderStatus = async (id, status) => {
    await fetch(`${API_BASE}/api/orders/${id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    loadData();
  };

  const totalRevenue = orders.reduce((sum, o) => sum + (o.amountPkr || 0), 0);

  return (
    <div style={{ maxWidth: 1000, margin: "0 auto", padding: 20 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 20,
        }}
      >
        <h1 style={{ color: "#0f2537", margin: 0 }}>
          🛠️ Store / Admin Dashboard
        </h1>
        {onBack && (
          <button
            onClick={onBack}
            style={{
              padding: "8px 14px",
              borderRadius: 8,
              border: "1px solid #cbd5e1",
              background: "#fff",
              cursor: "pointer",
              fontWeight: 700,
            }}
          >
            ← Back
          </button>
        )}
      </div>

      {/* Summary KPI Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: 12,
          marginBottom: 24,
        }}
      >
        <div
          style={{
            background: "#0f2537",
            color: "#fff",
            padding: 16,
            borderRadius: 12,
          }}
        >
          <div style={{ fontSize: 12, opacity: 0.8 }}>Live Vehicles</div>
          <div style={{ fontSize: 26, fontWeight: 800 }}>{vehicles.length}</div>
        </div>
        <div
          style={{
            background: "#15803d",
            color: "#fff",
            padding: 16,
            borderRadius: 12,
          }}
        >
          <div style={{ fontSize: 12, opacity: 0.8 }}>Subscription Orders</div>
          <div style={{ fontSize: 26, fontWeight: 800 }}>{orders.length}</div>
        </div>
        <div
          style={{
            background: "#0284c7",
            color: "#fff",
            padding: 16,
            borderRadius: 12,
          }}
        >
          <div style={{ fontSize: 12, opacity: 0.8 }}>Sandbox Revenue</div>
          <div style={{ fontSize: 26, fontWeight: 800 }}>
            Rs. {totalRevenue.toLocaleString()}
          </div>
        </div>
      </div>

      {loading ? (
        <p>Loading records...</p>
      ) : (
        <>
          {/* Subscription Orders Table */}
          <h2 style={{ color: "#0f2537", fontSize: 18 }}>
            📦 Subscription Orders
          </h2>
          <div
            style={{
              overflowX: "auto",
              background: "#fff",
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              marginBottom: 24,
            }}
          >
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: 13,
              }}
            >
              <thead style={{ background: "#f1f5f9", textAlign: "left" }}>
                <tr>
                  <th style={{ padding: 10 }}>Order ID</th>
                  <th style={{ padding: 10 }}>Customer</th>
                  <th style={{ padding: 10 }}>Plan</th>
                  <th style={{ padding: 10 }}>Amount</th>
                  <th style={{ padding: 10 }}>Method</th>
                  <th style={{ padding: 10 }}>Status</th>
                  <th style={{ padding: 10 }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {orders.length === 0 ? (
                  <tr>
                    <td
                      colSpan="7"
                      style={{
                        padding: 16,
                        textAlign: "center",
                        color: "#64748b",
                      }}
                    >
                      Abhi koi subscription order nahi hai.
                    </td>
                  </tr>
                ) : (
                  orders.map((o) => (
                    <tr key={o._id} style={{ borderTop: "1px solid #e2e8f0" }}>
                      <td style={{ padding: 10, fontFamily: "monospace" }}>
                        {o.orderId}
                      </td>
                      <td style={{ padding: 10 }}>
                        <strong>{o.customerName}</strong>
                        <div style={{ fontSize: 11, color: "#64748b" }}>
                          {o.phone}
                        </div>
                      </td>
                      <td style={{ padding: 10 }}>{o.planName}</td>
                      <td style={{ padding: 10 }}>Rs. {o.amountPkr}</td>
                      <td style={{ padding: 10 }}>{o.paymentMethod}</td>
                      <td
                        style={{
                          padding: 10,
                          fontWeight: 700,
                          color: o.status === "Active" ? "#15803d" : "#b45309",
                        }}
                      >
                        {o.status}
                      </td>
                      <td style={{ padding: 10 }}>
                        {o.status !== "Active" && (
                          <button
                            onClick={() => updateOrderStatus(o._id, "Active")}
                            style={{
                              padding: "5px 10px",
                              borderRadius: 6,
                              border: "none",
                              background: "#15803d",
                              color: "#fff",
                              cursor: "pointer",
                              fontSize: 12,
                            }}
                          >
                            Activate
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Live Vehicles Table */}
          <h2 style={{ color: "#0f2537", fontSize: 18 }}>🚚 Live Vehicles</h2>
          <div
            style={{
              overflowX: "auto",
              background: "#fff",
              borderRadius: 12,
              border: "1px solid #e2e8f0",
            }}
          >
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                fontSize: 13,
              }}
            >
              <thead style={{ background: "#f1f5f9", textAlign: "left" }}>
                <tr>
                  <th style={{ padding: 10 }}>Plate</th>
                  <th style={{ padding: 10 }}>Status</th>
                  <th style={{ padding: 10 }}>Speed</th>
                  <th style={{ padding: 10 }}>Coordinates</th>
                </tr>
              </thead>
              <tbody>
                {vehicles.map((v) => (
                  <tr key={v._id} style={{ borderTop: "1px solid #e2e8f0" }}>
                    <td style={{ padding: 10, fontWeight: 700 }}>{v.plate}</td>
                    <td style={{ padding: 10 }}>{v.status}</td>
                    <td style={{ padding: 10 }}>{v.speed} km/h</td>
                    <td
                      style={{
                        padding: 10,
                        fontFamily: "monospace",
                        fontSize: 12,
                      }}
                    >
                      {Number(v.lat).toFixed(4)}, {Number(v.lng).toFixed(4)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}