import React from "react";
import "./Footer.css";
import Brand from "../Brand/Brand";

const Footer = () => {
  return (
    <div className="footer" id="footer">
      <div className="footer-content">
        <div className="footer-content-left">
          <Brand light />
          <p className="footer-about">
            Foodify is an online food ordering system: browse the menu, fill
            your cart and get freshly cooked food delivered to your door.
          </p>
          <div className="footer-city">
            <h2>Delivering in:</h2>
            <ul>
              <li>Lahore</li>
              <li>Karachi</li>
              <li>Islamabad</li>
            </ul>
          </div>
        </div>
        <div className="footer-content-center">
          <h2>COMPANY</h2>
          <ul>
            <li><a href="/">Home</a></li>
            <li><a href="/#explore-menu">Menu</a></li>
            <li><a href="/myorders">My orders</a></li>
          </ul>
        </div>
        <div className="footer-content-right">
          <h2>Get in touch</h2>
          <ul>
            <li>+92 300 0000000</li>
            <li>support@foodify.example</li>
            <li>Open daily, 11 am to 1 am</li>
          </ul>
        </div>
      </div>
      <p className="footer-copyright">
        Foodify is a university software-architecture project built on the
        open-source Nivala project (MIT licence). Food photos are provided by
        Unsplash photographers and are used for demonstration only. Online
        payment is simulated: no real payment is taken.
      </p>
    </div>
  );
};

export default Footer;
