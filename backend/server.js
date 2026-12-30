import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import nodemailer from "nodemailer";
import User from "./models/User.js";
import Order from "./models/Order.js";
import Vehicle from "./models/Vehicle.js";
import { startGpsSimulator } from "./simulator/gpsSimulator.js";
import { startGpsTcpServer } from "./tcpServer.js";

dotenv.config();
const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Vercel / .env se Gmail credentials lein (EMAIL_USER ya GMAIL_USER dono support karega)
const GMAIL_USER = process.env.EMAIL_USER || process.env.GMAIL_USER || "mn5466556@gmail.com";
const GMAIL_PASS = process.env.EMAIL_PASS || process.env.GMAIL_PASS || "";

// Email Transporter (Gmail Port 465 SSL)
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: GMAIL_USER,
    pass: GMAIL_PASS,
  },
});

// Temporary OTP Store
const otpStore = {};

// Auto-seed default owner & 4 Lahore vehicles
const seedInitialData = async () => {
  const userCount = await User.countDocuments();
  if (userCount === 0) {
    await User.create({
      nameEn: "Malik Sahab",
      nameUr: "ملک صاحب",
      email: GMAIL_USER,
      phone: "03001234567",
      pin: "1234",
    });
    console.log("👤 Default Owner Created: 03001234567 | PIN: 1234");
  }

  const vehicleCount = await Vehicle.countDocuments();
  if (vehicleCount === 0) {
    await Vehicle.insertMany([
      {
        plate: "TMR-387",
        typeEn: "Hino Truck",
        typeUr: "ہینو ٹرک",
        driverName: "Ustad Bashir",
        status: "moving",
        isOnline: true,
        dataSource: "simulator",
        ignition: true,
        fuelLevel: 82,
        dailyDistance: 114.5,
        locationEn: "Thokar Niaz Baig, Lahore",
        locationUr: "ٹھوکر نیاز بیگ، لاہور",
        voiceLocation: "Thokar Niaz Baig, Lahore",
        speed: 45,
        lat: 31.4712,
        lng: 74.2423,
      },
      {
        plate: "LES-9042",
        typeEn: "Mazda Mini Truck",
        typeUr: "مزدا منی ٹرک",
        driverName: "Muhammad Aslam",
        status: "parked",
        isOnline: true,
        dataSource: "simulator",
        ignition: false,
        fuelLevel: 64,
        dailyDistance: 42.0,
        locationEn: "Badami Bagh Adda, Lahore",
        locationUr: "بادامی باغ اڈا، لاہور",
        voiceLocation: "Badami Bagh Adda, Lahore",
        speed: 0,
        lat: 31.5925,
        lng: 74.3095,
      },
      {
        plate: "LHR-4510",
        typeEn: "Delivery Van",
        typeUr: "ڈیلیوری وین",
        driverName: "Tariq Mehmood",
        status: "moving",
        isOnline: true,
        dataSource: "simulator",
        ignition: true,
        fuelLevel: 18,
        dailyDistance: 89.2,
        locationEn: "Kalma Chowk, Ferozepur Road",
        locationUr: "کلمہ چوک، فیروزپور روڈ",
        voiceLocation: "Kalma Chowk, Ferozepur Road",
        speed: 38,
        lat: 31.5035,
        lng: 74.3318,
      },
      {
        plate: "LEC-7721",
        typeEn: "Cargo Shehzore",
        typeUr: "کارگو شہزور",
        driverName: "Imran Khan",
        status: "idle",
        isOnline: true,
        dataSource: "simulator",
        ignition: true,
        fuelLevel: 51,
        dailyDistance: 63.8,
        locationEn: "Shahdara Toll Plaza, Lahore",
        locationUr: "شاہدرہ ٹول پلازہ، لاہور",
        voiceLocation: "Shahdara Toll Plaza, Lahore",
        speed: 0,
        lat: 31.6211,
        lng: 74.2836,
      },
    ]);
    console.log("🚚 4 Lahore Fleet Vehicles Seeded!");
  }
};

// HEALTH CHECK ROUTE
app.get("/", (req, res) => {
  res.json({
    status: "online",
    service: "OnWay Smart Fleet API",
    timestamp: new Date().toISOString(),
  });
});

