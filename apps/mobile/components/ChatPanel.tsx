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

import { menuItems } from "../data/menu";
import { API_URL } from "../constants/api";
import { useCartStore } from "../store/cart";
import { useCheckoutRequestStore } from "../store/checkout-request";
import { useToastStore } from "../store/toast";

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

type ChatPanelProps = {
  visible: boolean;
  onClose: () => void;
};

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

export default function ChatPanel({ visible, onClose }: ChatPanelProps) {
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

        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.keyboardWrap}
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
          </Animated.View>
        </KeyboardAvoidingView>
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
  keyboardWrap: {
    width: "100%",
  },
  sheet: {
    backgroundColor: "#0B0F1A",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 14,
    minHeight: "74%",
    borderTopWidth: 1,
    borderTopColor: "#22283D",
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 12,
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