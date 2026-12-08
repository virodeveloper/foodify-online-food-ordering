import { createContext, useCallback, useEffect, useMemo, useState } from "react";
import { setSessionExpiredHandler, tokenStore } from "../api/httpClient.js";

export const StoreContext = createContext(null);

const StoreContextProvider = ({ children }) => {
  // Read synchronously so a page refresh does not bounce through /login.
  const [token, setToken] = useState(tokenStore.get());

  const login = useCallback((newToken) => {
    tokenStore.set(newToken);
    setToken(newToken);
  }, []);

  const logout = useCallback(() => {
    tokenStore.clear();
    setToken("");
  }, []);

  useEffect(() => {
    setSessionExpiredHandler(logout);
  }, [logout]);

  const value = useMemo(
    () => ({ token, isAuthenticated: Boolean(token), login, logout }),
    [token, login, logout]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

export default StoreContextProvider;
