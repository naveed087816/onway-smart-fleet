import net from "net";

const IMEI = "864501041234567"; // TMR-387 ka assigned test IMEI
const LAT = 31.5204;            // Gulberg, Lahore
const LNG = 74.3587;
const SPEED = 55;

// 1. GT06 Login Packet (0x01)
const imeiHex = IMEI.padStart(16, "0"); // 16 hex digits = 8 bytes
const loginPacket = Buffer.concat([
  Buffer.from([0x78, 0x78, 0x0d, 0x01]),
  Buffer.from(imeiHex, "hex"),
  Buffer.from([0x00, 0x01, 0x00, 0x00, 0x0d, 0x0a]),
]);

// 2. GT06 Location Packet (0x12)
const locPacket = Buffer.alloc(28);
locPacket[0] = 0x78;
locPacket[1] = 0x78;
locPacket[2] = 0x18; // Length
locPacket[3] = 0x12; // Location protocol
// bytes 4..10: Date/time & satellites placeholder (zeros)
locPacket.writeUInt32BE(Math.round(LAT * 1800000), 11);
locPacket.writeUInt32BE(Math.round(LNG * 1800000), 15);
locPacket.writeUInt8(SPEED, 19);
locPacket.writeUInt16BE(0x0400, 20); // North + East hemisphere flags
locPacket[26] = 0x0d;
locPacket[27] = 0x0a;

const client = net.createConnection({ port: 5023, host: "127.0.0.1" }, () => {
  console.log("✅ Connected to TCP Server on port 5023");
  client.write(loginPacket);
  console.log("📤 Sent Login Packet (IMEI:", IMEI, ")");

  setTimeout(() => {
    client.write(locPacket);
    console.log("📤 Sent Location Packet (Gulberg, Lahore | 55 km/h)");
    setTimeout(() => client.end(), 1000);
  }, 500);
});

client.on("data", (ack) => {
  console.log("📥 Server ACK received:", ack.toString("hex"));
});

client.on("close", () => {
  console.log("🔌 Test connection closed.");
});