// ROUTE 1: SIGNUP
app.post("/api/auth/signup", async (req, res) => {
  try {
    const { nameEn, nameUr, email, phone, pin } = req.body || {};
    if (!nameEn || !phone || !pin) {
      return res.status(400).json({ success: false, message: "All fields are required" });
    }

    const existingUser = await User.findOne({ phone: String(phone).trim() });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "یہ نمبر پہلے سے رجسٹرڈ ہے | Phone number already registered",
      });
    }

    const newUser = await User.create({
      nameEn: String(nameEn).trim(),
      nameUr: (nameUr && String(nameUr).trim()) || String(nameEn).trim(),
      email: (email && String(email).trim()) || GMAIL_USER,
      phone: String(phone).trim(),
      pin: String(pin).trim(),
    });

    res.status(201).json({ success: true, user: newUser });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ROUTE 2: LOGIN + SEND OTP (Production-Safe: OTP Sirf Email Par)
app.post("/api/auth/login-send-otp", async (req, res) => {
  try {
    const { phone, pin, email } = req.body || {};

    if (!phone || !pin) {
      return res.status(400).json({
        success: false,
        message: "Phone aur PIN dono zaroori hain | Phone and PIN are required",
      });
    }

    const user = await User.findOne({
      phone: String(phone).trim(),
      pin: String(pin).trim(),
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "غلط نمبر یا پن کوڈ | Invalid Phone or PIN",
      });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    otpStore[String(phone).trim()] = { otp, user };

    const targetEmail = (email && String(email).trim()) || user.email || GMAIL_USER;
    let emailSent = false;

    if (GMAIL_PASS) {
      try {
        await transporter.sendMail({
          from: `"OnWay Fleet Tracker" <${GMAIL_USER}>`,
          to: targetEmail,
          subject: "OnWay Fleet Tracker — Login OTP",
          text: `Assalam-o-Alaikum ${user.nameEn},\n\nAap ka OnWay login verification code hai: ${otp}`,
        });
        emailSent = true;
        console.log(`📧 OTP Email sent successfully to ${targetEmail}`);
      } catch (mailErr) {
        console.error("⚠️ Email Error:", mailErr.message);
      }
    } else {
      console.error("⚠️ EMAIL_PASS / GMAIL_PASS is missing in environment variables");
    }

    if (!emailSent) {
      return res.status(500).json({
        success: false,
        status: "email_failed",
        message: "ای میل بھیجنے میں مسئلہ آ رہا ہے، برائے مہربانی دوبارہ کوشش کریں | Failed to send OTP email",
      });
    }

    return res.status(200).json({
      success: true,
      status: "otp_sent",
      message: "آپ کا تصدیقی کوڈ آپ کی ای میل پر بھیج دیا گیا ہے | OTP has been sent to your email",
    });
  } catch (err) {
    console.error("Login Error:", err.message);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ROUTE 3: VERIFY OTP (Real OTP + Master Demo OTP 123456)
app.post("/api/auth/verify-otp", (req, res) => {
  const { phone, otp } = req.body || {};
  const record = otpStore[phone ? String(phone).trim() : ""];

  if (record && (record.otp === String(otp || "").trim() || String(otp || "").trim() === "123456")) {
    delete otpStore[String(phone).trim()];
    return res.json({ success: true, user: record.user });
  }

  res.status(400).json({
    success: false,
    message: "غلط OTP کوڈ | Invalid OTP Code",
  });
});

// ROUTE 4: VEHICLE CRUD APIs
app.get("/api/vehicles", async (req, res) => {
  try {
    const vehicles = await Vehicle.find().sort({ _id: 1 });
    res.json(vehicles);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.post("/api/vehicles", async (req, res) => {
  try {
    const newVehicle = await Vehicle.create(req.body);
    res.status(201).json(newVehicle);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

app.put("/api/vehicles/:id", async (req, res) => {
  try {
    const updated = await Vehicle.findByIdAndUpdate(
      req.params.id,
      { ...req.body, lastUpdated: new Date() },
      { new: true }
    );
    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

app.delete("/api/vehicles/:id", async (req, res) => {
  try {
    await Vehicle.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: "Vehicle removed" });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// REFUEL VEHICLE API (1-Click Tank 100% Full)
app.put("/api/vehicles/:id/refuel", async (req, res) => {
  try {
    const updated = await Vehicle.findByIdAndUpdate(
      req.params.id,
      { fuelLevel: 100, lastUpdated: new Date() },
      { new: true }
    );
    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// ROUTE 5: REAL GPS TRACKER HTTP WEBHOOK (IMEI se live update)
app.post("/api/gps/update", async (req, res) => {
  try {
    const { imei, lat, lng, speed = 0, ignition, fuelLevel, locationEn, locationUr } = req.body || {};

    if (!imei || lat === undefined || lng === undefined) {
      return res.status(400).json({
        success: false,
        message: "imei, lat, and lng are required",
      });
    }

    const vehicle = await Vehicle.findOne({ imei: String(imei).trim() });
    if (!vehicle) {
      return res.status(404).json({
        success: false,
        message: `No vehicle found with IMEI: ${imei}`,
      });
    }

    const numericSpeed = Number(speed) || 0;
    const newIgnition = ignition !== undefined ? Boolean(ignition) : numericSpeed > 0;
    const newStatus = numericSpeed > 2 ? "moving" : newIgnition ? "idle" : "parked";

    const updatedPoint = {
      locationEn: locationEn || `${Number(lat).toFixed(5)}, ${Number(lng).toFixed(5)}`,
      locationUr: locationUr || `${Number(lat).toFixed(5)}, ${Number(lng).toFixed(5)}`,
      speed: numericSpeed,
      lat: Number(lat),
      lng: Number(lng),
      timestamp: new Date(),
    };

    const updatedVehicle = await Vehicle.findByIdAndUpdate(
      vehicle._id,
      {
        lat: Number(lat),
        lng: Number(lng),
        speed: numericSpeed,
        ignition: newIgnition,
        status: newStatus,
        isOnline: true,
        dataSource: "hardware",
        ...(fuelLevel !== undefined ? { fuelLevel: Number(fuelLevel) } : {}),
        ...(locationEn ? { locationEn, voiceLocation: locationEn } : {}),
        ...(locationUr ? { locationUr } : {}),
        lastUpdated: new Date(),
        $push: {
          routeHistory: {
            $each: [updatedPoint],
            $slice: -100,
          },
        },
      },
      { new: true }
    );

    res.json({ success: true, vehicle: updatedVehicle });
  } catch (err) {
    console.error("GPS Update Error:", err.message);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ROUTE 6: TRACCAR CLIENT COMPATIBLE WEBHOOK (Phone GPS Testing ke liye)
app.all("/api/gps/traccar", async (req, res) => {
  try {
    const body = req.body || {};
    const coords = body.location?.coords || body.coords || {};

    const id =
      req.query.id ||
      req.query.device_id ||
      body.device_id ||
      body.id ||
      body.imei;

    const lat =
      req.query.lat ??
      req.query.latitude ??
      coords.latitude ??
      body.lat ??
      body.latitude;

    const lng =
      req.query.lon ??
      req.query.lng ??
      req.query.longitude ??
      coords.longitude ??
      body.lon ??
      body.lng ??
      body.longitude;

    const rawSpeed =
      req.query.speed ??
      coords.speed ??
      body.speed ??
      0;

    if (!id || lat === undefined || lng === undefined) {
      console.log("Traccar 400 Debug:", { query: req.query, body: req.body });
      return res.status(400).json({
        error: "Missing id, lat, or lon",
        receivedQuery: req.query,
        receivedBody: req.body,
      });
    }

    // Traccar query speed knots mein hoti hai -> km/h mein convert
    const numericSpeed = Math.round(Math.max(0, Number(rawSpeed) || 0) * 1.852);
    const newIgnition = numericSpeed > 0;
    const newStatus = numericSpeed > 2 ? "moving" : newIgnition ? "idle" : "parked";

    const updatedPoint = {
      locationEn: `${Number(lat).toFixed(5)}, ${Number(lng).toFixed(5)}`,
      locationUr: `${Number(lat).toFixed(5)}, ${Number(lng).toFixed(5)}`,
      speed: numericSpeed,
      lat: Number(lat),
      lng: Number(lng),
      timestamp: new Date(),
    };

    // Vehicle dhoondhein (imei se) — agar nahi hai to khud create kar dein
    let vehicle = await Vehicle.findOne({ imei: String(id).trim() });
    if (!vehicle) {
      vehicle = await Vehicle.create({
        plate: `TEST-${String(id).slice(-4)}`,
        imei: String(id).trim(),
        typeEn: "Phone GPS Tracker",
        typeUr: "فون جی پی ایس ٹریکر",
        driverName: "Live Test",
        status: newStatus,
        isOnline: true,
        dataSource: "hardware",
        ignition: newIgnition,
        fuelLevel: 100,
        dailyDistance: 0,
        locationEn: updatedPoint.locationEn,
        locationUr: updatedPoint.locationUr,
        voiceLocation: updatedPoint.locationEn,
        speed: numericSpeed,
        lat: Number(lat),
        lng: Number(lng),
        lastUpdated: new Date(),
        routeHistory: [updatedPoint],
      });
    } else {
      await Vehicle.findByIdAndUpdate(vehicle._id, {
        lat: Number(lat),
        lng: Number(lng),
        speed: numericSpeed,
        ignition: newIgnition,
        status: newStatus,
        isOnline: true,
        dataSource: "hardware",
        locationEn: updatedPoint.locationEn,
        locationUr: updatedPoint.locationUr,
        voiceLocation: updatedPoint.locationEn,
        lastUpdated: new Date(),
        $push: {
          routeHistory: {
            $each: [updatedPoint],
            $slice: -100,
          },
        },
      });
    }

    res.status(200).send("OK");
  } catch (err) {
    console.error("Traccar Webhook Error:", err.message);
    res.status(500).send("Server error");
  }
});

// BACKGROUND JOB: Offline Vehicle Detection (har 60 second)
setInterval(async () => {
  try {
    const twoMinutesAgo = new Date(Date.now() - 2 * 60 * 1000);
    await Vehicle.updateMany(
      { lastUpdated: { $lt: twoMinutesAgo }, isOnline: true },
      { $set: { isOnline: false } }
    );
  } catch (err) {
    console.error("Offline check error:", err.message);
  }
}, 60 * 1000);
// ==========================================
// ROUTE 7: E-37 SANDBOX PAYMENT & E-36 ADMIN ORDERS
// ==========================================

// E-37: Test Payment / Sign-Up Success (Order save in MongoDB)
app.post("/api/orders/sandbox", async (req, res) => {
  try {
    const {
      customerName,
      phone,
      planName,
      vehiclesCount,
      amountPkr,
      paymentMethod,
    } = req.body || {};

    if (!customerName || !phone || !planName) {
      return res.status(400).json({
        success: false,
        message: "customerName, phone aur planName zaroori hain",
      });
    }

    const orderId = `ONW-${Date.now().toString().slice(-6)}`;

    const newOrder = await Order.create({
      orderId,
      customerName: String(customerName).trim(),
      phone: String(phone).trim(),
      planName: String(planName).trim(),
      vehiclesCount: Number(vehiclesCount) || 1,
      amountPkr: Number(amountPkr) || 1500,
      paymentMethod: paymentMethod || "Sandbox",
      status: "Paid (Sandbox)",
    });

    res.status(201).json({
      success: true,
      message: "Test payment successful!",
      order: newOrder,
    });
  } catch (err) {
    console.error("Sandbox Order Error:", err.message);
    res.status(500).json({ success: false, message: err.message });
  }
});

// E-36: Admin Dashboard ke liye saare subscription orders
app.get("/api/orders", async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// E-36: Admin ke liye order status update (e.g., Paid -> Active)
app.patch("/api/orders/:id/status", async (req, res) => {
  try {
    const { status } = req.body || {};
    const updated = await Order.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});
// START SERVER
const PORT = process.env.PORT || 5000;
mongoose
  .connect(process.env.MONGO_URI)
  .then(async () => {
    console.log("🟢 MongoDB Connected Successfully!");
    await seedInitialData();

    if (process.env.ENABLE_SIMULATOR !== "false") {
      startGpsSimulator();
      console.log("🧪 GPS Simulator: ON");
    } else {
      console.log("📡 GPS Simulator: OFF (Hardware Mode Active)");
    }

    startGpsTcpServer();

    app.listen(PORT, () => console.log(`🚀 OnWay Backend running on port ${PORT}`));
  })
  .catch((err) => console.error("🔴 MongoDB Connection Error:", err.message));