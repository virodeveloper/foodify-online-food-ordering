import { AuthController } from "./controllers/AuthController.js";
import { CartController } from "./controllers/CartController.js";
import { DashboardController } from "./controllers/DashboardController.js";
import { FoodController } from "./controllers/FoodController.js";
import { OrderController } from "./controllers/OrderController.js";
import { PromoController } from "./controllers/PromoController.js";
import { createAuthenticate } from "./middleware/authenticate.js";
import { AuthService } from "./services/AuthService.js";
import { CartService } from "./services/CartService.js";
import { DashboardService } from "./services/DashboardService.js";
import { FoodService } from "./services/FoodService.js";
import { OrderService } from "./services/OrderService.js";
import { PromoService } from "./services/PromoService.js";
import {
  CashOnDeliveryProcessor,
  PaymentProcessorRegistry,
  SimulatedOnlinePaymentProcessor,
} from "./services/payment/paymentProcessors.js";
import {
  DiscountStrategyRegistry,
  FlatAmountDiscount,
  FreeDeliveryDiscount,
  PercentageDiscount,
} from "./services/pricing/discountStrategies.js";
import { PricingService } from "./services/pricing/PricingService.js";
import { BcryptPasswordHasher } from "./services/security/passwordHasher.js";
import { JwtTokenService } from "./services/security/tokenService.js";

/**
 * Composition root.
 *
 * The one place where concrete classes are chosen and wired together. Every
 * other module receives its collaborators through its constructor and depends
 * only on abstractions (Dependency Inversion). Swapping MongoDB for another
 * store, bcrypt for argon2 or adding a payment gateway is a change to this
 * file alone.
 *
 * @param {object} options
 * @param {object} options.config        result of loadConfig()
 * @param {object} options.repositories  { foods, users, carts, orders, promos }
 * @param {object} [options.overrides]   replace any collaborator (used by tests)
 */
export function buildContainer({ config, repositories, overrides = {} }) {
  const clock = overrides.clock ?? (() => new Date());

  const passwordHasher =
    overrides.passwordHasher ?? new BcryptPasswordHasher(config.bcryptRounds);
  const tokenService =
    overrides.tokenService ??
    new JwtTokenService({ secret: config.jwtSecret, expiresIn: config.jwtExpiresIn });

  // To support a new promotion or gateway, register one more object here.
  const discountStrategies =
    overrides.discountStrategies ??
    new DiscountStrategyRegistry([
      new PercentageDiscount(),
      new FlatAmountDiscount(),
      new FreeDeliveryDiscount(),
    ]);
  const payments =
    overrides.payments ??
    new PaymentProcessorRegistry([
      new CashOnDeliveryProcessor(),
      new SimulatedOnlinePaymentProcessor(),
    ]);

  const { foods, users, carts, orders, promos } = repositories;

  const pricing = new PricingService({
    discountStrategies,
    deliveryFee: config.deliveryFee,
    minOrderAmount: config.minOrderAmount,
  });
  const authService = new AuthService({ users, passwordHasher, tokenIssuer: tokenService });
  const foodService = new FoodService({ foods });
  const cartService = new CartService({ carts, foods });
  const promoService = new PromoService({ promos, discountStrategies, clock });
  const orderService = new OrderService({
    orders,
    foods,
    carts,
    promoService,
    pricing,
    payments,
    clock,
  });
  const dashboardService = new DashboardService({ orders, users, foods, clock });

  const services = {
    authService,
    foodService,
    cartService,
    promoService,
    orderService,
    dashboardService,
    pricing,
  };

  const controllers = {
    auth: new AuthController(services),
    food: new FoodController(services),
    cart: new CartController(services),
    order: new OrderController(services),
    promo: new PromoController(services),
    dashboard: new DashboardController(services),
  };

  return {
    config,
    repositories,
    services,
    controllers,
    authenticate: createAuthenticate(tokenService),
  };
}
