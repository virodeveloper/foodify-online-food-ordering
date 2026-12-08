import { expect, test } from "@playwright/test";
import { addToCart, fillDeliveryForm, newCustomer, signIn, signUp, snap } from "./helpers.js";

test.describe("Customer journey", () => {
  test("ST-01 home page shows the brand, the categories and the menu", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/Foodify/);
    await expect(page.getByRole("heading", { name: /favourite food/i })).toBeVisible();
    await expect(page.getByRole("button", { name: "Pizza", exact: true })).toBeVisible();
    await expect(page.getByTestId("food-item").first()).toBeVisible(); // menu has loaded
    expect(await page.getByTestId("food-item").count()).toBeGreaterThanOrEqual(20);
    await snap(page, "01-home");
  });

  test("ST-02 menu can be filtered by category and searched", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Pizza", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Pizza", exact: true })).toBeVisible();
    await expect(page.getByTestId("food-item")).toHaveCount(3);
    await expect(page.getByRole("heading", { name: "Margherita Pizza" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Zinger Burger" })).toHaveCount(0);
    await snap(page, "02-menu-category-filter");

    await page.getByRole("button", { name: "Pizza", exact: true }).click(); // back to all
    await page.getByRole("button", { name: "Search" }).click();
    await page.getByLabel("Search dishes").fill("biryani");
    await expect(page.getByTestId("food-item")).toHaveCount(2);
    await snap(page, "03-menu-search");
  });

  test("ST-03 sign-up works once and rejects a duplicate email", async ({ page }) => {
    const customer = newCustomer();
    await page.goto("/");
    await signUp(page, customer);
    await page.locator(".navbar-profile").hover();
    await page.getByText("Logout").click();

    await page.getByRole("button", { name: "Sign In" }).click();
    await page.getByText("Click here").click();
    await snap(page, "04-signup-form");
    await page.getByPlaceholder("Your Name").fill("Copy Cat");
    await page.getByPlaceholder("Email").fill(customer.email);
    await page.getByPlaceholder(/Password/).fill(customer.password);
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Create Account" }).click();
    await expect(page.getByText("An account with this email already exists")).toBeVisible();
  });

  test("ST-04 login fails with a wrong password and succeeds with the right one", async ({ page }) => {
    const customer = newCustomer();
    await page.goto("/");
    await signUp(page, customer);
    await page.locator(".navbar-profile").hover();
    await page.getByText("Logout").click();

    await page.getByRole("button", { name: "Sign In" }).click();
    await page.getByPlaceholder("Email").fill(customer.email);
    await page.getByPlaceholder("Password").fill("WrongPassword1");
    await page.getByRole("button", { name: "Login", exact: true }).click();
    await expect(page.getByText("Invalid email or password")).toBeVisible();
    await snap(page, "05-login-invalid");

    await page.getByPlaceholder("Password").fill(customer.password);
    await page.getByRole("button", { name: "Login", exact: true }).click();
    await expect(page.getByText("Login Successful")).toBeVisible();
    await expect(page.locator(".navbar-profile")).toBeVisible();
  });

  test("ST-05 cart: add, change quantity, promo code and server-calculated totals", async ({ page }) => {
    await page.goto("/");
    await addToCart(page, "Zinger Burger");
    await addToCart(page, "French Fries");
    await page.getByRole("button", { name: "Add one more Zinger Burger" }).click();
    await expect(page.getByTestId("cart-count")).toHaveText("3");

    await page.getByRole("link", { name: /Cart/ }).click();
    await expect(page.getByTestId("cart-row")).toHaveCount(2);
    // 2 x 550 + 250 = 1350, delivery 150
    await expect(page.getByTestId("summary-subtotal")).toHaveText("Rs 1,350");
    await expect(page.getByTestId("summary-delivery")).toHaveText("Rs 150");
    await expect(page.getByTestId("summary-total")).toHaveText("Rs 1,500");

    await page.getByLabel("Promo code").fill("NOTREAL");
    await page.getByRole("button", { name: "Apply" }).click();
    await expect(page.getByText("Promo code not found")).toBeVisible();

    await page.getByLabel("Promo code").fill("welcome10");
    await page.getByRole("button", { name: "Apply" }).click();
    await expect(page.getByTestId("promo-applied")).toContainText("WELCOME10");
    await expect(page.getByTestId("summary-discount")).toHaveText("- Rs 135");
    await expect(page.getByTestId("summary-total")).toHaveText("Rs 1,365");
    await snap(page, "06-cart-with-promo");

    await page.getByRole("button", { name: "Remove one French Fries" }).click();
    await expect(page.getByTestId("cart-row")).toHaveCount(1);
    await expect(page.getByTestId("summary-total")).toHaveText("Rs 1,140");
  });

  test("ST-06 checkout requires a login and a minimum order", async ({ page }) => {
    await page.goto("/");
    await addToCart(page, "Iced Lemon Tea"); // Rs 220, below the Rs 300 minimum
    await page.getByRole("link", { name: /Cart/ }).click();
    await expect(page.getByText("Minimum order is Rs 300.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Proceed to Checkout" })).toBeDisabled();

    await page.getByRole("button", { name: "Add one more Iced Lemon Tea" }).click();
    await expect(page.getByRole("button", { name: "Proceed to Checkout" })).toBeEnabled();
    await page.getByRole("button", { name: "Proceed to Checkout" }).click();
    await expect(page.getByText("Please Login to Place Order")).toBeVisible();
    await expect(page.getByRole("dialog", { name: "Login" })).toBeVisible();
  });

  test("ST-07 full order with cash on delivery, cart kept across login", async ({ page }) => {
    const customer = newCustomer();
    await page.goto("/");
    await addToCart(page, "Chicken Biryani");
    await addToCart(page, "Mint Margarita");
    await signUp(page, customer); // guest cart must survive sign-up
    await expect(page.getByTestId("cart-count")).toHaveText("2");

    await page.getByRole("link", { name: /Cart/ }).click();
    await page.getByRole("button", { name: "Proceed to Checkout" }).click();
    await expect(page.getByText("Delivery Information")).toBeVisible();
    await expect(page.getByLabel("Email address")).toHaveValue(customer.email);

    await fillDeliveryForm(page);
    await expect(page.getByTestId("summary-total")).toHaveText("Rs 850"); // 450 + 250 + 150
    await expect(page.getByLabel("Cash on delivery")).toBeChecked();
    await snap(page, "07-checkout");
    await page.getByRole("button", { name: "Place Order" }).click();

    await expect(page.getByText("Order Placed Successfully")).toBeVisible();
    await expect(page.getByRole("heading", { name: "My Orders" })).toBeVisible();
    const order = page.getByTestId("order-card").first();
    await expect(order).toContainText("Chicken Biryani x 1");
    await expect(order).toContainText("Rs 850");
    await expect(order).toContainText("Cash on delivery");
    await expect(order.getByTestId("order-status")).toHaveText("Order Processing");
    await expect(page.getByTestId("cart-count")).toHaveCount(0);
    await snap(page, "08-my-orders");
  });

  test("ST-08 full order with the demo online payment and a promo code", async ({ page }) => {
    const customer = newCustomer();
    await page.goto("/");
    await signUp(page, customer);
    await addToCart(page, "Pepperoni Pizza");
    await page.getByRole("link", { name: /Cart/ }).click();
    await page.getByLabel("Promo code").fill("FLAT200");
    await page.getByRole("button", { name: "Apply" }).click();
    await expect(page.getByTestId("summary-total")).toHaveText("Rs 1,300"); // 1350 + 150 - 200

    await page.getByRole("button", { name: "Proceed to Checkout" }).click();
    await fillDeliveryForm(page);
    await page.getByLabel("Pay online (demo gateway)").check();
    await page.getByRole("button", { name: "Proceed to Payment" }).click();

    const gateway = page.getByRole("dialog", { name: "Demo payment" });
    await expect(gateway).toBeVisible();
    await expect(gateway.getByLabel("Amount")).toHaveValue("Rs 1,300");
    await snap(page, "09-demo-payment");
    await gateway.getByRole("button", { name: "Pay Now" }).click();

    await expect(page.getByText("Order Placed Successfully")).toBeVisible();
    const order = page.getByTestId("order-card").first();
    await expect(order).toContainText("Rs 1,300");
    await expect(order).toContainText("Paid online");
  });

  test("ST-09 the cart is saved to the account and restored after a new login", async ({ page, context }) => {
    const customer = newCustomer();
    await page.goto("/");
    await signUp(page, customer);
    // Wait for the server to confirm the cart was saved before leaving the page.
    await Promise.all([
      page.waitForResponse((response) => response.url().includes("/api/cart/add") && response.ok()),
      addToCart(page, "Glazed Donuts"),
    ]);
    await expect(page.getByTestId("cart-count")).toHaveText("1");

    await context.clearCookies();
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await expect(page.getByTestId("cart-count")).toHaveCount(0);

    await signIn(page, customer);
    await expect(page.getByTestId("cart-count")).toHaveText("1");
  });
});
