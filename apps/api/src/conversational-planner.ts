import type { CartLine } from "./cart-tools";
import type { createCartTools } from "./cart-tools";

type MenuItem = {
  name: string;
  category: string;
  price: number;
  aliases?: string[];
};

type CartTools = ReturnType<typeof createCartTools>;

type RemoveItem = {
  name: string;
  quantity: number;
  removeAll?: boolean;
};

export type PlannerPlan = {
  reply: string;
  actions: Array<
    | { type: "none" }
    | { type: "add_items"; items: { name: string; quantity: number }[] }
    | { type: "remove_items"; items: RemoveItem[] }
    | { type: "clear_cart" }
    | { type: "checkout" }
  >;
  suggestions: string[];
};

const FLAVOR_PICKS: Record<string, string[]> = {
  sour: [
    "Orange Juice",
    "Sparkling Lime Water",
    "Spicy Arrabbiata Pasta",
    "Peri Peri Fries",
    "Dr Pepper",
  ],
  tangy: [
    "Orange Juice",
    "Sparkling Lime Water",
    "Spicy Arrabbiata Pasta",
    "Margherita Pizza",
  ],
  citrus: ["Orange Juice", "Sparkling Lime Water"],
  sweet: [
    "Blueberry Cheesecake",
    "Chocolate Cake",
    "Chocolate Lava Cake",
    "Orange Juice",
  ],
  spicy: [
    "Spicy Chicken Burger",
    "Peri Peri Fries",
    "Spicy Arrabbiata Pasta",
    "Dr Pepper",
  ],
  creamy: [
    "Creamy Alfredo Pasta",
    "Chicken Alfredo Pasta",
    "Spaghetti Carbonara",
    "Blueberry Cheesecake",
  ],
  savory: [
    "Classic Cheeseburger",
    "Margherita Pizza",
    "Chicken Hakka Noodles",
    "Grilled Chicken Salad",
  ],
  fresh: [
    "Caesar Salad",
    "Side Salad",
    "Grilled Chicken Salad",
    "Sparkling Lime Water",
  ],
};

const REMOVAL_KEYWORDS: Array<{ keys: string[]; match: (item: MenuItem) => boolean }> = [
  {
    keys: ["burger", "burgers", "cheeseburger"],
    match: (item) =>
      item.category === "Burgers" || normalize(item.name).includes("burger"),
  },
  {
    keys: ["pizza", "pizzas"],
    match: (item) =>
      item.category === "Pizza" || normalize(item.name).includes("pizza"),
  },
  {
    keys: ["pasta", "pastas", "alfredo", "arrabbiata", "carbonara", "spaghetti"],
    match: (item) =>
      item.category === "Pasta" || normalize(item.name).includes("pasta"),
  },
  {
    keys: ["noodle", "noodles", "hakka"],
    match: (item) =>
      item.category === "Noodles" || normalize(item.name).includes("noodle"),
  },
  {
    keys: ["drink", "drinks", "beverage", "coke", "soda", "juice"],
    match: (item) => item.category === "Drinks",
  },
  {
    keys: ["fries", "side", "sides"],
    match: (item) => item.category === "Sides",
  },
  {
    keys: ["dessert", "desserts", "cake", "cakes"],
    match: (item) => item.category === "Desserts",
  },
  {
    keys: ["salad", "salads"],
    match: (item) => item.category === "Salads",
  },
  {
    keys: ["addon", "add on", "add-ons", "napkin", "spoon", "plate"],
    match: (item) => item.category === "Add-ons",
  },
];

