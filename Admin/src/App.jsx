import React, { useContext } from "react";
import { Route, Routes, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import Sidebar from "./components/Sidebar/Sidebar";
import ProtectedRoute from "./components/ProtectedRoute";
import Dashboard from "./pages/Dashboard/Dashboard";
import Add from "./pages/Add/Add";
import List from "./pages/List/List";
import Orders from "./pages/Orders/Orders";
import PromoCode from "./pages/PromoCode/PromoCode";
import Login from "./pages/Login/Login";
import { StoreContext } from "./context/StoreContext";

const guarded = (page) => <ProtectedRoute>{page}</ProtectedRoute>;

const App = () => {
  const { isAuthenticated } = useContext(StoreContext);

  return (
    <div>
      <Toaster position="top-right" reverseOrder={false} />
      <div className="app-content">
        {isAuthenticated && <Sidebar />}
        <div className="app-side-section">
          <Routes>
            <Route path="/login" element={isAuthenticated ? <Navigate to="/" /> : <Login />} />
            <Route path="/" element={guarded(<Dashboard />)} />
            <Route path="/add" element={guarded(<Add />)} />
            <Route path="/list" element={guarded(<List />)} />
            <Route path="/order" element={guarded(<Orders />)} />
            <Route path="/promo" element={guarded(<PromoCode />)} />
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </div>
      </div>
    </div>
  );
};

export default App;
