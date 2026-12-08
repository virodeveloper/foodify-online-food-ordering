import React, { useContext } from "react";
import "./FoodItem.css";
import { assets } from "../../assets/assets";
import { StoreContext } from "../../context/StoreContext";
import { formatPrice } from "../../utils/cart";

const FoodItem = ({ id, name, price, description, image, serve, type, isAvailable = true }) => {
  const { cartItems, addToCart, removeFromCart } = useContext(StoreContext);
  const quantity = cartItems[id] || 0;

  return (
    <div className={`food-item ${isAvailable ? "" : "food-item-unavailable"}`} data-testid="food-item">
      <div className="food-item-img-container">
        <img src={image} className="food-item-image" alt={name} loading="lazy" />
        <img
          src={type === "Veg" ? assets.VegIcon : assets.NonVegIcon}
          className="veg-nonveg-icon"
          alt={type === "Veg" ? "Vegetarian" : "Non-vegetarian"}
        />
        {!isAvailable ? (
          <span className="food-item-soldout">Sold out</span>
        ) : quantity === 0 ? (
          <button type="button" className="add" onClick={() => addToCart(id)} aria-label={`Add ${name} to cart`}>
            <img src={assets.add_icon_white} alt="" />
          </button>
        ) : (
          <div className="food-item-counter">
            <button type="button" onClick={() => removeFromCart(id)} aria-label={`Remove one ${name}`}>
              <img src={assets.remove_icon_red} alt="" />
            </button>
            <p data-testid="food-item-quantity">{quantity}</p>
            <button type="button" onClick={() => addToCart(id)} aria-label={`Add one more ${name}`}>
              <img src={assets.add_icon_green} alt="" />
            </button>
          </div>
        )}
      </div>
      <div className="food-item-info">
        <div className="food-item-name">
          <h3>{name}</h3>
          <p className="food-item-desc">{description}</p>
        </div>

        <div className="food-item-price-serve">
          <p className="food-item-serve">Serves: {serve}</p>
          <p className="food-item-price">{formatPrice(price)}</p>
        </div>
      </div>
    </div>
  );
};

export default FoodItem;
