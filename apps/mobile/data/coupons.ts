export type CartLikeItem = {
  name: string;
  price: number;
  quantity: number;
};

export type Coupon = {
  code: string;
  title: string;
  rule: string;
  description: string;
  kind: "percent" | "amount" | "bundle" | "category" | "time";
  percent?: number;
  amount?: number;
  minSubtotal?: number;
  afterHour?: number;
  bundleItems?: string[];
  categoryItems?: string[];
};

export const COUPONS: Coupon[] = [
  {
    code: "SAVE2",
    title: "Starter Save",
    rule: "2% off above $25",
    description: "A small discount once your order crosses $25.",
    kind: "percent",
    percent: 2,
    minSubtotal: 25,
  },
  {
    code: "SAVE5",
    title: "Smart Save",
    rule: "5% off above $50",
    description: "Great for mid-sized orders over $50.",
    kind: "percent",
    percent: 5,
    minSubtotal: 50,
  },
  {
    code: "SAVE10",
    title: "Big Saver",
    rule: "10% off above $100",
    description: "A strong discount for larger orders.",
    kind: "percent",
    percent: 10,
    minSubtotal: 100,
  },
  {
    code: "BIG20",
    title: "Mega Deal",
    rule: "$20 off above $200",
    description: "Flat $20 off when your order reaches $200.",
    kind: "amount",
    amount: 20,
    minSubtotal: 200,
  },
  {
    code: "NIGHT10",
    title: "Late Night Deal",
    rule: "10% off after 10PM",
    description: "Perfect for late-night cravings after 10 PM.",
    kind: "time",
    percent: 10,
    afterHour: 22,
  },
  {
    code: "STUDY15",
    title: "Study Fuel",
    rule: "15% off Study Fuel bundle",
    description: "Unlocks when the Study Fuel bundle items are in the cart.",
    kind: "bundle",
    percent: 15,
    bundleItems: ["Veg Hakka Noodles", "Sparkling Lime Water", "Extra Napkins"],
  },
  {
    code: "FIT5",
    title: "Fit Choice",
    rule: "5% off healthy items",
    description: "Applies to healthy items in the cart.",
    kind: "category",
    percent: 5,
    categoryItems: [
      "Side Salad",
      "Grilled Chicken Bowl",
      "Avocado Salad Bowl",
      "Sparkling Lime Water",
      "Orange Juice",
      "Water Bottle",
    ],
  },
];

const normalizeText = (value: string) =>
  value.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();

const normalizedSet = (values: string[]) =>
  new Set(values.map((value) => normalizeText(value)));

const HEALTHY_ITEMS = normalizedSet(
  COUPONS.find((coupon) => coupon.code === "FIT5")?.categoryItems ?? []
);

const STUDY_BUNDLE_ITEMS = normalizedSet(
  COUPONS.find((coupon) => coupon.code === "STUDY15")?.bundleItems ?? []
);

function matchesName(itemName: string, set: Set<string>) {
  return set.has(normalizeText(itemName));
}

function subtotalForMatchingItems(
  items: CartLikeItem[],
  set: Set<string>
): number {
  return items.reduce((sum, item) => {
    if (!matchesName(item.name, set)) return sum;
    return sum + item.price * item.quantity;
  }, 0);
}

function hasAllBundleItems(items: CartLikeItem[], required: Set<string>) {
  const cartNames = new Set(items.map((item) => normalizeText(item.name)));

  for (const requiredItem of required) {
    if (!cartNames.has(requiredItem)) return false;
  }

  return true;
}

export function getCouponByCode(code: string | null | undefined) {
  if (!code) return null;
  const normalized = normalizeText(code);
  return COUPONS.find((coupon) => normalizeText(coupon.code) === normalized) ?? null;
}

export function evaluateCoupon(
  code: string | null | undefined,
  items: CartLikeItem[],
  subtotal: number,
  now: Date = new Date()
) {
  const coupon = getCouponByCode(code);

  if (!coupon) {
    return {
      coupon: null as Coupon | null,
      eligible: false,
      discount: 0,
      reason: "",
    };
  }

  let discount = 0;
  let eligible = false;
  let reason = "";

  if (coupon.kind === "percent" && coupon.minSubtotal != null && coupon.percent != null) {
    if (subtotal >= coupon.minSubtotal) {
      discount = Number(((subtotal * coupon.percent) / 100).toFixed(2));
      eligible = true;
    } else {
      reason = `Add $${(coupon.minSubtotal - subtotal).toFixed(2)} more to unlock this coupon.`;
    }
  }

  if (coupon.kind === "amount" && coupon.minSubtotal != null && coupon.amount != null) {
    if (subtotal >= coupon.minSubtotal) {
      discount = coupon.amount;
      eligible = true;
    } else {
      reason = `Add $${(coupon.minSubtotal - subtotal).toFixed(2)} more to unlock this coupon.`;
    }
  }

  if (coupon.kind === "time" && coupon.afterHour != null && coupon.percent != null) {
    if (now.getHours() >= coupon.afterHour) {
      discount = Number(((subtotal * coupon.percent) / 100).toFixed(2));
      eligible = true;
    } else {
      reason = "This coupon unlocks after 10 PM.";
    }
  }

  if (coupon.kind === "bundle" && coupon.percent != null) {
    if (coupon.bundleItems?.length && hasAllBundleItems(items, normalizedSet(coupon.bundleItems))) {
      const bundleSubtotal = subtotalForMatchingItems(
        items,
        normalizedSet(coupon.bundleItems)
      );
      discount = Number(((bundleSubtotal * coupon.percent) / 100).toFixed(2));
      eligible = true;
    } else {
      reason = "Add the full Study Fuel bundle to unlock this coupon.";
    }
  }

  if (coupon.kind === "category" && coupon.percent != null) {
    const healthySubtotal = subtotalForMatchingItems(items, HEALTHY_ITEMS);

    if (healthySubtotal > 0) {
      discount = Number(((healthySubtotal * coupon.percent) / 100).toFixed(2));
      eligible = true;
    } else {
      reason = "Add healthy items to unlock this coupon.";
    }
  }

  return {
    coupon,
    eligible,
    discount: Number(discount.toFixed(2)),
    reason,
  };
}

export function calculateCouponDiscount(
  code: string | null | undefined,
  items: CartLikeItem[],
  subtotal: number,
  now: Date = new Date()
) {
  return evaluateCoupon(code, items, subtotal, now).discount;
}

export function formatCouponLabel(coupon: Coupon) {
  return `${coupon.code} • ${coupon.rule}`;
}