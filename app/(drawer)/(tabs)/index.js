// app/(drawer)/(tabs)/index.js
import { FontAwesome, MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation, useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
// import { API_BASE_URL } from "../../../secret";
const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL;
import { FARMER_COLOR } from "../../../constants";
import Button from "../../../src/components/common/Button";
import ScreenWrapper from "../../../src/components/common/ScreenWrapper";
import QuizBannerCard from "../../../src/components/gamification/QuizBannerCard"; // ← NEW
import MarketTicker from "../../../src/components/common/marketTicker";
import { useAuth } from "../../../src/context/AuthContext";

export default function HomeScreen() {
  const navigation = useNavigation();
  const { user, signOut } = useAuth();
  const { t } = useTranslation();
  const router = useRouter();
  const authToken = user?.token;

  const [loading, setLoading] = useState(true);
  const [farmStats, setFarmStats] = useState({
    totalArea: "0.0",
    activeFields: 0,
    activeAlerts: 0,
    avgHealth: 0,
  });
  const [todaysTasks, setTodaysTasks] = useState([]);
  const [level, setLevel] = useState("Bronze");

  const fetchData = async () => {
    if (!authToken) return;
    setLoading(true);
    try {
      // 1. Fetch Stats
      const statsRes = await fetch(`${API_BASE_URL}/api/farm/stats`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!statsRes.ok) throw new Error("Failed to fetch farm stats");
      const statsData = await statsRes.json();
      setFarmStats({
        totalArea: statsData.totalArea || "0.0",
        activeFields: statsData.activeFields || 0,
        activeAlerts: statsData.activeAlerts || 0,
        avgHealth: statsData.avgHealth || 0,
      });

      // 2. Fetch Today's Tasks
      const tasksRes = await fetch(`${API_BASE_URL}/api/farm/tasks/today`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!tasksRes.ok) throw new Error("Failed to fetch tasks");
      const tasksData = await tasksRes.json();
      setTodaysTasks(tasksData.tasks || []);

      // 3. Fetch Gamification Level
      try {
        const gamificationRes = await fetch(`${API_BASE_URL}/api/gamification/profile`, {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        if (gamificationRes.ok) {
          const gamificationData = await gamificationRes.json();
          setLevel(gamificationData.level || "Bronze");
        }
      } catch (e) {
        console.error("Gamification Fetch Error:", e);
      }
    } catch (error) {
      console.error("Home Screen Fetch Error:", error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authToken) fetchData();
  }, [authToken]);

  const quickActions = [
    {
      id: 1,
      title: t("Expense Predictor"),
      description: t("Calculate farming costs"),
      icon: "calculator",
      color: "#2A9D8F",
      route: "/expense-prediction",
    },
    {
      id: 2,
      title: t("Marketplace"),
      description: t("Rentals and buy raw materials"),
      icon: "tools",
      color: "#457B9D",
      route: "/vendor-market-screen",
    },
    {
      id: 3,
      title: t("Price Forecast"),
      description: t("Track crop prices"),
      icon: "chart-line",
      color: "#F4A261",
      route: "/price-forecast",
    },
    {
      id: 4,
      title: t("More Actions"),
      description: t("Explore more features"),
      icon: "more",
      color: "#E76F51",
      route: "all-actions",
    },
    // {
    //   id: 5,
    //   title: t("Crop Guide"),
    //   description: t("Get recommendations"),
    //   icon: "sprout",
    //   color: "#606C38",
    //   route: "/(tabs)/recommendations",
    // },
    // {
    //   id: 6,
    //   title: t("IoT Devices"),
    //   description: t("Monitor sensors"),
    //   icon: "access-point",
    //   color: "#457B9D",
    //   route: "/iot-devices",
    // },
    // {
    //   id: 7,
    //   title: t("My Orders"),
    //   description: t("All orders and Rentals"),
    //   icon: "access-point",
    //   color: "#809d45ff",
    //   route: "/farmer-orders-screen",
    // },
    // {
    //   id: 8,
    //   title: t("My Certificates"),
    //   description: t("All certificates"),
    //   icon: "check-decagram",
    //   color: "#4dff00ff",
    //   route: "/quality",
    // },
    // {
    //   id: 9,
    //   title: t("My Offers"),
    //   description: t("See Requirement offer status"),
    //   icon: "offer",
    //   color: "#459d9dff",
    //   route: "/my-offers",
    // },
  ];

  const stats = [
    {
      label: t("Total Land (Acres)"),
      value: `${farmStats.totalArea}`,
      icon: "terrain",
    },
    {
      label: t("Active Fields"),
      value: `${farmStats.activeFields}`,
      icon: "leaf",
    },
    {
      label: t("Alerts"),
      value: `${farmStats.activeAlerts}`,
      icon: "bell-alert",
    },
  ];

  const handleTaskCompletion = async (taskId) => {
    const originalTasks = todaysTasks;
    const originalStats = farmStats;

    // Optimistically update the local state immediately
    setTodaysTasks((prevTasks) =>
      prevTasks.filter((task) => task._id !== taskId)
    );
    setFarmStats((prevStats) => ({
      ...prevStats,
      todaysTasks: Math.max(0, (prevStats.todaysTasks || 1) - 1),
    }));

    try {
      const res = await fetch(
        `${API_BASE_URL}/api/farm/tasks/${taskId}/complete`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${authToken}`,
            "Content-Type": "application/json",
          },
        },
      );
      if (!res.ok) {
        throw new Error("Failed to complete task");
      }
    } catch (error) {
      console.error("Task completion error:", error.message);
      // Rollback to original state on failure
      setTodaysTasks(originalTasks);
      setFarmStats(originalStats);
      Alert.alert(t("Error"), t("Failed to complete task. Please try again."));
    }
  };

  if (!authToken || loading) {
    return (
      <ScreenWrapper>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2A9D8F" />
        </View>
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper>
      <ScrollView style={styles.scrollView}>
        <View style={styles.container}>
          {/* Header Gradient Box */}
          <LinearGradient
            colors={["#2A9D8F", "#1B4332"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.headerGradientBox}
          >
            <View style={styles.headerContentContainer}>
              <View style={styles.headerLeft}>
                <Text style={styles.greetingText}>{t("Welcome back,")}</Text>
                <Text style={styles.userNameText}>{user ? user.name : t("Farmer")}!</Text>
                
                {/* Address and Level Info Box */}
                <View style={styles.metaBox}>
                  <View style={[styles.metaColumn, { flexShrink: 1 }]}>
                    <MaterialCommunityIcons name="map-marker" size={14} color="#FFF" />
                    <Text style={styles.metaText} numberOfLines={1}>
                      {user?.district ? `${user.district}, ${user.state || ''}` : user?.address || t("Location N/A")}
                    </Text>
                  </View>
                  <View style={styles.metaColumnDivider} />
                  <View style={styles.metaColumn}>
                    <MaterialCommunityIcons name="shield-star" size={14} color="#FFD700" />
                    <Text style={styles.metaText}>{t(level)}</Text>
                  </View>
                </View>
              </View>

              <TouchableOpacity
                style={styles.profileButtonGradient}
                onPress={() => router.push("/(tabs)/profile")}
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
                  color="#2A9D8F"
                />
                <Text style={styles.statValue}>{stat.value}</Text>
                <Text style={styles.statLabel}>{stat.label}</Text>
              </View>
            ))}
          </View>

          {/* ── NEW: Quiz Banner ──────────────────────────────────────────────── */}
          <Text style={styles.sectionTitle}>{t("Knowledge")}</Text>
          <QuizBannerCard />
          {/* ─────────────────────────────────────────────────────────────────── */}

          {/* Featured: Expense Predictor */}
          {/* <TouchableOpacity
            style={styles.featuredCard}
            onPress={() => router.push("/expense-prediction")}
            activeOpacity={0.8}
          >
            <View style={styles.featuredContent}>
              <View style={styles.featuredLeft}>
                <View style={styles.featuredIconContainer}>
                  <MaterialCommunityIcons
                    name="calculator"
                    size={32}
                    color="#FFFFFF"
                  />
                </View>
                <View style={styles.featuredText}>
                  <Text style={styles.featuredTitle}>
                    {t("Expense Predictor")}
                  </Text>
                  <Text style={styles.featuredDescription}>
                    {t("Get accurate cost estimates for your crops")}
                  </Text>
                </View>
              </View>
              <FontAwesome name="chevron-right" size={20} color="#FFFFFF" />
            </View>
          </TouchableOpacity> */}

          {/* Quick Actions */}
          <Text style={styles.sectionTitle}>{t("Quick Actions")}</Text>
          <View style={styles.actionsGrid}>
            {quickActions.map((action) => (
              <TouchableOpacity
                key={action.id}
                style={styles.actionCard}
                onPress={() => router.push(action.route)}
                activeOpacity={0.7}
              >
                <View
                  style={[
                    styles.actionIconContainer,
                    { backgroundColor: action.color + "20" },
                  ]}
                >
                  <MaterialCommunityIcons
                    name={action.icon}
                    size={28}
                    color={action.color}
                  />
                </View>
                <Text style={styles.actionTitle}>{action.title}</Text>
                <Text style={styles.actionDescription}>
                  {action.description}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Today's Tasks */}
          <View style={styles.tasksSection}>
            <Text style={styles.sectionTitle}>
              {t("Today's Tasks")} ({farmStats.todaysTasks || 0})
            </Text>
            {todaysTasks.length === 0 ? (
              <Text style={styles.noTasksText}>
                {t("No tasks scheduled for today. Good work!")}
              </Text>
            ) : (
              todaysTasks.map((task) => (
                <View key={task._id} style={styles.taskCard}>
                  <View style={styles.taskLeft}>
                    <MaterialCommunityIcons
                      name="checkbox-blank-circle-outline"
                      size={24}
                      color="#2A9D8F"
                    />
                    <View style={styles.taskInfo}>
                      <Text style={styles.taskTitle}>{task.title}</Text>
                      <Text style={styles.taskTime}>{task.time}</Text>
                    </View>
                  </View>
                  <TouchableOpacity
                    style={styles.taskCheckbox}
                    onPress={() => handleTaskCompletion(task._id)}
                  >
                    <MaterialCommunityIcons
                      name="check-circle-outline"
                      size={28}
                      color="#2A9D8F"
                    />
                  </TouchableOpacity>
                </View>
              ))
            )}
          </View>

          {/* Sign Out Button */}
          <View style={styles.signOutContainer}>
            <Button title={t("Sign Out")} onPress={signOut} />
          </View>
        </View>
      </ScrollView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  scrollView: { flex: 1, backgroundColor: "#F8F9FA" },
  // loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  container: { padding: 20, paddingBottom: 40 },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
    paddingTop: 10,
  },
  greeting: { fontSize: 16, color: "#666" },
  userName: { fontSize: 26, fontWeight: "800", color: "#264653", marginTop: 2 },
  profileButton: { padding: 8 },
  avatarImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },

  statsContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 24,
    gap: 8,
  },
  statCard: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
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
    marginBottom: 12,
  },

  featuredCard: {
    backgroundColor: "#2A9D8F",
    borderRadius: 16,
    padding: 20,
    marginBottom: 30,
    elevation: 5,
  },
  featuredContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  featuredLeft: { flexDirection: "row", alignItems: "center", flex: 1 },
  featuredIconContainer: {
    width: 60,
    height: 60,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  featuredText: { flex: 1 },
  featuredTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#FFFFFF",
    marginBottom: 4,
  },
  featuredDescription: { fontSize: 14, color: "#FFFFFF", opacity: 0.9 },

  actionsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 30,
  },
  actionCard: {
    width: "48%",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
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
    marginBottom: 4,
  },
  actionDescription: { fontSize: 13, color: "#666" },

  tasksSection: { marginBottom: 30 },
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
  taskLeft: { flexDirection: "row", alignItems: "center", flex: 1 },
  taskInfo: { marginLeft: 12 },
  taskTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#264653",
    marginBottom: 2,
  },
  taskTime: {
    fontSize: 13,
    color: "#666",
  },
  taskCheckbox: {
    padding: 5,
  },
  signOutContainer: {
    marginTop: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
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