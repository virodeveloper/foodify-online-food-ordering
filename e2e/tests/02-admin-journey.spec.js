import { expect, test } from "@playwright/test";
import { addToCart, adminLogin, fillDeliveryForm, newCustomer, signUp, snap } from "./helpers.js";

test.describe("Admin journey", () => {
  test("ST-10 the admin panel is closed to visitors and to wrong passwords", async ({ page }) => {
    await page.goto("/admin/order");
    await expect(page.getByRole("heading", { name: "Foodify Admin Login" })).toBeVisible();

    await page.getByLabel("Email").fill("admin@foodify.test");
    await page.getByLabel("Password").fill("definitely-wrong");
    await page.getByRole("button", { name: "Login" }).click();
    await expect(page.getByText("Invalid email or password")).toBeVisible();
    await snap(page, "10-admin-login");
  });

  test("ST-11 a customer account cannot log in to the admin panel", async ({ page }) => {
    const customer = newCustomer();
    await page.goto("/");
    await signUp(page, customer);

    await page.goto("/admin/");
    await page.getByLabel("Email").fill(customer.email);
    await page.getByLabel("Password").fill(customer.password);
    await page.getByRole("button", { name: "Login" }).click();
    await expect(page.getByText("This account is not an administrator")).toBeVisible();
  });

  test("ST-12 dashboard shows live statistics", async ({ page }) => {
    await adminLogin(page);
    await expect(page.getByTestId("stat-menu")).not.toHaveText("0");
    await expect(page.getByText("Revenue, last 7 days")).toBeVisible();
    await expect(page.getByText("Orders by status")).toBeVisible();
    await snap(page, "11-admin-dashboard");
  });

  test("ST-13 admin adds a dish, customers see it, admin removes it", async ({ page }) => {
    const dish = `Test Special ${Date.now()}`;
    await adminLogin(page);

    await page.getByRole("link", { name: "Add Items" }).first().click();
    await page.getByLabel("Product Name").fill(dish);
    await page.getByLabel("Product Description").fill("Created by the automated system test.");
    await page.getByLabel("Image URL").fill("https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&h=400&q=70");
    await page.getByLabel("Category").selectOption("Burgers");
    await page.getByLabel("Price (Rs)").fill("777");
    await page.getByLabel("Type").selectOption("Non-Veg");
    await page.getByLabel("Serves").fill("1 person");
    await snap(page, "12-admin-add-item");
    await page.getByRole("button", { name: "Add Product" }).click();
    await expect(page.getByText("Food Item Added Successfully")).toBeVisible();

    await page.goto("/");
    await expect(page.getByRole("heading", { name: dish })).toBeVisible();

    await page.goto("/admin/list");
    const row = page.getByTestId("food-row").filter({ hasText: dish });
    await expect(row).toContainText("Rs 777");
    await snap(page, "13-admin-menu-list");
    page.once("dialog", (dialog) => dialog.accept());
    await row.getByRole("button", { name: `Remove ${dish}` }).click();
    await expect(page.getByText("Food Removed Successfully")).toBeVisible();
    await expect(page.getByTestId("food-row").filter({ hasText: dish })).toHaveCount(0);

    await page.goto("/");
    await expect(page.getByTestId("food-item").first()).toBeVisible();
    await expect(page.getByRole("heading", { name: dish })).toHaveCount(0);
  });

  test("ST-14 admin creates a promo code and a customer uses it", async ({ page }) => {
    const code = `E2E${Date.now().toString().slice(-8)}`;
    await adminLogin(page);
    await page.getByRole("link", { name: "Promo Codes" }).first().click();
    await page.getByRole("button", { name: "Add Promo Code" }).click();
    await page.getByLabel("Promo Code").fill(code);
    await page.getByLabel("Discount Type").selectOption("percentage");
    await page.getByLabel("Discount (%)").fill("50");
    await page.getByLabel("Expiry Date").fill("2099-12-31");
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await expect(page.getByText("Promo code added successfully")).toBeVisible();
    await expect(page.getByTestId("promo-row").filter({ hasText: code })).toContainText("50% off");
    await snap(page, "14-admin-promo-codes");

    await page.goto("/");
    await addToCart(page, "Margherita Pizza"); // Rs 1,100
    await page.getByRole("link", { name: /Cart/ }).click();
    await page.getByLabel("Promo code").fill(code);
    await page.getByRole("button", { name: "Apply" }).click();
    await expect(page.getByTestId("summary-discount")).toHaveText("- Rs 550");
    await expect(page.getByTestId("summary-total")).toHaveText("Rs 700");

    // clean up
    await page.goto("/admin/promo");
    await page.getByTestId("promo-row").filter({ hasText: code }).getByRole("button", { name: "Update Promo Code" }).click();
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: "Delete" }).click();
    await expect(page.getByText("Promo code deleted successfully")).toBeVisible();
  });

  test("ST-15 an order placed by a customer is tracked end to end", async ({ browser }) => {
    // Two separate browser sessions: the customer and the admin.
    const customerContext = await browser.newContext();
    const adminContext = await browser.newContext();
    const customerPage = await customerContext.newPage();
    const adminPage = await adminContext.newPage();
    const customer = newCustomer();

    await customerPage.goto("/");
    await signUp(customerPage, customer);
    await addToCart(customerPage, "Double Smash Burger");
    await customerPage.getByRole("link", { name: /Cart/ }).click();
    await customerPage.getByRole("button", { name: "Proceed to Checkout" }).click();
    await fillDeliveryForm(customerPage);
    await customerPage.getByRole("button", { name: "Place Order" }).click();
    const card = customerPage.getByTestId("order-card").first();
    await expect(card.getByTestId("order-status")).toHaveText("Order Processing");
    const orderId = (await card.locator(".my-orders-id").textContent()).trim();

    await adminLogin(adminPage);
    await adminPage.getByRole("link", { name: "Orders" }).first().click();
    const row = adminPage.getByTestId("order-row").filter({ hasText: orderId });
    await expect(row).toContainText("Double Smash Burger x 1");
    await expect(row).toContainText("Rs 1,040"); // 890 + 150
    await expect(row).toContainText("Test Customer");

    const status = row.getByRole("combobox");
    // The state machine only offers legal next steps.
    await expect(status.locator("option")).toHaveText(["Order Processing", "Out for delivery", "Cancelled"]);
    await status.selectOption("Out for delivery");
    await expect(adminPage.getByText("Status updated")).toBeVisible();
    await snap(adminPage, "15-admin-orders");

    await customerPage.getByRole("button", { name: "Check Order Status" }).first().click();
    await expect(card.getByTestId("order-status")).toHaveText("Out for delivery");

    await row.getByRole("combobox").selectOption("Delivered");
    await expect(row.getByRole("combobox")).toBeDisabled();
    await customerPage.getByRole("button", { name: "Check Order Status" }).first().click();
    await expect(card.getByTestId("order-status")).toHaveText("Delivered");
    await snap(customerPage, "16-order-delivered");

    await adminPage.getByRole("link", { name: "Dashboard" }).first().click();
    await expect(adminPage.getByTestId("stat-orders")).not.toHaveText("0");
    await expect(adminPage.getByText(orderId)).toBeVisible();

    await customerContext.close();
    await adminContext.close();
  });

  test("ST-16 the API refuses admin actions without an admin token", async ({ request }) => {
    const health = await request.get("/api/health");
    expect(health.ok()).toBeTruthy();
    expect(await health.json()).toMatchObject({ status: "ok", database: "up" });

    expect((await request.get("/api/order/list")).status()).toBe(401);
    expect((await request.get("/api/admin/stats")).status()).toBe(401);
    expect((await request.post("/api/food/remove", { data: { id: "x" } })).status()).toBe(401);
    expect(
      (await request.post("/api/order/status", { data: { orderId: "x", status: "Delivered" } })).status()
    ).toBe(401);
  });
});
