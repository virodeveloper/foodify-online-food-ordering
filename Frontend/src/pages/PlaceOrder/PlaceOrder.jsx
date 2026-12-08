import React, { useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import "./PlaceOrder.css";
import { StoreContext } from "../../context/StoreContext";
import { orderApi } from "../../api/index.js";
import { errorMessage } from "../../api/httpClient.js";
import { toOrderItems } from "../../utils/cart";
import OrderSummary from "../../components/OrderSummary/OrderSummary";
import PaymentGateway from "../../components/PaymentGateway/PaymentGateway";

const FALLBACK_METHODS = [{ method: "cod", label: "Cash on delivery" }];

const PlaceOrder = ({ setShowLogin }) => {
  const { cartItems, token, user, quote, promoCode, clearCart, getTotalItemsCount } =
    useContext(StoreContext);
  const navigate = useNavigate();

  const [paymentMethods, setPaymentMethods] = useState(FALLBACK_METHODS);
  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [showGateway, setShowGateway] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [placed, setPlaced] = useState(false);
  const [orderDetails, setOrderDetails] = useState({
    firstName: "",
    lastName: "",
    email: "",
    address: "",
    city: "",
    state: "",
    zipCode: "",
    country: "Pakistan",
    phoneNumber: "",
  });

  const itemCount = getTotalItemsCount();

  useEffect(() => {
    orderApi.paymentMethods().then(setPaymentMethods).catch(() => {});
  }, []);

  // Pre-fill what we already know about the signed-in customer.
  useEffect(() => {
    if (!user) return;
    const [firstName, ...rest] = user.name.split(" ");
    setOrderDetails((current) => ({
      ...current,
      firstName: current.firstName || firstName,
      lastName: current.lastName || rest.join(" "),
      email: current.email || user.email,
    }));
  }, [user]);

  useEffect(() => {
    if (placed) return;
    if (!token) {
      navigate("/cart");
      toast("Please Login to Place Order", { icon: "🔒" });
      setShowLogin(true);
    } else if (itemCount === 0) {
      navigate("/cart");
      toast("Please Add Items to Cart", { icon: "🛒" });
    }
  }, [token, itemCount, navigate, setShowLogin, placed]);

  const onChange = (event) => {
    const { name, value } = event.target;
    setOrderDetails((current) => ({ ...current, [name]: value }));
  };

  const placeOrder = async () => {
    setSubmitting(true);
    try {
      const order = await orderApi.place({
        items: toOrderItems(cartItems),
        address: orderDetails,
        promoCode: promoCode || undefined,
        paymentMethod,
      });
      setPlaced(true);
      setShowGateway(false);
      clearCart();
      toast.success("Order Placed Successfully");
      navigate("/myorders", { state: { justPlaced: order.orderId } });
    } catch (error) {
      setShowGateway(false);
      toast.error(errorMessage(error, "Cannot place order at the moment"));
    } finally {
      setSubmitting(false);
    }
  };

  const onSubmit = (event) => {
    event.preventDefault();
    if (paymentMethod === "online") setShowGateway(true);
    else placeOrder();
  };

  return (
    <>
      {showGateway && (
        <PaymentGateway
          amount={quote.total}
          submitting={submitting}
          onConfirm={placeOrder}
          onCancel={() => setShowGateway(false)}
        />
      )}
      <form className="place-order" onSubmit={onSubmit}>
        <div className="place-order-left">
          <p className="title">Delivery Information</p>
          <div className="multi-fields">
            <input type="text" name="firstName" placeholder="First Name" aria-label="First name" autoComplete="given-name" value={orderDetails.firstName} onChange={onChange} required />
            <input type="text" name="lastName" placeholder="Last Name" aria-label="Last name" autoComplete="family-name" value={orderDetails.lastName} onChange={onChange} required />
          </div>
          <input type="email" name="email" placeholder="Email Address" aria-label="Email address" autoComplete="email" value={orderDetails.email} onChange={onChange} required />
          <input type="text" name="address" placeholder="Street Address" aria-label="Street address" autoComplete="street-address" value={orderDetails.address} onChange={onChange} required />
          <div className="multi-fields">
            <input type="text" name="city" placeholder="City" aria-label="City" autoComplete="address-level2" value={orderDetails.city} onChange={onChange} required />
            <input type="text" name="state" placeholder="Province" aria-label="Province" autoComplete="address-level1" value={orderDetails.state} onChange={onChange} required />
          </div>
          <div className="multi-fields">
            <input type="text" name="zipCode" placeholder="Postal Code" aria-label="Postal code" autoComplete="postal-code" value={orderDetails.zipCode} onChange={onChange} required />
            <input type="text" name="country" placeholder="Country" aria-label="Country" autoComplete="country-name" value={orderDetails.country} onChange={onChange} required />
          </div>
          <input type="tel" name="phoneNumber" placeholder="Phone Number, e.g. 0300 1234567" aria-label="Phone number" autoComplete="tel" pattern="[+0-9][0-9 \-]{6,19}" title="Digits, spaces and dashes only" value={orderDetails.phoneNumber} onChange={onChange} required />
        </div>

        <div className="place-order-right">
          <div className="cart-total">
            <OrderSummary quote={quote} title="Order Summary" />

            <fieldset className="payment-methods">
              <legend>Payment method</legend>
              {paymentMethods.map(({ method, label }) => (
                <label key={method} className={paymentMethod === method ? "selected" : ""}>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={method}
                    checked={paymentMethod === method}
                    onChange={() => setPaymentMethod(method)}
                  />
                  {label}
                </label>
              ))}
            </fieldset>

            <button type="submit" className="payment-button" disabled={submitting || !quote.meetsMinimum}>
              {submitting ? "Placing order..." : paymentMethod === "online" ? "Proceed to Payment" : "Place Order"}
            </button>
          </div>
        </div>
      </form>
    </>
  );
};

export default PlaceOrder;
