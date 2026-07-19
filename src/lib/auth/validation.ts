import { z } from "zod";

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Enter a valid email address.")
  .max(254);

// min 10 chars, must contain letters AND numbers (72 = bcrypt input limit)
export const passwordSchema = z
  .string()
  .min(10, "Password must be at least 10 characters.")
  .max(72)
  .regex(/[A-Za-z]/, "Password must contain letters.")
  .regex(/[0-9]/, "Password must contain numbers.");

export const signupSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  displayName: z.string().trim().min(1).max(60).optional(),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(72),
});

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export const resetPasswordSchema = z.object({
  password: passwordSchema,
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(72),
  newPassword: passwordSchema,
});

export const deleteAccountSchema = z.object({
  confirm: z.literal("DELETE"),
});