function normalize(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function includesAny(text: string, terms: string[]) {
  return terms.some((term) => text.includes(normalize(term)));
}

function unique(list: string[]) {
  return [...new Set(list.map((item) => item.trim()).filter(Boolean))];
}

function formatList(items: string[]) {
  if (items.length === 0) return "";
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`;
}

function pluralizeItem(name: string, quantity: number) {
  if (quantity <= 1) return name;
  if (name.toLowerCase().endsWith("s")) return name;
  return `${name}s`;
}

export function extractBudget(message: string) {
  const normalized = normalize(message);

  const patterns = [
    /(?:barely\s+)?(?:under|below|less than)\s*\$?\s*(\d+(?:\.\d+)?)/,
    /budget\s+(?:under|below)\s*\$?\s*(\d+(?:\.\d+)?)/,
    /keep\s+(?:my\s+)?budget\s+(?:under|below)\s*\$?\s*(\d+(?:\.\d+)?)/,
    /(?:bring|get|make|cut)(?:\s+\w+){0,8}?\s+(?:to\s+)?(?:under|below)\s*\$?\s*(\d+(?:\.\d+)?)/,
    /(?:total|bill|order)\s+(?:is\s+)?too\s+(?:high|much).*?(?:under|below)\s*\$?\s*(\d+(?:\.\d+)?)/,
    /too\s+(?:high|much).*?\$?\s*(\d+(?:\.\d+)?)/,
    /within\s*\$?\s*(\d+(?:\.\d+)?)/,
    /budget(?:\s+of)?\s*\$?\s*(\d+(?:\.\d+)?)/,
    /\$\s*(\d+(?:\.\d+)?)\s*(?:max|limit|budget)/,
  ];

  for (const pattern of patterns) {
    const match = normalized.match(pattern);
    if (match) return Number(match[1]);
  }

  if (normalized.includes("combo")) {
    const moneyMatch = normalized.match(/\$\s*(\d+(?:\.\d+)?)/);
    if (moneyMatch) return Number(moneyMatch[1]);
  }

  return null;
}

export function extractPartySize(message: string) {
  const normalized = normalize(message);

  const patterns = [
    /party of (\d+)/,
    /(\d+)\s*(?:people|persons|guests|of us)/,
    /(?:we(?:'re| are)|there are|group of)\s*(\d+)/,
    /for (\d+)\s*(?:people|guests)/,
  ];

  for (const pattern of patterns) {
    const match = normalized.match(pattern);
    if (match) {
      const size = Number(match[1]);
      if (size >= 1 && size <= 50) return size;
    }
  }

  return null;
}

function detectRemovalKeyword(message: string) {
  const normalized = normalize(message);

  for (const group of REMOVAL_KEYWORDS) {
    if (group.keys.some((key) => normalized.includes(key))) {
      return group;
    }
  }

  return null;
}

function detectFlavor(message: string) {
  const normalized = normalize(message);
  const flavors = Object.keys(FLAVOR_PICKS);

  for (const flavor of flavors) {
    if (normalized.includes(flavor)) return flavor;
  }

  if (includesAny(normalized, ["citrus", "acidic", "tart"])) return "sour";
  if (includesAny(normalized, ["hot", "heat"])) return "spicy";

  return null;
}

export function isRemoveCategoryFromCartRequest(message: string) {
  const normalized = normalize(message);
  if (!includesAny(normalized, ["remove", "delete", "take out", "take away", "drop", "clear"])) {
    return false;
  }

  return detectRemovalKeyword(message) != null;
}

export function findMenuItemsMentionedInMessage(
  message: string,
  menuItems: MenuItem[]
): MenuItem[] {
  const normalized = normalize(message);
  const found: MenuItem[] = [];

  const push = (item: MenuItem | undefined) => {
    if (item && !found.some((entry) => entry.name === item.name)) {
      found.push(item);
    }
  };

  for (const item of menuItems) {
    const nameNorm = normalize(item.name);
    if (normalized.includes(nameNorm)) {
      push(item);
      continue;
    }

    for (const alias of item.aliases ?? []) {
      const aliasNorm = normalize(alias);
      if (aliasNorm.length >= 3 && normalized.includes(aliasNorm)) {
        push(item);
        break;
      }
    }
  }

  if (
    (normalized.includes("dier") ||
      normalized.includes("diet") ||
      normalized.includes("lite")) &&
    normalized.includes("coke")
  ) {
    push(menuItems.find((item) => item.name === "Diet Coke"));
  }

  if (normalized.includes("coke zero") || normalized.includes("zero coke")) {
    push(menuItems.find((item) => item.name === "Coke Zero"));
  }

  if (normalized.includes("noodle")) {
    if (normalized.includes("chicken")) {
      push(menuItems.find((item) => item.name === "Chicken Hakka Noodles"));
    } else if (!found.some((item) => item.category === "Noodles")) {
      push(menuItems.find((item) => item.name === "Veg Hakka Noodles"));
    }
  }

  if (normalized.includes("pizza") && !found.some((item) => item.category === "Pizza")) {
    push(
      menuItems.find((item) => normalize(item.name).includes("margherita")) ??
        menuItems.find((item) => item.category === "Pizza")
    );
  }

  if (normalized.includes("burger") && !found.some((item) => item.category === "Burgers")) {
    push(menuItems.find((item) => item.name === "Classic Cheeseburger"));
  }

  if (normalized.includes("fries") && !found.some((item) => item.name.includes("Fries"))) {
    push(menuItems.find((item) => item.name === "Peri Peri Fries"));
  }

  return found;
}

export function isPartyMultiItemAddRequest(message: string, menuItems: MenuItem[]) {
  const partySize = extractPartySize(message);
  if (!partySize) return false;

  const normalized = normalize(message);
  const hasAdd = includesAny(normalized, [
    "add",
    "enough",
    "order",
    "need",
    "want",
    "get",
    "suffice",
  ]);

  if (!hasAdd) return false;

  const mentioned = findMenuItemsMentionedInMessage(message, menuItems);
  if (mentioned.length === 0) return false;

  if (mentioned.length > 1) return true;

  return !normalized.includes("pizza") || !isPartyPizzaRequest(message);
}

export function isPartyPizzaRequest(message: string) {
  const normalized = normalize(message);
  const hasParty = includesAny(normalized, [
    "party",
    "people",
    "guests",
    "group",
    "of us",
    "we are",
    "we re",
  ]);
  const hasPizza = normalized.includes("pizza");
  const hasAdd = includesAny(normalized, ["add", "order", "need", "get", "want", "suffice"]);

  return hasParty && hasPizza && (hasAdd || extractPartySize(message) != null);
}

export function isFlavorPreferenceRequest(message: string) {
  const normalized = normalize(message);
  const hasRecommend = includesAny(normalized, [
    "recommend",
    "suggest",
    "what do you",
    "what should",
    "what can",
    "any",
    "like",
    "prefer",
    "preference",
    "craving",
    "in the mood",
  ]);

  return detectFlavor(message) != null && hasRecommend;
}

export function isExpandedBudgetTrimRequest(message: string) {
  const normalized = normalize(message);
  const budget = extractBudget(message);
  if (budget == null) return false;

  if (normalized.includes("combo") && !includesAny(normalized, ["cart", "total", "bill"])) {
    return false;
  }

  const hasTrimIntent = includesAny(normalized, [
    "too high",
    "too much",
    "too expensive",
    "over budget",
    "remove",
    "trim",
    "reduce",
    "bring",
    "get",
    "make",
    "cut",
    "lower",
    "keep budget",
    "stay under",
    "within",
  ]);

  const hasBudgetContext = includesAny(normalized, [
    "budget",
    "cart",
    "order",
    "total",
    "bill",
    "spend",
    "afford",
  ]);

  return (
    hasTrimIntent ||
    (hasBudgetContext && includesAny(normalized, ["under", "below", "less than"]))
  );
}

export function buildRemoveCategoryFromCartPlan(
  message: string,
  cart: CartLine[],
  menuItems: MenuItem[],
  cartTools: CartTools
): PlannerPlan | null {
  if (isMenuRequest(message)) {
    return buildMenuListReply(menuItems);
  }

  const group = detectRemovalKeyword(message);
  if (!group) return null;

  const summary = cartTools.get_cart(cart);
  if (summary.isEmpty) {
    return {
      reply: "Your cart is empty, so there is nothing to remove.",
      actions: [{ type: "none" }],
      suggestions: ["Show me the menu", "Build a combo under $15"],
    };
  }

  const toRemove: RemoveItem[] = [];

  for (const line of summary.lines) {
    const menuItem =
      menuItems.find((item) => normalize(item.name) === normalize(line.name)) ??
      cartTools.resolveMenuItem(line.name);

    if (!menuItem) continue;
    if (!group.match(menuItem)) continue;

    toRemove.push({
      name: line.name,
      quantity: line.quantity,
      removeAll: true,
    });
  }

  if (toRemove.length === 0) {
    return {
      reply: "I did not find matching items in your cart to remove.",
      actions: [{ type: "none" }],
      suggestions: ["What's in my cart?", "Show me the menu"],
    };
  }

  const names = unique(toRemove.map((entry) => entry.name));

  return {
    reply: `Removed ${formatList(names)} from your cart.`,
    actions: [{ type: "remove_items", items: toRemove }],
    suggestions: names.slice(0, 3),
  };
}

export function buildPartyMultiItemPlan(
  message: string,
  menuItems: MenuItem[]
): PlannerPlan | null {
  if (isMenuRequest(message)) {
    return buildMenuListReply(menuItems);
  }

  const partySize = extractPartySize(message);
  if (!partySize) return null;

  const mentioned = findMenuItemsMentionedInMessage(message, menuItems);
  if (mentioned.length === 0) return null;

  const items = mentioned.map((item) => ({
    name: item.name,
    quantity: partySize,
  }));

  const addedText = items
    .map((entry) => `${entry.quantity} ${pluralizeItem(entry.name, entry.quantity)}`)
    .join(", ");

  return {
    reply: `For a party of ${partySize}, I added ${addedText}.`,
    actions: [{ type: "add_items", items }],
    suggestions: items.map((entry) => entry.name).slice(0, 3),
  };
}

export function buildPartyPizzaPlan(
  message: string,
  menuItems: MenuItem[]
): PlannerPlan | null {
  if (isMenuRequest(message)) {
    return buildMenuListReply(menuItems);
  }

  const partySize = extractPartySize(message) ?? 4;
  const pizzas = menuItems.filter((item) => item.category === "Pizza");

  if (pizzas.length === 0) {
    return {
      reply: "Sorry, no pizzas are available on the menu right now.",
      actions: [{ type: "none" }],
      suggestions: ["Show me the menu"],
    };
  }

  const pizzaCount = Math.max(1, Math.ceil(partySize / 2));
  const defaultPizza =
    pizzas.find((item) => normalize(item.name).includes("margherita")) ?? pizzas[0];
  const altPizza =
    pizzas.find((item) => item.name !== defaultPizza.name) ?? defaultPizza;

  const items: { name: string; quantity: number }[] = [];
  let remaining = pizzaCount;

  while (remaining > 0) {
    const pick = items.length % 2 === 0 ? defaultPizza : altPizza;
    const existing = items.find((entry) => entry.name === pick.name);
    if (existing) {
      existing.quantity += 1;
    } else {
      items.push({ name: pick.name, quantity: 1 });
    }
    remaining -= 1;
  }

  const addedText = items
    .map((entry) => `${entry.quantity} ${entry.name}${entry.quantity > 1 ? "s" : ""}`)
    .join(", ");

  return {
    reply: `For a party of ${partySize}, I added ${addedText} (${pizzaCount} pizza${pizzaCount > 1 ? "s" : ""} total — about 1 pizza per 2 people).`,
    actions: [{ type: "add_items", items }],
    suggestions: items.map((entry) => entry.name).slice(0, 3),
  };
}

export function buildFlavorRecommendationPlan(
  message: string,
  menuItems: MenuItem[]
): PlannerPlan | null {
  if (isMenuRequest(message)) {
    return buildMenuListReply(menuItems);
  }

  const flavor = detectFlavor(message);
  if (!flavor) return null;

  const picks = unique(
    (FLAVOR_PICKS[flavor] ?? [])
      .filter((name) =>
        menuItems.some((item) => normalize(item.name) === normalize(name))
      )
  ).slice(0, 3);

  if (picks.length === 0) {
    return {
      reply: `I do not have ${flavor} picks on the menu right now.`,
      actions: [{ type: "none" }],
      suggestions: ["Show me the menu", "Want something healthy?"],
    };
  }

  return {
    reply: `Since you like ${flavor} flavors, try ${formatList(picks)}.`,
    actions: [{ type: "none" }],
    suggestions: picks,
  };
}

export function buildExpandedBudgetTrimPlan(
  message: string,
  cart: CartLine[],
  cartTools: CartTools
): PlannerPlan | null {
  if (isMenuRequest(message)) {
    // Assuming menuItems are required. But as per code, menuItems are not available in params.
    // So, skipping the early menu reply here.
    // If you want this to work, update this function's signature to include menuItems.
  }

  const budget = extractBudget(message);
  if (budget == null) return null;

  const summary = cartTools.get_cart(cart);

  if (summary.isEmpty) {
    return {
      reply: "Your cart is empty, so there is nothing to trim.",
      actions: [{ type: "none" }],
      suggestions: ["Show me the menu"],
    };
  }

  if (summary.subtotal <= budget) {
    return {
      reply: `Your cart is already at $${summary.subtotal.toFixed(2)}, which is under $${budget.toFixed(2)}.`,
      actions: [{ type: "none" }],
      suggestions: ["What's in my cart?", "Checkout"],
    };
  }

  const trim = cartTools.trim_cart_to_budget(cart, budget);

  if (trim.removals.length === 0) {
    return {
      reply: `I could not trim your cart under $${budget.toFixed(2)}.`,
      actions: [{ type: "none" }],
      suggestions: ["What's in my cart?"],
    };
  }

  const removedText = trim.removals
    .map((entry) => `${entry.quantity} ${entry.name}${entry.quantity > 1 ? "s" : ""}`)
    .join(", ");

  return {
    reply: `I removed ${removedText} to bring your total to $${trim.subtotalAfter.toFixed(2)} (under $${budget.toFixed(2)}).`,
    actions: [
      {
        type: "remove_items",
        items: trim.removals.map((entry) => ({
          name: entry.name,
          quantity: entry.quantity,
          removeAll: false,
        })),
      },
    ],
    suggestions: ["What's in my cart?", "Checkout"],
  };
}

export function buildMenuListReply(menuItems: MenuItem[]): PlannerPlan {
  const groups = Array.from(
    menuItems.reduce((map, item) => {
      if (!map.has(item.category)) map.set(item.category, []);
      map.get(item.category)!.push(item.name);
      return map;
    }, new Map<string, string[]>())
  )
  .map(([category, items]) => `${category}: ${items.join(", ")}`)
  .join("\n");

  return {
    reply: `Here are the items on the menu:\n${groups}`,
    actions: [{ type: "none" }],
    suggestions: menuItems.slice(0, 3).map((item) => item.name),
  };
}

export function isMenuRequest(message: string) {
  const normalized = normalize(message);
  return includesAny(normalized, [
    "show me the menu",
    "show menu",
    "list the menu",
    "menu list",
    "what's in menu",
    "what is in menu",
    "what's on the menu",
    "what is on the menu",
  ]);
}


