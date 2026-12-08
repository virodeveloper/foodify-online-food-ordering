import express from "express";
import { asyncHandler } from "../core/asyncHandler.js";
import { authorize } from "../middleware/authenticate.js";
import { validate } from "../middleware/validate.js";
import {
  cartItemSchema,
  foodQuerySchema,
  foodSchema,
  foodUpdateSchema,
  loginSchema,
  orderStatusSchema,
  placeOrderSchema,
  promoCodeSchema,
  promoSchema,
  promoUpdateSchema,
  quoteSchema,
  registerSchema,
  removeFoodSchema,
} from "../validators/schemas.js";

/**
 * Routing layer: maps URLs to controller methods and declares, per route,
 * which guards run first (rate limit -> authenticate -> authorize -> validate).
 * The original project left every admin endpoint (add/remove food, list
 * orders, change status, promo CRUD) open to anyone; they now require an
 * admin token.
 */
export function createApiRouter({ controllers, authenticate, authLimiter }) {
  const { auth, food, cart, order, promo, dashboard } = controllers;
  const adminOnly = [authenticate, authorize("admin")];
  const limit = authLimiter ? [authLimiter] : [];

  const authRouter = express.Router()
    .post("/register", ...limit, validate(registerSchema), asyncHandler(auth.register))
    .post("/login", ...limit, validate(loginSchema), asyncHandler(auth.login))
    .post("/loginadmin", ...limit, validate(loginSchema), asyncHandler(auth.loginAdmin))
    .get("/me", authenticate, asyncHandler(auth.me));

  const foodRouter = express.Router()
    .get("/list", validate(foodQuerySchema, "query"), asyncHandler(food.list))
    .post("/add", ...adminOnly, validate(foodSchema), asyncHandler(food.add))
    .put("/:id", ...adminOnly, validate(foodUpdateSchema), asyncHandler(food.update))
    .post("/remove", ...adminOnly, validate(removeFoodSchema), asyncHandler(food.remove));

  const cartRouter = express.Router()
    .use(authenticate)
    .post("/add", validate(cartItemSchema), asyncHandler(cart.add))
    .post("/remove", validate(cartItemSchema), asyncHandler(cart.remove))
    .post("/get", asyncHandler(cart.get));

  const orderRouter = express.Router()
    .get("/payment-methods", asyncHandler(order.paymentMethods))
    .post("/quote", validate(quoteSchema), asyncHandler(order.quote))
    .post("/place", authenticate, validate(placeOrderSchema), asyncHandler(order.place))
    .post("/user", authenticate, asyncHandler(order.listMine))
    .get("/list", ...adminOnly, asyncHandler(order.listAll))
    .post("/status", ...adminOnly, validate(orderStatusSchema), asyncHandler(order.updateStatus));

  const promoRouter = express.Router()
    .post("/check", validate(promoCodeSchema), asyncHandler(promo.check))
    .get("/types", ...adminOnly, asyncHandler(promo.discountTypes))
    .get("/all", ...adminOnly, asyncHandler(promo.listAll))
    .post("/add", ...adminOnly, validate(promoSchema), asyncHandler(promo.add))
    .put("/update", ...adminOnly, validate(promoUpdateSchema), asyncHandler(promo.update))
    .post("/delete", ...adminOnly, validate(promoCodeSchema), asyncHandler(promo.remove));

  const adminRouter = express.Router()
    .use(...adminOnly)
    .get("/stats", asyncHandler(dashboard.stats));

  return express.Router()
    .use("/auth", authRouter)
    .use("/food", foodRouter)
    .use("/cart", cartRouter)
    .use("/order", orderRouter)
    .use("/promo", promoRouter)
    .use("/admin", adminRouter);
}
