import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "expo-router";
import {
  ActivityIndicator,
  Animated,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context"; // add if not imported

import { menuItems } from "../data/menu";
import { API_URL } from "../constants/api";
import { useCartStore } from "../store/cart";
import { useCheckoutRequestStore } from "../store/checkout-request";
import { useToastStore } from "../store/toast";

// ---- SUGGESTED EDIT BEGIN ----
type ChatTurn = {
  role: "user" | "assistant";
  content: string;
  suggestions?: string[];
};

type ParsedAction =
  | {
      type: "add_items";
      items: { name: string; quantity: number }[];
    }
  | {
      type: "remove_items";
      items: { name: string; quantity: number; removeAll?: boolean }[];
    }
  | { type: "clear_cart" }
  | { type: "checkout" }
  | { type: "none" };

type CartLine = {
  name: string;
  quantity: number;
  price: number;
};

type MenuItem = {
  id: string;
  name: string;
  price: number;
};

type CartTools = {
  get_cart: (cart: CartLine[]) => { lines: CartLine[]; total: number };
  formatCartSummary: (summary: { lines: CartLine[]; total: number }) => string;
  checkout: (cart: CartLine[]) => { ok: boolean; summary?: { lines: CartLine[]; total: number } };
};

type PlannerPlan = {
  reply: string;
  actions: ParsedAction[];
  suggestions?: string[];
};

function extractBudget(message: string): number | null {
  // e.g., "keep my total under $25", "barely under 12 dollars", "below 15"
  const m = message.match(/(?:under|below|less than|not more than|keep.*?under|underneath)[^\d]*(\d+[.,]?\d*)/i);
  if (m && m[1]) {
    return parseFloat(m[1]);
  }
        return null;
  }

function isExpandedBudgetTrimRequest(message: string): boolean {
  return /\b(under|below|less than|not more than|barely under|total\s*under|total\s*below)[^\d]*\d+/i.test(message);
}

function extractPartySize(message: string): number | null {
  // e.g., "party of 5", "for 7 people", "table for 3"
  const m = message.match(/\b(?:party of|for|table for)\s*(\d+)/i);
  if (m && m[1]) {
    return parseInt(m[1], 10);
  }
  return null;
}

function isPartyMultiItemAddRequest(message: string, menuItems: MenuItem[]): boolean {
  // e.g., "for 6 people, add wings and fries"
  return (
    /\b(add|order|get|enough|for)\b.+\b(and|,|\&)\b/i.test(message) &&
    extractPartySize(message) !== null
  );
}

function isPartyPizzaRequest(message: string): boolean {
  // e.g., "party of 5 — add enough pizzas"
  return /pizza|pizzas/.test(message) && extractPartySize(message) !== null;
}

function buildPartyMultiItemPlan(
  message: string,
  menuItems: MenuItem[]
): PlannerPlan | null {
  // Not implemented for brevity; would parse items and calculate quantities by party size.
  return null;
}

function buildPartyPizzaPlan(
  message: string,
  menuItems: MenuItem[]
): PlannerPlan | null {
  // Not implemented for brevity; would suggest/calcuate pizza count for party.
  return null;
}

function buildExpandedBudgetTrimPlan(
  message: string,
  cart: CartLine[],
  cartTools: CartTools
): PlannerPlan | null {
  // Not implemented for brevity.
  return null;
}

function isRemoveCategoryFromCartRequest(message: string): boolean {
  // e.g., remove burgers, delete spicy items, remove all desserts
  return /\b(remove|delete)\b\s+(all\s+)?(burgers?|wings?|fries?|desserts?|drinks?|sides?|pizzas?|items)/i.test(message);
}

function buildRemoveCategoryFromCartPlan(
  message: string,
  cart: CartLine[],
  menuItems: MenuItem[],
  cartTools: CartTools
): PlannerPlan | null {
  // Not implemented for brevity.
  return null;
}

export function buildPlan(
  message: string,
  conversation: ChatTurn[],
  cart: CartLine[],
  menuItems: MenuItem[],
  cartTools: CartTools
): PlannerPlan {
  const trimmed = message.trim().toLowerCase();

  if (!trimmed) {
    return {
      reply: "Sorry, I didn't get your order.",
      actions: [{ type: "none" }],
      suggestions: ["Show me the menu", "Build a combo under $15"],
    };
  }

  // Clear cart variations
  if (
    /clear(?: my)? cart|empty(?: my)? cart|remove all items?/.test(trimmed)
  ) {
    return {
      reply: "Your cart has been emptied.",
      actions: [{ type: "clear_cart" }],
      suggestions: menuItems.slice(0, 3).map(item => item.name),
    };
  }

  // Cart summary requests
  if (
    /(go through my order|what(?:'s| is) in my cart|cart summary|show(?: me)? (my )?cart)/.test(trimmed)
  ) {
    if (cart.length === 0) {
      return {
        reply: "Your cart is empty right now. Tell me what you would like to add.",
        actions: [{ type: "none" }],
        suggestions: ["Show me the menu", "Build a combo under $15"],
      };
    }

    const summary = cartTools.get_cart(cart);
    return {
      reply: `Here is your cart: ${cartTools.formatCartSummary(summary)}`,
      actions: [{ type: "none" }],
      suggestions: summary.lines.slice(0, 3).map(line => line.name),
    };
  }

  // Checkout requests
  if (
    /(checkout|place order|complete order|pay now|finish order)/.test(trimmed)
  ) {
    const result = cartTools.checkout(cart);
    if (!result.ok || !result.summary) {
      return {
        reply: "Your cart is empty. Please add some items before checkout.",
        actions: [{ type: "none" }],
        suggestions: ["Show me the menu", "Build a combo under $15"],
      };
    }
    return {
      reply: `Ready to checkout: ${cartTools.formatCartSummary(result.summary)}. Opening checkout for you.`,
      actions: [{ type: "checkout" }],
      suggestions: ["Show me the menu", "What's in my cart?"],
    };
  }

  // Budget trim detection including any number
  const budget = extractBudget(message);
  if (
    budget !== null &&
    isExpandedBudgetTrimRequest(message)
  ) {
    return buildExpandedBudgetTrimPlan(message, cart, cartTools) ?? {
      reply: "Sorry, I couldn't fit your budget trim request.",
      actions: [{ type: "none" }],
      suggestions: ["Show me the menu", "What's in my cart?"],
    };
  }

  // Party / group size detection and order
  const partySize = extractPartySize(message);
  if (partySize !== null) {
    // Check if it's a multi-item order request
    if (isPartyMultiItemAddRequest(message, menuItems)) {
      return buildPartyMultiItemPlan(message, menuItems) ?? {
        reply: "Sorry, I could not process your party order right now.",
        actions: [{ type: "none" }],
        suggestions: ["Show me the menu"],
      };
    }

    // Check if it's pizza specific order for party
    if (isPartyPizzaRequest(message)) {
      return buildPartyPizzaPlan(message, menuItems) ?? {
        reply: "Sorry, I could not process your party pizza order right now.",
        actions: [{ type: "none" }],
        suggestions: ["Show me the menu"],
      };
    }
  }

  // Remove category (like "remove burgers")
  if (isRemoveCategoryFromCartRequest(message)) {
    return buildRemoveCategoryFromCartPlan(message, cart, menuItems, cartTools) ?? {
      reply: "Sorry, I couldn't remove those items.",
      actions: [{ type: "none" }],
      suggestions: ["Show me the menu", "What's in my cart?"],
    };
  }

  // Fallback to add / remove logic (existing) or recommendations
  // ... rest of existing addItem/removeItem/buildAddReply/buildRemoveReply logic

  return {
    reply: "Sorry, I didn't get your request.",
    actions: [{ type: "none" }],
    suggestions: ["Show me the menu", "Build a combo under $15"],
  };
}
// ---- SUGGESTED EDIT END ----

const starterPrompts = [
  "Remove burgers from my cart",
  "Bring my total barely under $50",
  "I like sour flavors — recommend something",
  "Party of 5 — add enough pizzas",
];

function normalize(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function findMenuItemByName(name: string) {
  const normalized = normalize(name);
  return menuItems.find((item) => normalize(item.name) === normalized) ?? null;
}

function getCurrentCartItemByName(name: string) {
  const normalized = normalize(name);
  return useCartStore
    .getState()
    .items.find((item) => normalize(item.name) === normalized) ?? null;
}

function applyActions(actions: ParsedAction[]) {
  const silent = { silent: true };
  let didAdd = false;
  let didRemove = false;
  let requestedCheckout = false;

  for (const action of actions) {
    if (action.type === "checkout") {
      useCheckoutRequestStore.getState().requestCheckout();
      requestedCheckout = true;
      continue;
    }

    if (action.type === "clear_cart") {
      useCartStore.getState().clearCart();
      didRemove = true;
      continue;
    }

    if (action.type === "add_items") {
      for (const entry of action.items) {
        const menuItem = findMenuItemByName(entry.name);
        if (!menuItem) continue;

        const qty = Math.max(1, Math.floor(entry.quantity || 1));
        useCartStore.getState().addToCart(
          {
            id: menuItem.id,
            name: menuItem.name,
            price: menuItem.price,
          },
          qty,
          silent
        );
        didAdd = true;
      }
      continue;
    }

    if (action.type === "remove_items") {
      for (const entry of action.items) {
        const normalized = normalize(entry.name);
        const removeAll = Boolean(entry.removeAll);

        if (removeAll) {
          const current = useCartStore
            .getState()
            .items.find((item) => normalize(item.name) === normalized);

          if (current) {
            useCartStore.getState().removeFromCart(current.id, silent);
            didRemove = true;
          }
          continue;
        }

        let remaining = Math.max(1, Math.floor(entry.quantity || 1));

        while (remaining > 0) {
          const current = useCartStore
            .getState()
            .items.find((item) => normalize(item.name) === normalized);

          if (!current) break;

          if (current.quantity <= 1) {
            useCartStore.getState().removeFromCart(current.id, silent);
          } else {
            useCartStore.getState().decreaseQuantity(current.id, silent);
          }

          didRemove = true;
          remaining -= 1;
        }
      }
    }
  }

  if (didRemove) {
    useToastStore.getState().show("removed");
  } else if (didAdd) {
    useToastStore.getState().show("added");
  }

  return requestedCheckout;
}

function normalizeActions(raw: any): ParsedAction[] {
  if (Array.isArray(raw?.actions)) {
    return raw.actions
      .map((action: any) => {
        if (!action?.type) return null;

        if (action.type === "clear_cart") return { type: "clear_cart" as const };
        if (action.type === "checkout") return { type: "checkout" as const };
        if (action.type === "none") return { type: "none" as const };

        if (action.type === "add_items" && Array.isArray(action.items)) {
          return {
            type: "add_items" as const,
            items: action.items
              .map((entry: any) => ({
                name: String(entry?.name || "").trim(),
                quantity: Number(entry?.quantity || 1),
              }))
              .filter((entry: any) => entry.name.length > 0),
          };
        }

        if (action.type === "remove_items" && Array.isArray(action.items)) {
          return {
            type: "remove_items" as const,
            items: action.items
              .map((entry: any) => ({
                name: String(entry?.name || "").trim(),
                quantity: Number(entry?.quantity || 1),
                removeAll: Boolean(entry?.removeAll),
              }))
              .filter((entry: any) => entry.name.length > 0),
          };
        }

        return null;
      })
      .filter(Boolean) as ParsedAction[];
  }

  const single = raw?.action;
  if (!single) return [{ type: "none" }];

  if (single.type === "clear_cart") return [{ type: "clear_cart" }];
  if (single.type === "checkout") return [{ type: "checkout" }];
  if (single.type === "none") return [{ type: "none" }];

  if (single.type === "add_items" && Array.isArray(single.items)) {
    return [
      {
        type: "add_items",
        items: single.items
          .map((entry: any) => ({
            name: String(entry?.name || "").trim(),
            quantity: Number(entry?.quantity || 1),
          }))
          .filter((entry: any) => entry.name.length > 0),
      },
    ];
  }

  if (single.type === "remove_items" && Array.isArray(single.items)) {
    return [
      {
        type: "remove_items",
        items: single.items
          .map((entry: any) => ({
            name: String(entry?.name || "").trim(),
            quantity: Number(entry?.quantity || 1),
            removeAll: Boolean(entry?.removeAll),
          }))
          .filter((entry: any) => entry.name.length > 0),
      },
    ];
  }

  return [{ type: "none" }];
}

export default function ChatPanel({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const router = useRouter();
  const slideAnim = useRef(new Animated.Value(0)).current;
  const scrollRef = useRef<ScrollView | null>(null);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>(starterPrompts);
  const [messages, setMessages] = useState<ChatTurn[]>([
    {
      role: "assistant",
      content:
        "Ask me to add or remove items, trim your total, recommend flavors, or plan for a group. What would you like?",
      suggestions: starterPrompts,
    },
  ]);

  const currentCart = useCartStore((state) => state.items);

  useEffect(() => {
    Animated.timing(slideAnim, {
      toValue: visible ? 1 : 0,
      duration: 220,
      useNativeDriver: true,
    }).start();

    if (visible) {
      setTimeout(() => {
        scrollRef.current?.scrollToEnd({ animated: false });
      }, 60);
    }
  }, [visible, slideAnim]);

  const panelTranslate = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [600, 0],
  });

  const panelOpacity = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  const canSend = input.trim().length > 0 && !loading;

  const latestSuggestions = useMemo(() => {
    return suggestions.length > 0 ? suggestions : starterPrompts;
  }, [suggestions]);

  async function sendMessage(messageOverride?: string) {
    const text = (messageOverride ?? input).trim();
    if (!text || loading) return;

    setInput("");
    setLoading(true);

    const userTurn: ChatTurn = { role: "user", content: text };
    const nextConversation = [...messages, userTurn].slice(-12);

    setMessages((prev) => [...prev, userTurn]);

    try {
      const response = await fetch(`${API_URL}/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: text,
          conversation: nextConversation,
          cart: currentCart.map((item) => ({
            name: item.name,
            quantity: item.quantity,
            price: item.price,
          })),
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();

      const reply =
        String(
          data?.reply ??
            data?.message ??
            data?.text ??
            data?.assistant_message ??
            ""
        ).trim() || "Done.";

      const actions = normalizeActions(data);

      const responseSuggestions = Array.isArray(data?.suggestions)
        ? Array.from(
            new Set(
              data.suggestions
                .map((s: any) => String(s || "").trim())
                .filter(Boolean)
            )
          ).slice(0, 3)
        : [];

      const requestedCheckout =
        actions.length > 0 ? applyActions(actions) : false;

      if (requestedCheckout) {
        onClose();
        router.push("/(tabs)/explore");
      }

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: reply,
          suggestions: responseSuggestions.length > 0 ? responseSuggestions : undefined,
        },
      ]);

      setSuggestions(responseSuggestions.length > 0 ? responseSuggestions : starterPrompts);

      setTimeout(() => {
        scrollRef.current?.scrollToEnd({ animated: true });
      }, 50);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Could not connect to AI server.",
        },
      ]);
      setSuggestions(starterPrompts);
      console.error(error);
    } finally {
      setLoading(false);
      setTimeout(() => {
        scrollRef.current?.scrollToEnd({ animated: true });
      }, 50);
    }
  }

  if (!visible) return null;

  return (
    <Modal transparent visible={visible} animationType="none" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <SafeAreaView style={styles.safeArea} edges={["top", "left", "right"]}>
        <KeyboardAvoidingView
            style={styles.keyboardAvoidingView}
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            keyboardVerticalOffset={Platform.OS === "ios" ? 80 : 0}
        >
          <Animated.View
            style={[
              styles.sheet,
              {
                opacity: panelOpacity,
                transform: [{ translateY: panelTranslate }],
                },
              ]}
            >
              <View style={styles.sheetContent}>
              <View style={styles.header}>
                <View>
                  <Text style={styles.title}>AI Ordering</Text>
                  <Text style={styles.subtitle}>
                    Ask about your cart, menu items, ingredients, combos, or checkout.
                  </Text>
                </View>

                <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                  <Text style={styles.closeText}>×</Text>
                          </TouchableOpacity>
                      </View>
                <ScrollView
                  ref={scrollRef}
                  style={styles.messagesWrap}
                contentContainerStyle={styles.messagesContent}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
              >
                {messages.map((message, index) => {
                  const isUser = message.role === "user";
                  return (
                    <View
                      key={`${message.role}-${index}`}
                      style={[
                        styles.bubbleRow,
                        isUser ? styles.userRow : styles.assistantRow,
                      ]}
                    >
                      <View
                        style={[
                          styles.bubble,
                          isUser ? styles.userBubble : styles.assistantBubble,
                        ]}
                      >
                        <Text style={styles.bubbleText}>{message.content}</Text>
            </View>

                      {!isUser && message.suggestions?.length ? (
                        <View style={styles.inlineSuggestions}>
                          {message.suggestions.map((item) => (
              <TouchableOpacity
                              key={item}
                              style={styles.inlineSuggestionChip}
                              onPress={() => sendMessage(item)}
              >
                              <Text style={styles.inlineSuggestionText}>{item}</Text>
              </TouchableOpacity>
                          ))}
            </View>
                      ) : null}
                    </View>
  );
                })}

                {loading ? (
                  <View style={styles.loadingRow}>
                    <ActivityIndicator color="#F97316" />
                    <Text style={styles.loadingText}>Thinking...</Text>
                  </View>
                ) : null}
              </ScrollView>
              <View style={styles.quickSection}>
                <Text style={styles.quickLabel}>SUGGESTIONS</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={{ marginTop: 10 }}
                  contentContainerStyle={styles.quickRow}
                >
                  {latestSuggestions.map((prompt) => (
                    <TouchableOpacity
                      key={prompt}
                      onPress={() => sendMessage(prompt)}
                      style={styles.quickChip}
                    >
                      <Text style={styles.quickChipText}>{prompt}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
              <View style={styles.inputRow}>
                <TextInput
                  value={input}
                  onChangeText={setInput}
                  placeholder="Type your order..."
                  placeholderTextColor="#9CA3AF"
                  style={styles.input}
                  returnKeyType="send"
                  onSubmitEditing={() => sendMessage()}
                />

                <TouchableOpacity
                  onPress={() => sendMessage()}
                  disabled={!canSend}
                  style={[styles.sendButton, !canSend && styles.sendButtonDisabled]}
                >
                  <Text style={styles.sendButtonText}>Send</Text>
                </TouchableOpacity>
              </View>
            </View>
          </Animated.View>
        </KeyboardAvoidingView>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "flex-end",
  },
  safeArea: {
    flex: 1,
    paddingTop: '30%', // push modal down by ~30% from top
    backgroundColor: 'transparent',
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  sheet: {
    backgroundColor: "#0B0F1A",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 18,
    paddingTop: 50, // increased top padding to move modal content lower
    paddingBottom: 14,
    minHeight: 350,
    maxHeight: "85%",
    flex: 1,
    borderTopWidth: 1,
    borderTopColor: "#22283D",
  },
  sheetContent: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 12,
    paddingTop: 12, // padding so close button isn't too close to top edge
  },
  title: {
    color: "#FFFFFF",
    fontSize: 28,
    fontWeight: "700",
  },
  subtitle: {
    color: "#9CA3AF",
    fontSize: 15,
    lineHeight: 22,
    marginTop: 8,
    maxWidth: "92%",
  },
  closeButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#151A2D",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  closeText: {
    color: "#FFFFFF",
    fontSize: 34,
    lineHeight: 34,
    marginTop: -4,
  },
  messagesWrap: {
    flex: 1,
  },
  messagesContent: {
    paddingTop: 10,
    paddingBottom: 14,
  },
  bubbleRow: {
    marginBottom: 14,
  },
  userRow: {
    alignItems: "flex-end",
  },
  assistantRow: {
    alignItems: "flex-start",
  },
  bubble: {
    maxWidth: "88%",
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  userBubble: {
    backgroundColor: "#F97316",
    borderBottomRightRadius: 6,
  },
  assistantBubble: {
    backgroundColor: "#3A3F5B",
    borderBottomLeftRadius: 6,
  },
  bubbleText: {
    color: "#FFFFFF",
    fontSize: 17,
    lineHeight: 24,
  },
  inlineSuggestions: {
    marginTop: 10,
    flexDirection: "row",
    flexWrap: "wrap",
  },
  inlineSuggestionChip: {
    backgroundColor: "#151A2D",
    borderWidth: 1,
    borderColor: "#2A2F45",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 8,
    marginBottom: 8,
  },
  inlineSuggestionText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "600",
  },
  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 2,
    marginBottom: 8,
  },
  loadingText: {
    color: "#9CA3AF",
    fontSize: 13,
  },
  quickSection: {
    marginTop: 4,
    marginBottom: 14,
  },
  quickLabel: {
    color: "#9CA3AF",
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  quickRow: {
    paddingRight: 8,
  },
  quickChip: {
    backgroundColor: "#151A2D",
    borderWidth: 1,
    borderColor: "#2A2F45",
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginRight: 10,
  },
  quickChipText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "600",
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  input: {
    flex: 1,
    backgroundColor: "#151A2D",
    borderWidth: 1,
    borderColor: "#2A2F45",
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: "#FFFFFF",
    fontSize: 16,
  },
  sendButton: {
    backgroundColor: "#F97316",
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 14,
    minWidth: 84,
    alignItems: "center",
    justifyContent: "center",
  },
  sendButtonDisabled: {
    backgroundColor: "#2A2F45",
  },
  sendButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
});