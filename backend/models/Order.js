const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema(
  {
    orderId: { type: String, required: true, unique: true },
    customerName: { type: String, required: true },
    phone: { type: String, required: true },
    planName: { type: String, required: true }, // e.g., "Basic", "Pro Fleet"
    vehiclesCount: { type: Number, default: 1 },
    amountPkr: { type: Number, required: true },
    paymentMethod: {
      type: String,
      enum: ["JazzCash", "EasyPaisa", "Safepay", "PayFast", "Sandbox"],
      default: "Sandbox",
    },
    status: {
      type: String,
      enum: ["Paid (Sandbox)", "Pending", "Active", "Cancelled"],
      default: "Paid (Sandbox)",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Order", orderSchema);