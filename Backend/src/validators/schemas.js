import { z } from "zod";

const text = (max = 200) => z.string().trim().min(1, "is required").max(max);
const id = z.string().trim().min(1, "is required").max(64);

export const registerSchema = z.object({
  name: text(80),
  email: z.string().trim().toLowerCase().email("Invalid email"),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Invalid email"),
  password: z.string().min(1, "Password is required").max(128),
});

export const foodSchema = z.object({
  name: text(120),
  description: text(1000),
  price: z.coerce.number().positive("Price must be greater than zero"),
  image: z.string().trim().url("Image must be a valid URL"),
  category: text(60),
  serve: text(60),
  type: z.enum(["Veg", "Non-Veg"]),
  isAvailable: z.boolean().optional(),
});

export const foodUpdateSchema = foodSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  { message: "Nothing to update" }
);

export const foodQuerySchema = z.object({
  category: z.string().trim().max(60).optional(),
  search: z.string().trim().max(60).optional(),
});

export const removeFoodSchema = z.object({ id });

export const cartItemSchema = z.object({ itemId: id });

const orderItems = z
  .array(
    z.object({
      foodId: id,
      quantity: z.coerce.number().int().min(1).max(50),
    })
  )
  .min(1, "Your cart is empty")
  .max(100);

const promoCodeField = z
  .string()
  .trim()
  .max(40)
  .optional()
  .transform((value) => value || undefined);

export const quoteSchema = z.object({
  items: orderItems,
  promoCode: promoCodeField,
});

export const placeOrderSchema = z.object({
  items: orderItems,
  promoCode: promoCodeField,
  paymentMethod: text(30),
  address: z.object({
    firstName: text(60),
    lastName: text(60),
    email: z.string().trim().email("Invalid email"),
    address: text(200),
    city: text(80),
    state: text(80),
    zipCode: text(20),
    country: text(80),
    phoneNumber: z
      .string()
      .trim()
      .regex(/^[+\d][\d\s-]{6,19}$/, "Invalid phone number"),
  }),
});

export const orderStatusSchema = z.object({
  orderId: id,
  status: text(40),
});

const promoFields = {
  promoCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9_-]{3,20}$/, "Use 3-20 letters, digits, - or _"),
  discount: z.coerce.number().min(0),
  expiryDate: z.coerce.date({ errorMap: () => ({ message: "Invalid expiry date" }) }),
  isActive: z.boolean(),
  discountType: text(30),
};

export const promoSchema = z.object(promoFields);

export const promoUpdateSchema = z.object({ promoId: id, ...promoFields });

export const promoCodeSchema = z.object({
  promoCode: z.string().trim().min(1, "Promo code is required").max(40),
});
