import { create } from "zustand";

export type ToastKind = "added" | "removed";

type ToastState = {
  message: string;
  kind: ToastKind | null;
  visible: boolean;
  hideTimeout: ReturnType<typeof setTimeout> | null;
  show: (kind: ToastKind) => void;
  hide: () => void;
};

const MESSAGES: Record<ToastKind, string> = {
  added: "Added to cart",
  removed: "Removed from cart",
};

export const useToastStore = create<ToastState>((set, get) => ({
  message: "",
  kind: null,
  visible: false,
  hideTimeout: null,

  show: (kind) => {
    const previousTimeout = get().hideTimeout;
    if (previousTimeout) clearTimeout(previousTimeout);

    const hideTimeout = setTimeout(() => {
      set({ visible: false, hideTimeout: null });
    }, 2200);

    set({
      message: MESSAGES[kind],
      kind,
      visible: true,
      hideTimeout,
    });
  },

  hide: () => {
    const previousTimeout = get().hideTimeout;
    if (previousTimeout) clearTimeout(previousTimeout);
    set({ visible: false, hideTimeout: null });
  },
}));
