import React, { useState } from "react";

const API_BASE = import.meta.env.VITE_API_URL || "https://onway-smart-fleet.vercel.app";

export default function LoginScreen({ onLogin }) {
  const [isSignup, setIsSignup] = useState(false);
  const [step, setStep] = useState(1); // 1 = Credentials, 2 = OTP Verification
  const [nameEn, setNameEn] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("03001234567");
  const [pin, setPin] = useState("1234");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const switchMode = (signupMode) => {
    setIsSignup(signupMode);
    setStep(1);
    setErrorMsg("");
    setOtp("");
    if (signupMode) {
      setNameEn("");
      setEmail("");
      setPhone("");
      setPin("");
    } else {
      setPhone("03001234567");
      setPin("1234");
    }
  };

  // Step 1: Login (Send OTP) OR Create Account
  const handleStepOne = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");

    try {
      if (isSignup) {
        const res = await fetch(`${API_BASE}/api/auth/signup`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ nameEn, nameUr: nameEn, email, phone, pin }),
        });
        const data = await res.json();
        if (data.success) {
          onLogin(data.user);
        } else {
          setErrorMsg(data.message || "اکاؤنٹ نہیں بن سکا | Signup failed");
        }
      } else {
        const res = await fetch(`${API_BASE}/api/auth/login-send-otp`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phone, pin, email }),
        });
        const data = await res.json();
        if (data.success) {
          setStep(2);
        } else {
          setErrorMsg(data.message || "غلط نمبر یا پن کوڈ | Invalid Phone or PIN");
        }
      }
    } catch (err) {
      setErrorMsg(`سرور سے رابطہ نہیں ہو سکا (${err.message})`);
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Verify 6-Digit OTP
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");

    try {
      const res = await fetch(`${API_BASE}/api/auth/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, otp }),
      });
      const data = await res.json();

      if (data.success) {
        onLogin(data.user);
      } else {
        setErrorMsg(data.message || "غلط OTP کوڈ | Invalid OTP");
      }
    } catch (err) {
      setErrorMsg(`سرور ایرر: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="screen-container">
      <div className="login-header">
        <div className="logo-circle">🚚</div>
        <h1 className="app-title-en">OnWay Fleet Tracker</h1>
        <p className="app-title-ur">آن وے — اسمارٹ فلیٹ ٹریکر</p>
      </div>

      {step === 1 ? (
        <form className="login-card" onSubmit={handleStepOne}>
          {/* Login / Signup Toggle */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "8px",
              marginBottom: "16px",
              background: "#f1f5f9",
              padding: "6px",
              borderRadius: "12px",
            }}
          >
            <button
              type="button"
              onClick={() => switchMode(false)}
              style={{
                padding: "12px",
                borderRadius: "10px",
                border: "none",
                fontWeight: 700,
                fontSize: "15px",
                cursor: "pointer",
                background: !isSignup ? "#0f2942" : "transparent",
                color: !isSignup ? "#ffffff" : "#475569",
              }}
            >
              لاگ ان / Login
            </button>

            <button
              type="button"
              onClick={() => switchMode(true)}
              style={{
                padding: "12px",
                borderRadius: "10px",
                border: "none",
                fontWeight: 700,
                fontSize: "15px",
                cursor: "pointer",
                background: isSignup ? "#0284c7" : "transparent",
                color: isSignup ? "#ffffff" : "#475569",
              }}
            >
              نیا اکاؤنٹ / Sign Up
            </button>
          </div>

          {isSignup && (
            <>
              <label className="input-label">مالک کا نام / Owner Name</label>
              <input
                type="text"
                className="big-input"
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                placeholder="مثلاً: حاجی اکرم / Haji Akram"
                required
              />
            </>
          )}

          <label className="input-label">موبائل نمبر / Mobile Number</label>
          <input
            type="tel"
            className="big-input"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="03001234567"
            required
          />

          <label className="input-label">
            ای میل (OTP کے لیے) / Email {isSignup ? "" : "(Optional)"}
          </label>
          <input
            type="email"
            className="big-input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="owner@gmail.com"
            required={isSignup}
          />

          <label className="input-label">خفیہ کوڈ / 4-Digit PIN</label>
          <input
            type="password"
            maxLength={4}
            className="big-input"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            placeholder="••••"
            required
          />

          {errorMsg && (
            <p style={{ color: "#dc2626", fontWeight: 700, marginTop: "10px", textAlign: "center" }}>
              {errorMsg}
            </p>
          )}

          <button type="submit" className="btn-primary-big" disabled={loading}>
            {loading
              ? "انتظار کریں... / Please wait..."
              : isSignup
              ? "اکاؤنٹ بنائیں / Create Account"
              : "OTP حاصل کریں / Send OTP"}
          </button>
        </form>
      ) : (
        <form className="login-card" onSubmit={handleVerifyOtp}>
          <h3 style={{ textAlign: "center", color: "#0f2942", marginTop: 0 }}>
            🔐 OTP تصدیق / Verify OTP
          </h3>
          <p className="helper-text">
            آپ کی ای میل اور موبائل ({phone}) پر 6 ہندسوں کا کوڈ بھیجا گیا ہے۔
          </p>

          <label className="input-label">6-Digit OTP Code</label>
          <input
            type="text"
            maxLength={6}
            className="big-input"
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            placeholder="123456"
            required
          />

          {errorMsg && (
            <p style={{ color: "#dc2626", fontWeight: 700, marginTop: "10px", textAlign: "center" }}>
              {errorMsg}
            </p>
          )}

          <button type="submit" className="btn-primary-big" disabled={loading}>
            {loading ? "تصدیق ہو رہی ہے..." : "✅ تصدیق کریں / Verify & Login"}
          </button>

          <button
            type="button"
            onClick={() => setStep(1)}
            style={{
              width: "100%",
              marginTop: "10px",
              padding: "12px",
              background: "#e2e8f0",
              border: "none",
              borderRadius: "10px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            ⬅️ واپس جائیں / Back
          </button>
        </form>
      )}
    </div>
  );
}