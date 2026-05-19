import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import { CartLine, createCartTools } from "./cart-tools";
import {
  buildExpandedBudgetTrimPlan,
  buildFlavorRecommendationPlan,
  buildPartyMultiItemPlan,
  buildPartyPizzaPlan,
  buildRemoveCategoryFromCartPlan,
  extractBudget,
  extractPartySize,
  findMenuItemsMentionedInMessage,
  isExpandedBudgetTrimRequest,
  isFlavorPreferenceRequest,
  isPartyMultiItemAddRequest,
  isPartyPizzaRequest,
  isRemoveCategoryFromCartRequest,
} from "./conversational-planner";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 3001);

app.use(cors({ origin: true }));
app.use(express.json({ limit: "1mb" }));

type ChatTurn = {
  role: "user" | "assistant";
  content: string;
};

type MenuItem = {
  id: string;
  name: string;
  category: string;
  price: number;
  aliases: string[];
  ingredients: string[];
};

type CartItemInput = {
  name: string;
  quantity: number;
};

type AddAction = {
  type: "add_items";
  items: CartItemInput[];
};

type RemoveAction = {
  type: "remove_items";
  items: { name: string; quantity: number; removeAll?: boolean }[];
};

type ClearAction = {
  type: "clear_cart";
};

type NoneAction = {
  type: "none";
};

type CheckoutAction = {
  type: "checkout";
};

type CartAction =
  | AddAction
  | RemoveAction
  | ClearAction
  | NoneAction
  | CheckoutAction;

type ChatPlan = {
  reply: string;
  actions: CartAction[];
  suggestions: string[];
};

