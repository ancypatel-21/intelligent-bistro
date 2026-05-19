import { useMemo, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from "react-native";

import { COUPONS, evaluateCoupon } from "../../data/coupons";
import { useCartStore } from "../../store/cart";

export default function OffersScreen() {
  const [message, setMessage] = useState("");

  const items = useCartStore((state) => state.items);
  const appliedCouponCode = useCartStore((state) => state.appliedCouponCode);
  const applyCoupon = useCartStore((state) => state.applyCoupon);
  const clearCoupon = useCartStore((state) => state.clearCoupon);
  const subtotal = useCartStore((state) => state.subtotal());
  const discountAmount = useCartStore((state) => state.discountAmount());
  const totalPrice = useCartStore((state) => state.totalPrice());

  const couponEvaluations = useMemo(() => {
    return COUPONS.map((coupon) => {
      const evaluation = evaluateCoupon(coupon.code, items, subtotal, new Date());
      return {
        coupon,
        ...evaluation,
      };
    });
  }, [items, subtotal]);

  const handleApplyCoupon = (code: string) => {
    const evaluation = evaluateCoupon(code, items, subtotal, new Date());

    if (!evaluation.eligible) {
      setMessage(evaluation.reason || "This coupon is not available yet.");
      return;
    }

    applyCoupon(code);
    setMessage(`${code.toUpperCase()} applied successfully.`);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.title}>Offers</Text>
      <Text style={styles.subtitle}>
        Pick a coupon to unlock savings on your order.
      </Text>

      <View style={styles.summaryCard}>
        <Text style={styles.summaryTitle}>Current Order</Text>

        <View style={styles.totalLine}>
          <Text style={styles.totalLabel}>Subtotal</Text>
          <Text style={styles.totalValueSmall}>${subtotal.toFixed(2)}</Text>
        </View>

        <View style={styles.totalLine}>
          <Text style={styles.totalLabel}>Discount</Text>
          <Text style={styles.discountValue}>
            - ${discountAmount.toFixed(2)}
          </Text>
        </View>

        <View style={styles.totalLine}>
          <Text style={styles.totalLabel}>Payable Total</Text>
          <Text style={styles.totalValueBig}>${totalPrice.toFixed(2)}</Text>
        </View>

        {appliedCouponCode ? (
          <View style={styles.appliedBox}>
            <Text style={styles.appliedLabel}>Applied Coupon</Text>
            <View style={styles.appliedRow}>
              <Text style={styles.appliedCode}>{appliedCouponCode}</Text>
              <TouchableOpacity onPress={clearCoupon} style={styles.removeBtn}>
                <Text style={styles.removeBtnText}>Remove</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}
      </View>

      {message ? <Text style={styles.message}>{message}</Text> : null}

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Available Coupons</Text>
        <Text style={styles.sectionHint}>Tap one to apply</Text>
      </View>

      {couponEvaluations.map(({ coupon, eligible, discount, reason }) => {
        const isApplied = appliedCouponCode === coupon.code;

        return (
          <View key={coupon.code} style={styles.couponCard}>
            <View style={styles.couponTopRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.couponCode}>{coupon.code}</Text>
                <Text style={styles.couponRule}>{coupon.rule}</Text>
              </View>

              <View
                style={[
                  styles.statusPill,
                  eligible ? styles.statusPillOpen : styles.statusPillLocked,
                ]}
              >
                <Text style={styles.statusPillText}>
                  {eligible ? "Unlockable" : "Locked"}
                </Text>
              </View>
            </View>

            <Text style={styles.couponDescription}>{coupon.description}</Text>

            {eligible ? (
              <Text style={styles.savingsText}>
                Saves ${discount.toFixed(2)} on this order
              </Text>
            ) : (
              <Text style={styles.lockedText}>{reason}</Text>
            )}

            <TouchableOpacity
              onPress={() => handleApplyCoupon(coupon.code)}
              disabled={isApplied}
              style={[
                styles.applyButton,
                isApplied && styles.applyButtonApplied,
                !eligible && !isApplied && styles.applyButtonLocked,
              ]}
            >
              <Text style={styles.applyButtonText}>
                {isApplied ? "Applied" : eligible ? "Apply Coupon" : "Locked"}
              </Text>
            </TouchableOpacity>
          </View>
        );
      })}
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
    marginBottom: 12,
  },
  summaryTitle: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "700",
    marginBottom: 12,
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
  appliedBox: {
    marginTop: 14,
    backgroundColor: "#0B0F1A",
    borderWidth: 1,
    borderColor: "#2A2F45",
    borderRadius: 18,
    padding: 14,
  },
  appliedLabel: {
    color: "#F97316",
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    marginBottom: 8,
  },
  appliedRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  appliedCode: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "700",
  },
  removeBtn: {
    backgroundColor: "#2A2F45",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
  },
  removeBtnText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
  message: {
    color: "#FFFFFF",
    fontSize: 13,
    marginBottom: 14,
    lineHeight: 18,
  },
  sectionHeader: {
    marginBottom: 12,
  },
  sectionTitle: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "700",
  },
  sectionHint: {
    color: "#9CA3AF",
    fontSize: 13,
    marginTop: 6,
  },
  couponCard: {
    backgroundColor: "#151A2D",
    borderRadius: 22,
    padding: 16,
    marginBottom: 14,
  },
  couponTopRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  couponCode: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "700",
  },
  couponRule: {
    color: "#F97316",
    fontSize: 13,
    fontWeight: "700",
    marginTop: 6,
  },
  statusPill: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignSelf: "flex-start",
  },
  statusPillOpen: {
    backgroundColor: "rgba(34,197,94,0.12)",
    borderWidth: 1,
    borderColor: "#22C55E",
  },
  statusPillLocked: {
    backgroundColor: "rgba(148,163,184,0.10)",
    borderWidth: 1,
    borderColor: "#94A3B8",
  },
  statusPillText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
  couponDescription: {
    color: "#9CA3AF",
    fontSize: 14,
    lineHeight: 20,
    marginTop: 12,
  },
  savingsText: {
    color: "#22C55E",
    marginTop: 10,
    fontSize: 13,
    fontWeight: "700",
  },
  lockedText: {
    color: "#9CA3AF",
    marginTop: 10,
    fontSize: 13,
    lineHeight: 18,
  },
  applyButton: {
    backgroundColor: "#F97316",
    borderRadius: 16,
    paddingVertical: 14,
    marginTop: 14,
  },
  applyButtonApplied: {
    backgroundColor: "#22C55E",
  },
  applyButtonLocked: {
    backgroundColor: "#2A2F45",
  },
  applyButtonText: {
    color: "#FFFFFF",
    textAlign: "center",
    fontSize: 15,
    fontWeight: "700",
  },
});