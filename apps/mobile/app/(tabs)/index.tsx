import { useMemo, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  ScrollView,
  TextInput,
} from "react-native";

import { menuItems } from "../../data/menu";
import { useCartStore } from "../../store/cart";
import ChatPanel from "../../components/ChatPanel";

const highlightPills = [
  "Smart Meal Memory",
  "Mood-Based Ordering",
  "AI Combo Builder",
  "Nutrition Optimization",
];

export default function HomeScreen() {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  const addToCart = useCartStore((state) => state.addToCart);
  const totalItems = useCartStore((state) => state.totalItems);
  const totalPrice = useCartStore((state) => state.totalPrice);
  const items = useCartStore((state) => state.items);

  const categories = ["All", ...new Set(menuItems.map((item) => item.category))];

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();

    return menuItems.filter((item) => {
      const matchesCategory =
        selectedCategory === "All" || item.category === selectedCategory;

      const matchesSearch =
        query.length === 0 ||
        item.name.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        item.tags.some((tag) => tag.toLowerCase().includes(query));

      return matchesCategory && matchesSearch;
    });
  }, [search, selectedCategory]);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom: 60 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.topRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.kicker}>AI Dining Assistant</Text>
          <Text style={styles.titleWhite}>Intelligent</Text>
          <Text style={styles.titleOrange}>Bistro</Text>
        </View>

        <View style={styles.badge}>
          <Text style={styles.badgeText}>{totalItems()}</Text>
        </View>
      </View>

      <Text style={styles.subtitle}>
        A premium restaurant experience where AI helps you discover, build, and
        manage your order naturally.
      </Text>

      <View style={styles.heroCard}>
        <Text style={styles.heroTitle}>Tonight’s Smart Pick</Text>
        <Text style={styles.heroText}>
          Spicy Chicken Burger, Cajun Fries, and Sparkling Lime Water — a fast
          combo under your budget.
        </Text>

        <View style={styles.heroStatsRow}>
          <View style={styles.heroStat}>
            <Text style={styles.heroStatLabel}>Cart</Text>
            <Text style={styles.heroStatValue}>{items.length}</Text>
          </View>

          <View style={styles.heroStat}>
            <Text style={styles.heroStatLabel}>Total</Text>
            <Text style={styles.heroStatValue}>
              ${totalPrice().toFixed(2)}
            </Text>
          </View>

          <View style={styles.heroStat}>
            <Text style={styles.heroStatLabel}>Mode</Text>
            <Text style={styles.heroStatValue}>AI</Text>
          </View>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginBottom: 18 }}
      >
        {highlightPills.map((pill) => (
          <View key={pill} style={styles.pill}>
            <Text style={styles.pillText}>{pill}</Text>
          </View>
        ))}
      </ScrollView>

      <View style={styles.searchBox}>
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search menu items..."
          placeholderTextColor="#9CA3AF"
          style={styles.searchInput}
        />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginBottom: 18 }}
      >
        {categories.map((category) => {
          const isActive = selectedCategory === category;

          return (
            <TouchableOpacity
              key={category}
              onPress={() => setSelectedCategory(category)}
              style={[
                styles.categoryChip,
                isActive && styles.categoryChipActive,
              ]}
            >
              <Text
                style={[
                  styles.categoryChipText,
                  isActive && styles.categoryChipTextActive,
                ]}
              >
                {category}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <View style={styles.summaryCard}>
        <Text style={styles.summaryTitle}>Cart Summary</Text>
        <Text style={styles.summaryText}>
          {items.length === 0
            ? "Your cart is empty."
            : `${totalItems()} item(s) in cart • $${totalPrice().toFixed(2)}`}
        </Text>
      </View>

      {filteredItems.map((item) => (
        <View key={item.id} style={styles.card}>
          <Image source={{ uri: item.image }} style={styles.image} />

          <View style={styles.cardContent}>
            <View style={styles.row}>
              <Text style={styles.itemName}>{item.name}</Text>
              <Text style={styles.price}>${item.price.toFixed(2)}</Text>
            </View>

            <Text style={styles.description}>{item.description}</Text>

            <View style={styles.tagRow}>
              {item.tags.map((tag) => (
                <View key={tag} style={styles.tag}>
                  <Text style={styles.tagText}>{tag}</Text>
                </View>
              ))}
            </View>

            <TouchableOpacity
              style={styles.button}
              onPress={() =>
                addToCart({
                  id: item.id,
                  name: item.name,
                  price: item.price,
                })
              }
            >
              <Text style={styles.buttonText}>Add to Cart</Text>
            </TouchableOpacity>
          </View>
        </View>
      ))}

      <ChatPanel />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0B0F1A",
    paddingHorizontal: 20,
    paddingTop: 70,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  kicker: {
    color: "#9CA3AF",
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 1.4,
    textTransform: "uppercase",
    marginBottom: 8,
  },
  titleWhite: {
    color: "#FFFFFF",
    fontSize: 46,
    fontWeight: "700",
    lineHeight: 52,
  },
  titleOrange: {
    color: "#F97316",
    fontSize: 46,
    fontWeight: "700",
    lineHeight: 52,
  },
  badge: {
    backgroundColor: "#151A2D",
    minWidth: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
    marginTop: 14,
  },
  badgeText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
  subtitle: {
    color: "#9CA3AF",
    fontSize: 18,
    lineHeight: 28,
    marginTop: 16,
    marginBottom: 20,
  },
  heroCard: {
    backgroundColor: "#151A2D",
    borderRadius: 28,
    padding: 22,
    marginBottom: 18,
  },
  heroTitle: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "700",
  },
  heroText: {
    color: "#9CA3AF",
    marginTop: 10,
    fontSize: 15,
    lineHeight: 23,
  },
  heroStatsRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 18,
  },
  heroStat: {
    flex: 1,
    backgroundColor: "#0B0F1A",
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 12,
  },
  heroStatLabel: {
    color: "#9CA3AF",
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    marginBottom: 6,
  },
  heroStatValue: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "700",
  },
  pill: {
    backgroundColor: "#151A2D",
    borderWidth: 1,
    borderColor: "#2A2F45",
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginRight: 10,
  },
  pillText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "600",
  },
  searchBox: {
    backgroundColor: "#151A2D",
    borderRadius: 18,
    paddingHorizontal: 16,
    marginBottom: 14,
  },
  searchInput: {
    color: "#FFFFFF",
    paddingVertical: 14,
    fontSize: 15,
  },
  categoryChip: {
    backgroundColor: "#151A2D",
    borderWidth: 1,
    borderColor: "#2A2F45",
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginRight: 10,
    marginBottom: 6,
  },
  categoryChipActive: {
    backgroundColor: "#F97316",
    borderColor: "#F97316",
  },
  categoryChipText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "600",
  },
  categoryChipTextActive: {
    color: "#FFFFFF",
  },
  summaryCard: {
    backgroundColor: "#151A2D",
    borderRadius: 24,
    padding: 18,
    marginBottom: 20,
  },
  summaryTitle: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "700",
  },
  summaryText: {
    color: "#9CA3AF",
    marginTop: 8,
    fontSize: 15,
    lineHeight: 22,
  },
  card: {
    backgroundColor: "#151A2D",
    borderRadius: 28,
    overflow: "hidden",
    marginBottom: 24,
  },
  image: {
    width: "100%",
    height: 220,
  },
  cardContent: {
    padding: 20,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  itemName: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "700",
    width: "70%",
  },
  price: {
    color: "#F97316",
    fontSize: 22,
    fontWeight: "700",
  },
  description: {
    color: "#9CA3AF",
    fontSize: 16,
    marginTop: 12,
    lineHeight: 24,
  },
  tagRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginTop: 12,
    marginBottom: 4,
  },
  tag: {
    backgroundColor: "#0B0F1A",
    borderWidth: 1,
    borderColor: "#2A2F45",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    marginRight: 8,
    marginBottom: 8,
  },
  tagText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "600",
  },
  button: {
    backgroundColor: "#F97316",
    marginTop: 20,
    paddingVertical: 16,
    borderRadius: 18,
  },
  buttonText: {
    color: "#FFFFFF",
    textAlign: "center",
    fontSize: 18,
    fontWeight: "700",
  },
});