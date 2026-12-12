import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  nameEn: { type: String, required: true },
  nameUr: { type: String, required: true },
  email: { type: String, default: "" },
  phone: { type: String, required: true, unique: true },
  pin: { type: String, required: true },
});

export default mongoose.model("User", userSchema);