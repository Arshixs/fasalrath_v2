// File: app/(vendor-tabs)/_layout.js

import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { useTranslation } from "react-i18next";

export default function VendorTabLayout() {
  const { t } = useTranslation();
  return (
    <Tabs
      screenOptions={{
        headerShown: false, // We use custom headers in each screen
        tabBarActiveTintColor: "#457B9D", // Vendor Blue
        tabBarInactiveTintColor: "#888",
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "600",
        },
        tabBarStyle: {
          paddingTop: 4,
          paddingBottom: 4,
          height: 58,
        },
        tabBarAllowFontScaling: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t("Dashboard"),
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons
              name="view-dashboard"
              color={color}
              size={size}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="products"
        options={{
          title: t("Products"),
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="store" color={color} size={size} />
          ),
        }}
      />
      {/* <Tabs.Screen
        name="rentals"
        options={{
          title: 'Rentals',
          tabBarIcon: ({ color, size }) => (
            // Using a valid icon for rentals
            <MaterialCommunityIcons name="key-variant" color={color} size={size} />
          ),
        }}
      /> */}
      <Tabs.Screen
        name="orders"
        options={{
          title: t("Orders"),
          tabBarIcon: ({ color, size }) => (
            // Using a valid icon for rentals
            <MaterialCommunityIcons
              name="key-variant"
              color={color}
              size={size}
            />
          ),
        }}
      />
      {/* <Tabs.Screen
        name="bargain"
        options={{
          title: 'Messages',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="chat" color={color} size={size} />
          ),
        }}
      /> */}
      <Tabs.Screen
        name="profile"
        options={{
          title: t("Profile"),
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons
              name="account-circle"
              color={color}
              size={size}
            />
          ),
        }}
      />
    </Tabs>
  );
}