const MENU_ITEMS: MenuItem[] = [
  {
    id: "classic-cheeseburger",
    name: "Classic Cheeseburger",
    category: "Burgers",
    price: 11.99,
    aliases: ["cheeseburger", "burger", "classic burger", "cheese burger"],
    ingredients: [
      "bun",
      "beef patty",
      "cheese",
      "lettuce",
      "tomato",
      "onion",
      "burger sauce",
    ],
  },
  {
    id: "spicy-chicken-burger",
    name: "Spicy Chicken Burger",
    category: "Burgers",
    price: 12.99,
    aliases: ["spicy burger", "chicken burger", "hot burger"],
    ingredients: ["bun", "chicken patty", "spicy mayo", "lettuce", "tomato", "pickles"],
  },
  {
    id: "margherita-pizza",
    name: "Margherita Pizza",
    category: "Pizza",
    price: 14.99,
    aliases: ["pizza", "margherita", "margarita pizza"],
    ingredients: ["pizza base", "tomato sauce", "mozzarella", "oregano", "olive oil"],
  },
  {
    id: "veggie-pizza",
    name: "Veggie Pizza",
    category: "Pizza",
    price: 13.99,
    aliases: ["veg pizza", "vegetarian pizza"],
    ingredients: ["pizza base", "tomato sauce", "mozzarella", "capsicum", "onion", "corn", "olives"],
  },
  {
    id: "veg-hakka-noodles",
    name: "Veg Hakka Noodles",
    category: "Noodles",
    price: 9.99,
    aliases: ["hakka noodles", "veg noodles", "veggie noodles"],
    ingredients: ["noodles", "mixed vegetables", "garlic", "soy sauce", "chili sauce", "spring onion"],
  },
  {
    id: "chicken-hakka-noodles",
    name: "Chicken Hakka Noodles",
    category: "Noodles",
    price: 10.99,
    aliases: ["non veg noodles", "chicken noodles"],
    ingredients: ["noodles", "chicken", "mixed vegetables", "garlic", "soy sauce", "chili sauce"],
  },
  {
    id: "spaghetti-carbonara",
    name: "Spaghetti Carbonara",
    category: "Pasta",
    price: 11.99,
    aliases: ["carbonara", "spaghetti"],
    ingredients: ["spaghetti", "cream", "cheese", "garlic", "black pepper"],
  },
  {
    id: "creamy-alfredo-pasta",
    name: "Creamy Alfredo Pasta",
    category: "Pasta",
    price: 13.99,
    aliases: ["creamy alfredo", "alfredo pasta", "cream pasta", "creamy pasta"],
    ingredients: ["pasta", "alfredo sauce", "parmesan", "garlic", "cream", "herbs"],
  },
  {
    id: "chicken-alfredo-pasta",
    name: "Chicken Alfredo Pasta",
    category: "Pasta",
    price: 15.49,
    aliases: ["chicken alfredo", "alfredo with chicken"],
    ingredients: ["pasta", "chicken", "alfredo sauce", "garlic", "cheese", "herbs"],
  },
  {
    id: "spicy-arrabbiata-pasta",
    name: "Spicy Arrabbiata Pasta",
    category: "Pasta",
    price: 11.99,
    aliases: ["arrabbiata", "spicy pasta"],
    ingredients: ["pasta", "tomato sauce", "garlic", "chili flakes", "herbs"],
  },
  {
    id: "cajun-fries",
    name: "Cajun Fries",
    category: "Sides",
    price: 4.99,
    aliases: ["fries", "cajun"],
    ingredients: ["potatoes", "oil", "cajun seasoning", "salt"],
  },
  {
    id: "peri-peri-fries",
    name: "Peri Peri Fries",
    category: "Sides",
    price: 5.49,
    aliases: ["peri fries", "peri peri", "spicy fries", "peri peri fries"],
    ingredients: ["potatoes", "oil", "peri peri seasoning", "salt", "chili flakes"],
  },
  {
    id: "diet-coke",
    name: "Diet Coke",
    category: "Drinks",
    price: 2.49,
    aliases: ["diet coke", "coke light", "diet cokes"],
    ingredients: ["carbonated water", "flavoring", "sweeteners", "caffeine"],
  },
  {
    id: "coke-zero",
    name: "Coke Zero",
    category: "Drinks",
    price: 2.49,
    aliases: ["zero coke", "coke zero", "coke zeros"],
    ingredients: ["carbonated water", "cola flavor", "sweeteners", "caffeine"],
  },
  {
    id: "dr-pepper",
    name: "Dr Pepper",
    category: "Drinks",
    price: 2.49,
    aliases: ["doctor pepper", "pepper", "dr peppers"],
    ingredients: ["carbonated water", "flavoring", "sweeteners", "caffeine"],
  },
  {
    id: "orange-juice",
    name: "Orange Juice",
    category: "Drinks",
    price: 2.99,
    aliases: ["orange juice", "juice", "orange"],
    ingredients: ["orange juice", "vitamin c"],
  },
  {
    id: "sparkling-lime-water",
    name: "Sparkling Lime Water",
    category: "Drinks",
    price: 2.49,
    aliases: ["sparkling water", "lime water", "sparkling lime water"],
    ingredients: ["sparkling water", "lime", "natural flavor"],
  },
  {
    id: "water-bottle",
    name: "Water Bottle",
    category: "Add-ons",
    price: 1.99,
    aliases: ["water bottle", "water", "bottle"],
    ingredients: ["packaged drinking water"],
  },
  {
    id: "plates",
    name: "Plates",
    category: "Add-ons",
    price: 0.99,
    aliases: ["plates", "plate"],
    ingredients: ["disposable plate"],
  },
  {
    id: "spoons",
    name: "Spoons",
    category: "Add-ons",
    price: 0.49,
    aliases: ["spoons", "spoon", "cutlery"],
    ingredients: ["disposable spoon"],
  },
  {
    id: "tissues",
    name: "Tissues",
    category: "Add-ons",
    price: 0.59,
    aliases: ["tissues", "napkins", "tissue"],
    ingredients: ["paper tissue"],
  },
  {
    id: "caesar-salad",
    name: "Caesar Salad",
    category: "Salads",
    price: 8.99,
    aliases: ["caesar salad", "salad", "healthy salad"],
    ingredients: ["lettuce", "croutons", "parmesan", "caesar dressing"],
  },
  {
    id: "grilled-chicken-salad",
    name: "Grilled Chicken Salad",
    category: "Salads",
    price: 10.99,
    aliases: ["chicken salad", "protein salad", "grilled chicken salad"],
    ingredients: ["grilled chicken", "lettuce", "tomato", "cucumber", "salad dressing"],
  },
  {
    id: "side-salad",
    name: "Side Salad",
    category: "Salads",
    price: 5.99,
    aliases: ["side salad", "small salad"],
    ingredients: ["lettuce", "tomato", "cucumber", "light dressing"],
  },
  {
    id: "blueberry-cheesecake",
    name: "Blueberry Cheesecake",
    category: "Desserts",
    price: 6.99,
    aliases: ["blueberry cheesecake", "cheesecake", "blueberry cake"],
    ingredients: ["cream cheese", "biscuit base", "blueberry topping", "sugar"],
  },
  {
    id: "chocolate-cake",
    name: "Chocolate Cake",
    category: "Desserts",
    price: 5.99,
    aliases: ["chocolate cake", "cake", "choco cake"],
    ingredients: ["flour", "cocoa", "sugar", "eggs", "butter", "chocolate frosting"],
  },
  {
    id: "chocolate-lava-cake",
    name: "Chocolate Lava Cake",
    category: "Desserts",
    price: 6.49,
    aliases: ["chocolate lava cake", "lava cake", "molten cake"],
    ingredients: ["flour", "cocoa", "sugar", "eggs", "butter", "molten chocolate center"],
  },
];

const cartTools = createCartTools(MENU_ITEMS);

const COMBOS: Record<
  string,
  {
    displayName: string;
    aliases: string[];
    items: string[];
  }
