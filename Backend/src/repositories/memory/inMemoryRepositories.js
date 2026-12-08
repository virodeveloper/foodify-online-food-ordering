import { randomBytes } from "node:crypto";
import {
  CartRepository,
  FoodRepository,
  OrderRepository,
  PromoRepository,
  UserAccountRepository,
} from "../ports.js";

/**
 * In-memory implementations of every repository port.
 *
 * They honour the same contract as the MongoDB repositories (see
 * tests/contract), so any service works with either one without knowing which
 * it was given (Liskov Substitution). Unit tests use them to run the business
 * logic with no database.
 */

const newId = () => randomBytes(12).toString("hex");
const clone = (value) => (value ? structuredClone(value) : null);
const normaliseCode = (code) => String(code).trim().toUpperCase();
const byNewest = (field) => (a, b) => new Date(b[field]) - new Date(a[field]);

export class InMemoryFoodRepository extends FoodRepository {
  constructor() {
    super();
    this.items = new Map();
  }

  async findAll({ category, search } = {}) {
    const term = search ? search.toLowerCase() : null;
    return [...this.items.values()]
      .filter((food) => !category || food.category === category)
      .filter((food) => !term || food.name.toLowerCase().includes(term))
      .sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name))
      .map(clone);
  }

  async findById(id) {
    return clone(this.items.get(String(id)));
  }

  async findByIds(ids) {
    return ids.map((id) => this.items.get(String(id))).filter(Boolean).map(clone);
  }

  async create(data) {
    const food = { isAvailable: true, ...data, _id: newId() };
    this.items.set(food._id, food);
    return clone(food);
  }

  async update(id, changes) {
    const existing = this.items.get(String(id));
    if (!existing) return null;
    const updated = { ...existing, ...changes, _id: existing._id };
    this.items.set(existing._id, updated);
    return clone(updated);
  }

  async delete(id) {
    return this.items.delete(String(id));
  }

  async count() {
    return this.items.size;
  }
}

/** Shared by the account and cart repositories, like the `users` collection. */
export class InMemoryUserStore {
  constructor() {
    this.users = new Map();
  }
}

const toAccount = (user) => {
  if (!user) return null;
  const { cartData, ...account } = user;
  return clone(account);
};

export class InMemoryUserAccountRepository extends UserAccountRepository {
  constructor(store = new InMemoryUserStore()) {
    super();
    this.store = store;
  }

  async findByEmail(email) {
    const wanted = String(email).toLowerCase();
    const user = [...this.store.users.values()].find((u) => u.email === wanted);
    return toAccount(user);
  }

  async findById(id) {
    return toAccount(this.store.users.get(String(id)));
  }

  async create(data) {
    const user = {
      role: "user",
      ...data,
      email: String(data.email).toLowerCase(),
      cartData: {},
      _id: newId(),
    };
    this.store.users.set(user._id, user);
    return toAccount(user);
  }

  async count(filter = {}) {
    const users = [...this.store.users.values()];
    return filter.role ? users.filter((u) => u.role === filter.role).length : users.length;
  }
}

export class InMemoryCartRepository extends CartRepository {
  constructor(store = new InMemoryUserStore()) {
    super();
    this.store = store;
  }

  async getCart(userId) {
    const user = this.store.users.get(String(userId));
    return user ? { ...user.cartData } : null;
  }

  async saveCart(userId, cart) {
    const user = this.store.users.get(String(userId));
    if (user) user.cartData = { ...cart };
  }

  async clearCart(userId) {
    await this.saveCart(userId, {});
  }
}

export class InMemoryOrderRepository extends OrderRepository {
  constructor() {
    super();
    this.items = new Map();
  }

  async create(data) {
    const order = { status: "Order Processing", date: new Date(), ...data, _id: newId() };
    this.items.set(order._id, order);
    return clone(order);
  }

  async findById(id) {
    return clone(this.items.get(String(id)));
  }

  async findByUser(userId) {
    return [...this.items.values()]
      .filter((order) => order.userId === String(userId))
      .sort(byNewest("date"))
      .map(clone);
  }

  async findAll() {
    return [...this.items.values()].sort(byNewest("date")).map(clone);
  }

  async updateStatus(id, status) {
    const order = this.items.get(String(id));
    if (!order) return null;
    order.status = status;
    return clone(order);
  }
}

export class InMemoryPromoRepository extends PromoRepository {
  constructor() {
    super();
    this.items = new Map();
  }

  async create(data) {
    const promo = {
      createdAt: new Date(),
      ...data,
      promoCode: normaliseCode(data.promoCode),
      _id: newId(),
    };
    this.items.set(promo._id, promo);
    return clone(promo);
  }

  async findAll() {
    return [...this.items.values()].sort(byNewest("createdAt")).map(clone);
  }

  async findByCode(code) {
    const wanted = normaliseCode(code);
    return clone([...this.items.values()].find((promo) => promo.promoCode === wanted));
  }

  async update(id, changes) {
    const existing = this.items.get(String(id));
    if (!existing) return null;
    const updated = { ...existing, ...changes, _id: existing._id };
    if (changes.promoCode !== undefined) updated.promoCode = normaliseCode(changes.promoCode);
    this.items.set(existing._id, updated);
    return clone(updated);
  }

  async deleteByCode(code) {
    const promo = await this.findByCode(code);
    return promo ? this.items.delete(promo._id) : false;
  }
}

export function createInMemoryRepositories() {
  const store = new InMemoryUserStore();
  return {
    foods: new InMemoryFoodRepository(),
    users: new InMemoryUserAccountRepository(store),
    carts: new InMemoryCartRepository(store),
    orders: new InMemoryOrderRepository(),
    promos: new InMemoryPromoRepository(),
  };
}
