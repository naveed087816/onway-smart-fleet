import Vehicle from "../models/Vehicle.js";

const lahoreStops = [
  { en: "Thokar Niaz Baig, Lahore", ur: "ٹھوکر نیاز بیگ، لاہور", lat: 31.4712, lng: 74.2423 },
  { en: "Kalma Chowk, Ferozepur Road", ur: "کلمہ چوک، فیروزپور روڈ", lat: 31.5035, lng: 74.3318 },
  { en: "Liberty Market, Gulberg III", ur: "لبرٹی مارکیٹ، گلبرگ", lat: 31.5102, lng: 74.3441 },
  { en: "Badami Bagh Adda, Lahore", ur: "بادامی باغ اڈا، لاہور", lat: 31.5925, lng: 74.3095 },
  { en: "Shahdara Toll Plaza, Lahore", ur: "شاہدرہ ٹول پلازہ، لاہور", lat: 31.6211, lng: 74.2836 },
  { en: "DHA Phase 5 Main Boulevard", ur: "ڈی ایچ اے فیز 5، لاہور", lat: 31.4622, lng: 74.4084 },
];

export const startGpsSimulator = () => {
  console.log("📡 Telemetry, Route History & GPS Simulator Active (15s interval)...");

  setInterval(async () => {
    try {
      const vehicles = await Vehicle.find();

      for (const v of vehicles) {
        const currentFuel = v.fuelLevel ?? 75;
        const currentDistance = v.dailyDistance ?? 0;

        if (v.status === "moving") {
          const stop = lahoreStops[Math.floor(Math.random() * lahoreStops.length)];
          const newSpeed = Math.floor(Math.random() * 55) + 35;
          const distanceAdded = Number(((newSpeed / 3600) * 15).toFixed(2));
          const fuelUsed = Number((Math.random() * 0.4 + 0.1).toFixed(2));
          const updatedFuel = Math.max(5, Number((currentFuel - fuelUsed).toFixed(1)));
          const newLat = stop.lat + (Math.random() - 0.5) * 0.004;
          const newLng = stop.lng + (Math.random() - 0.5) * 0.004;

          await Vehicle.findByIdAndUpdate(v._id, {
            ignition: true,
            speed: newSpeed,
            fuelLevel: updatedFuel,
            dailyDistance: Number((currentDistance + distanceAdded).toFixed(2)),
            locationEn: stop.en,
            locationUr: stop.ur,
            voiceLocation: stop.en,
            lat: newLat,
            lng: newLng,
            lastUpdated: new Date(),
            $push: {
              routeHistory: {
                $each: [
                  {
                    locationEn: stop.en,
                    locationUr: stop.ur,
                    speed: newSpeed,
                    lat: newLat,
                    lng: newLng,
                    timestamp: new Date(),
                  },
                ],
                $slice: -25, // Keep latest 25 route points
              },
            },
          });
        } else if (v.status === "idle") {
          const updatedFuel = Math.max(5, Number((currentFuel - 0.05).toFixed(1)));
          await Vehicle.findByIdAndUpdate(v._id, {
            ignition: true,
            speed: 0,
            fuelLevel: updatedFuel,
            lastUpdated: new Date(),
          });
        } else {
          await Vehicle.findByIdAndUpdate(v._id, {
            ignition: false,
            speed: 0,
            lastUpdated: new Date(),
          });
        }
      }
    } catch (err) {
      console.error("Simulator Error:", err.message);
    }
  }, 15000);
};