import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
} from "react-native";

import { API_URL } from "../constants/api";
import { useCartStore } from "../store/cart";

type Message = {
  id: string;
  role: "user" | "assistant";
  text: string;
};

type ActionHistoryItem = {
  id: string;
  title: string;
  detail: string;
};

const quickPrompts = [
  "make it healthier",
  "high protein meal",
  "build me a combo under $15",
  "add my usual order",
  "I want something spicy",
  "I want something light",
  "I want comfort food",
];

export default function ChatPanel() {
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      role: "assistant",
      text: "Try saying: Add two burgers and fries.",
    },
  ]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [memoryHint, setMemoryHint] = useState("");
  const [nutritionNote, setNutritionNote] = useState("");
  const [comboNote, setComboNote] = useState("");
  const [actionHistory, setActionHistory] = useState<ActionHistoryItem[]>([]);

  const addToCart = useCartStore((state) => state.addToCart);
  const removeFromCart = useCartStore((state) => state.removeFromCart);
  const clearCart = useCartStore((state) => state.clearCart);

  const applyAction = (action: any) => {
    if (action.type === "add_item") {
      const item =
        action.name === "Spicy Chicken Burger"
          ? { id: "1", name: "Spicy Chicken Burger", price: 12.99 }
          : action.name === "Cajun Fries"
          ? { id: "2", name: "Cajun Fries", price: 5.99 }
          : { id: "3", name: "Sparkling Lime Water", price: 3.99 };

      for (let i = 0; i < (action.quantity || 1); i++) {
        addToCart(item);
      }
    }

    if (action.type === "remove_item") {
      if (action.name === "Spicy Chicken Burger") removeFromCart("1");
      if (action.name === "Cajun Fries") removeFromCart("2");
      if (action.name === "Sparkling Lime Water") removeFromCart("3");
    }

    if (action.type === "update_quantity") {
      if (action.name === "Spicy Chicken Burger") {
        removeFromCart("1");
        for (let i = 0; i < (action.quantity || 1); i++) {
          addToCart({ id: "1", name: "Spicy Chicken Burger", price: 12.99 });
        }
      }

      if (action.name === "Cajun Fries") {
        removeFromCart("2");
        for (let i = 0; i < (action.quantity || 1); i++) {
          addToCart({ id: "2", name: "Cajun Fries", price: 5.99 });
        }
      }

      if (action.name === "Sparkling Lime Water") {
        removeFromCart("3");
        for (let i = 0; i < (action.quantity || 1); i++) {
          addToCart({ id: "3", name: "Sparkling Lime Water", price: 3.99 });
        }
      }
    }

    if (action.type === "clear_cart") {
      clearCart();
    }
  };

  const buildActionHistory = (data: any) => {
    const nextItems: ActionHistoryItem[] = [];

    if (data.intent) {
      nextItems.push({
        id: `${Date.now()}-intent`,
        title: "Intent",
        detail: data.intent,
      });
    }

    if (Array.isArray(data.actions) && data.actions.length > 0) {
      nextItems.push({
        id: `${Date.now()}-actions`,
        title: "Actions",
        detail: data.actions
          .map((action: any) => {
            if (action.type === "add_item") {
              return `Add ${action.quantity || 1}x ${action.name}`;
            }
            if (action.type === "remove_item") {
              return `Remove ${action.name}`;
            }
            if (action.type === "update_quantity") {
              return `Set ${action.name} quantity to ${action.quantity}`;
            }
            if (action.type === "clear_cart") {
              return "Clear cart";
            }
            return action.type;
          })
          .join(" • "),
      });
    }

    if (data.memoryHint) {
      nextItems.push({
        id: `${Date.now()}-memory`,
        title: "Memory",
        detail: data.memoryHint,
      });
    }

    if (data.nutritionNote) {
      nextItems.push({
        id: `${Date.now()}-nutrition`,
        title: "Nutrition",
        detail: data.nutritionNote,
      });
    }

    if (data.comboNote) {
      nextItems.push({
        id: `${Date.now()}-combo`,
        title: "Combo",
        detail: data.comboNote,
      });
    }

    setActionHistory(nextItems);
  };

  const sendMessage = async (textOverride?: string) => {
    const finalText = textOverride ?? input;
    if (!finalText.trim() || isLoading) return;

    setIsLoading(true);
    setSuggestions([]);
    setMemoryHint("");
    setNutritionNote("");
    setComboNote("");

    setMessages((prev) => [
      ...prev,
      {
        id: Date.now().toString(),
        role: "user",
        text: finalText,
      },
    ]);

    setInput("");

    try {
      const response = await fetch(`${API_URL}/parse-order`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: finalText,
        }),
      });

      const data = await response.json();

      if (data.actions) {
        data.actions.forEach((action: any) => applyAction(action));
      }

      if (data.suggestions && Array.isArray(data.suggestions)) {
        setSuggestions(data.suggestions);
      }

      if (data.memoryHint) {
        setMemoryHint(data.memoryHint);
      }

      if (data.nutritionNote) {
        setNutritionNote(data.nutritionNote);
      }

      if (data.comboNote) {
        setComboNote(data.comboNote);
      }

      buildActionHistory(data);

      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: "assistant",
          text: data.assistantMessage || "Updated your cart.",
        },
      ]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: "assistant",
          text: "Could not connect to AI server.",
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={{ marginTop: 30, marginBottom: 40 }}>
      <Text
        style={{
          color: "#FFFFFF",
          fontSize: 28,
          fontWeight: "700",
          marginBottom: 16,
        }}
      >
        AI Ordering
      </Text>

      <View
        style={{
          backgroundColor: "#151A2D",
          borderRadius: 24,
          padding: 18,
        }}
      >
        <ScrollView
          style={{ maxHeight: 360 }}
          showsVerticalScrollIndicator={false}
        >
          <View style={{ marginBottom: 14 }}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {quickPrompts.map((prompt) => (
                <TouchableOpacity
                  key={prompt}
                  onPress={() => sendMessage(prompt)}
                  style={{
                    backgroundColor: "#0B0F1A",
                    borderWidth: 1,
                    borderColor: "#2A2F45",
                    paddingHorizontal: 14,
                    paddingVertical: 10,
                    borderRadius: 999,
                    marginRight: 10,
                  }}
                  disabled={isLoading}
                >
                  <Text style={{ color: "#FFFFFF", fontSize: 13 }}>
                    {prompt}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {isLoading ? (
            <View
              style={{
                backgroundColor: "#2A2F45",
                padding: 14,
                borderRadius: 18,
                marginBottom: 12,
                alignSelf: "flex-start",
              }}
            >
              <Text style={{ color: "#FFFFFF", fontSize: 15 }}>
                AI is thinking...
              </Text>
            </View>
          ) : null}

          {actionHistory.length > 0 ? (
            <View
              style={{
                backgroundColor: "#0B0F1A",
                borderWidth: 1,
                borderColor: "#2A2F45",
                padding: 14,
                borderRadius: 18,
                marginBottom: 12,
              }}
            >
              <Text
                style={{
                  color: "#F97316",
                  fontWeight: "700",
                  marginBottom: 8,
                }}
              >
                Action History
              </Text>

              {actionHistory.map((item) => (
                <View key={item.id} style={{ marginBottom: 10 }}>
                  <Text
                    style={{
                      color: "#9CA3AF",
                      fontSize: 12,
                      fontWeight: "700",
                      textTransform: "uppercase",
                    }}
                  >
                    {item.title}
                  </Text>
                  <Text
                    style={{
                      color: "#FFFFFF",
                      marginTop: 2,
                      lineHeight: 20,
                    }}
                  >
                    {item.detail}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}

          {memoryHint ? (
            <View
              style={{
                backgroundColor: "#1F2937",
                padding: 14,
                borderRadius: 18,
                marginBottom: 12,
              }}
            >
              <Text
                style={{
                  color: "#FBBF24",
                  fontWeight: "700",
                  marginBottom: 4,
                }}
              >
                Meal Memory
              </Text>
              <Text style={{ color: "#FFFFFF", lineHeight: 22 }}>
                {memoryHint}
              </Text>
            </View>
          ) : null}

          {nutritionNote ? (
            <View
              style={{
                backgroundColor: "#123524",
                padding: 14,
                borderRadius: 18,
                marginBottom: 12,
              }}
            >
              <Text
                style={{
                  color: "#4ADE80",
                  fontWeight: "700",
                  marginBottom: 4,
                }}
              >
                Nutrition Tip
              </Text>
              <Text style={{ color: "#FFFFFF", lineHeight: 22 }}>
                {nutritionNote}
              </Text>
            </View>
          ) : null}

          {comboNote ? (
            <View
              style={{
                backgroundColor: "#2A1D0B",
                padding: 14,
                borderRadius: 18,
                marginBottom: 12,
              }}
            >
              <Text
                style={{
                  color: "#FB923C",
                  fontWeight: "700",
                  marginBottom: 4,
                }}
              >
                Smart Combo
              </Text>
              <Text style={{ color: "#FFFFFF", lineHeight: 22 }}>
                {comboNote}
              </Text>
            </View>
          ) : null}

          {messages.map((message) => (
            <View
              key={message.id}
              style={{
                alignSelf: message.role === "user" ? "flex-end" : "flex-start",
                backgroundColor: message.role === "user" ? "#F97316" : "#2A2F45",
                padding: 14,
                borderRadius: 18,
                marginBottom: 12,
                maxWidth: "85%",
              }}
            >
              <Text
                style={{
                  color: "#FFFFFF",
                  fontSize: 15,
                  lineHeight: 22,
                }}
              >
                {message.text}
              </Text>
            </View>
          ))}

          {suggestions.length > 0 && (
            <View style={{ marginBottom: 12 }}>
              <Text
                style={{
                  color: "#9CA3AF",
                  fontSize: 14,
                  marginBottom: 10,
                  fontWeight: "600",
                }}
              >
                Suggestions
              </Text>

              <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
                {suggestions.map((item) => (
                  <TouchableOpacity
                    key={item}
                    onPress={() => sendMessage(`Add ${item}`)}
                    style={{
                      backgroundColor: "#0B0F1A",
                      borderWidth: 1,
                      borderColor: "#2A2F45",
                      paddingHorizontal: 14,
                      paddingVertical: 10,
                      borderRadius: 999,
                      marginRight: 10,
                      marginBottom: 10,
                    }}
                    disabled={isLoading}
                  >
                    <Text style={{ color: "#FFFFFF", fontSize: 13 }}>
                      {item}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}
        </ScrollView>

        <View
          style={{
            flexDirection: "row",
            marginTop: 12,
            gap: 10,
          }}
        >
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder="Type your order..."
            placeholderTextColor="#9CA3AF"
            style={{
              flex: 1,
              backgroundColor: "#0B0F1A",
              color: "#FFFFFF",
              paddingHorizontal: 16,
              paddingVertical: 14,
              borderRadius: 16,
              borderWidth: 1,
              borderColor: "#2A2F45",
            }}
            editable={!isLoading}
          />

          <TouchableOpacity
            onPress={() => sendMessage()}
            style={{
              backgroundColor: isLoading ? "#9CA3AF" : "#F97316",
              paddingHorizontal: 20,
              justifyContent: "center",
              borderRadius: 16,
            }}
            disabled={isLoading}
          >
            <Text style={{ color: "#FFFFFF", fontWeight: "700" }}>
              {isLoading ? "..." : "Send"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}