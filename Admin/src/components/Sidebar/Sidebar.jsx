import React, { useContext, useState } from "react";
import "./Sidebar.css";
import { IoIosAddCircle } from "react-icons/io";
import { IoFastFood } from "react-icons/io5";
import { MdDashboard } from "react-icons/md";
import { FaListAlt, FaShoppingCart, FaRegMoneyBillAlt } from "react-icons/fa";
import { NavLink, useNavigate } from "react-router-dom";
import { StoreContext } from "../../context/StoreContext";

const LINKS = [
  { to: "/", label: "Dashboard", Icon: MdDashboard, end: true },
  { to: "/add", label: "Add Items", Icon: IoIosAddCircle },
  { to: "/list", label: "List Items", Icon: FaListAlt },
  { to: "/order", label: "Orders", Icon: FaShoppingCart },
  { to: "/promo", label: "Promo Codes", Icon: FaRegMoneyBillAlt },
];

const Logo = ({ className }) => (
  <span className={`admin-brand ${className}`}>
    <IoFastFood aria-hidden="true" /> Foodify <small>Admin</small>
  </span>
);

const Sidebar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { logout } = useContext(StoreContext);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const links = (className) =>
    LINKS.map(({ to, label, Icon, end }) => (
      <NavLink to={to} end={end} className={className} key={to} onClick={() => setIsOpen(false)}>
        <Icon className="icon" />
        <p>{label}</p>
      </NavLink>
    ));

  return (
    <>
      <div className="sidebar">
        <Logo className="logo" />
        <div className="sidebar-options">{links("sidebar-option")}</div>
        <button className="logout-button" onClick={handleLogout}>
          Logout
        </button>
      </div>
      <div className="navbar">
        <Logo className="navbar-logo" />
        <button className="toggle-button" aria-label="Menu" onClick={() => setIsOpen(!isOpen)}>
          ☰
        </button>
        <div className={`navbar-options ${isOpen ? "show" : ""}`}>
          {links("navbar-option")}
          <button className="logout-button" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </div>
    </>
  );
};

export default Sidebar;
