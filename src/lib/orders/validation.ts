import { z } from "zod";

// printable text only — no control characters into shipping labels
const line = (min: number, max: number) =>
  z
    .string()
    .trim()
    .min(min, "Too short.")
    .max(max, "Too long.")
    .regex(/^[^\p{C}]+$/u, "Invalid characters.");

export const shippingSchema = z.object({
  name: line(2, 80),
  address: line(5, 120),
  city: line(2, 60),
  postalCode: z
    .string()
    .trim()
    .min(3, "Too short.")
    .max(12, "Too long.")
    .regex(/^[A-Za-z0-9][A-Za-z0-9\- ]*$/, "Invalid postal code."),
  country: line(2, 56),
});

export type ShippingInput = z.infer<typeof shippingSchema>;
