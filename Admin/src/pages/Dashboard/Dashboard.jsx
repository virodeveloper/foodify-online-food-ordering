import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import "./Dashboard.css";
import { dashboardApi } from "../../api/index.js";
import { errorMessage } from "../../api/httpClient.js";
import { PAYMENT_LABELS, formatPrice } from "../../constants.js";

const StatCard = ({ label, value, testId }) => (
  <div className="stat-card">
    <p className="stat-label">{label}</p>
    <p className="stat-value" data-testid={testId}>{value}</p>
  </div>
);

const shortDay = (isoDate) =>
  new Date(`${isoDate}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" });

const Dashboard = () => {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    dashboardApi
      .stats()
      .then(setStats)
      .catch((error) => toast.error(errorMessage(error, "Could not load the dashboard")));
  }, []);

  if (!stats) return <p className="empty-note">Loading dashboard...</p>;

  const maxRevenue = Math.max(...stats.revenueLast7Days.map((day) => day.revenue), 1);

  return (
    <div className="dashboard">
      <h2>Dashboard</h2>

      <div className="stat-grid">
        <StatCard label="Total orders" value={stats.totalOrders} testId="stat-orders" />
        <StatCard label="Revenue" value={formatPrice(stats.totalRevenue)} testId="stat-revenue" />
        <StatCard label="Average order" value={formatPrice(stats.averageOrderValue)} />
        <StatCard label="Customers" value={stats.totalCustomers} testId="stat-customers" />
        <StatCard label="Menu items" value={stats.totalMenuItems} testId="stat-menu" />
      </div>

      <div className="dashboard-columns">
        <section className="panel">
          <h3>Revenue, last 7 days</h3>
          <div className="bars" role="img" aria-label="Revenue for each of the last seven days">
            {stats.revenueLast7Days.map((day) => (
              <div className="bar-column" key={day.date} title={`${day.date}: ${formatPrice(day.revenue)} from ${day.orders} orders`}>
                <span className="bar-value">{day.revenue ? formatPrice(day.revenue) : ""}</span>
                <div className="bar" style={{ height: `${Math.max((day.revenue / maxRevenue) * 100, 2)}%` }} />
                <span className="bar-label">{shortDay(day.date)}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="panel">
          <h3>Orders by status</h3>
          <ul className="status-list">
            {Object.entries(stats.ordersByStatus).map(([status, count]) => (
              <li key={status}>
                <span>{status}</span>
                <b>{count}</b>
              </li>
            ))}
          </ul>
          <h3 className="panel-subtitle">Best sellers</h3>
          {stats.topItems.length === 0 ? (
            <p className="empty-note">No sales yet.</p>
          ) : (
            <ul className="status-list">
              {stats.topItems.map((item) => (
                <li key={item.name}>
                  <span>{item.name}</span>
                  <b>{item.quantity} sold</b>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="panel">
        <h3>Recent orders</h3>
        {stats.recentOrders.length === 0 ? (
          <p className="empty-note">No orders yet.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Placed</th>
                  <th>Payment</th>
                  <th>Status</th>
                  <th className="numeric">Total</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentOrders.map((order) => (
                  <tr key={order._id}>
                    <td>{order.orderId}</td>
                    <td>{order.address.firstName} {order.address.lastName}</td>
                    <td>{new Date(order.date).toLocaleString()}</td>
                    <td>{PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod}</td>
                    <td>{order.status}</td>
                    <td className="numeric">{formatPrice(order.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};

export default Dashboard;
