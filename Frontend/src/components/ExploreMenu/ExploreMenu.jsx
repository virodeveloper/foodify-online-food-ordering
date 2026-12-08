import React from "react";
import "./ExploreMenu.css";
import { menu_list } from "../../assets/assets";

const ExploreMenu = ({ category, setCategory }) => {
  const toggle = (name) => setCategory((current) => (current === name ? "All" : name));

  return (
    <div className="explore-menu" id="explore-menu">
      <h1>Explore our menu</h1>
      <p className="explore-menu-text">
        Pick a category to filter the menu, or scroll down to see everything.
        Every dish is cooked to order and priced per serving, so you always
        know what you are paying before you check out.
      </p>
      <div className="explore-menu-list">
        {menu_list.map((item) => (
          <button
            type="button"
            onClick={() => toggle(item.menu_name)}
            className="explore-menu-list-item"
            aria-pressed={category === item.menu_name}
            key={item.menu_name}
          >
            <img
              className={category === item.menu_name ? "active" : ""}
              src={item.menu_image}
              alt=""
            />
            <p>{item.menu_name}</p>
          </button>
        ))}
      </div>
      <hr />
    </div>
  );
};

export default ExploreMenu;
