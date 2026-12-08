import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { StoreContext } from "../../context/StoreContext";
import FoodItem from "./FoodItem";

const renderItem = (store, props = {}) =>
  render(
    <StoreContext.Provider value={{ cartItems: {}, addToCart: vi.fn(), removeFromCart: vi.fn(), ...store }}>
      <FoodItem
        id="a"
        name="Zinger Burger"
        description="Crispy chicken burger"
        price={550}
        image="https://example.com/zinger.jpg"
        serve="1 person"
        type="Non-Veg"
        {...props}
      />
    </StoreContext.Provider>
  );

describe("<FoodItem />", () => {
  it("shows the name, price and an add button when not in the cart", () => {
    renderItem();
    expect(screen.getByRole("heading", { name: "Zinger Burger" })).toBeInTheDocument();
    expect(screen.getByText("Rs 550")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Zinger Burger to cart" })).toBeInTheDocument();
  });

  it("adds the item to the cart when the add button is clicked", async () => {
    const addToCart = vi.fn();
    renderItem({ addToCart });
    await userEvent.click(screen.getByRole("button", { name: "Add Zinger Burger to cart" }));
    expect(addToCart).toHaveBeenCalledWith("a");
  });

  it("shows a quantity stepper once the item is in the cart", async () => {
    const removeFromCart = vi.fn();
    renderItem({ cartItems: { a: 3 }, removeFromCart });
    expect(screen.getByTestId("food-item-quantity")).toHaveTextContent("3");
    await userEvent.click(screen.getByRole("button", { name: "Remove one Zinger Burger" }));
    expect(removeFromCart).toHaveBeenCalledWith("a");
  });

  it("cannot be added when sold out", () => {
    renderItem({}, { isAvailable: false });
    expect(screen.getByText("Sold out")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /add/i })).not.toBeInTheDocument();
  });
});
