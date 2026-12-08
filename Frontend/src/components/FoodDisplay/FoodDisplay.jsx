import React, { useContext } from "react";
import "./FoodDisplay.css";
import { StoreContext } from "../../context/StoreContext";
import FoodItem from "../FoodItem/FoodItem";
import { filterFoods } from "../../utils/cart";

const FoodDisplay = ({ category }) => {
  const { food_list, menuLoading, search } = useContext(StoreContext);
  const foods = filterFoods(food_list, { category, search });

  const heading = search.trim()
    ? `Results for "${search.trim()}"`
    : category === "All"
    ? "Top dishes near you"
    : category;

  return (
    <div className="food-display" id="food-display">
      <h2>{heading}</h2>
      {menuLoading ? (
        <p className="food-display-empty">Loading the menu...</p>
      ) : foods.length === 0 ? (
        <p className="food-display-empty">No dishes found. Try another category or search.</p>
      ) : (
        <div className="food-display-list">
          {foods.map((item) => (
            <FoodItem
              key={item._id}
              id={item._id}
              name={item.name}
              description={item.description}
              price={item.price}
              image={item.image}
              serve={item.serve}
              type={item.type}
              isAvailable={item.isAvailable !== false}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default FoodDisplay;
