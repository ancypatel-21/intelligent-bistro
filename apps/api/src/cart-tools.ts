export type CartLine = {
  name: string;
  quantity: number;
  price?: number;
};

export type MenuItemLike = {
  name: string;
  category: string;
  price: number;
  aliases?: string[];
};

export type CartSummary = {
  lines: Array<{
    name: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }>;
  itemCount: number;
  subtotal: number;
  isEmpty: boolean;
};

export type CartTrimResult = {
  removals: CartLine[];
  subtotalBefore: number;
  subtotalAfter: number;
  budget: number;
};

export type CheckoutResult = {
  ok: boolean;
  reason?: string;
  summary?: CartSummary;
};

function normalize(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function createCartTools(menuItems: MenuItemLike[]) {
  function resolveMenuItem(name: string) {
    const normalized = normalize(name);
    return (
      menuItems.find(
        (item) =>
          normalize(item.name) === normalized ||
          item.aliases?.some((alias) => normalize(alias) === normalized)
      ) ?? null
    );
  }

  function get_menu_items() {
    return menuItems.map((item) => ({
      name: item.name,
      category: item.category,
      price: item.price,
    }));
  }

  function get_cart(cart: CartLine[]): CartSummary {
    const lines = cart
      .map((line) => {
        const quantity = Math.max(0, Math.floor(line.quantity || 0));
        if (quantity === 0) return null;

        const menuItem = resolveMenuItem(line.name);
        const clientPrice = Number(line.price);
        const unitPrice =
          menuItem?.price ??
          (Number.isFinite(clientPrice) && clientPrice > 0 ? clientPrice : 0);

        if (!menuItem && unitPrice <= 0) return null;

        return {
          name: menuItem?.name ?? line.name.trim(),
          quantity,
          unitPrice,
          lineTotal: Number((unitPrice * quantity).toFixed(2)),
        };
      })
      .filter((line): line is NonNullable<typeof line> => Boolean(line));

    const itemCount = lines.reduce((sum, line) => sum + line.quantity, 0);
    const subtotal = Number(
      lines.reduce((sum, line) => sum + line.lineTotal, 0).toFixed(2)
    );

    return {
      lines,
      itemCount,
      subtotal,
      isEmpty: lines.length === 0,
    };
  }

  function removalPriority(category: string) {
    if (category === "Add-ons") return 0;
    if (category === "Drinks") return 1;
    if (category === "Sides") return 2;
    if (category === "Desserts") return 3;
    if (category === "Salads") return 4;
    return 5;
  }

  function trim_cart_to_budget(cart: CartLine[], budget: number): CartTrimResult {
    const summaryBefore = get_cart(cart);
    const working = summaryBefore.lines.map((line) => ({
      name: line.name,
      quantity: line.quantity,
    }));
    const removals: CartLine[] = [];

    const pushRemoval = (name: string) => {
      const existing = removals.find((entry) => entry.name === name);
      if (existing) {
        existing.quantity += 1;
        return;
      }
      removals.push({ name, quantity: 1 });
    };

    let subtotalAfter = summaryBefore.subtotal;

    while (subtotalAfter > budget && working.some((line) => line.quantity > 0)) {
      let candidate:
        | {
            name: string;
            unitPrice: number;
            priority: number;
          }
        | null = null;

      for (const line of working) {
        if (line.quantity <= 0) continue;
        const menuItem = resolveMenuItem(line.name);
        if (!menuItem) continue;

        const next = {
          name: menuItem.name,
          unitPrice: menuItem.price,
          priority: removalPriority(menuItem.category),
        };

        if (
          !candidate ||
          next.priority < candidate.priority ||
          (next.priority === candidate.priority && next.unitPrice < candidate.unitPrice)
        ) {
          candidate = next;
        }
      }

      if (!candidate) break;

      const target = working.find((line) => line.name === candidate!.name);
      if (!target) break;

      target.quantity -= 1;
      pushRemoval(candidate.name);
      subtotalAfter = get_cart(working).subtotal;
    }

    return {
      removals,
      subtotalBefore: summaryBefore.subtotal,
      subtotalAfter,
      budget,
    };
  }

  function checkout(cart: CartLine[]): CheckoutResult {
    const summary = get_cart(cart);

    if (summary.isEmpty) {
      return {
        ok: false,
        reason: "Your cart is empty. Add items before checkout.",
      };
    }

    return {
      ok: true,
      summary,
    };
  }

  function formatCartSummary(summary: CartSummary) {
    if (summary.isEmpty) {
      return "Your cart is empty.";
    }

    const lines = summary.lines.map(
      (line) =>
        `${line.quantity} x ${line.name} ($${line.lineTotal.toFixed(2)})`
    );

    return `${lines.join(", ")}. Subtotal: $${summary.subtotal.toFixed(2)}.`;
  }

  return {
    get_menu_items,
    get_cart,
    trim_cart_to_budget,
    checkout,
    formatCartSummary,
    resolveMenuItem,
  };
}
