import { useMemo, useRef, useState } from "react";
import {
  Animated,
  GestureResponderEvent,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ViewStyle,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

import { menuItems, DietType } from "../../data/menu";
import { smartBundles } from "../../data/bundles";
import { useCartStore } from "../../store/cart";

const highlightPills = [
  "Smart Meal Memory",
  "Mood-Based Ordering",
  "AI Combo Builder",
  "Nutrition Optimization",
  "Chef Notes",
  "Add-ons",
];

type AnimatedButtonProps = {
  onPress: (event: GestureResponderEvent) => void;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
};

function AnimatedButton({ onPress, children, style }: AnimatedButtonProps) {
  const scale = useRef(new Animated.Value(1)).current;

  const pressIn = () => {
    Animated.spring(scale, {
      toValue: 0.96,
      useNativeDriver: true,
      friction: 6,
      tension: 180,
    }).start();
  };

  const pressOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      friction: 6,
      tension: 180,
    }).start();
  };

  return (
    <Pressable onPress={onPress} onPressIn={pressIn} onPressOut={pressOut}>
      <Animated.View style={[style, { transform: [{ scale }] }]}>
        {children}
      </Animated.View>
    </Pressable>
  );
}

function DietBadge({ diet }: { diet: DietType }) {
  if (diet === "addon") {
    return (
      <View style={[styles.dietBadge, styles.addonBadge]}>
        <View style={[styles.dietSymbolOuter, styles.addonSymbolOuter]}>
          <View style={[styles.dietSymbolInner, styles.addonSymbolInner]} />
        </View>
        <Text style={[styles.dietBadgeText, styles.addonBadgeText]}>
          Add-on
        </Text>
      </View>
    );
  }

  const isVeg = diet === "veg";

  return (
    <View
      style={[
        styles.dietBadge,
        isVeg ? styles.vegBadge : styles.nonVegBadge,
      ]}
    >
      <View
        style={[
          styles.dietSymbolOuter,
          isVeg ? styles.vegSymbolOuter : styles.nonVegSymbolOuter,
        ]}
      >
        <View
          style={[
            styles.dietSymbolInner,
            isVeg ? styles.vegSymbolInner : styles.nonVegSymbolInner,
          ]}
        />
      </View>

      <Text
        style={[
          styles.dietBadgeText,
          isVeg ? styles.vegBadgeText : styles.nonVegBadgeText,
        ]}
      >
        {isVeg ? "Veg" : "Non-Veg"}
      </Text>
    </View>
  );
}

function getDynamicStyleFromCart(
  cartItems: Array<{ name: string; quantity: number }>,
  selectedBundle: (typeof smartBundles)[number] | null
) {
  if (selectedBundle) {
    const title = selectedBundle.title;

    if (title === "Study Fuel") return "Focused";
    if (title === "Gym Recovery") return "Power";
    if (title === "Movie Night") return "Comfort";
    if (title === "Late Night Bite") return "Bold";
    if (title === "Light Reset") return "Fresh";
    if (title === "Spicy Craving") return "Spicy";

    return selectedBundle.vibe.split(",")[0]?.trim() || "Curated";
  }

  const names = cartItems.map((item) => item.name.toLowerCase());

  if (
    names.some(
      (name) =>
        name.includes("spicy") ||
        name.includes("peri peri") ||
        name.includes("arrabbiata")
    )
  ) {
    return "Spicy";
  }

  if (
    names.some(
      (name) =>
        name.includes("salad") ||
        name.includes("orange juice") ||
        name.includes("sparkling lime water") ||
        name.includes("water bottle")
    )
  ) {
    return "Fresh";
  }

  if (
    names.some(
      (name) =>
        name.includes("grilled chicken") ||
        name.includes("protein bowl") ||
        name.includes("chicken alfredo") ||
        name.includes("hakka noodles")
    )
  ) {
    return "Protein";
  }

  if (
    names.some(
      (name) =>
        name.includes("blueberry cheesecake") ||
        name.includes("chocolate lava cake") ||
        name.includes("chocolate cake")
    )
  ) {
    return "Sweet";
  }

  if (
    names.some(
      (name) =>
        name.includes("pizza") ||
        name.includes("burger") ||
        name.includes("fries") ||
        name.includes("pasta") ||
        name.includes("noodles")
    )
  ) {
    return "Comfort";
  }

  if (cartItems.length === 0) return "Fresh";

  return "Balanced";
}

