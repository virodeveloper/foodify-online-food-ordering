import React, { useContext, useState } from "react";
import "./LoginPopup.css";
import { RxCross1 } from "react-icons/rx";
import toast from "react-hot-toast";
import { StoreContext } from "../../context/StoreContext";
import { authApi } from "../../api/index.js";
import { errorMessage } from "../../api/httpClient.js";

const LoginPopup = ({ setShowLogin }) => {
  const { startSession, cartItems } = useContext(StoreContext);
  const [currState, setCurrState] = useState("Login");
  const [submitting, setSubmitting] = useState(false);
  const [data, setData] = useState({ name: "", email: "", password: "" });

  const isSignUp = currState === "Sign Up";

  const onSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      const session = isSignUp
        ? await authApi.register(data)
        : await authApi.login({ email: data.email, password: data.password });
      await startSession(session, cartItems);
      toast.success(isSignUp ? "Registration Successful" : "Login Successful");
      setShowLogin(false);
    } catch (error) {
      toast.error(errorMessage(error, "Could not sign you in. Please try again."));
    } finally {
      setSubmitting(false);
    }
  };

  const onChange = (event) => {
    const { name, value } = event.target;
    setData((current) => ({ ...current, [name]: value }));
  };

  return (
    <div className="login-popup" role="dialog" aria-modal="true" aria-label={currState}>
      <form onSubmit={onSubmit} className="login-popup-container">
        <div className="login-popup-title">
          <h2>{currState}</h2>
          <button type="button" className="cross" aria-label="Close" onClick={() => setShowLogin(false)}>
            <RxCross1 fontSize="1.5em" />
          </button>
        </div>
        <div className="login-popup-inputs">
          {isSignUp && (
            <input
              name="name"
              onChange={onChange}
              value={data.name}
              type="text"
              placeholder="Your Name"
              autoComplete="name"
              required
            />
          )}
          <input
            name="email"
            onChange={onChange}
            value={data.email}
            type="email"
            placeholder="Email"
            autoComplete="email"
            required
          />
          <input
            name="password"
            onChange={onChange}
            value={data.password}
            type="password"
            placeholder={isSignUp ? "Password (at least 8 characters)" : "Password"}
            autoComplete={isSignUp ? "new-password" : "current-password"}
            minLength={isSignUp ? 8 : undefined}
            required
          />
        </div>
        {isSignUp && (
          <label className="login-popup-condition">
            <input type="checkbox" className="checkbox" required />
            <p>I agree to the terms and conditions</p>
          </label>
        )}
        <button type="submit" disabled={submitting}>
          {submitting ? "Please wait..." : isSignUp ? "Create Account" : "Login"}
        </button>

        {isSignUp ? (
          <p>
            Already have an account?{" "}
            <span role="button" tabIndex={0} onClick={() => setCurrState("Login")}>Login Here</span>
          </p>
        ) : (
          <p>
            Create a new account?{" "}
            <span role="button" tabIndex={0} onClick={() => setCurrState("Sign Up")}>Click here</span>
          </p>
        )}
      </form>
    </div>
  );
};

export default LoginPopup;