> = {
  snack_saver: {
    displayName: "Snack Saver",
    aliases: ["snack saver", "snack combo", "quick snack"],
    items: ["Cajun Fries", "Diet Coke", "Tissues"],
  },
  dessert_duo: {
    displayName: "Dessert Duo",
    aliases: ["dessert duo", "sweet combo", "sweet fix"],
    items: ["Chocolate Cake", "Orange Juice"],
  },
  burger_combo: {
    displayName: "Burger Combo",
    aliases: ["burger combo", "cheeseburger combo", "burger meal"],
    items: ["Classic Cheeseburger", "Diet Coke"],
  },
  study_fuel: {
    displayName: "Study Fuel",
    aliases: ["study fuel", "study bundle", "study meal"],
    items: ["Veg Hakka Noodles", "Sparkling Lime Water", "Tissues"],
  },
  light_reset: {
    displayName: "Light Reset",
    aliases: ["light reset", "healthy combo", "fresh combo"],
    items: ["Caesar Salad", "Orange Juice", "Water Bottle"],
  },
  pizza_combo: {
    displayName: "Pizza Combo",
    aliases: ["pizza combo", "pizza meal"],
    items: ["Margherita Pizza", "Cajun Fries", "Coke Zero"],
  },
  late_night_bite: {
    displayName: "Late Night Bite",
    aliases: ["late night bite", "late night", "midnight snack"],
    items: ["Spicy Chicken Burger", "Peri Peri Fries", "Dr Pepper"],
  },
  spicy_craving: {
    displayName: "Spicy Craving",
    aliases: ["spicy craving", "spicy combo", "hot combo"],
    items: ["Spicy Arrabbiata Pasta", "Peri Peri Fries", "Dr Pepper"],
  },
  high_protein: {
    displayName: "High Protein",
    aliases: ["high protein", "protein combo", "protein meal"],
    items: ["Grilled Chicken Salad", "Water Bottle"],
  },
};

const COMFORT_ITEMS = [
  "Classic Cheeseburger",
  "Spicy Chicken Burger",
  "Margherita Pizza",
  "Chicken Alfredo Pasta",
  "Veg Hakka Noodles",
  "Chocolate Lava Cake",
  "Cajun Fries",
];

const HEALTHY_ITEMS = [
  "Caesar Salad",
  "Grilled Chicken Salad",
  "Side Salad",
  "Orange Juice",
  "Sparkling Lime Water",
  "Water Bottle",
];

const SPICY_ITEMS = [
  "Spicy Chicken Burger",
  "Peri Peri Fries",
  "Spicy Arrabbiata Pasta",
  "Dr Pepper",
  "Cajun Fries",
];

const SWEET_ITEMS = [
  "Blueberry Cheesecake",
  "Chocolate Cake",
  "Chocolate Lava Cake",
  "Orange Juice",
];

const PERIOD_ITEMS = [
  "Chocolate Cake",
  "Chocolate Lava Cake",
  "Blueberry Cheesecake",
  "Margherita Pizza",
  "Orange Juice",
];

const LACTOSE_FRIENDLY_ITEMS = [
  "Cajun Fries",
  "Peri Peri Fries",
  "Water Bottle",
  "Sparkling Lime Water",
  "Orange Juice",
];

