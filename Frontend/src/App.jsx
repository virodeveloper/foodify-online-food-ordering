import React, { useState } from "react";
import { Route, Routes } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import Navbar from "@/components/Navbar/Navbar.jsx";
import Footer from "@/components/Footer/Footer.jsx";
import LoginPopup from "@/components/LoginPopup/LoginPopup.jsx";
import Home from "@/pages/Home/Home.jsx";
import Cart from "@/pages/Cart/Cart.jsx";
import PlaceOrder from "@/pages/PlaceOrder/PlaceOrder.jsx";
import MyOrders from "@/pages/MyOrders/MyOrders.jsx";

const App = () => {
  const [showLogin, setShowLogin] = useState(false);

  return (
    <>
      <Toaster position="top-right" reverseOrder={false} />
      {showLogin && <LoginPopup setShowLogin={setShowLogin} />}
      <div className="app">
        <Navbar setShowLogin={setShowLogin} />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/placeorder" element={<PlaceOrder setShowLogin={setShowLogin} />} />
          <Route path="/myorders" element={<MyOrders setShowLogin={setShowLogin} />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </div>
      <Footer />
    </>
  );
};

export default App;
