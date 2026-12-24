// src/api.js
const API_URL = import.meta.env.VITE_API_URL || "https://onway-smart-fleet.vercel.app";

// 1. Vehicles list fetch karna (GET)
export const getVehicles = async () => {
  const res = await fetch(`${API_URL}/api/vehicles`);
  return await res.json();
};

// 2. Login + Send OTP (POST)
export const sendOtp = async (phone, pin, email) => {
  const res = await fetch(`${API_URL}/api/auth/login-send-otp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ phone, pin, email }),
  });
  return await res.json();
};

// 3. Verify OTP (POST)
export const verifyOtp = async (phone, otp) => {
  const res = await fetch(`${API_URL}/api/auth/verify-otp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ phone, otp }),
  });
  return await res.json();
};