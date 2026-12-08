import React from "react";
import "./PaymentGateway.css";
import { formatPrice } from "../../utils/cart";

/**
 * Demo payment step. No card or bank details are collected: confirming here
 * tells the API to run its simulated online-payment processor.
 */
const PaymentGateway = ({ amount, submitting, onConfirm, onCancel }) => {
  return (
    <div className="gateway-popup" role="dialog" aria-modal="true" aria-label="Demo payment">
      <div className="gateway-popup-container">
        <h3>Foodify Pay (demo)</h3>
        <p className="gateway-note">
          This is a simulated gateway for the project demo. No real payment is taken.
        </p>
        <div className="gateway-input">
          <input type="text" aria-label="Amount" value={formatPrice(amount)} disabled />
        </div>
        <button type="button" onClick={onConfirm} disabled={submitting}>
          {submitting ? "Processing..." : "Pay Now"}
        </button>
        <button type="button" className="gateway-cancel" onClick={onCancel} disabled={submitting}>
          Cancel
        </button>
      </div>
    </div>
  );
};

export default PaymentGateway;
