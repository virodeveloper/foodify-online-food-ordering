import React, { useState } from "react";
import toast from "react-hot-toast";
import "./PromoForm.css";
import { promoApi } from "../../api/index.js";
import { errorMessage } from "../../api/httpClient.js";

const toDateInput = (value) => (value ? new Date(value).toISOString().split("T")[0] : "");

/** One form for both "add" and "edit": `promo` is null when adding. */
const PromoForm = ({ promo, discountTypes, onClose }) => {
  const isEdit = Boolean(promo);
  const [promoCode, setPromoCode] = useState(promo?.promoCode ?? "");
  const [discount, setDiscount] = useState(promo?.discount ?? "");
  const [expiryDate, setExpiryDate] = useState(toDateInput(promo?.expiryDate));
  const [isActive, setIsActive] = useState(promo?.isActive ?? true);
  const [discountType, setDiscountType] = useState(promo?.discountType ?? discountTypes[0]?.type ?? "percentage");
  const [saving, setSaving] = useState(false);

  const needsValue = discountType !== "free_delivery";

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    const body = {
      promoCode,
      discount: needsValue ? Number(discount) : 0,
      expiryDate,
      isActive,
      discountType,
    };
    try {
      if (isEdit) await promoApi.update(promo._id, body);
      else await promoApi.add(body);
      toast.success(isEdit ? "Promo code updated successfully" : "Promo code added successfully");
      onClose();
    } catch (error) {
      toast.error(errorMessage(error, "Could not save the promo code"));
    } finally {
      setSaving(false);
    }
  };

  const deletePromo = async () => {
    if (!window.confirm(`Delete promo code ${promo.promoCode}?`)) return;
    try {
      await promoApi.remove(promo.promoCode);
      toast.success("Promo code deleted successfully");
      onClose();
    } catch (error) {
      toast.error(errorMessage(error, "Error deleting promo code"));
    }
  };

  return (
    <div className="promo-popup" role="dialog" aria-modal="true">
      <div className="promo-popup-container">
        <h3>{isEdit ? "Update Promo Code" : "Add Promo Code"}</h3>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="promoCode">Promo Code</label>
            <input type="text" id="promoCode" value={promoCode} onChange={(e) => setPromoCode(e.target.value.toUpperCase())} pattern="[A-Za-z0-9_\-]{3,20}" title="3-20 letters, digits, - or _" required />
          </div>
          <div className="form-group">
            <label htmlFor="discountType">Discount Type</label>
            <select id="discountType" value={discountType} onChange={(e) => setDiscountType(e.target.value)} required>
              {discountTypes.map(({ type, label }) => (
                <option value={type} key={type}>{label}</option>
              ))}
            </select>
          </div>
          {needsValue && (
            <div className="form-group">
              <label htmlFor="discount">{discountType === "percentage" ? "Discount (%)" : "Discount (Rs)"}</label>
              <input type="number" id="discount" min="1" value={discount} onChange={(e) => setDiscount(e.target.value)} required />
            </div>
          )}
          <div className="form-group">
            <label htmlFor="expiryDate">Expiry Date</label>
            <input type="date" id="expiryDate" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} required />
          </div>
          <div className="form-group">
            <label htmlFor="isActive">Status</label>
            <select id="isActive" value={String(isActive)} onChange={(e) => setIsActive(e.target.value === "true")} required>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </div>
          <div className="form-actions">
            <button type="submit" className="update-button" disabled={saving}>{isEdit ? "Update" : "Add"}</button>
            {isEdit && <button type="button" className="delete-button" onClick={deletePromo}>Delete</button>}
            <button type="button" className="cancel-button" onClick={onClose}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PromoForm;
