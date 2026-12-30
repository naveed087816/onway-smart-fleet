import React, { useState } from "react";

const API_BASE =
  import.meta.env.VITE_API_URL || "https://onway-smart-fleet.vercel.app";

export default function SandboxCheckout({ onSuccess }) {
  const [form, setForm] = useState({
    customerName: "",
    phone: "",
    planName: "Pro Fleet (Monthly)",
    vehiclesCount: 3,
    amountPkr: 6000,
    paymentMethod: "JazzCash",
  });
  const [loading, setLoading] = useState(false);
  const [receipt, setReceipt] = useState(null);

  const handlePlanChange = (e) => {
    const val = e.target.value;
    if (val === "Basic (Monthly)") {
      setForm({ ...form, planName: val, vehiclesCount: 1, amountPkr: 2000 });
    } else if (val === "Pro Fleet (Monthly)") {
      setForm({ ...form, planName: val, vehiclesCount: 3, amountPkr: 6000 });
    } else {
      setForm({ ...form, planName: val, vehiclesCount: 10, amountPkr: 20000 });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/orders/sandbox`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (data.success) {
        setReceipt(data.order);
        if (onSuccess) onSuccess(data.order);
      } else {
        alert(data.message || "Error creating sandbox order");
      }
    } catch (err) {
      alert("Error creating sandbox order: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  if (receipt) {
    return (
      <div
        style={{
          maxWidth: 440,
          margin: "24px auto",
          padding: 24,
          borderRadius: 14,
          background: "#f0fdf4",
          border: "2px solid #16a34a",
        }}
      >
        <h2 style={{ color: "#15803d", marginBottom: 8 }}>
          ✅ Test Payment Successful!
        </h2>
        <p style={{ fontSize: 14, color: "#334155" }}>
          Aapka sandbox subscription order record ho gaya hai aur Admin Dashboard
          mein show ho raha hai.
        </p>
        <div
          style={{
            background: "#fff",
            padding: 14,
            borderRadius: 10,
            margin: "16px 0",
            fontSize: 14,
            lineHeight: 1.8,
          }}
        >
          <div>
            <strong>Order ID:</strong> {receipt.orderId}
          </div>
          <div>
            <strong>Name:</strong> {receipt.customerName}
          </div>
          <div>
            <strong>Phone:</strong> {receipt.phone}
          </div>
          <div>
            <strong>Plan:</strong> {receipt.planName} ({receipt.vehiclesCount}{" "}
            vehicles)
          </div>
          <div>
            <strong>Amount:</strong> Rs. {receipt.amountPkr}
          </div>
          <div>
            <strong>Method:</strong> {receipt.paymentMethod} (Sandbox)
          </div>
          <div>
            <strong>Status:</strong>{" "}
            <span style={{ color: "#15803d", fontWeight: 700 }}>
              {receipt.status}
            </span>
          </div>
        </div>
        <button
          onClick={() => setReceipt(null)}
          style={{
            width: "100%",
            padding: 12,
            borderRadius: 10,
            border: "none",
            background: "#0f2537",
            color: "#fff",
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          Naya Test Order Banayein
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      style={{
        maxWidth: 440,
        margin: "24px auto",
        padding: 24,
        borderRadius: 14,
        background: "#fff",
        border: "1px solid #e2e8f0",
      }}
    >
      <h2 style={{ color: "#0f2537", marginBottom: 4 }}>
        💳 OnWay Sign-Up &amp; Test Payment
      </h2>
      <p style={{ fontSize: 13, color: "#64748b", marginBottom: 16 }}>
        Sandbox Mode — koi real paisay deduct nahi honge (Rs. 2,000 / vehicle).
      </p>

      <label style={{ fontSize: 13, fontWeight: 600 }}>Full Name</label>
      <input
        required
        value={form.customerName}
        onChange={(e) => setForm({ ...form, customerName: e.target.value })}
        placeholder="e.g. Muhammad Naveed"
        style={{
          width: "100%",
          padding: 10,
          margin: "6px 0 12px",
          borderRadius: 8,
          border: "1px solid #cbd5e1",
        }}
      />

      <label style={{ fontSize: 13, fontWeight: 600 }}>Phone Number</label>
      <input
        required
        value={form.phone}
        onChange={(e) => setForm({ ...form, phone: e.target.value })}
        placeholder="03XX-XXXXXXX"
        style={{
          width: "100%",
          padding: 10,
          margin: "6px 0 12px",
          borderRadius: 8,
          border: "1px solid #cbd5e1",
        }}
      />

      <label style={{ fontSize: 13, fontWeight: 600 }}>Select Plan</label>
      <select
        value={form.planName}
        onChange={handlePlanChange}
        style={{
          width: "100%",
          padding: 10,
          margin: "6px 0 12px",
          borderRadius: 8,
          border: "1px solid #cbd5e1",
        }}
      >
        <option value="Basic (Monthly)">
          Basic — 1 Vehicle (Rs. 2,000/mo)
        </option>
        <option value="Pro Fleet (Monthly)">
          Pro Fleet — 3 Vehicles (Rs. 6,000/mo)
        </option>
        <option value="Enterprise (Monthly)">
          Enterprise — 10 Vehicles (Rs. 20,000/mo)
        </option>
      </select>

      <label style={{ fontSize: 13, fontWeight: 600 }}>
        Payment Method (Sandbox)
      </label>
      <select
        value={form.paymentMethod}
        onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
        style={{
          width: "100%",
          padding: 10,
          margin: "6px 0 16px",
          borderRadius: 8,
          border: "1px solid #cbd5e1",
        }}
      >
        <option value="JazzCash">JazzCash (Sandbox)</option>
        <option value="EasyPaisa">EasyPaisa (Sandbox)</option>
        <option value="Safepay">Safepay (Sandbox)</option>
        <option value="PayFast">PayFast (Sandbox)</option>
      </select>

      <button
        type="submit"
        disabled={loading}
        style={{
          width: "100%",
          padding: 12,
          borderRadius: 10,
          border: "none",
          background: "#15803d",
          color: "#fff",
          fontWeight: 700,
          fontSize: 15,
          cursor: "pointer",
        }}
      >
        {loading
          ? "Processing..."
          : `Pay Rs. ${form.amountPkr} (Test Payment)`}
      </button>
    </form>
  );
}