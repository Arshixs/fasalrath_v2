import { FontAwesome, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
// import { API_BASE_URL } from "../../secret";
const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL;
import { VENDOR_COLOR } from "../../constants";
import ScreenWrapper from "../../src/components/common/ScreenWrapper";
import MarketTicker from "../../src/components/common/marketTicker";
import { useAuth } from "../../src/context/AuthContext";

export default function VendorDashboard() {
  const { t } = useTranslation();
  const { user, signOut } = useAuth();
  const router = useRouter();
  const [recentOrders, setRecentOrders] = useState([]);
  const [totalRevenue, setTotalRevenue] = useState(NaN);
  const [activeOrders, setActiveOrders] = useState(NaN);
  const [pendingOrders, setPendingOrders] = useState(NaN);

  const fetchProfile = async () => {
    // Add null check for user and token
    if (!user?.token) {
      console.log(t("No user token available"));
      return;
    }

    try {
      const res = await fetch(`${API_BASE_URL}/api/vendor/auth/my`, {
        method: "GET",
        headers: {
          "Content-type": "application/json",
          Authorization: `Bearer ${user.token}`,
        },
      });

      const data = await res.json();

      if (res.ok) {
       // console.log(data);
        setRecentOrders(data.recentOrders);
        setTotalRevenue(data.stats.monthlyRevenue);
        setPendingOrders(data.stats.pendingOrders);
        setActiveOrders(data.stats.activeOrders);
      }
    } catch (error) {
      console.error(t("Failed to fetch profile:"), error);
    }
  };

  useEffect(() => {
    // Only fetch if user and token exist
    if (user?.token) {
      fetchProfile();
    }
  }, [user]);

  // Helper function to get status color
  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case "completed":
        return VENDOR_COLOR;
      case "pending":
        return "#F4A261";
      case "rejected":
        return "#E76F51";
      default:
        return "#666";
    }
  };

  // Helper function to get status color
  const getStatus = (status) => {
    switch (status?.toLowerCase()) {
      case "completed":
        return t("Completed");
      case "pending":
        return t("Pending");
      case "rejected":
        return t("Rejected");
      default:
        return t();
    }
  };
  // Helper function to format order ID
  const formatOrderId = (id) => {
    return `#${id.slice(-6).toUpperCase()}`;
  };

  // Mock data for the dashboard
  const stats = [
    {
      label: t("Total Sales (Month)"),
      value: `${totalRevenue}`,
      icon: "currency-inr",
    },
    {
      label: t("Pending Orders"),
      value: `${pendingOrders}`,
      icon: "package-variant-closed",
    },
    {
      label: t("Active Orders"),
      value: `${activeOrders}`,
      icon: "run",
    },
  ];

  const quickActions = [
    {
      title: t("My Products"),
      icon: "store",
      color: "#2A9D8F",
      route: "/(vendor-tabs)/products",
    },
    {
      title: t("My Orders"),
      icon: "package",
      color: "#457B9D",
      route: "/(vendor-tabs)/orders",
    },
    {
      title: t("Transactions"),
      icon: "transfer",
      color: "#F4A261",
      route: "/transaction-history",
    },
    {
      title: t("Add New Product"),
      icon: "plus-box",
      color: "#E76F51",
      route: "/add-edit-product",
    },
  ];

  return (
    <ScreenWrapper>
      <ScrollView style={styles.scrollView}>
        <View style={styles.container}>
          {/* Header Gradient Box */}
          <LinearGradient
            colors={["#457B9D", "#1D3557"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.headerGradientBox}
          >
            <View style={styles.headerContentContainer}>
              <View style={styles.headerLeft}>
                <Text style={styles.greetingText}>{t("Welcome back,")}</Text>
                <Text style={styles.userNameText}>{user ? user.name : t("Vendor")}!</Text>
                
                {/* Address and Level Info Box */}
                <View style={styles.metaBox}>
                  <View style={[styles.metaColumn, { flexShrink: 1 }]}>
                    <MaterialCommunityIcons name="map-marker" size={14} color="#FFF" />
                    <Text style={styles.metaText} numberOfLines={1}>
                      {user?.address || t("Location N/A")}
                    </Text>
                  </View>
                  <View style={styles.metaColumnDivider} />
                  <View style={styles.metaColumn}>
                    <MaterialCommunityIcons name="shield-star" size={14} color="#FFD700" />
                    <Text style={styles.metaText}>{t("Verified Vendor")}</Text>
                  </View>
                </View>
              </View>

              <TouchableOpacity
                style={styles.profileButtonGradient}
                onPress={() => router.push("/(vendor-tabs)/profile")}
              >
                {user?.profileImage ? (
                  <Image source={{ uri: user.profileImage }} style={styles.avatarImageGradient} />
                ) : (
                  <FontAwesome name="user-circle" size={44} color="#FFFFFF" />
                )}
              </TouchableOpacity>
            </View>
          </LinearGradient>

          {/* Market Ticker Strip */}
          <MarketTicker />

          {/* Stats Cards */}
          <View style={styles.statsContainer}>
            {stats.map((stat, index) => (
              <View key={index} style={styles.statCard}>
                <MaterialCommunityIcons
                  name={stat.icon}
                  size={24}
                  color={VENDOR_COLOR}
                />
                <Text style={styles.statValue}>{stat.value}</Text>
                <Text style={styles.statLabel}>{stat.label}</Text>
              </View>
            ))}
          </View>

          {/* Quick Actions */}
          <Text style={styles.sectionTitle}>{t("Quick Actions")}</Text>
          <View style={styles.actionsGrid}>
            {quickActions.map((action) => (
              <TouchableOpacity
                key={action.title}
                style={styles.actionCard}
                onPress={() => router.push(action.route)}
                activeOpacity={0.7}
              >
                <View
                  style={[
                    styles.actionIconContainer,
                    { backgroundColor: action.color },
                  ]}
                >
                  <MaterialCommunityIcons
                    name={action.icon}
                    size={28}
                    color="#FFFFFF"
                  />
                </View>
                <Text style={styles.actionTitle}>{action.title}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Recent Orders List - Dynamic */}
          <Text style={styles.sectionTitle}>{t("Recent Orders")}</Text>
          {recentOrders.length > 0 ? (
            recentOrders.map((order) => (
              <View key={order._id} style={styles.taskCard}>
                <View style={styles.taskLeft}>
                  <Text style={styles.taskTitle}>
                    {t("Order")} {formatOrderId(order._id)}
                  </Text>
                  <Text style={styles.taskTime}>
                    {order.productSnapshot.name}
                  </Text>
                  <Text style={styles.taskSubtitle}>
                    {t("Qty:")} {order.quantity} | ₹{order.totalAmount}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.taskStatus,
                    { color: getStatusColor(order.status) },
                  ]}
                >
                  {getStatus(order.status)}
                </Text>
              </View>
            ))
          ) : (
            <View style={styles.emptyState}>
              <MaterialCommunityIcons
                name="package-variant"
                size={48}
                color="#CCC"
              />
              <Text style={styles.emptyStateText}>{t("No recent orders")}</Text>
            </View>
          )}
        </View>
      </ScrollView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
  },
  container: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 20,
    marginBottom: 30,
  },
  greeting: {
    fontSize: 16,
    color: "#666",
  },
  userName: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#264653",
    marginTop: 4,
  },
  profileButton: {
    padding: 5,
  },
  avatarImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  statsContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 24,
  },
  statCard: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    marginHorizontal: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  statValue: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#264653",
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
    color: "#666",
    marginTop: 4,
    textAlign: "center",
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#264653",
    marginBottom: 16,
    marginTop: 16,
  },
  actionsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  actionCard: {
    width: "48%",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  actionIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#264653",
    textAlign: "center",
  },
  taskCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    elevation: 1,
  },
  taskLeft: {
    flex: 1,
  },
  taskTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#264653",
    marginBottom: 2,
  },
  taskTime: {
    fontSize: 13,
    color: "#666",
    marginBottom: 2,
  },
  taskSubtitle: {
    fontSize: 12,
    color: "#999",
    marginTop: 4,
  },
  taskStatus: {
    fontSize: 14,
    fontWeight: "600",
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 40,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
  },
  emptyStateText: {
    fontSize: 16,
    color: "#999",
    marginTop: 12,
  },
  headerGradientBox: {
    paddingVertical: 20,
    paddingHorizontal: 20,
    borderRadius: 16,
    marginBottom: 20,
  },
  headerContentContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerLeft: {
    flex: 1,
    marginRight: 10,
  },
  greetingText: {
    fontSize: 13,
    color: "rgba(255, 255, 255, 0.8)",
  },
  userNameText: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#FFFFFF",
    marginTop: 2,
  },
  metaBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.2)",
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 10,
    marginTop: 12,
    alignSelf: "flex-start",
    maxWidth: "100%",
  },
  metaColumn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  metaColumnDivider: {
    width: 1,
    height: 14,
    backgroundColor: "rgba(255, 255, 255, 0.3)",
    marginHorizontal: 8,
  },
  metaText: {
    fontSize: 12,
    color: "#FFFFFF",
    fontWeight: "600",
    flexShrink: 1,
  },
  profileButtonGradient: {
    padding: 2,
    borderRadius: 25,
    borderWidth: 2,
    borderColor: "rgba(255, 255, 255, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  avatarImageGradient: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
});
