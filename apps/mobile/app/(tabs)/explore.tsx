import { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Modal,
} from "react-native";

import { useCartStore } from "../../store/cart";

export default function CartScreen() {
  const [showCheckout, setShowCheckout] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(false);

  const items = useCartStore((state) => state.items);
  const increaseQuantity = useCartStore((state) => state.increaseQuantity);
  const decreaseQuantity = useCartStore((state) => state.decreaseQuantity);
  const removeFromCart = useCartStore((state) => state.removeFromCart);
  const clearCart = useCartStore((state) => state.clearCart);
  const totalItems = useCartStore((state) => state.totalItems);
  const totalPrice = useCartStore((state) => state.totalPrice);

  const handlePlaceOrder = () => {
    clearCart();
    setShowCheckout(false);
    setOrderPlaced(true);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Your Cart</Text>
      <Text style={styles.subtitle}>Review your order before checkout.</Text>

      <View style={styles.summaryCard}>
        <Text style={styles.summaryTitle}>Order Summary</Text>
        <Text style={styles.summaryText}>
          {items.length === 0
            ? "Your cart is empty right now."
            : `${totalItems()} item(s) • $${totalPrice().toFixed(2)}`}
        </Text>
      </View>

      {items.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>Cart is empty</Text>
          <Text style={styles.emptyText}>
            Add items from the menu or use the AI chat to start your order.
          </Text>
        </View>
      ) : (
        <>
          <FlatList
            data={items}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ paddingBottom: 220 }}
            renderItem={({ item }) => (
              <View style={styles.card}>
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
              </View>
            )}
          />

          <View style={styles.footer}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total</Text>
              <Text style={styles.totalValue}>
                ${totalPrice().toFixed(2)}
              </Text>
            </View>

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
        </>
      )}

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
              <Text style={styles.modalStrong}>{totalItems()}</Text> item(s)
              totaling{" "}
              <Text style={styles.modalStrong}>
                ${totalPrice().toFixed(2)}
              </Text>
              .
            </Text>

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
            <Text style={styles.successTitle}>Order Placed</Text>
            <Text style={styles.successText}>
              Your meal is being prepared. Enjoy your Intelligent Bistro
              experience.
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0B0F1A",
    paddingHorizontal: 20,
    paddingTop: 70,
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
  emptyState: {
    marginTop: 40,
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
  footer: {
    position: "absolute",
    left: 20,
    right: 20,
    bottom: 24,
    backgroundColor: "#151A2D",
    borderRadius: 24,
    padding: 20,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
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
  },
  successTitle: {
    color: "#FFFFFF",
    fontSize: 28,
    fontWeight: "700",
    marginBottom: 12,
  },
  successText: {
    color: "#9CA3AF",
    fontSize: 16,
    lineHeight: 24,
  },
  successButton: {
    backgroundColor: "#F97316",
    marginTop: 24,
    paddingVertical: 16,
    borderRadius: 18,
  },
  successButtonText: {
    color: "#FFFFFF",
    textAlign: "center",
    fontSize: 16,
    fontWeight: "700",
  },
});