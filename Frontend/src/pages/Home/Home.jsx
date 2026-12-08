import React, { useContext, useState } from "react";
import "./Home.css";
import Header from "../../components/Header/Header";
import ExploreMenu from "../../components/ExploreMenu/ExploreMenu";
import FoodDisplay from "../../components/FoodDisplay/FoodDisplay";
import Coupon from "../../components/Coupon/Coupon";
import { FaShoppingCart } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import { StoreContext } from "../../context/StoreContext";

const Home = () => {
  const [category, setCategory] = useState("All");
  const { getTotalItemsCount } = useContext(StoreContext);
  const navigate = useNavigate();
  const itemCount = getTotalItemsCount();

  return (
    <div>
      <Header />
      <ExploreMenu category={category} setCategory={setCategory} />
      <FoodDisplay category={category} />
      <Coupon />

      {itemCount > 0 && (
        <div className="sticky-cart-button">
          <button onClick={() => navigate("/cart")} aria-label="Go to cart">
            <FaShoppingCart fontSize="1.5em" />
          </button>
          <div className="dot">{itemCount}</div>
        </div>
      )}
    </div>
  );
};

export default Home;