const HIGH_CALORIE_ITEMS = [
  "Classic Cheeseburger",
  "Spicy Chicken Burger",
  "Margherita Pizza",
  "Chicken Alfredo Pasta",
  "Spaghetti Carbonara",
  "Chocolate Lava Cake",
  "Cajun Fries",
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

function itemExistsInMenu(name: string) {
  return MENU_ITEMS.some((item) => normalize(item.name) === normalize(name));
}

function getMenuItem(name: string) {
  const normalized = normalize(name);
  return (
    MENU_ITEMS.find(
      (item) =>
        normalize(item.name) === normalized ||
        item.aliases.some((alias) => normalize(alias) === normalized)
    ) ?? null
  );
}

function getMenuItemByAliasText(text: string) {
  const normalized = normalize(text);

  const exact = MENU_ITEMS.find(
    (item) =>
      normalize(item.name) === normalized ||
      item.aliases.some((alias) => normalize(alias) === normalized)
  );
  if (exact) return exact;

  const aliasMatch = MENU_ITEMS.find((item) =>
    item.aliases.some((alias) => normalized.includes(normalize(alias)))
  );
  if (aliasMatch) return aliasMatch;

  if (normalized.includes("spicy") && normalized.includes("burger")) {
    return getMenuItem("Spicy Chicken Burger");
  }
  if (normalized.includes("burger")) {
    return getMenuItem("Classic Cheeseburger");
  }
  if (normalized.includes("pizza")) {
    return getMenuItem("Margherita Pizza");
  }
  if (normalized.includes("alfredo")) {
    return getMenuItem("Chicken Alfredo Pasta");
  }
  if (normalized.includes("arrabbiata") || normalized.includes("spicy pasta")) {
    return getMenuItem("Spicy Arrabbiata Pasta");
  }
  if (normalized.includes("pasta")) {
    return getMenuItem("Chicken Alfredo Pasta");
  }
  if (normalized.includes("hakka") || normalized.includes("noodles")) {
    if (normalized.includes("chicken")) {
      return getMenuItem("Chicken Hakka Noodles");
    }
    return getMenuItem("Veg Hakka Noodles");
  }
  if (normalized.includes("peri") || normalized.includes("fries")) {
    return getMenuItem("Peri Peri Fries");
  }
  if (
    normalized.includes("diet coke") ||
    normalized.includes("dier coke") ||
    (normalized.includes("coke") &&
      (normalized.includes("diet") || normalized.includes("dier") || normalized.includes("lite")))
  ) {
    return getMenuItem("Diet Coke");
  }
  if (normalized.includes("coke zero")) {
    return getMenuItem("Coke Zero");
  }
  if (normalized.includes("dr pepper") || normalized.includes("pepper")) {
    return getMenuItem("Dr Pepper");
  }
  if (normalized.includes("orange juice") || normalized === "juice") {
    return getMenuItem("Orange Juice");
  }
  if (
    normalized.includes("sparkling") ||
    normalized.includes("lime water") ||
    normalized.includes("water")
  ) {
    return getMenuItem("Sparkling Lime Water");
  }
  if (normalized.includes("salad") && normalized.includes("chicken")) {
    return getMenuItem("Grilled Chicken Salad");
  }
  if (normalized.includes("salad")) {
    return getMenuItem("Caesar Salad");
  }
  if (normalized.includes("cheesecake")) {
    return getMenuItem("Blueberry Cheesecake");
  }
  if (normalized.includes("lava cake")) {
    return getMenuItem("Chocolate Lava Cake");
  }
  if (normalized.includes("cake")) {
    return getMenuItem("Chocolate Cake");
  }
  if (normalized.includes("plates")) return getMenuItem("Plates");
  if (normalized.includes("spoons") || normalized.includes("cutlery")) return getMenuItem("Spoons");
  if (normalized.includes("tissues") || normalized.includes("napkins")) return getMenuItem("Tissues");
  if (normalized.includes("water bottle") || normalized.includes("bottle")) return getMenuItem("Water Bottle");

  return null;
}

function splitSegments(message: string) {
  return normalize(message)
    .replace(/\bthen\b/g, ",")
    .replace(/\band\b/g, ",")
    .replace(/&/g, ",")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
}

function extractQuantity(text: string) {
  const normalized = normalize(text);
  const digitMatch = normalized.match(/\b(\d+)\b/);
  if (digitMatch) return Math.max(1, Number(digitMatch[1]));

  const wordMap: Record<string, number> = {
    one: 1,
    two: 2,
    three: 3,
    four: 4,
    five: 5,
  };

  for (const [word, value] of Object.entries(wordMap)) {
    if (normalized.includes(` ${word} `) || normalized.startsWith(`${word} `)) {
      return value;
    }
  }

  return 1;
}

function getRelatedSuggestions(category: string) {
  const suggestions = MENU_ITEMS.filter((item) => item.category === category)
    .map((item) => item.name)
    .slice(0, 3);

  return suggestions;
}

function formatList(items: string[]) {
  if (items.length === 0) return "";
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`;
}

function comboPrice(comboKey: string) {
  const combo = COMBOS[comboKey];
  return combo.items.reduce((sum, name) => {
    const item = getMenuItem(name);
    return sum + (item?.price ?? 0);
  }, 0);
}

function getCombosUnderBudget(budget: number) {
  return Object.entries(COMBOS)
    .map(([key, combo]) => ({
      key,
      displayName: combo.displayName,
      aliases: combo.aliases,
      items: combo.items,
      price: Number(comboPrice(key).toFixed(2)),
    }))
    .filter((combo) => combo.price <= budget)
    .sort((a, b) => b.price - a.price);
}

function findComboFromText(text: string) {
  const normalized = normalize(text);

  for (const combo of Object.values(COMBOS)) {
    if (normalize(combo.displayName) === normalized) return combo;
    if (combo.aliases.some((alias) => normalize(alias) === normalized)) return combo;
  }

  for (const combo of Object.values(COMBOS)) {
    if (
      normalized.includes(normalize(combo.displayName)) ||
      combo.aliases.some((alias) => normalized.includes(normalize(alias)))
    ) {
      return combo;
    }
  }

  return null;
}

function findComboFromConversation(conversation: ChatTurn[]) {
  for (let i = conversation.length - 1; i >= 0; i -= 1) {
    const turn = conversation[i];
    if (turn.role !== "assistant") continue;

    const combo = findComboFromText(turn.content);
    if (combo) return combo;
  }

  return null;
}

function isMenuRequest(message: string) {
  const normalized = normalize(message);
  return includesAny(normalized, [
    "show me the menu",
    "give me the menu",
    "give me the items on menu",
    "items on menu",
    "menu items",
    "list the menu",
    "what is on the menu",
    "what is in the menu",
    "what are the menu items",
  ]);
}

function isIngredientRequest(message: string) {
  const normalized = normalize(message);

  if (
    normalized.includes("cart") ||
    normalized.includes("checkout") ||
    normalized.includes("order total")
  ) {
    return false;
  }

  return includesAny(normalized, [
    "ingredients",
    "ingredient",
    "what is in",
    "what s in",
    "what are in",
    "made of",
    "contains",
  ]);
}

function isClearCartRequest(message: string) {
  const normalized = normalize(message);
  return includesAny(normalized, [
    "empty the cart",
    "clear the cart",
    "make whole cart empty",
    "empty cart",
    "remove everything",
    "wipe the cart",
    "delete all items",
  ]);
}

function isComboBudgetRequest(message: string) {
  const normalized = normalize(message);
  return normalized.includes("combo") && includesAny(normalized, [
    "under",
    "below",
    "budget",
    "less than",
    "within",
  ]);
}

function extractBudget(message: string) {
  const normalized = normalize(message);
  const budgetMatch = normalized.match(
    /(?:under|below|within|budget(?: of)?|less than)\s*\$?\s*(\d+(?:\.\d+)?)/
  );
  if (budgetMatch) return Number(budgetMatch[1]);

  if (normalized.includes("combo")) {
    const moneyMatch = normalized.match(/\$\s*(\d+(?:\.\d+)?)/);
    if (moneyMatch) return Number(moneyMatch[1]);
  }

  return null;
}

function isAddIntent(message: string) {
  const normalized = normalize(message);
  return includesAny(normalized, ["add", "put", "include", "order", "need", "want", "more"]);
}

function isRemoveIntent(message: string) {
  const normalized = normalize(message);
  return includesAny(normalized, ["remove", "delete", "take out", "take away", "minus", "clear item"]);
}

function parseCartInput(raw: unknown): CartLine[] {
  if (!Array.isArray(raw)) return [];

  return raw
    .map((line: any) => ({
      name: String(line?.name || "").trim(),
      quantity: Math.max(0, Math.floor(Number(line?.quantity || 0))),
      price: Number(line?.price),
    }))
    .filter((line) => line.name.length > 0 && line.quantity > 0);
}

function isCartSummaryRequest(message: string) {
  const normalized = normalize(message);

  if (!normalized.includes("cart")) {
    return includesAny(normalized, [
      "what did i order",
      "show my order",
      "list my order",
    ]);
  }

  return includesAny(normalized, [
    "what is in my cart",
    "what s in my cart",
    "whats in my cart",
    "what is in the cart",
    "what s in the cart",
    "whats in the cart",
    "show my cart",
    "show me my cart",
    "what do i have in my cart",
    "what did i order",
    "cart summary",
    "my cart items",
    "list my cart",
    "tell me my cart",
    "see my cart",
    "view my cart",
  ]);
}

function isCartBudgetTrimRequest(message: string) {
  const normalized = normalize(message);
  const hasBudget = extractBudget(message) != null;
  const mentionsCart = includesAny(normalized, [
    "cart",
    "order",
    "total",
    "bill",
  ]);
  const wantsTrim = includesAny(normalized, [
    "remove",
    "trim",
    "reduce",
    "bring",
    "get",
    "make",
    "cut",
    "lower",
    "drop",
    "under",
    "below",
    "less than",
  ]);

  return hasBudget && mentionsCart && wantsTrim;
}

function isCheckoutRequest(message: string) {
  const normalized = normalize(message);
  return includesAny(normalized, [
    "checkout",
    "check out",
    "place order",
    "place my order",
    "complete order",
    "complete my order",
    "finish order",
    "finish my order",
    "pay now",
    "ready to pay",
  ]);
}

function isRecommendationRequest(message: string) {
  const normalized = normalize(message);
  return includesAny(normalized, [
    "healthy",
    "comforting",
    "comfort",
    "high calorie",
    "lactose intolerant",
    "dairy free",
    "period",
    "periods",
    "sweet",
    "spicy",
    "fresh",
    "light",
    "protein",
    "craving",
    "recommend",
    "suggest",
  ]);
}

function buildMenuListReply() {
  const groups = Array.from(
    MENU_ITEMS.reduce((map, item) => {
      if (!map.has(item.category)) map.set(item.category, []);
      map.get(item.category)!.push(item.name);
      return map;
    }, new Map<string, string[]>())
  )
    .map(([category, items]) => `${category}: ${items.join(", ")}`)
    .join("\n");

  return {
    reply: `Here are the items on the menu:\n${groups}`,
    actions: [{ type: "none" as const }],
    suggestions: MENU_ITEMS.slice(0, 3).map((item) => item.name),
  };
}

function buildIngredientReply(message: string) {
  const segments = splitSegments(message);
  const matches = unique(
    segments
      .map((segment) => getMenuItemByAliasText(segment)?.name)
      .filter(Boolean) as string[]
  ).slice(0, 3);

  if (matches.length === 0) {
    return {
      reply: "Sorry, I could not find that item in the menu.",
      actions: [{ type: "none" as const }],
      suggestions: MENU_ITEMS.slice(0, 3).map((item) => item.name),
    };
  }

  const parts = matches.map((name) => {
    const item = getMenuItem(name)!;
    return `${item.name}: ${item.ingredients.join(", ")}.`;
  });

  const firstCategory = getMenuItem(matches[0])?.category ?? "Burgers";

  return {
    reply: parts.join(" "),
    actions: [{ type: "none" as const }],
    suggestions: unique([
      ...matches,
      ...getRelatedSuggestions(firstCategory),
    ]).slice(0, 3),
  };
}

function buildComboBudgetReply(message: string) {
  const budget = extractBudget(message);

  if (budget == null || Number.isNaN(budget)) {
    return {
      reply: "Tell me a budget like $15 or $25 and I will build a combo for you.",
      actions: [{ type: "none" as const }],
      suggestions: ["Build a combo under $15", "Build a combo under $25", "Show me the menu"],
    };
  }

  const combos = getCombosUnderBudget(budget).slice(0, 3);

  if (combos.length === 0) {
    return {
      reply: `I could not find a combo under $${budget.toFixed(2)}.`,
      actions: [{ type: "none" as const }],
      suggestions: MENU_ITEMS.slice(0, 3).map((item) => item.name),
    };
  }

  const comboText = combos
    .map((combo) => `${combo.displayName} ($${combo.price.toFixed(2)})`)
    .join(", ");

  return {
    reply: `Here are combos under $${budget.toFixed(2)}: ${comboText}. Tap one to add it to your cart.`,
    actions: [{ type: "none" as const }],
    suggestions: combos.map((combo) => combo.displayName),
  };
}

function buildRecommendationReply(message: string) {
  const flavorPlan = buildFlavorRecommendationPlan(message, MENU_ITEMS);
  if (flavorPlan) return flavorPlan;

  const normalized = normalize(message);

  let picks: string[] = [];

  if (includesAny(normalized, ["lactose intolerant", "dairy free", "dairy-free"])) {
    picks = LACTOSE_FRIENDLY_ITEMS;
  } else if (includesAny(normalized, ["healthy", "fresh", "light"])) {
    picks = HEALTHY_ITEMS;
  } else if (includesAny(normalized, ["comfort", "comforting"])) {
    picks = COMFORT_ITEMS;
  } else if (includesAny(normalized, ["high calorie", "high-calorie", "heavy", "indulgent"])) {
    picks = HIGH_CALORIE_ITEMS;
  } else if (includesAny(normalized, ["spicy", "hot", "peri", "craving"])) {
    picks = SPICY_ITEMS;
  } else if (includesAny(normalized, ["sweet", "dessert", "cake"])) {
    picks = SWEET_ITEMS;
  } else if (includesAny(normalized, ["period", "periods"])) {
    picks = PERIOD_ITEMS;
  } else if (includesAny(normalized, ["protein"])) {
    picks = ["Grilled Chicken Salad", "Chicken Hakka Noodles", "Chicken Alfredo Pasta", "Classic Cheeseburger"];
  } else {
    picks = COMFORT_ITEMS;
  }

  const suggestions = unique(
    picks.filter((name) => itemExistsInMenu(name))
  ).slice(0, 3);

  if (suggestions.length === 0) {
    return {
      reply: "Sorry, I didn't get your order.",
      actions: [{ type: "none" as const }],
      suggestions: MENU_ITEMS.slice(0, 3).map((item) => item.name),
    };
  }

  return {
    reply: `Try ${formatList(suggestions)}.`,
    actions: [{ type: "none" as const }],
    suggestions,
  };
}

function buildAddReply(message: string, conversation: ChatTurn[]) {
  const normalized = normalize(message);

  const comboFromText = findComboFromText(message);
  const comboFromContext = findComboFromConversation(conversation);
  const combo = comboFromText ?? (includesAny(normalized, ["this combo", "that combo", "the combo", "add combo"]) ? comboFromContext : null);

  if (combo) {
    const comboItems = combo.items
      .map((name) => getMenuItem(name))
      .filter((item): item is MenuItem => Boolean(item));

    if (comboItems.length === 0) {
      return {
        reply: "Sorry, I didn't get your order.",
        actions: [{ type: "none" as const }],
        suggestions: MENU_ITEMS.slice(0, 3).map((item) => item.name),
      };
    }

    return {
      reply: `Added ${combo.displayName} to your cart.`,
      actions: [
        {
          type: "add_items" as const,
          items: comboItems.map((item) => ({
            name: item.name,
            quantity: 1,
          })),
        },
      ],
      suggestions: comboItems.map((item) => item.name).slice(0, 3),
    };
  }

  const partySize = extractPartySize(message);
  const mentioned = findMenuItemsMentionedInMessage(message, MENU_ITEMS);

  if (partySize && mentioned.length > 0) {
    const partyPlan = buildPartyMultiItemPlan(message, MENU_ITEMS);
    if (partyPlan) return partyPlan;
  }

  const segments = splitSegments(message);
  const fromSegments = segments
    .map((segment) => {
      const item = getMenuItemByAliasText(segment);
      if (!item) return null;
      return {
        name: item.name,
        quantity: extractQuantity(segment),
      };
    })
    .filter(Boolean) as { name: string; quantity: number }[];

  const fromMentioned =
    mentioned.length > 1
      ? mentioned.map((item) => ({
          name: item.name,
          quantity: partySize ?? extractQuantity(message),
        }))
      : [];

  const found = unique(
    [...fromSegments, ...fromMentioned].map(
      (entry) => `${entry.name}__${entry.quantity}`
    )
  ).map((entry) => {
    const [name, qty] = entry.split("__");
    return { name, quantity: Number(qty) || 1 };
  });

  if (found.length > 0) {
    return {
      reply: `Added ${found.map((entry) => `${entry.quantity} ${entry.name}${entry.quantity > 1 ? "s" : ""}`).join(", ")} to your cart.`,
      actions: [
        {
          type: "add_items" as const,
          items: found,
        },
      ],
      suggestions: found.map((entry) => entry.name).slice(0, 3),
    };
  }

  return {
    reply: "Sorry, I didn't get your order.",
    actions: [{ type: "none" as const }],
    suggestions: MENU_ITEMS.slice(0, 3).map((item) => item.name),
  };
}

function buildRemoveReply(message: string) {
  const normalized = normalize(message);

  if (includesAny(normalized, ["remove all", "delete all", "take out all", "clear all"])) {
    const combo = findComboFromText(message);
    if (combo) {
      return {
        reply: `Removed ${combo.displayName} from your cart.`,
        actions: [
          {
            type: "remove_items" as const,
            items: combo.items.map((name) => ({
              name,
              quantity: 999,
              removeAll: true,
            })),
          },
        ],
        suggestions: combo.items.slice(0, 3),
      };
    }

    const item = getMenuItemByAliasText(message);
    if (item) {
      return {
        reply: `Removed all ${item.name} from your cart.`,
        actions: [
          {
            type: "remove_items" as const,
            items: [{ name: item.name, quantity: 999, removeAll: true }],
          },
        ],
        suggestions: [item.name].concat(getRelatedSuggestions(item.category)).slice(0, 3),
      };
    }

    return {
      reply: "Your cart has been emptied.",
      actions: [{ type: "clear_cart" as const }],
      suggestions: MENU_ITEMS.slice(0, 3).map((item) => item.name),
    };
  }

  const segments = splitSegments(message);
  const found = unique(
    segments
      .map((segment) => {
        const item = getMenuItemByAliasText(segment);
        if (!item) return null;
        return {
          name: item.name,
          quantity: extractQuantity(segment),
        };
      })
      .filter(Boolean)
      .map((entry) => `${entry!.name}__${entry!.quantity}`)
  ).map((entry) => {
    const [name, qty] = entry.split("__");
    return { name, quantity: Number(qty) || 1 };
  });

  if (found.length > 0) {
    return {
      reply: `Removed ${found.map((entry) => `${entry.quantity} ${entry.name}${entry.quantity > 1 ? "s" : ""}`).join(", ")} from your cart.`,
      actions: [
        {
          type: "remove_items" as const,
          items: found.map((entry) => ({
            name: entry.name,
            quantity: entry.quantity,
            removeAll: false,
          })),
        },
      ],
      suggestions: found.map((entry) => entry.name).slice(0, 3),
    };
  }

  return {
    reply: "Sorry, I didn't get your order.",
    actions: [{ type: "none" as const }],
    suggestions: MENU_ITEMS.slice(0, 3).map((item) => item.name),
  };
}

function buildCartSummaryReply(cart: CartLine[]): ChatPlan {
  const summary = cartTools.get_cart(cart);

  if (summary.isEmpty) {
    return {
      reply: "Your cart is empty right now. Tell me what you would like to add.",
      actions: [{ type: "none" as const }],
      suggestions: ["Show me the menu", "Build a combo under $15", "Want something healthy?"],
    };
  }

  return {
    reply: `Here is your cart: ${cartTools.formatCartSummary(summary)}`,
    actions: [{ type: "none" as const }],
    suggestions: summary.lines.slice(0, 3).map((line) => line.name),
  };
}

function buildCartBudgetTrimReply(message: string, cart: CartLine[]): ChatPlan {
  const budget = extractBudget(message);

  if (budget == null || Number.isNaN(budget)) {
    return {
      reply: "Tell me a target total like $50 and I can trim your cart.",
      actions: [{ type: "none" as const }],
      suggestions: ["Bring my cart under $50", "What's in my cart?", "Show me the menu"],
    };
  }

  const summary = cartTools.get_cart(cart);

  if (summary.isEmpty) {
    return {
      reply: "Your cart is empty, so there is nothing to trim.",
      actions: [{ type: "none" as const }],
      suggestions: ["Show me the menu", "Build a combo under $15"],
    };
  }

  if (summary.subtotal <= budget) {
    return {
      reply: `Your cart is already under $${budget.toFixed(2)} at $${summary.subtotal.toFixed(2)}.`,
      actions: [{ type: "none" as const }],
      suggestions: ["What's in my cart?", "Checkout", "Show me the menu"],
    };
  }

  const trim = cartTools.trim_cart_to_budget(cart, budget);

  if (trim.removals.length === 0) {
    return {
      reply: `I could not trim your cart under $${budget.toFixed(2)}.`,
      actions: [{ type: "none" as const }],
      suggestions: ["What's in my cart?", "Show me the menu"],
    };
  }

  const removedText = trim.removals
    .map((entry) => `${entry.quantity} ${entry.name}${entry.quantity > 1 ? "s" : ""}`)
    .join(", ");

  return {
    reply: `I removed ${removedText} to bring your cart to $${trim.subtotalAfter.toFixed(2)} (under $${budget.toFixed(2)}).`,
    actions: [
      {
        type: "remove_items" as const,
        items: trim.removals.map((entry) => ({
          name: entry.name,
          quantity: entry.quantity,
          removeAll: false,
        })),
      },
    ],
    suggestions: ["What's in my cart?", "Checkout", "Show me the menu"],
  };
}

function buildCheckoutReply(cart: CartLine[]): ChatPlan {
  const result = cartTools.checkout(cart);

  if (!result.ok || !result.summary) {
    return {
      reply: result.reason || "Your cart is empty. Add items before checkout.",
      actions: [{ type: "none" as const }],
      suggestions: ["Show me the menu", "Build a combo under $15"],
    };
  }

  return {
    reply: `Ready to checkout: ${cartTools.formatCartSummary(result.summary)} Opening checkout for you.`,
    actions: [{ type: "checkout" as const }],
    suggestions: ["What's in my cart?", "Show me the menu"],
  };
}

function buildFallbackReply() {
  return {
    reply: "Sorry, I didn't get your order.",
    actions: [{ type: "none" as const }],
    suggestions: [
      "What's in my cart?",
      "Build a combo under $15",
      "Show me the menu",
    ],
  };
}

function buildPlan(
  message: string,
  conversation: ChatTurn[],
  cart: CartLine[]
): ChatPlan {
  const trimmed = message.trim();

  if (!trimmed) return buildFallbackReply();

  if (isCartSummaryRequest(trimmed)) return buildCartSummaryReply(cart);
  if (isCheckoutRequest(trimmed)) return buildCheckoutReply(cart);

  const budgetTrimPlan = buildExpandedBudgetTrimPlan(trimmed, cart, cartTools);
  if (isExpandedBudgetTrimRequest(trimmed) && budgetTrimPlan) {
    return budgetTrimPlan;
  }

  const removeCategoryPlan = buildRemoveCategoryFromCartPlan(
    trimmed,
    cart,
    MENU_ITEMS,
    cartTools
  );
  if (isRemoveCategoryFromCartRequest(trimmed) && removeCategoryPlan) {
    return removeCategoryPlan;
  }

  const partyMultiPlan = buildPartyMultiItemPlan(trimmed, MENU_ITEMS);
  if (isPartyMultiItemAddRequest(trimmed, MENU_ITEMS) && partyMultiPlan) {
    return partyMultiPlan;
  }

  const partyPizzaPlan = buildPartyPizzaPlan(trimmed, MENU_ITEMS);
  if (isPartyPizzaRequest(trimmed) && partyPizzaPlan) {
    return partyPizzaPlan;
  }

  if (isFlavorPreferenceRequest(trimmed)) {
    const flavorPlan = buildFlavorRecommendationPlan(trimmed, MENU_ITEMS);
    if (flavorPlan) return flavorPlan;
  }

  if (isMenuRequest(trimmed)) return buildMenuListReply();
  if (isIngredientRequest(trimmed)) return buildIngredientReply(trimmed);
  if (isClearCartRequest(trimmed)) {
    return {
      reply: "Your cart has been emptied.",
      actions: [{ type: "clear_cart" as const }],
      suggestions: MENU_ITEMS.slice(0, 3).map((item) => item.name),
    };
  }
  if (isComboBudgetRequest(trimmed)) return buildComboBudgetReply(trimmed);
  if (isRecommendationRequest(trimmed)) return buildRecommendationReply(trimmed);

  const normalized = normalize(trimmed);
  const comboExact = findComboFromText(trimmed);
  const isDirectComboTap =
    comboExact !== null &&
    (normalized === normalize(comboExact.displayName) ||
      comboExact.aliases.some((alias) => normalize(alias) === normalized) ||
      includesAny(normalized, ["add", "put", "include", "order"]) ||
      normalized === normalize(comboExact.displayName));

  if (isDirectComboTap) {
    return buildAddReply(trimmed, conversation);
  }

  if (isAddIntent(trimmed)) return buildAddReply(trimmed, conversation);
  if (isRemoveIntent(trimmed)) return buildRemoveReply(trimmed);

  return buildFallbackReply();
}

function handleChat(req: express.Request, res: express.Response) {
  const message = String(req.body?.message || "").trim();
  const conversationInput = Array.isArray(req.body?.conversation)
    ? req.body.conversation
    : [];
  const cart = parseCartInput(req.body?.cart);

  const conversation: ChatTurn[] = conversationInput
    .map((turn: any) => ({
      role: turn?.role === "assistant" ? "assistant" : "user",
      content: String(turn?.content || ""),
    }))
    .filter((turn) => turn.content.trim().length > 0)
    .slice(-12);

  const plan = buildPlan(message, conversation, cart);

  res.json({
    reply: plan.reply,
    message: plan.reply,
    text: plan.reply,
    assistant_message: plan.reply,
    actions: plan.actions,
    suggestions: plan.suggestions.slice(0, 3),
  });
}

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.get("/menu", (_req, res) => {
  res.json({
    items: MENU_ITEMS.map((item) => ({
      id: item.id,
      name: item.name,
      category: item.category,
      price: item.price,
    })),
  });
});

app.post("/get-cart", (req, res) => {
  const cart = parseCartInput(req.body?.cart);
  const summary = cartTools.get_cart(cart);

  res.json({
    summary,
    reply: cartTools.formatCartSummary(summary),
  });
});

app.post("/update-cart", (req, res) => {
  const message = String(req.body?.message || "").trim();
  const conversationInput = Array.isArray(req.body?.conversation)
    ? req.body.conversation
    : [];
  const cart = parseCartInput(req.body?.cart);

  const conversation: ChatTurn[] = conversationInput
    .map((turn: any) => ({
      role: turn?.role === "assistant" ? "assistant" : "user",
      content: String(turn?.content || ""),
    }))
    .filter((turn) => turn.content.trim().length > 0)
    .slice(-12);

  const plan = buildPlan(message, conversation, cart);

  res.json({
    reply: plan.reply,
    actions: plan.actions,
    suggestions: plan.suggestions.slice(0, 3),
    cart: cartTools.get_cart(cart),
  });
});

app.post("/checkout", (req, res) => {
  const cart = parseCartInput(req.body?.cart);
  const result = cartTools.checkout(cart);

  if (!result.ok || !result.summary) {
    res.status(400).json({
      ok: false,
      reason: result.reason || "Cart is empty.",
    });
    return;
  }

  res.json({
    ok: true,
    summary: result.summary,
    reply: `Order ready: ${cartTools.formatCartSummary(result.summary)}`,
    action: { type: "checkout" },
  });
});

app.post("/chat", handleChat);
app.post("/parse-order", handleChat);

app.listen(PORT, "0.0.0.0", () => {
  console.log(`API running on http://localhost:${PORT}`);
});