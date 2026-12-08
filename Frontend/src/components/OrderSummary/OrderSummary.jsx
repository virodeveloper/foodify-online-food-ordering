import React from "react";
import { formatPrice } from "../../utils/cart";

/** The bill, exactly as priced by the server. Shared by the cart and checkout pages. */
const OrderSummary = ({ quote, title = "Cart Totals" }) => (
  <>
    <h2>{title}</h2>
    <div>
      <div className="cart-total-details">
        <p>Subtotal</p>
        <p data-testid="summary-subtotal">{formatPrice(quote.subtotal)}</p>
      </div>
      <hr />
      <div className="cart-total-details">
        <p>Discount{quote.promoCode ? ` (${quote.promoCode})` : ""}</p>
        <p data-testid="summary-discount">- {formatPrice(quote.discount)}</p>
      </div>
      <hr />
      <div className="cart-total-details">
        <p>Delivery Fee</p>
        <p data-testid="summary-delivery">{formatPrice(quote.deliveryFee)}</p>
      </div>
      <hr />
      <div className="cart-total-details">
        <b>Total</b>
        <b data-testid="summary-total">{formatPrice(quote.total)}</b>
      </div>
      <hr />
    </div>
  </>
);

export default OrderSummary;
