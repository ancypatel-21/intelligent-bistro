import { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { useCartStore } from "../../store/cart";
import { useCheckoutRequestStore } from "../../store/checkout-request";

type ConfettiPiece = {
  id: number;
  left: number;
  topDelay: number;
  width: number;
  height: number;
  rotation: number;
  drift: number;
  color: string;
  opacityBoost: number;
};

type AddonItem = {
  id: string;
  name: string;
  price: number;
  emoji: string;
  subtitle: string;
};

const ADDON_ITEMS: AddonItem[] = [
  {
    id: "addon-water-bottle",
    name: "Water Bottle",
    price: 1.99,
    emoji: "💧",
    subtitle: "Hydration",
  },
  {
    id: "addon-plates",
    name: "Plates",
    price: 0.99,
    emoji: "🍽️",
    subtitle: "Serving",
  },
  {
    id: "addon-spoons",
    name: "Spoons",
    price: 0.49,
    emoji: "🥄",
    subtitle: "Cutlery",
  },
  {
    id: "addon-tissues",
    name: "Tissues",
    price: 0.59,
    emoji: "🧻",
    subtitle: "Cleanup",
  },
];

const CONFETTI_COLORS = [
  "#F97316",
  "#FB923C",
  "#FDBA74",
  "#FFFFFF",
  "#FDE68A",
  "#22C55E",
  "#3B82F6",
  "#EF4444",
];

function ConfettiBurst({ active }: { active: boolean }) {
  const pieces = useMemo<ConfettiPiece[]>(
    () =>
      Array.from({ length: 120 }, (_, index) => {
        const color = CONFETTI_COLORS[index % CONFETTI_COLORS.length];

        return {
          id: index,
          left: Math.random() * 100,
          topDelay: Math.random() * 220,
          width: 4 + Math.random() * 4,
          height: 8 + Math.random() * 10,
          rotation: -30 + Math.random() * 360,
          drift: -70 + Math.random() * 140,
          color,
          opacityBoost: 0.75 + Math.random() * 0.25,
        };
      }),
    []
  );

  const anims = useRef(pieces.map(() => new Animated.Value(0))).current;

  useEffect(() => {
    if (!active) {
      anims.forEach((value) => value.setValue(0));
      return;
    }

    const animations = anims.map((value, index) =>
      Animated.timing(value, {
        toValue: 1,
        duration: 1400 + index * 6,
        delay: pieces[index].topDelay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      })
    );

    Animated.stagger(12, animations).start();
  }, [active, anims, pieces]);

  if (!active) return null;

  return (
    <View pointerEvents="none" style={styles.confettiOverlay}>
      {pieces.map((piece, index) => {
        const progress = anims[index];

        const translateY = progress.interpolate({
          inputRange: [0, 1],
          outputRange: [-40, 900],
        });

        const translateX = progress.interpolate({
          inputRange: [0, 1],
          outputRange: [0, piece.drift],
        });

        const opacity = progress.interpolate({
          inputRange: [0, 0.08, 0.75, 1],
          outputRange: [0, piece.opacityBoost, piece.opacityBoost, 0],
        });

        const rotate = progress.interpolate({
          inputRange: [0, 1],
          outputRange: [`${piece.rotation}deg`, `${piece.rotation + 260}deg`],
        });

        return (
          <Animated.View
            key={piece.id}
            style={[
              styles.confettiPiece,
              {
                left: `${piece.left}%`,
                top: -20,
                width: piece.width,
                height: piece.height,
                backgroundColor: piece.color,
                opacity,
                transform: [{ translateY }, { translateX }, { rotate }],
                borderRadius: 1,
              },
            ]}
          />
        );
      })}
    </View>
  );
}

export default function CartScreen() {
  const [showCheckout, setShowCheckout] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [noteDraft, setNoteDraft] = useState("");

  const checkoutPending = useCheckoutRequestStore((state) => state.pending);
  const clearCheckoutRequest = useCheckoutRequestStore((state) => state.clear);

  const items = useCartStore((state) => state.items);
  const specialInstructions = useCartStore((state) => state.specialInstructions);
  const setSpecialInstructions = useCartStore((state) => state.setSpecialInstructions);
  const addToCart = useCartStore((state) => state.addToCart);
  const increaseQuantity = useCartStore((state) => state.increaseQuantity);
  const decreaseQuantity = useCartStore((state) => state.decreaseQuantity);
  const removeFromCart = useCartStore((state) => state.removeFromCart);
  const clearCart = useCartStore((state) => state.clearCart);
  const totalItems = useCartStore((state) => state.totalItems());
  const subtotal = useCartStore((state) => state.subtotal());
  const discountAmount = useCartStore((state) => state.discountAmount());
  const totalPrice = useCartStore((state) => state.totalPrice());

  useEffect(() => {
    setNoteDraft(specialInstructions);
  }, [specialInstructions]);

  useEffect(() => {
    if (!checkoutPending) return;

    if (items.length > 0) {
      setShowCheckout(true);
    }

    clearCheckoutRequest();
  }, [checkoutPending, items.length, clearCheckoutRequest]);

  const addonQty = (id: string) =>
    items.find((item) => item.id === id)?.quantity ?? 0;

  const handlePlaceOrder = () => {
    clearCart();
    setShowCheckout(false);
    setOrderPlaced(true);
    setNoteDraft("");
  };

  const handleSaveNote = () => {
    setSpecialInstructions(noteDraft);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.title}>Your Cart</Text>
      <Text style={styles.subtitle}>Review your order before checkout.</Text>

      <View style={styles.summaryCard}>
        <Text style={styles.summaryTitle}>Order Summary</Text>

        <View style={styles.totalLine}>
          <Text style={styles.totalLabel}>Subtotal</Text>
          <Text style={styles.totalValueSmall}>${subtotal.toFixed(2)}</Text>
        </View>

        <View style={styles.totalLine}>
          <Text style={styles.totalLabel}>Coupon Discount</Text>
          <Text style={styles.discountValue}>
            - ${discountAmount.toFixed(2)}
          </Text>
        </View>

        <View style={styles.totalLine}>
          <Text style={styles.totalLabel}>Payable Total</Text>
          <Text style={styles.totalValueBig}>${totalPrice.toFixed(2)}</Text>
        </View>

        <Text style={styles.summaryText}>
          {items.length === 0
            ? "Your cart is empty right now."
            : `${totalItems} item(s) in cart`}
        </Text>
      </View>

      <View style={styles.addonsCard}>
        <View style={styles.sectionHeaderRow}>
          <View>
            <Text style={styles.sectionTitle}>Add-ons</Text>
            <Text style={styles.sectionHint}>
              Compact essentials for your order
            </Text>
          </View>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginTop: 12 }}
          contentContainerStyle={{ paddingRight: 4 }}
        >
          {ADDON_ITEMS.map((addon) => {
            const quantity = addonQty(addon.id);

            return (
              <View key={addon.id} style={styles.addonCard}>
                <View style={styles.addonIconWrap}>
                  <Text style={styles.addonEmoji}>{addon.emoji}</Text>
                </View>

                <Text style={styles.addonName} numberOfLines={1}>
                  {addon.name}
                </Text>

                <Text style={styles.addonSubtitle}>{addon.subtitle}</Text>
                <Text style={styles.addonPrice}>
                  ${addon.price.toFixed(2)}
                </Text>

                <View style={styles.stepperRow}>
                  <TouchableOpacity
                    onPress={() => decreaseQuantity(addon.id)}
                    disabled={quantity === 0}
                    style={[
                      styles.stepperButton,
                      quantity === 0 && styles.stepperButtonDisabled,
                    ]}
                  >
                    <Text style={styles.stepperButtonText}>-</Text>
                  </TouchableOpacity>

                  <Text style={styles.stepperCount}>{quantity}</Text>

                  <TouchableOpacity
                    onPress={() =>
                      addToCart({
                        id: addon.id,
                        name: addon.name,
                        price: addon.price,
                      })
                    }
                    style={styles.stepperButton}
                  >
                    <Text style={styles.stepperButtonText}>+</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
        </ScrollView>
      </View>

      <View style={styles.noteCard}>
        <Text style={styles.noteTitle}>Chef Note</Text>
        <Text style={styles.noteHint}>
          Add special instructions like no onion, less spicy, extra cutlery, or extra ketchup.
        </Text>

        <TextInput
          value={noteDraft}
          onChangeText={setNoteDraft}
          placeholder="Type a note for the chef..."
          placeholderTextColor="#9CA3AF"
          multiline
          style={styles.noteInput}
        />

        <TouchableOpacity onPress={handleSaveNote} style={styles.saveNoteButton}>
          <Text style={styles.saveNoteButtonText}>Save Note</Text>
        </TouchableOpacity>

        {specialInstructions ? (
          <Text style={styles.savedNoteText}>
            Saved note: {specialInstructions}
          </Text>
        ) : null}
      </View>

      {items.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>Cart is empty</Text>
          <Text style={styles.emptyText}>
            Add items from the menu or use the AI chat to start your order.
          </Text>
        </View>
      ) : (
        <View style={styles.itemsWrap}>
          {items.map((item) => {
            const isAddon = ADDON_ITEMS.some((addon) => addon.id === item.id);

            return (
              <View key={item.id} style={styles.card}>
                <View style={styles.row}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemName}>{item.name}</Text>
                    <Text style={styles.itemPrice}>
                      ${item.price.toFixed(2)}
                    </Text>
                  </View>

                  <TouchableOpacity
                    onPress={() => removeFromCart(item.id)}
                    style={styles.removeButton}
                  >
                    <Text style={styles.removeButtonText}>Remove</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.quantityRow}>
                  <TouchableOpacity
                    onPress={() => decreaseQuantity(item.id)}
                    style={styles.quantityButton}
                  >
                    <Text style={styles.quantityButtonText}>-</Text>
                  </TouchableOpacity>

                  <Text style={styles.quantity}>{item.quantity}</Text>

                  <TouchableOpacity
                    onPress={() => increaseQuantity(item.id)}
                    style={styles.quantityButton}
                  >
                    <Text style={styles.quantityButtonText}>+</Text>
                  </TouchableOpacity>
                </View>

                {isAddon ? (
                  <Text style={styles.addonTag}>Add-on item</Text>
                ) : null}
              </View>
            );
          })}
        </View>
      )}

      <View style={styles.footer}>
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Total</Text>
          <Text style={styles.totalValue}>
            ${totalPrice.toFixed(2)}
          </Text>
        </View>

        {specialInstructions ? (
          <View style={styles.footerNoteBox}>
            <Text style={styles.footerNoteLabel}>Chef Note</Text>
            <Text style={styles.footerNoteText}>
              {specialInstructions}
            </Text>
          </View>
        ) : null}

        <TouchableOpacity
          style={styles.checkoutButton}
          onPress={() => setShowCheckout(true)}
        >
          <Text style={styles.checkoutButtonText}>Checkout</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={clearCart} style={styles.clearButton}>
          <Text style={styles.clearButtonText}>Clear Cart</Text>
        </TouchableOpacity>
      </View>

      <Modal
        visible={showCheckout}
        transparent
        animationType="fade"
        onRequestClose={() => setShowCheckout(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Confirm Order</Text>

            <Text style={styles.modalText}>
              You are about to place an order for{" "}
              <Text style={styles.modalStrong}>{totalItems}</Text> item(s)
              totaling{" "}
              <Text style={styles.modalStrong}>
                ${totalPrice.toFixed(2)}
              </Text>
              .
            </Text>

            <View style={styles.modalTotalsBox}>
              <View style={styles.totalLine}>
                <Text style={styles.totalLabel}>Subtotal</Text>
                <Text style={styles.totalValueSmall}>
                  ${subtotal.toFixed(2)}
                </Text>
              </View>
              <View style={styles.totalLine}>
                <Text style={styles.totalLabel}>Discount</Text>
                <Text style={styles.discountValue}>
                  - ${discountAmount.toFixed(2)}
                </Text>
              </View>
              <View style={styles.totalLine}>
                <Text style={styles.totalLabel}>Payable Total</Text>
                <Text style={styles.totalValueBig}>
                  ${totalPrice.toFixed(2)}
                </Text>
              </View>
            </View>

            {specialInstructions ? (
              <View style={styles.modalNoteBox}>
                <Text style={styles.modalNoteLabel}>Chef Note</Text>
                <Text style={styles.modalNoteText}>
                  {specialInstructions}
                </Text>
              </View>
            ) : null}

            <View style={styles.modalButtonRow}>
              <TouchableOpacity
                style={styles.modalSecondaryButton}
                onPress={() => setShowCheckout(false)}
              >
                <Text style={styles.modalSecondaryButtonText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.modalPrimaryButton}
                onPress={handlePlaceOrder}
              >
                <Text style={styles.modalPrimaryButtonText}>Place Order</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={orderPlaced} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.successCard}>
            <ConfettiBurst active={orderPlaced} />

            <Text style={styles.successTitle}>Order Placed</Text>
            <Text style={styles.successText}>
              Your meal is being prepared. Enjoy your Intelligent Bistro experience.
            </Text>

            <TouchableOpacity
              style={styles.successButton}
              onPress={() => setOrderPlaced(false)}
            >
              <Text style={styles.successButtonText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0B0F1A",
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 70,
    paddingBottom: 60,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 42,
    fontWeight: "700",
    lineHeight: 48,
  },
  subtitle: {
    color: "#9CA3AF",
    fontSize: 16,
    marginTop: 8,
    marginBottom: 24,
  },
  summaryCard: {
    backgroundColor: "#151A2D",
    borderRadius: 24,
    padding: 18,
    marginBottom: 14,
  },
  summaryTitle: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "700",
    marginBottom: 12,
  },
  summaryText: {
    color: "#9CA3AF",
    marginTop: 8,
    fontSize: 15,
    lineHeight: 22,
  },
  totalLine: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  totalLabel: {
    color: "#9CA3AF",
    fontSize: 15,
  },
  totalValueSmall: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
  totalValueBig: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "700",
  },
  discountValue: {
    color: "#22C55E",
    fontSize: 16,
    fontWeight: "700",
  },
  addonsCard: {
    backgroundColor: "#151A2D",
    borderRadius: 24,
    padding: 18,
    marginBottom: 14,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  sectionTitle: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "700",
  },
  sectionHint: {
    color: "#9CA3AF",
    marginTop: 6,
    fontSize: 13,
  },
  addonCard: {
    width: 122,
    backgroundColor: "#0B0F1A",
    borderWidth: 1,
    borderColor: "#2A2F45",
    borderRadius: 20,
    padding: 12,
    marginRight: 12,
  },
  addonIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "rgba(249,115,22,0.12)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  addonEmoji: {
    fontSize: 22,
  },
  addonName: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  addonSubtitle: {
    color: "#9CA3AF",
    marginTop: 4,
    fontSize: 11,
  },
  addonPrice: {
    color: "#F97316",
    marginTop: 8,
    fontSize: 13,
    fontWeight: "700",
  },
  stepperRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 10,
  },
  stepperButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#F97316",
    alignItems: "center",
    justifyContent: "center",
  },
  stepperButtonDisabled: {
    backgroundColor: "#2A2F45",
  },
  stepperButtonText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "700",
    marginTop: -1,
  },
  stepperCount: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
    minWidth: 18,
    textAlign: "center",
  },
  noteCard: {
    backgroundColor: "#151A2D",
    borderRadius: 24,
    padding: 18,
    marginBottom: 20,
  },
  noteTitle: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "700",
  },
  noteHint: {
    color: "#9CA3AF",
    marginTop: 8,
    marginBottom: 10,
    fontSize: 14,
    lineHeight: 20,
  },
  noteInput: {
    minHeight: 90,
    backgroundColor: "#0B0F1A",
    color: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#2A2F45",
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 15,
    textAlignVertical: "top",
  },
  saveNoteButton: {
    backgroundColor: "#F97316",
    marginTop: 12,
    borderRadius: 16,
    paddingVertical: 14,
  },
  saveNoteButtonText: {
    color: "#FFFFFF",
    textAlign: "center",
    fontSize: 16,
    fontWeight: "700",
  },
  savedNoteText: {
    color: "#D1D5DB",
    marginTop: 10,
    lineHeight: 20,
  },
  emptyState: {
    marginTop: 24,
    backgroundColor: "#151A2D",
    borderRadius: 24,
    padding: 24,
  },
  emptyTitle: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "700",
  },
  emptyText: {
    color: "#9CA3AF",
    marginTop: 8,
    fontSize: 16,
    lineHeight: 24,
  },
  itemsWrap: {
    marginBottom: 12,
  },
  card: {
    backgroundColor: "#151A2D",
    borderRadius: 24,
    padding: 20,
    marginBottom: 16,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  itemName: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "700",
  },
  itemPrice: {
    color: "#F97316",
    marginTop: 6,
    fontSize: 16,
    fontWeight: "600",
  },
  removeButton: {
    backgroundColor: "#2A2F45",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
  },
  removeButtonText: {
    color: "#FFFFFF",
    fontWeight: "600",
  },
  quantityRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 18,
    gap: 18,
  },
  quantityButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#F97316",
    alignItems: "center",
    justifyContent: "center",
  },
  quantityButtonText: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "700",
  },
  quantity: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "700",
    minWidth: 24,
    textAlign: "center",
  },
  addonTag: {
    marginTop: 10,
    color: "#F97316",
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
  },
  footer: {
    marginTop: 10,
    backgroundColor: "#151A2D",
    borderRadius: 24,
    padding: 20,
    marginBottom: 20,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  totalLabel: {
    color: "#9CA3AF",
    fontSize: 18,
  },
  totalValue: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "700",
  },
  footerNoteBox: {
    marginTop: 14,
    backgroundColor: "#0B0F1A",
    borderWidth: 1,
    borderColor: "#2A2F45",
    borderRadius: 18,
    padding: 14,
  },
  footerNoteLabel: {
    color: "#F97316",
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    marginBottom: 6,
  },
  footerNoteText: {
    color: "#FFFFFF",
    lineHeight: 20,
  },
  checkoutButton: {
    backgroundColor: "#F97316",
    marginTop: 18,
    paddingVertical: 16,
    borderRadius: 18,
  },
  checkoutButtonText: {
    color: "#FFFFFF",
    textAlign: "center",
    fontSize: 18,
    fontWeight: "700",
  },
  clearButton: {
    marginTop: 12,
    paddingVertical: 10,
  },
  clearButtonText: {
    color: "#9CA3AF",
    textAlign: "center",
    fontSize: 14,
    fontWeight: "600",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  modalCard: {
    width: "100%",
    backgroundColor: "#151A2D",
    borderRadius: 28,
    padding: 24,
  },
  modalTitle: {
    color: "#FFFFFF",
    fontSize: 28,
    fontWeight: "700",
    marginBottom: 12,
  },
  modalText: {
    color: "#9CA3AF",
    fontSize: 16,
    lineHeight: 24,
  },
  modalStrong: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  modalTotalsBox: {
    marginTop: 16,
    backgroundColor: "#0B0F1A",
    borderWidth: 1,
    borderColor: "#2A2F45",
    borderRadius: 18,
    padding: 14,
  },
  modalNoteBox: {
    marginTop: 16,
    backgroundColor: "#0B0F1A",
    borderWidth: 1,
    borderColor: "#2A2F45",
    borderRadius: 18,
    padding: 14,
  },
  modalNoteLabel: {
    color: "#F97316",
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    marginBottom: 6,
  },
  modalNoteText: {
    color: "#FFFFFF",
    lineHeight: 20,
  },
  modalButtonRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 24,
  },
  modalSecondaryButton: {
    flex: 1,
    backgroundColor: "#2A2F45",
    paddingVertical: 16,
    borderRadius: 18,
  },
  modalSecondaryButtonText: {
    color: "#FFFFFF",
    textAlign: "center",
    fontSize: 16,
    fontWeight: "700",
  },
  modalPrimaryButton: {
    flex: 1,
    backgroundColor: "#F97316",
    paddingVertical: 16,
    borderRadius: 18,
  },
  modalPrimaryButtonText: {
    color: "#FFFFFF",
    textAlign: "center",
    fontSize: 16,
    fontWeight: "700",
  },
  successCard: {
    width: "100%",
    backgroundColor: "#151A2D",
    borderRadius: 28,
    padding: 24,
    overflow: "hidden",
  },
  successTitle: {
    color: "#FFFFFF",
    fontSize: 28,
    fontWeight: "700",
    marginBottom: 12,
    zIndex: 2,
  },
  successText: {
    color: "#9CA3AF",
    fontSize: 16,
    lineHeight: 24,
    zIndex: 2,
  },
  successButton: {
    backgroundColor: "#F97316",
    marginTop: 24,
    paddingVertical: 16,
    borderRadius: 18,
    zIndex: 2,
  },
  successButtonText: {
    color: "#FFFFFF",
    textAlign: "center",
    fontSize: 16,
    fontWeight: "700",
  },
  confettiOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 1,
    overflow: "hidden",
  },
  confettiPiece: {
    position: "absolute",
  },
});