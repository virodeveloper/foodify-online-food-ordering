import userModel from "../../models/userModel.js";
import { CartRepository } from "../ports.js";
import { isValidId } from "./mongoHelpers.js";

/**
 * The cart is embedded in the user document (`cartData`), exactly as in the
 * original project. Hiding that behind CartRepository means the storage could
 * move to its own collection or to Redis without touching any service.
 */
export class MongoCartRepository extends CartRepository {
  constructor(model = userModel) {
    super();
    this.model = model;
  }

  async getCart(userId) {
    if (!isValidId(userId)) return null;
    const user = await this.model.findById(userId).select("cartData").lean();
    if (!user) return null;
    return { ...(user.cartData || {}) };
  }

  async saveCart(userId, cart) {
    if (!isValidId(userId)) return;
    await this.model.findByIdAndUpdate(userId, { cartData: cart });
  }

  async clearCart(userId) {
    await this.saveCart(userId, {});
  }
}
