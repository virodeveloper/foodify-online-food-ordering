import { NotFoundError } from "../core/errors.js";

/**
 * Shopping-cart use cases. Depends on the narrow CartRepository port, not on
 * the whole user store (Interface Segregation).
 */
export class CartService {
  constructor({ carts, foods }) {
    this.carts = carts;
    this.foods = foods;
  }

  async getCart(userId) {
    const cart = await this.carts.getCart(userId);
    if (cart === null) throw new NotFoundError("User not found");
    return cart;
  }

  async addItem(userId, itemId) {
    const food = await this.foods.findById(itemId);
    if (!food) throw new NotFoundError("Food item not found");

    const cart = await this.getCart(userId);
    cart[itemId] = (cart[itemId] || 0) + 1;
    await this.carts.saveCart(userId, cart);
    return cart;
  }

  async removeItem(userId, itemId) {
    const cart = await this.getCart(userId);
    if (cart[itemId] > 1) {
      cart[itemId] -= 1;
    } else {
      delete cart[itemId];
    }
    await this.carts.saveCart(userId, cart);
    return cart;
  }

  async clear(userId) {
    await this.carts.clearCart(userId);
  }
}
