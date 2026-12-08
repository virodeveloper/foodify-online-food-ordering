import React from "react";
import "./Header.css";

const Header = () => {
  return (
    <div className="header">
      <div className="header-contents">
        <h2>Hungry? Your favourite food, delivered fast.</h2>
        <p>
          Burgers, pizza, biryani, BBQ and more from our kitchen to your door.
          Fresh ingredients, fair prices and cash on delivery.
        </p>
        <a href="#explore-menu" className="header-button">
          View Menu
        </a>
      </div>
    </div>
  );
};

export default Header;
