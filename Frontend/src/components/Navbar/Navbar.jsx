import React, { useContext, useState } from "react";
import "./Navbar.css";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { FaSearch, FaShoppingCart } from "react-icons/fa";
import { CgProfile } from "react-icons/cg";
import { IoLogOut } from "react-icons/io5";
import { StoreContext } from "../../context/StoreContext";
import Brand from "../Brand/Brand";

const Navbar = ({ setShowLogin }) => {
  const [menu, setMenu] = useState("home");
  const [searchOpen, setSearchOpen] = useState(false);
  const { getTotalItemsCount, token, user, logout, search, setSearch } = useContext(StoreContext);
  const navigate = useNavigate();
  const location = useLocation();
  const itemCount = getTotalItemsCount();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const openSearch = () => {
    setSearchOpen((open) => !open);
    if (location.pathname !== "/") navigate("/");
  };

  const onSearch = (event) => {
    setSearch(event.target.value);
    document.getElementById("food-display")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="navbar">
      <Link to="/" onClick={() => setMenu("home")}>
        <Brand />
      </Link>

      <ul className="navbar-menu">
        <Link to="/" onClick={() => setMenu("home")} className={menu === "home" ? "active" : ""}>
          Home
        </Link>
        <a href="/#explore-menu" onClick={() => setMenu("menu")} className={menu === "menu" ? "active" : ""}>
          Menu
        </a>
        <a href="#footer" onClick={() => setMenu("contact-us")} className={menu === "contact-us" ? "active" : ""}>
          Contact Us
        </a>
      </ul>

      <div className="navbar-right">
        <div className="navbar-icons">
          {searchOpen && (
            <input
              className="navbar-search"
              type="search"
              placeholder="Search dishes..."
              aria-label="Search dishes"
              value={search}
              onChange={onSearch}
              autoFocus
            />
          )}
          <button type="button" className="icon-button" aria-label="Search" onClick={openSearch}>
            <FaSearch className="search-icon" fontSize="1.4em" />
          </button>
          <div className="navbar-cart-icon">
            <Link to="/cart" aria-label={`Cart, ${itemCount} items`}>
              <FaShoppingCart fontSize="1.5em" />
            </Link>
            {itemCount > 0 && (
              <div className="dot" data-testid="cart-count">
                {itemCount}
              </div>
            )}
          </div>
        </div>

        {!token ? (
          <button className="navbar-signin" onClick={() => setShowLogin(true)}>
            Sign In
          </button>
        ) : (
          <div className="navbar-profile" tabIndex={0} aria-label="Account menu">
            <CgProfile fontSize="2em" />
            <ul className="nav-profile-dropdown">
              {user && <li className="nav-profile-name">Hi, {user.name.split(" ")[0]}</li>}
              <li onClick={() => navigate("/myorders")}>
                <FaShoppingCart fontSize="1.2em" />
                <p>Orders</p>
              </li>
              <hr />
              <li onClick={handleLogout}>
                <IoLogOut fontSize="1.4em" />
                <p>Logout</p>
              </li>
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};

export default Navbar;
