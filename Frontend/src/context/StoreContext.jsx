import { createContext, useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { authApi, cartApi, foodApi, orderApi } from "../api/index.js";
import { errorMessage, isUnauthorized, tokenStore } from "../api/httpClient.js";
import { EMPTY_QUOTE, addOne, countItems, removeOne, toOrderItems } from "../utils/cart.js";

export const StoreContext = createContext(null);

/**
 * Client-side state for the customer site: session, menu, cart and the price
 * quote. All prices shown at checkout come from the server (`quote`), the
 * browser never calculates what the customer pays.
 */
const StoreContextProvider = ({ children }) => {
  const [food_list, setFoodList] = useState([]);
  const [menuLoading, setMenuLoading] = useState(true);
  const [cartItems, setCartItems] = useState({});
  const [token, setToken] = useState(tokenStore.get());
  const [user, setUser] = useState(null);
  const [promoCode, setPromoCode] = useState("");
  const [quote, setQuote] = useState(EMPTY_QUOTE);
  const [search, setSearch] = useState("");

  const logout = useCallback(() => {
    tokenStore.clear();
    setToken("");
    setUser(null);
    setCartItems({});
    setPromoCode("");
  }, []);

  // Menu
  useEffect(() => {
    foodApi
      .list()
      .then(setFoodList)
      .catch(() => toast.error("Could not load the menu. Please refresh."))
      .finally(() => setMenuLoading(false));
  }, []);

  // Session + saved cart
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    Promise.all([authApi.me(), cartApi.get()])
      .then(([profile, cart]) => {
        if (cancelled) return;
        setUser(profile);
        setCartItems(cart || {});
      })
      .catch((error) => {
        if (!cancelled && isUnauthorized(error)) logout();
      });
    return () => {
      cancelled = true;
    };
  }, [token, logout]);

  // Server-side price quote, refreshed whenever the cart or promo changes
  useEffect(() => {
    const items = toOrderItems(cartItems);
    if (items.length === 0) {
      setQuote(EMPTY_QUOTE);
      return;
    }
    let cancelled = false;
    orderApi
      .quote(items, promoCode)
      .then((next) => !cancelled && setQuote(next))
      .catch((error) => {
        if (cancelled) return;
        if (promoCode) {
          toast.error(errorMessage(error, "Promo code is not valid"));
          setPromoCode("");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [cartItems, promoCode]);

  /** Called after login/sign-up: keeps what a guest already put in the cart. */
  const startSession = useCallback(async (session, guestCart = {}) => {
    tokenStore.set(session.token);
    for (const { foodId, quantity } of toOrderItems(guestCart)) {
      for (let unit = 0; unit < quantity; unit += 1) {
        await cartApi.add(foodId).catch(() => {});
      }
    }
    setUser(session.user);
    setToken(session.token);
  }, []);

  const addToCart = useCallback(
    async (itemId) => {
      setCartItems((cart) => addOne(cart, itemId));
      if (token) {
        await cartApi.add(itemId).catch(() => toast.error("Could not update your cart"));
      }
    },
    [token]
  );

  const removeFromCart = useCallback(
    async (itemId) => {
      setCartItems((cart) => removeOne(cart, itemId));
      if (token) {
        await cartApi.remove(itemId).catch(() => toast.error("Could not update your cart"));
      }
    },
    [token]
  );

  const clearCart = useCallback(() => {
    setCartItems({});
    setPromoCode("");
  }, []);

  const value = useMemo(
    () => ({
      food_list,
      menuLoading,
      cartItems,
      addToCart,
      removeFromCart,
      clearCart,
      getTotalItemsCount: () => countItems(cartItems),
      token,
      user,
      startSession,
      logout,
      promoCode,
      setPromoCode,
      quote,
      search,
      setSearch,
    }),
    [food_list, menuLoading, cartItems, addToCart, removeFromCart, clearCart, token, user, startSession, logout, promoCode, quote, search]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

export default StoreContextProvider;
