import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Linking,
  Alert,
} from "react-native";
import { FontAwesome, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import moment from "moment";
import { useTranslation } from "react-i18next";
import ScreenWrapper from "../src/components/common/ScreenWrapper";
import { useAuth } from "../src/context/AuthContext";

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL;

export default function BuyerInvoicesScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { t } = useTranslation();

  const [purchases, setPurchases] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Fetch purchases from backend
  const fetchPurchases = async (isRefreshing = false) => {
    if (!user?.token) return;

    if (isRefreshing) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/sales/buyer/purchases`, {
        headers: {
          Authorization: `Bearer ${user.token}`,
        },
      });

      const data = await response.json();

      if (response.ok) {
        setPurchases(data.purchases || []);
      } else {
        Alert.alert(t("Error"), data.message || t("Could not fetch invoices"));
      }
    } catch (error) {
      console.error("Fetch purchases error:", error);
      Alert.alert(t("Error"), t("Something went wrong. Please try again."));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchPurchases();
  }, [user]);

  const onRefresh = useCallback(() => {
    fetchPurchases(true);
  }, [user]);

  // Calculate total spent
  const totalSpent = useMemo(() => {
    return purchases.reduce((sum, item) => sum + (item.finalPrice || 0), 0);
  }, [purchases]);

  // Handler to call the farmer
  const handleCallFarmer = (phone) => {
    if (!phone) {
      Alert.alert(t("Error"), t("Phone number not available"));
      return;
    }
    const telUrl = `tel:${phone}`;
    Linking.canOpenURL(telUrl)
      .then((supported) => {
        if (supported) {
          Linking.openURL(telUrl);
        } else {
          Alert.alert(t("Error"), t("Calling is not supported on this device"));
        }
      })
      .catch((err) => console.error("Error opening dialer:", err));
  };

  // Helper to choose icon based on crop category
  const getCropIcon = (category) => {
    const cat = category?.toLowerCase() || "";
    if (cat.includes("rice") || cat.includes("wheat") || cat.includes("grain")) return "barley";
    if (cat.includes("fruit")) return "fruit-cherries";
    if (cat.includes("vegetable")) return "food-apple-outline";
    return "sprout";
  };

  const renderPurchaseItem = ({ item }) => {
    const cropName = item.cropId?.cropName || t("Unknown Crop");
    const category = item.cropId?.category || "";
    const farmerName = item.farmerId?.name || t("Unknown Farmer");
    const farmerPhone = item.farmerId?.phone || "";
    const quantity = item.quantity || 0;
    const unit = item.unit || "kg";
    const amount = item.finalPrice || 0;
    const date = item.soldDate || item.updatedAt;

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.cropIconContainer}>
            <MaterialCommunityIcons
              name={getCropIcon(category)}
              size={24}
              color="#2A9D8F"
            />
          </View>
          <View style={styles.cropInfo}>
            <Text style={styles.cropNameText}>{cropName}</Text>
            <Text style={styles.quantityText}>
              {quantity} {t(unit)}
            </Text>
          </View>
          <View style={styles.amountContainer}>
            <Text style={styles.amountText}>₹{amount.toLocaleString("en-IN")}</Text>
            <Text style={styles.dateText}>{moment(date).format("DD MMM YYYY")}</Text>
          </View>
        </View>

        <View style={styles.cardDivider} />

        {/* Farmer Info Section */}
        <View style={styles.farmerContainer}>
          <View style={styles.farmerInfo}>
            <View style={styles.farmerRow}>
              <MaterialCommunityIcons name="account-outline" size={16} color="#666" />
              <Text style={styles.farmerLabel}>{t("Farmer Name")}:</Text>
              <Text style={styles.farmerValue}>{farmerName}</Text>
            </View>
            {farmerPhone ? (
              <View style={styles.farmerRow}>
                <MaterialCommunityIcons name="phone-outline" size={16} color="#666" />
                <Text style={styles.farmerLabel}>{t("Farmer Phone")}:</Text>
                <Text style={styles.farmerValue}>{farmerPhone}</Text>
              </View>
            ) : null}
            {item.farmerId?.district || item.farmerId?.state ? (
              <View style={styles.farmerRow}>
                <MaterialCommunityIcons name="map-marker-outline" size={16} color="#666" />
                <Text style={styles.farmerLabel}>{t("Location")}:</Text>
                <Text style={styles.farmerValue}>
                  {[item.farmerId?.district, item.farmerId?.state].filter(Boolean).join(", ")}
                </Text>
              </View>
            ) : null}
          </View>

          {farmerPhone ? (
            <TouchableOpacity
              style={styles.callButton}
              onPress={() => handleCallFarmer(farmerPhone)}
              activeOpacity={0.7}
            >
              <FontAwesome name="phone" size={18} color="#FFF" />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    );
  };

  return (
    <ScreenWrapper style={styles.wrapper}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <FontAwesome name="arrow-left" size={20} color="#264653" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t("Invoices & Payments")}</Text>
      </View>

      {/* Summary Card */}
      <View style={styles.summaryCard}>
        <View style={styles.summaryBgCircle1} />
        <View style={styles.summaryBgCircle2} />
        <Text style={styles.summaryLabel}>{t("Total Spent")}</Text>
        <Text style={styles.summaryAmount}>₹{totalSpent.toLocaleString("en-IN")}</Text>
        <Text style={styles.summaryTransactionsCount}>
          {purchases.length} {purchases.length === 1 ? t("Purchase") : t("Purchases")}
        </Text>
      </View>

      {/* Purchases List */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2A9D8F" />
        </View>
      ) : (
        <FlatList
          data={purchases}
          renderItem={renderPurchaseItem}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={["#2A9D8F"]}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <MaterialCommunityIcons
                name="file-document-outline"
                size={60}
                color="#CCC"
              />
              <Text style={styles.emptyText}>{t("No invoices found.")}</Text>
              <Text style={styles.emptySubText}>
                {t("Crops you purchase from the marketplace will show up here.")}
              </Text>
            </View>
          }
        />
      )}
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: "#F8F9FA",
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 40,
    paddingBottom: 16,
    backgroundColor: "#FFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  backButton: {
    marginRight: 16,
    padding: 4,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#264653",
  },
  summaryCard: {
    backgroundColor: "#2A9D8F",
    borderRadius: 20,
    padding: 24,
    margin: 20,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    overflow: "hidden",
    shadowColor: "#2A9D8F",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 6,
  },
  summaryBgCircle1: {
    position: "absolute",
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    top: -50,
    left: -50,
  },
  summaryBgCircle2: {
    position: "absolute",
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    bottom: -40,
    right: -40,
  },
  summaryLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#FFF",
    opacity: 0.85,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  summaryAmount: {
    fontSize: 34,
    fontWeight: "bold",
    color: "#FFFFFF",
    marginTop: 6,
  },
  summaryTransactionsCount: {
    fontSize: 13,
    color: "#FFF",
    opacity: 0.9,
    marginTop: 8,
    backgroundColor: "rgba(255,255,255,0.15)",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    fontWeight: "600",
  },
  listContainer: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  cropIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "#EBF7F5",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  cropInfo: {
    flex: 1,
  },
  cropNameText: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#264653",
  },
  quantityText: {
    fontSize: 13,
    color: "#666",
    marginTop: 2,
  },
  amountContainer: {
    alignItems: "flex-end",
  },
  amountText: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#2A9D8F",
  },
  dateText: {
    fontSize: 11,
    color: "#888",
    marginTop: 4,
  },
  cardDivider: {
    height: 1,
    backgroundColor: "#F0F0F0",
    marginVertical: 12,
  },
  farmerContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  farmerInfo: {
    flex: 1,
    marginRight: 12,
  },
  farmerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
  },
  farmerLabel: {
    fontSize: 13,
    color: "#666",
    marginLeft: 6,
    width: 95,
  },
  farmerValue: {
    fontSize: 13,
    fontWeight: "600",
    color: "#264653",
    flex: 1,
  },
  callButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#2A9D8F",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#2A9D8F",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    marginTop: 60,
    paddingHorizontal: 20,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#264653",
    marginTop: 16,
  },
  emptySubText: {
    fontSize: 14,
    color: "#888",
    textAlign: "center",
    marginTop: 8,
    lineHeight: 20,
  },
});
