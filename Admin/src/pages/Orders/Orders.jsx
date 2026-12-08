import React, { useCallback, useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import "./Order.css";
import { orderApi } from "../../api/index.js";
import { errorMessage } from "../../api/httpClient.js";
import { NEXT_STATUSES, PAYMENT_LABELS, formatPrice } from "../../constants.js";

const Orders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchAllOrders = useCallback(async () => {
    try {
      setOrders(await orderApi.list());
    } catch (error) {
      toast.error(errorMessage(error, "Error fetching orders"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllOrders();
  }, [fetchAllOrders]);

  const statusHandler = async (event, orderId) => {
    try {
      await orderApi.setStatus(orderId, event.target.value);
      toast.success("Status updated");
    } catch (error) {
      toast.error(errorMessage(error, "Error updating status"));
    }
    await fetchAllOrders();
  };

  return (
    <div className="order add">
      <h3>Orders</h3>
      <div className="order-list">
        {loading && <p className="empty-note">Loading orders...</p>}
        {!loading && orders.length === 0 && <p className="empty-note">No orders yet.</p>}
        {orders.map((order) => {
          const nextStatuses = NEXT_STATUSES[order.status] || [];
          return (
            <div key={order._id} className="order-item" data-testid="order-row">
              <div>
                <p className="order-item-id">{order.orderId}</p>
                <p className="order-item-food">
                  {order.items.map((item) => `${item.name} x ${item.quantity}`).join(", ")}
                </p>
                <p className="order-item-name">
                  {order.address.firstName} {order.address.lastName}
                </p>
                <div className="order-item-address">
                  <p>{order.address.address}</p>
                  <p>{order.address.city}, {order.address.state} {order.address.zipCode}</p>
                </div>
                <p className="order-item-phone">{order.address.phoneNumber}</p>
              </div>
              <div>
                <p>Items: {order.items.reduce((sum, item) => sum + item.quantity, 0)}</p>
                <p>{new Date(order.date).toLocaleString()}</p>
              </div>
              <div>
                <p><b>{formatPrice(order.amount)}</b></p>
                <p>{PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod}</p>
                {order.promoCode && <p>Promo: {order.promoCode}</p>}
              </div>
              <select
                aria-label={`Status of order ${order.orderId}`}
                onChange={(event) => statusHandler(event, order._id)}
                value={order.status}
                disabled={nextStatuses.length === 0}
              >
                <option value={order.status}>{order.status}</option>
                {nextStatuses.map((status) => (
                  <option value={status} key={status}>{status}</option>
                ))}
              </select>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default Orders;
