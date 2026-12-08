import mongoose from "mongoose";

const promoSchema = new mongoose.Schema({
  promoCode: { type: String, required: true, unique: true, uppercase: true, trim: true },
  discount: { type: Number, required: true, min: 0 },
  expiryDate: { type: Date, required: true },
  isActive: { type: Boolean, required: true },
  createdAt: { type: Date, required: true, default: Date.now },
  discountType: { type: String, required: true },
});

const promoModel = mongoose.models.Promo || mongoose.model("Promo", promoSchema);

export default promoModel;
