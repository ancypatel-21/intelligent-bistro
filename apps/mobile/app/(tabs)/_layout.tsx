import { useState } from "react";
import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import {
  View,
  TouchableOpacity,
  Text,
  StyleSheet,
} from "react-native";

import CartToast from "../../components/CartToast";
import ChatPanel from "../../components/ChatPanel";

export default function TabLayout() {
  const [chatVisible, setChatVisible] = useState(false);

  return (
    <View style={styles.container}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarStyle: {
            backgroundColor: "#0B0F1A",
            borderTopColor: "#1F2437",
            height: 88,
            paddingBottom: 12,
            paddingTop: 10,
          },
          tabBarActiveTintColor: "#FFFFFF",
          tabBarInactiveTintColor: "#8B93A7",
          tabBarLabelStyle: {
            fontSize: 12,
            fontWeight: "600",
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: "Home",
            tabBarIcon: ({ color, focused }) => (
              <Ionicons
                name={focused ? "home" : "home-outline"}
                size={22}
                color={color}
              />
            ),
          }}
        />

        <Tabs.Screen
          name="offers"
          options={{
            title: "Offers",
            tabBarIcon: ({ color, focused }) => (
              <Ionicons
                name={focused ? "pricetag" : "pricetag-outline"}
                size={22}
                color={color}
              />
            ),
          }}
        />

        <Tabs.Screen
          name="explore"
          options={{
            title: "Cart",
            tabBarIcon: ({ color, focused }) => (
              <Ionicons
                name={focused ? "cart" : "cart-outline"}
                size={22}
                color={color}
              />
            ),
          }}
        />
      </Tabs>

      <TouchableOpacity
        style={styles.fab}
        activeOpacity={0.9}
        onPress={() => setChatVisible(true)}
      >
        <Ionicons name="chatbubble-ellipses" size={20} color="#FFFFFF" />
        <Text style={styles.fabText}>AI</Text>
      </TouchableOpacity>

      <CartToast />

      <ChatPanel
        visible={chatVisible}
        onClose={() => setChatVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  fab: {
    position: "absolute",
    right: 18,
    bottom: 106,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#F97316",
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderRadius: 999,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
    zIndex: 20,
  },
  fabText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
});