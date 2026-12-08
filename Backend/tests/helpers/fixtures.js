import { loadConfig } from "../../src/config/env.js";
import { buildContainer } from "../../src/container.js";
import { createInMemoryRepositories } from "../../src/repositories/memory/inMemoryRepositories.js";

export const testConfig = (overrides = {}) =>
  loadConfig({
    NODE_ENV: "test",
    JWT_SECRET: "test-secret",
    BCRYPT_ROUNDS: "4",
    DELIVERY_FEE: "150",
    MIN_ORDER_AMOUNT: "300",
    ...overrides,
  });

/** A fully wired application running on in-memory repositories. */
export const buildTestContainer = ({ env, repositories, overrides } = {}) =>
  buildContainer({
    config: testConfig(env),
    repositories: repositories ?? createInMemoryRepositories(),
    overrides,
  });

export const aFood = (overrides = {}) => ({
  name: "Zinger Burger",
  description: "Crispy chicken burger",
  price: 550,
  image: "https://example.com/zinger.jpg",
  category: "Burgers",
  serve: "1 person",
  type: "Non-Veg",
  ...overrides,
});

export const anAddress = (overrides = {}) => ({
  firstName: "Ali",
  lastName: "Khan",
  email: "ali@example.com",
  address: "House 12, Street 4",
  city: "Lahore",
  state: "Punjab",
  zipCode: "54000",
  country: "Pakistan",
  phoneNumber: "+92 300 1234567",
  ...overrides,
});

export const aPromo = (overrides = {}) => ({
  promoCode: "SAVE10",
  discount: 10,
  discountType: "percentage",
  isActive: true,
  expiryDate: new Date("2099-01-01"),
  ...overrides,
});
