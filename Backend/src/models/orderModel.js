import mongoose from "mongoose";

const orderSchema = new mongoose.Schema({
  orderId: { type: String, required: true, unique: true },
  userId: { type: String, required: true, index: true },
  // Snapshot of what was bought at the price charged, so later menu edits
  // never change a past order.
  items: { type: Array, required: true },
  subtotal: { type: Number, required: true },
  discount: { type: Number, default: 0 },
  deliveryFee: { type: Number, default: 0 },
  amount: { type: Number, required: true },
  promoCode: { type: String, default: null },
  address: { type: Object, required: true },
  status: { type: String, default: "Order Processing" },
  date: { type: Date, default: Date.now },
  paymentMethod: { type: String, required: true },
  payment: { type: Boolean, default: false },
  paymentReference: { type: String, default: null },
});

const orderModel =
  mongoose.models.order || mongoose.model("order", orderSchema);

export default orderModel;
