"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { placeOrder } from "@/lib/orders/actions";
import { shippingSchema } from "@/lib/orders/validation";
import { Field, FormError } from "@/components/auth/form-controls";

const FIELDS = [
  { key: "name", label: "Full name", autoComplete: "name", placeholder: "Amelia Laurent" },
  { key: "address", label: "Street address", autoComplete: "street-address", placeholder: "12 Rue des Ateliers" },
  { key: "city", label: "City", autoComplete: "address-level2", placeholder: "Casablanca" },
  { key: "postalCode", label: "Postal code", autoComplete: "postal-code", placeholder: "20250" },
  { key: "country", label: "Country", autoComplete: "country-name", placeholder: "Morocco" },
] as const;

type FieldKey = (typeof FIELDS)[number]["key"];

export function CheckoutForm() {
  const router = useRouter();
  const [values, setValues] = useState<Record<FieldKey, string>>({
    name: "",
    address: "",
    city: "",
    postalCode: "",
    country: "",
  });
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const parsed = shippingSchema.safeParse(values);
    if (!parsed.success) {
      const errs: Partial<Record<FieldKey, string>> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as FieldKey;
        if (!errs[key]) errs[key] = issue.message;
      }
      setFieldErrors(errs);
      return;
    }
    setFieldErrors({});

    setPending(true);
    try {
      const result = await placeOrder(parsed.data);
      if (result.ok) {
        router.push(`/account/orders/${result.orderId}?placed=1`);
        router.refresh();
        return;
      }
      setError(result.error);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <FormError message={error} />
      {FIELDS.map((f) => (
        <Field
          key={f.key}
          label={f.label}
          type="text"
          required
          autoComplete={f.autoComplete}
          placeholder={f.placeholder}
          value={values[f.key]}
          onChange={(e) =>
            setValues((v) => ({ ...v, [f.key]: e.target.value }))
          }
          error={fieldErrors[f.key]}
        />
      ))}
      <button
        type="submit"
        disabled={pending}
        className="mt-2 w-full rounded-full bg-stone-900 py-3.5 text-sm font-medium tracking-wide text-white transition-all hover:bg-stone-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Placing your order…" : "Place order"}
      </button>
      <p className="text-center text-xs text-stone-400">
        You&apos;ll review payment on the next step. Nothing is charged yet.
      </p>
    </form>
  );
}
