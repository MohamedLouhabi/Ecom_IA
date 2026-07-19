"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  addToCart,
  removeCartItem,
  updateCartItem,
} from "@/lib/cart/actions";
import type { CartPayload } from "@/lib/types";

type CartContextValue = {
  cart: CartPayload | null;
  isOpen: boolean;
  busy: boolean;
  error: string | null;
  openCart: () => void;
  closeCart: () => void;
  add: (productId: string, quantity?: number) => Promise<boolean>;
  update: (itemId: string, quantity: number) => Promise<void>;
  remove: (itemId: string) => Promise<void>;
  /** Adopt a cart computed elsewhere (e.g. streamed from the AI agent). */
  sync: (cart: CartPayload | null) => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({
  initialCart,
  children,
}: {
  initialCart: CartPayload | null;
  children: ReactNode;
}) {
  const [cart, setCart] = useState<CartPayload | null>(initialCart);
  const [isOpen, setIsOpen] = useState(false);

  // login/logout re-render the layout with a fresh server cart — adopt it
  useEffect(() => {
    setCart(initialCart);
  }, [initialCart]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  const add = useCallback(async (productId: string, quantity = 1) => {
    setBusy(true);
    setError(null);
    try {
      const result = await addToCart({ productId, quantity });
      if (result.ok) {
        setCart(result.cart);
        setIsOpen(true);
        return true;
      }
      setError(result.error);
      return false;
    } finally {
      setBusy(false);
    }
  }, []);

  const update = useCallback(async (itemId: string, quantity: number) => {
    setBusy(true);
    setError(null);
    try {
      const result = await updateCartItem({ itemId, quantity });
      if (result.ok) setCart(result.cart);
      else setError(result.error);
    } finally {
      setBusy(false);
    }
  }, []);

  const remove = useCallback(async (itemId: string) => {
    setBusy(true);
    setError(null);
    try {
      const result = await removeCartItem({ itemId });
      if (result.ok) setCart(result.cart);
      else setError(result.error);
    } finally {
      setBusy(false);
    }
  }, []);

  const sync = useCallback((next: CartPayload | null) => setCart(next), []);

  const value = useMemo(
    () => ({ cart, isOpen, busy, error, openCart, closeCart, add, update, remove, sync }),
    [cart, isOpen, busy, error, openCart, closeCart, add, update, remove, sync],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
