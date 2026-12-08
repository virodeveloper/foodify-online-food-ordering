import React, { useCallback, useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./MyOrders.css";
import { StoreContext } from "../../context/StoreContext";
import { orderApi } from "../../api/index.js";
import { formatPrice } from "../../utils/cart";

const PAYMENT_LABELS = { cod: "Cash on delivery", online: "Paid online" };

const MyOrders = ({ setShowLogin }) => {
  const { token } = useContext(StoreContext);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const fetchOrders = useCallback(async () => {
    try {
      setOrders(await orderApi.mine());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (token) {
      fetchOrders();
    } else {
      navigate("/");
      setShowLogin(true);
    }
  }, [token, fetchOrders, navigate, setShowLogin]);

  return (
    <div className="my-orders">
      <h2>My Orders</h2>
      <div className="container">
        {loading && <p className="my-orders-empty">Loading your orders...</p>}
        {!loading && orders.length === 0 && (
          <p className="my-orders-empty">You have not placed any orders yet.</p>
        )}
        {orders.map((order) => (
          <div key={order._id} className="my-orders-order" data-testid="order-card">
            <div>
              <p className="my-orders-id">{order.orderId}</p>
              <p>{order.items.map((item) => `${item.name} x ${item.quantity}`).join(", ")}</p>
              <p className="my-orders-date">{new Date(order.date).toLocaleString()}</p>
            </div>
            <p className="my-orders-amount">{formatPrice(order.amount)}</p>
            <p>{PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod}</p>
            <p>
              <span>&#x25cf;</span> <b data-testid="order-status">{order.status}</b>
            </p>
            <button onClick={fetchOrders}>Check Order Status</button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default MyOrders;