export default function HomeScreen() {
  const router = useRouter();

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedBundle, setSelectedBundle] =
    useState<(typeof smartBundles)[number] | null>(null);

  const addToCart = useCartStore((state) => state.addToCart);
  const items = useCartStore((state) => state.items);

  const cartCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const cartTotal = useMemo(
    () =>
      Number(
        items
          .reduce((sum, item) => sum + (item.price || 0) * item.quantity, 0)
          .toFixed(2)
      ),
    [items]
  );

  const heroStyle = useMemo(
    () => getDynamicStyleFromCart(items, selectedBundle),
    [items, selectedBundle]
  );

  const visibleMenuItems = useMemo(
    () => menuItems.filter((item) => item.diet !== "addon"),
    []
  );

  const categories = [
    "All",
    ...new Set(visibleMenuItems.map((item) => item.category)),
  ];

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();

    return visibleMenuItems.filter((item) => {
      const matchesCategory =
        selectedCategory === "All" || item.category === selectedCategory;

      const matchesSearch =
        query.length === 0 ||
        item.name.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        item.tags.some((tag) => tag.toLowerCase().includes(query));

      return matchesCategory && matchesSearch;
    });
  }, [search, selectedCategory, visibleMenuItems]);

  const addBundleToCart = (bundle: (typeof smartBundles)[number]) => {
    bundle.items.forEach((itemName) => {
      const item = visibleMenuItems.find((menuItem) => menuItem.name === itemName);

      if (!item) return;

      addToCart({
        id: item.id,
        name: item.name,
        price: item.price,
      });
    });
  };

  return (
    <>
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

          <TouchableOpacity
            style={styles.cartButton}
            onPress={() => router.push("/explore")}
            activeOpacity={0.85}
          >
            <Ionicons name="cart-outline" size={24} color="#FFFFFF" />

            {cartCount > 0 ? (
              <View style={styles.cartBadge}>
                <Text style={styles.cartBadgeText}>{cartCount}</Text>
              </View>
            ) : null}
          </TouchableOpacity>
        </View>

        <Text style={styles.subtitle}>
          A premium restaurant experience where AI helps you discover, build,
          and manage your order naturally.
        </Text>

        <View style={styles.heroCard}>
          <Text style={styles.heroTitle}>Curated For You</Text>
          <Text style={styles.heroText}>
            Spicy Chicken Burger, Cajun Fries, and Sparkling Lime Water — a fast
            combo under your budget.
          </Text>

          <View style={styles.heroStatsRow}>
            <View style={styles.heroStat}>
              <Text style={styles.heroStatLabel}>Items</Text>
              <Text style={styles.heroStatValue}>{cartCount}</Text>
            </View>

            <View style={styles.heroStat}>
              <Text style={styles.heroStatLabel}>Total</Text>
              <Text style={styles.heroStatValue}>
                ${cartTotal.toFixed(2)}
              </Text>
            </View>

            <View style={styles.heroStat}>
              <Text style={styles.heroStatLabel}>Style</Text>
              <Text style={styles.heroStatValue}>{heroStyle}</Text>
            </View>
          </View>
        </View>

        <View style={styles.bundleHeaderRow}>
          <Text style={styles.bundleHeading}>Lifestyle Bundles</Text>
          <Text style={styles.bundleHint}>Tap a card for details</Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginBottom: 16 }}
          contentContainerStyle={styles.bundleStrip}
        >
          {smartBundles.map((bundle) => (
            <TouchableOpacity
              key={bundle.id}
              activeOpacity={0.9}
              onPress={() => setSelectedBundle(bundle)}
              style={styles.bundleCompactCard}
            >
              <Text style={styles.bundleCompactEmoji}>{bundle.symbol}</Text>

              <Text style={styles.bundleCompactTitle} numberOfLines={2}>
                {bundle.title}
              </Text>

              <Text style={styles.bundleCompactSubtitle} numberOfLines={2}>
                {bundle.subtitle}
              </Text>

              <View style={styles.bundleCompactFooter}>
                <Text style={styles.bundleCompactFooterText}>Open</Text>
                <Ionicons name="chevron-forward" size={16} color="#F97316" />
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>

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
              : `${cartCount} item(s) in cart • $${cartTotal.toFixed(2)}`}
          </Text>
        </View>

        {filteredItems.map((item) => (
          <View key={item.id} style={styles.card}>
            <Image source={{ uri: item.image }} style={styles.image} />

            <View style={styles.cardContent}>
              <View style={styles.row}>
                <View style={styles.itemTitleBlock}>
                  <Text style={styles.itemName}>{item.name}</Text>
                  <DietBadge diet={item.diet} />
                </View>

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

              <AnimatedButton
                onPress={() =>
                  addToCart({
                    id: item.id,
                    name: item.name,
                    price: item.price,
                  })
                }
                style={styles.button}
              >
                <Text style={styles.buttonText}>Add to Cart</Text>
              </AnimatedButton>
            </View>
          </View>
        ))}
      </ScrollView>

      <Modal
        visible={selectedBundle !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedBundle(null)}
      >
        <Pressable
          style={styles.bundleModalOverlay}
          onPress={() => setSelectedBundle(null)}
        >
          <Pressable
            style={styles.bundleModalCard}
            onPress={(e) => e.stopPropagation()}
          >
            {selectedBundle ? (
              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.bundleModalTopRow}>
                  <Text style={styles.bundleModalEmoji}>
                    {selectedBundle.symbol}
                  </Text>

                  <TouchableOpacity
                    onPress={() => setSelectedBundle(null)}
                    style={styles.bundleModalClose}
                  >
                    <Ionicons name="close" size={20} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>

                <Text style={styles.bundleModalTitle}>
                  {selectedBundle.title}
                </Text>

                <Text style={styles.bundleModalSubtitle}>
                  {selectedBundle.subtitle}
                </Text>

                <View style={styles.bundleModalVibePill}>
                  <Text style={styles.bundleModalVibeText}>
                    {selectedBundle.vibe}
                  </Text>
                </View>

                <Text style={styles.bundleModalDescription}>
                  {selectedBundle.description}
                </Text>

                <Text style={styles.bundleModalSection}>Included Items</Text>

                <View style={styles.bundleItemsWrapLarge}>
                  {selectedBundle.items.map((item) => (
                    <View key={item} style={styles.bundleItemChipLarge}>
                      <Text style={styles.bundleItemTextLarge}>{item}</Text>
                    </View>
                  ))}
                </View>

                <TouchableOpacity
                  style={styles.bundleModalButton}
                  onPress={() => {
                    addBundleToCart(selectedBundle);
                    setSelectedBundle(null);
                  }}
                >
                  <Text style={styles.bundleModalButtonText}>
                    Add This Bundle
                  </Text>
                </TouchableOpacity>
              </ScrollView>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>
    </>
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
  cartButton: {
    backgroundColor: "#151A2D",
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 14,
  },
  cartBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#F97316",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  cartBadgeText: {
    color: "#FFFFFF",
    fontSize: 11,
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
  bundleHeaderRow: {
    marginBottom: 12,
  },
  bundleHeading: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "700",
  },
  bundleHint: {
    color: "#9CA3AF",
    fontSize: 13,
    marginTop: 6,
  },
  bundleStrip: {
    paddingRight: 4,
  },
  bundleCompactCard: {
    width: 144,
    minHeight: 138,
    backgroundColor: "#151A2D",
    borderRadius: 22,
    padding: 14,
    marginRight: 12,
    justifyContent: "space-between",
  },
  bundleCompactEmoji: {
    fontSize: 26,
  },
  bundleCompactTitle: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "700",
    marginTop: 6,
  },
  bundleCompactSubtitle: {
    color: "#F97316",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 6,
    lineHeight: 16,
  },
  bundleCompactFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 10,
  },
  bundleCompactFooterText: {
    color: "#9CA3AF",
    fontSize: 12,
    fontWeight: "600",
  },
  bundleModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "center",
    paddingHorizontal: 18,
  },
  bundleModalCard: {
    backgroundColor: "#151A2D",
    borderRadius: 28,
    padding: 20,
    maxHeight: "78%",
    borderWidth: 1,
    borderColor: "#2A2F45",
  },
  bundleModalTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  bundleModalEmoji: {
    fontSize: 34,
  },
  bundleModalClose: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#0B0F1A",
    alignItems: "center",
    justifyContent: "center",
  },
  bundleModalTitle: {
    color: "#FFFFFF",
    fontSize: 28,
    fontWeight: "700",
    marginTop: 14,
  },
  bundleModalSubtitle: {
    color: "#F97316",
    fontSize: 15,
    fontWeight: "700",
    marginTop: 8,
  },
  bundleModalVibePill: {
    alignSelf: "flex-start",
    backgroundColor: "#0B0F1A",
    borderWidth: 1,
    borderColor: "#2A2F45",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
    marginTop: 14,
  },
  bundleModalVibeText: {
    color: "#F97316",
    fontSize: 12,
    fontWeight: "700",
  },
  bundleModalDescription: {
    color: "#9CA3AF",
    fontSize: 15,
    lineHeight: 22,
    marginTop: 16,
  },
  bundleModalSection: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "700",
    marginTop: 18,
    marginBottom: 12,
  },
  bundleItemsWrapLarge: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  bundleItemChipLarge: {
    backgroundColor: "#0B0F1A",
    borderWidth: 1,
    borderColor: "#2A2F45",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 8,
    marginBottom: 8,
  },
  bundleItemTextLarge: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "600",
  },
  bundleModalButton: {
    backgroundColor: "#F97316",
    marginTop: 18,
    paddingVertical: 16,
    borderRadius: 18,
  },
  bundleModalButtonText: {
    color: "#FFFFFF",
    textAlign: "center",
    fontSize: 16,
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
    alignItems: "flex-start",
  },
  itemTitleBlock: {
    flex: 1,
    paddingRight: 12,
  },
  itemName: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "700",
  },
  price: {
    color: "#F97316",
    fontSize: 22,
    fontWeight: "700",
  },
  dietBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginTop: 8,
    borderWidth: 1,
  },
  vegBadge: {
    backgroundColor: "rgba(34,197,94,0.08)",
    borderColor: "#22C55E",
  },
  nonVegBadge: {
    backgroundColor: "rgba(239,68,68,0.08)",
    borderColor: "#EF4444",
  },
  addonBadge: {
    backgroundColor: "rgba(148,163,184,0.10)",
    borderColor: "#94A3B8",
  },
  dietSymbolOuter: {
    width: 14,
    height: 14,
    borderRadius: 3,
    borderWidth: 1.5,
    marginRight: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  vegSymbolOuter: {
    borderColor: "#22C55E",
  },
  nonVegSymbolOuter: {
    borderColor: "#EF4444",
  },
  addonSymbolOuter: {
    borderColor: "#94A3B8",
  },
  dietSymbolInner: {
    width: 6,
    height: 6,
    borderRadius: 999,
  },
  vegSymbolInner: {
    backgroundColor: "#22C55E",
  },
  nonVegSymbolInner: {
    backgroundColor: "#EF4444",
  },
  addonSymbolInner: {
    backgroundColor: "#94A3B8",
  },
  dietBadgeText: {
    fontSize: 12,
    fontWeight: "700",
  },
  vegBadgeText: {
    color: "#22C55E",
  },
  nonVegBadgeText: {
    color: "#EF4444",
  },
  addonBadgeText: {
    color: "#94A3B8",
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