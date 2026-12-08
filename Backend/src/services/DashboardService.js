import { ORDER_STATUSES, OrderStatus } from "../core/orderStatus.js";

const dayKey = (date) => new Date(date).toISOString().slice(0, 10);

/** Read-only reporting for the admin dashboard. */
export class DashboardService {
  constructor({ orders, users, foods, clock = () => new Date() }) {
    this.orders = orders;
    this.users = users;
    this.foods = foods;
    this.clock = clock;
  }

  async getStats() {
    const [orders, totalCustomers, totalMenuItems] = await Promise.all([
      this.orders.findAll(),
      this.users.count({ role: "user" }),
      this.foods.count(),
    ]);

    const billable = orders.filter((order) => order.status !== OrderStatus.CANCELLED);
    const totalRevenue = billable.reduce((sum, order) => sum + order.amount, 0);

    const ordersByStatus = Object.fromEntries(ORDER_STATUSES.map((status) => [status, 0]));
    for (const order of orders) {
      ordersByStatus[order.status] = (ordersByStatus[order.status] || 0) + 1;
    }

    return {
      totalOrders: orders.length,
      totalRevenue,
      averageOrderValue: billable.length ? Math.round(totalRevenue / billable.length) : 0,
      totalCustomers,
      totalMenuItems,
      ordersByStatus,
      revenueLast7Days: this.#revenueByDay(billable, 7),
      topItems: this.#topItems(billable, 5),
      recentOrders: orders.slice(0, 5),
    };
  }

  #revenueByDay(orders, days) {
    const today = this.clock();
    const buckets = new Map();
    for (let offset = days - 1; offset >= 0; offset -= 1) {
      const day = new Date(today);
      day.setUTCDate(day.getUTCDate() - offset);
      buckets.set(dayKey(day), { date: dayKey(day), revenue: 0, orders: 0 });
    }
    for (const order of orders) {
      const bucket = buckets.get(dayKey(order.date));
      if (bucket) {
        bucket.revenue += order.amount;
        bucket.orders += 1;
      }
    }
    return [...buckets.values()];
  }

  #topItems(orders, limit) {
    const totals = new Map();
    for (const order of orders) {
      for (const item of order.items) {
        const entry = totals.get(item.name) || { name: item.name, quantity: 0, revenue: 0 };
        entry.quantity += item.quantity;
        entry.revenue += item.price * item.quantity;
        totals.set(item.name, entry);
      }
    }
    return [...totals.values()].sort((a, b) => b.quantity - a.quantity).slice(0, limit);
  }
}
