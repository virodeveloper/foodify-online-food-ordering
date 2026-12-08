import { expect } from "@playwright/test";

export const admin = {
  email: process.env.ADMIN_EMAIL || "admin@foodify.test",
  password: process.env.ADMIN_PASSWORD || "Admin@12345",
};

/** A brand-new customer for every run, so tests never depend on old data. */
export const newCustomer = () => {
  const stamp = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
  return {
    name: "Test Customer",
    email: `customer.${stamp}@foodify.test`,
    password: "Customer@123",
  };
};

export async function signUp(page, customer) {
  await page.getByRole("button", { name: "Sign In" }).click();
  await page.getByText("Click here").click();
  await page.getByPlaceholder("Your Name").fill(customer.name);
  await page.getByPlaceholder("Email").fill(customer.email);
  await page.getByPlaceholder(/Password/).fill(customer.password);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Create Account" }).click();
  await expect(page.getByText("Registration Successful")).toBeVisible();
}

export async function signIn(page, customer) {
  await page.getByRole("button", { name: "Sign In" }).click();
  await page.getByPlaceholder("Email").fill(customer.email);
  await page.getByPlaceholder("Password").fill(customer.password);
  await page.getByRole("button", { name: "Login", exact: true }).click();
  await expect(page.getByText("Login Successful")).toBeVisible();
}

export async function addToCart(page, dishName) {
  await page.getByRole("button", { name: `Add ${dishName} to cart` }).click();
}

export async function fillDeliveryForm(page) {
  await page.getByLabel("Street address").fill("House 12, Street 4, Gulberg");
  await page.getByLabel("City").fill("Lahore");
  await page.getByLabel("Province").fill("Punjab");
  await page.getByLabel("Postal code").fill("54000");
  await page.getByLabel("Phone number").fill("0300 1234567");
}

export async function adminLogin(page) {
  await page.goto("/admin/");
  await page.getByLabel("Email").fill(admin.email);
  await page.getByLabel("Password").fill(admin.password);
  await page.getByRole("button", { name: "Login" }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
}

/** Saves a named screenshot into docs/screenshots for the project report. */
export async function snap(page, name) {
  await page.screenshot({ path: `../docs/screenshots/${name}.png`, fullPage: false });
}
