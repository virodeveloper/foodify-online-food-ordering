import React, { useContext } from "react";
import toast from "react-hot-toast";
import { offers } from "../../assets/assets";
import { StoreContext } from "../../context/StoreContext";
import "./Coupon.css";

const Coupon = () => {
  const { setPromoCode, getTotalItemsCount } = useContext(StoreContext);

  const useOffer = (code) => {
    if (getTotalItemsCount() === 0) {
      toast("Add something to your cart first", { icon: "🛒" });
      return;
    }
    setPromoCode(code);
    toast.success(`${code} applied to your cart`);
  };

  return (
    <div className="Coupon">
      <h2>Available offers</h2>
      <p className="Coupon-description">Use a code at checkout, or tap one to apply it now.</p>
      <div className="Coupon-grid">
        {offers.map((offer) => (
          <button type="button" className="Coupon-card" key={offer.code} onClick={() => useOffer(offer.code)}>
            <span className="Coupon-title">{offer.title}</span>
            <span className="Coupon-text">{offer.text}</span>
            <span className="Coupon-code">{offer.code}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default Coupon;
