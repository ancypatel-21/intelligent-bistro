import { create } from "zustand";

import { calculateCouponDiscount } from "../data/coupons";

export type CartItem = {
  id: string;
  name: string;
  price: number;
  quantity: number;
};

type CartState = {
  items: CartItem[];
  specialInstructions: string;
  appliedCouponCode: string | null;
  addToCart: (
    item: { id: string; name: string; price: number },
    quantity?: number
  ) => void;
  removeFromCart: (id: string) => void;
  increaseQuantity: (id: string) => void;
  decreaseQuantity: (id: string) => void;
  clearCart: () => void;
  setSpecialInstructions: (note: string) => void;
  applyCoupon: (code: string) => void;
  clearCoupon: () => void;
  totalItems: () => number;
  subtotal: () => number;
  discountAmount: () => number;
  totalPrice: () => number;
};

export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  specialInstructions: "",
  appliedCouponCode: null,

  addToCart: (item, quantity = 1) => {
    set((state) => {
      const existing = state.items.find((cartItem) => cartItem.id === item.id);

      if (existing) {
        return {
          items: state.items.map((cartItem) =>
            cartItem.id === item.id
              ? {
                  ...cartItem,
                  price: item.price,
                  quantity: cartItem.quantity + quantity,
                }
              : cartItem
          ),
        };
      }

      return {
        items: [
          ...state.items,
          {
            id: item.id,
            name: item.name,
            price: item.price,
            quantity,
          },
        ],
      };
    });
  },

  removeFromCart: (id) => {
    set((state) => ({
      items: state.items.filter((item) => item.id !== id),
    }));
  },

  increaseQuantity: (id) => {
    set((state) => ({
      items: state.items.map((item) =>
        item.id === id ? { ...item, quantity: item.quantity + 1 } : item
      ),
    }));
  },

  decreaseQuantity: (id) => {
    set((state) => ({
      items: state.items
        .map((item) =>
          item.id === id ? { ...item, quantity: item.quantity - 1 } : item
        )
        .filter((item) => item.quantity > 0),
    }));
  },

  clearCart: () => {
    set({
      items: [],
      specialInstructions: "",
      appliedCouponCode: null,
    });
  },

  setSpecialInstructions: (note) => {
    set({
      specialInstructions: note.trim(),
    });
  },

  applyCoupon: (code) => {
    set({
      appliedCouponCode: code.trim().toUpperCase(),
    });
  },

  clearCoupon: () => {
    set({
      appliedCouponCode: null,
    });
  },

  totalItems: () => {
    return get().items.reduce((sum, item) => sum + item.quantity, 0);
  },

  subtotal: () => {
    return Number(
      get()
        .items.reduce(
          (sum, item) => sum + (item.price || 0) * item.quantity,
          0
        )
        .toFixed(2)
    );
  },

  discountAmount: () => {
    const state = get();
    return calculateCouponDiscount(
      state.appliedCouponCode,
      state.items,
      state.subtotal(),
      new Date()
    );
  },

  totalPrice: () => {
    const state = get();
    const subtotal = state.subtotal();
    const discount = state.discountAmount();
    return Number(Math.max(0, subtotal - discount).toFixed(2));
  },
}));