import mongoose from "mongoose";

const routePointSchema = new mongoose.Schema(
  {
    locationEn: String,
    locationUr: String,
    speed: Number,
    lat: Number,
    lng: Number,
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const vehicleSchema = new mongoose.Schema({
  plate: { type: String, required: true, unique: true },
  typeEn: { type: String, required: true },
  typeUr: { type: String, required: true },
  driverName: { type: String, default: "Ustad Bashir" },
  status: {
    type: String,
    enum: ["moving", "idle", "parked"],
    default: "parked",
  },
  ignition: { type: Boolean, default: false },
  fuelLevel: { type: Number, default: 75, min: 0, max: 100 },
  dailyDistance: { type: Number, default: 0 },
  locationEn: { type: String, required: true },
  locationUr: { type: String, required: true },
  voiceLocation: { type: String, required: true },
  speed: { type: Number, default: 0 },
  lat: { type: Number, required: true },
  lng: { type: Number, required: true },
  routeHistory: { type: [routePointSchema], default: [] }, // Last 24h Route Stops
  lastUpdated: { type: Date, default: Date.now },
});

export default mongoose.model("Vehicle", vehicleSchema);