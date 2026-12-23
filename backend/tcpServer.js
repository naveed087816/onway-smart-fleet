import net from "net";
import Vehicle from "./models/Vehicle.js";

// GT06 Binary Buffer se IMEI nikalne ka helper
function parseImei(buffer) {
  // Login packet (0x78 0x78 0x0D 0x01 + 8 bytes IMEI)
  const imeiBytes = buffer.subarray(4, 12);
  let imei = "";
  for (const byte of imeiBytes) {
    imei += byte.toString(16).padStart(2, "0");
  }
  // Leading '0' hata kar 15-digit IMEI return karein
  return imei.replace(/^0/, "");
}

// GT06 Login Packet ka ACK Response banana
function buildAckPacket(protocolNumber, serialBytes) {
  const response = Buffer.from([
    0x78, 0x78, // Start bits
    0x05,       // Packet length
    protocolNumber,
    serialBytes[0],
    serialBytes[1],
    0x00, 0x00, // CRC placeholder (simple ACK)
    0x0d, 0x0a, // Stop bits
  ]);
  return response;
}

// GT06 Location Packet (0x12 ya 0x22) se Lat/Lng/Speed nikalna
function parseLocationPacket(buffer) {
  const rawLat = buffer.readUInt32BE(11);
  const rawLng = buffer.readUInt32BE(15);
  const speed = buffer.readUInt8(19);
  const courseStatus = buffer.readUInt16BE(20);

  // Convert GT06 coordinates to decimal degrees
  let lat = rawLat / 1800000;
  let lng = rawLng / 1800000;

  // Hemisphere flags (bit 10 = North/South, bit 11 = East/West)
  const isNorth = (courseStatus & 0x0400) !== 0;
  const isWest = (courseStatus & 0x0800) !== 0;
  if (!isNorth) lat = -lat;
  if (isWest) lng = -lng;

  return { lat, lng, speed };
}

export function startGpsTcpServer(tcpPort = process.env.GPS_TCP_PORT || 5023) {
  const server = net.createServer((socket) => {
    let connectedImei = null;
    console.log(`📡 GPS Device Connected: ${socket.remoteAddress}:${socket.remotePort}`);

    socket.on("data", async (data) => {
      try {
        // GT06 packet hamesha 0x78 0x78 se start hota hai
        if (data.length < 10 || data[0] !== 0x78 || data[1] !== 0x78) {
          return;
        }

        const protocol = data[3];

        // 1. LOGIN PACKET (0x01)
        if (protocol === 0x01 && data.length >= 18) {
          connectedImei = parseImei(data);
          const serial = data.subarray(12, 14);
          socket.write(buildAckPacket(0x01, serial));
          console.log(`🔐 GPS Login Verified — IMEI: ${connectedImei}`);
          return;
        }

        // 2. HEARTBEAT PACKET (0x13)
        if (protocol === 0x13 && data.length >= 15) {
          const serial = data.subarray(9, 11);
          socket.write(buildAckPacket(0x13, serial));
          if (connectedImei) {
            await Vehicle.findOneAndUpdate(
              { imei: connectedImei },
              { isOnline: true, lastUpdated: new Date() }
            );
          }
          return;
        }

        // 3. LOCATION PACKET (0x12 ya 0x22)
        if ((protocol === 0x12 || protocol === 0x22) && data.length >= 26) {
          if (!connectedImei) {
            console.warn("⚠️ Location packet ignored (device not logged in yet)");
            return;
          }

          const { lat, lng, speed } = parseLocationPacket(data);
          const status = speed > 2 ? "moving" : "parked";
          const ignition = speed > 0;

          const updatedPoint = {
            locationEn: `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
            locationUr: `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
            speed,
            lat,
            lng,
            timestamp: new Date(),
          };

          const updated = await Vehicle.findOneAndUpdate(
            { imei: connectedImei },
            {
              lat,
              lng,
              speed,
              ignition,
              status,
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
            },
            { new: true }
          );

          if (updated) {
            console.log(`📍 [${updated.plate}] Lat: ${lat.toFixed(5)}, Lng: ${lng.toFixed(5)}, Speed: ${speed} km/h`);
          }
        }
      } catch (err) {
        console.error("TCP Packet Parse Error:", err.message);
      }
    });

    socket.on("close", () => {
      console.log(`🔌 GPS Device Disconnected: ${connectedImei || socket.remoteAddress}`);
    });

    socket.on("error", (err) => {
      console.error("TCP Socket Error:", err.message);
    });
  });

  server.listen(tcpPort, () => {
    console.log(`🛰️  GT06 TCP GPS Server listening on port ${tcpPort}`);
  });
}