import React, { useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import "./Cart.css";
import { StoreContext } from "../../context/StoreContext";
import { assets } from "../../assets/assets";
import { cartLines, formatPrice } from "../../utils/cart";
import OrderSummary from "../../components/OrderSummary/OrderSummary";

const Cart = () => {
  const { cartItems, food_list, addToCart, removeFromCart, promoCode, setPromoCode, quote } =
    useContext(StoreContext);
  const [promoInput, setPromoInput] = useState(promoCode);
  const navigate = useNavigate();
  const lines = cartLines(cartItems, food_list);

  const applyPromo = (event) => {
    event.preventDefault();
    const code = promoInput.trim().toUpperCase();
    if (!code) return;
    if (lines.length === 0) {
      toast("Add something to your cart first", { icon: "🛒" });
      return;
    }
    // The store asks the server to price the cart with this code.
    setPromoCode(code);
  };

  const removePromo = () => {
    setPromoCode("");
    setPromoInput("");
  };

  return (
    <div className="cart">
      <h1 className="cart-heading">Your cart</h1>
      {lines.length === 0 ? (
        <div className="cart-empty">
          <p>Your cart is empty.</p>
          <button onClick={() => navigate("/")}>Browse the menu</button>
        </div>
      ) : (
        <div className="cart-items">
          <div className="cart-items-title">
            <p>Item</p>
            <p>Title</p>
            <p>Price</p>
            <p>Quantity</p>
            <p>Total</p>
          </div>
          <br />
          <hr />
          {lines.map((item) => (
            <div key={item._id} data-testid="cart-row">
              <div className="cart-items-item cart-items-title">
                <img className="food-image" src={item.image} alt="" />
                <p>{item.name}</p>
                <p>{formatPrice(item.price)}</p>
                <div className="remove">
                  <button type="button" onClick={() => removeFromCart(item._id)} aria-label={`Remove one ${item.name}`}>
                    <img src={assets.remove_icon_red} alt="" />
                  </button>
                  <p>{item.quantity}</p>
                  <button type="button" onClick={() => addToCart(item._id)} aria-label={`Add one more ${item.name}`}>
                    <img src={assets.add_icon_green} alt="" />
                  </button>
                </div>
                <p>{formatPrice(item.price * item.quantity)}</p>
              </div>
              <hr />
            </div>
          ))}
        </div>
      )}

      <div className="cart-bottom">
        <div className="cart-total">
          <OrderSummary quote={quote} />
          {lines.length > 0 && !quote.meetsMinimum && quote.minOrderAmount > 0 && (
            <p className="cart-minimum">Minimum order is {formatPrice(quote.minOrderAmount)}.</p>
          )}
          <button onClick={() => navigate("/placeorder")} disabled={lines.length === 0 || !quote.meetsMinimum}>
            Proceed to Checkout
          </button>
        </div>
        <div className="cart-promocode">
          <form onSubmit={applyPromo}>
            <p className="cart-promocode-desc">If you have a promo code, enter it here:</p>
            <div className="cart-promocode-input">
              <input
                type="text"
                placeholder="Enter promo code"
                aria-label="Promo code"
                value={promoInput}
                onChange={(event) => setPromoInput(event.target.value)}
              />
              <button type="submit">Apply</button>
            </div>
          </form>
          {quote.promoCode && (
            <p className="cart-promocode-applied" data-testid="promo-applied">
              <b>{quote.promoCode}</b> applied, you save {formatPrice(quote.discount)}.{" "}
              <button type="button" onClick={removePromo}>Remove</button>
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Cart;
