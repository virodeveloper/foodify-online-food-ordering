import React, { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import "./PromoCode.css";
import PromoForm from "./PromoForm";
import { promoApi } from "../../api/index.js";
import { errorMessage } from "../../api/httpClient.js";
import { formatPrice } from "../../constants.js";

const describeDiscount = (promo) => {
  if (promo.discountType === "percentage") return `${promo.discount}% off`;
  if (promo.discountType === "amount") return `${formatPrice(promo.discount)} off`;
  if (promo.discountType === "free_delivery") return "Free delivery";
  return `${promo.discountType}: ${promo.discount}`;
};

const PromoCode = () => {
  const [promos, setPromos] = useState([]);
  const [discountTypes, setDiscountTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  // undefined = form closed, null = adding, object = editing that promo
  const [editing, setEditing] = useState(undefined);

  const fetchAllPromo = useCallback(async () => {
    try {
      const [list, types] = await Promise.all([promoApi.list(), promoApi.types()]);
      setPromos(list);
      setDiscountTypes(types);
    } catch (error) {
      toast.error(errorMessage(error, "Error fetching promo codes"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllPromo();
  }, [fetchAllPromo]);

  const closeForm = () => {
    setEditing(undefined);
    fetchAllPromo();
  };

  return (
    <div className="promo">
      <h3>Promo Codes</h3>
      <div className="promo-list">
        {loading && <p className="empty-note">Loading promo codes...</p>}
        {!loading && promos.length === 0 && <p className="empty-note">No promo codes yet.</p>}
        {promos.map((item) => {
          const expired = new Date(item.expiryDate) < new Date();
          return (
            <div key={item._id} className="promo-item" data-testid="promo-row">
              <div>
                <p className="promo-item-code">Promo Code: {item.promoCode}</p>
                <p className="promo-item-discount">Discount: {describeDiscount(item)}</p>
                <p className="promo-item-expiry">
                  Expiry Date: {new Date(item.expiryDate).toLocaleDateString()} {expired ? "(expired)" : ""}
                </p>
                <p className="promo-item-status">Status: {item.isActive ? "Active" : "Inactive"}</p>
              </div>
              <button className="promo-update-button" onClick={() => setEditing(item)}>
                Update Promo Code
              </button>
            </div>
          );
        })}
      </div>
      <button className="promo-add-button" onClick={() => setEditing(null)}>
        Add Promo Code
      </button>

      {editing !== undefined && (
        <PromoForm promo={editing} discountTypes={discountTypes} onClose={closeForm} key={editing?._id ?? "new"} />
      )}
    </div>
  );
};

export default PromoCode;
