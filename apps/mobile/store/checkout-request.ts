import { create } from "zustand";

type CheckoutRequestState = {
  pending: boolean;
  requestCheckout: () => void;
  clear: () => void;
};

export const useCheckoutRequestStore = create<CheckoutRequestState>((set) => ({
  pending: false,
  requestCheckout: () => set({ pending: true }),
  clear: () => set({ pending: false }),
}));
