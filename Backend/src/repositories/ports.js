/**
 * Repository ports (interfaces).
 *
 * JavaScript has no `interface` keyword, so each port is an abstract class whose
 * methods throw until a concrete repository overrides them. Services depend on
 * these abstractions only (Dependency Inversion); MongoDB and in-memory
 * implementations are interchangeable behind them (Liskov Substitution).
 *
 * The ports are deliberately small and role-based (Interface Segregation):
 * user accounts and shopping carts are stored in the same MongoDB collection,
 * but AuthService only needs accounts and CartService/OrderService only need
 * carts, so each gets its own narrow interface instead of one fat
 * "UserRepository".
 *
 * All methods are async and return plain objects whose `_id` is a string.
 */

const notImplemented = (port, method) => {
  throw new Error(`${port}.${method}() is not implemented`);
};

export class FoodRepository {
  /** @param {{category?: string, search?: string}} [filter] */
  async findAll(filter) { notImplemented("FoodRepository", "findAll"); }
  async findById(id) { notImplemented("FoodRepository", "findById"); }
  /** Returns only the foods that exist; unknown ids are skipped. */
  async findByIds(ids) { notImplemented("FoodRepository", "findByIds"); }
  async create(data) { notImplemented("FoodRepository", "create"); }
  /** Returns the updated food, or null when the id does not exist. */
  async update(id, changes) { notImplemented("FoodRepository", "update"); }
  /** Returns true when something was deleted. */
  async delete(id) { notImplemented("FoodRepository", "delete"); }
  async count() { notImplemented("FoodRepository", "count"); }
}

export class UserAccountRepository {
  async findByEmail(email) { notImplemented("UserAccountRepository", "findByEmail"); }
  async findById(id) { notImplemented("UserAccountRepository", "findById"); }
  async create(data) { notImplemented("UserAccountRepository", "create"); }
  /** @param {{role?: string}} [filter] */
  async count(filter) { notImplemented("UserAccountRepository", "count"); }
}

export class CartRepository {
  /** Returns `{ [foodId]: quantity }`, or null when the user does not exist. */
  async getCart(userId) { notImplemented("CartRepository", "getCart"); }
  async saveCart(userId, cart) { notImplemented("CartRepository", "saveCart"); }
  async clearCart(userId) { notImplemented("CartRepository", "clearCart"); }
}

export class OrderRepository {
  async create(data) { notImplemented("OrderRepository", "create"); }
  async findById(id) { notImplemented("OrderRepository", "findById"); }
  /** Newest first. */
  async findByUser(userId) { notImplemented("OrderRepository", "findByUser"); }
  /** Newest first. */
  async findAll() { notImplemented("OrderRepository", "findAll"); }
  /** Returns the updated order, or null when the id does not exist. */
  async updateStatus(id, status) { notImplemented("OrderRepository", "updateStatus"); }
}

export class PromoRepository {
  async create(data) { notImplemented("PromoRepository", "create"); }
  async findAll() { notImplemented("PromoRepository", "findAll"); }
  async findByCode(code) { notImplemented("PromoRepository", "findByCode"); }
  /** Returns the updated promo, or null when the id does not exist. */
  async update(id, changes) { notImplemented("PromoRepository", "update"); }
  /** Returns true when something was deleted. */
  async deleteByCode(code) { notImplemented("PromoRepository", "deleteByCode"); }
}
