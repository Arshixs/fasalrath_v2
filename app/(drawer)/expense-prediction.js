import { FontAwesome, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useState, useCallback } from "react";
import { useFocusEffect } from "@react-navigation/native";
import { useTranslation } from "react-i18next";
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
// import { API_BASE_URL } from "../../secret";
const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL;
import Button from "../../src/components/common/Button";
import ScreenWrapper from "../../src/components/common/ScreenWrapper";
import { useAuth } from "../../src/context/AuthContext";

export default function ExpensePredictionScreen() {
  const { user } = useAuth();
  const authToken = user?.token;
  const router = useRouter();
  const { t } = useTranslation();

  // State
  const [crops, setCrops] = useState([]);
  const [fields, setFields] = useState([]);
  const [selectedCrop, setSelectedCrop] = useState(null);
  const [selectedField, setSelectedField] = useState(null);
  const [landArea, setLandArea] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [useSoilData, setUseSoilData] = useState(false);
  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [hasSoilData, setHasSoilData] = useState(false);

  useFocusEffect(
    useCallback(() => {
      setSelectedCrop(null);
      setSelectedField(null);
      setLandArea("");
      setSearchQuery("");
      setUseSoilData(false);
      setPrediction(null);
      setError(null);
      setHasSoilData(false);
    }, [])
  );

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    try {
      const [cropRes, fieldRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/crops/crops`, {
          headers: { Authorization: `Bearer ${authToken}` },
        }),
        fetch(`${API_BASE_URL}/api/farm/fields`, {
          headers: { Authorization: `Bearer ${authToken}` },
        }),
      ]);

      const cropData = await cropRes.json();
      const fieldData = await fieldRes.json();

      setCrops(cropData.crops || []);
      setFields(fieldData.fields || []);
    } catch (err) {
      console.error(t("Initialization Error"), err);
    }
  };

  const handleSelectField = async (field) => {
    setSelectedField(field);
    setLandArea(field.area.toString());
    setUseSoilData(false);

    try {
      const res = await fetch(
        `${API_BASE_URL}/api/data/soil/latest?fieldId=${field._id}`,
        {
          headers: { Authorization: `Bearer ${authToken}` },
        },
      );
      const data = await res.json();
      setHasSoilData(!!data.soilData);
    } catch (err) {
      setHasSoilData(false);
    }
  };

  const handlePredictExpense = async () => {
    setError(null);
    if (!selectedCrop || !landArea) {
      setError(t("Please select a crop and land area."));
      return;
    }

    setLoading(true);
    try {
      const url = `${API_BASE_URL}/api/data/expenses/predict?crop=${selectedCrop.cropName
        }&area=${landArea}&fieldId=${selectedField?._id || ""
        }&useSoilData=${useSoilData}`;

      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${authToken}` },
      });

      if (!res.ok) throw new Error(t("Failed to calculate prediction."));
      const data = await res.json();
      setPrediction(data.prediction);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const filteredCrops = crops.filter((c) =>
    c.cropName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    t(c.cropName).toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const formatCurrency = (val) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(val || 0);

  const getTranslatedLocation = (loc) => {
    if (!loc) return "";
    if (loc === "National Average") return t("National Average");
    if (loc === "Market Estimate") return t("Market Estimate");
    if (loc.startsWith("Avg of") && loc.endsWith("nearby markets")) {
      const match = loc.match(/\d+/);
      const count = match ? match[0] : "";
      return t("Avg of {{count}} nearby markets", { count });
    }
    if (loc.endsWith(" (Latest)")) {
      const baseLoc = loc.replace(" (Latest)", "");
      return `${t(baseLoc)} (${t("Latest")})`;
    }
    return t(loc);
  };

  const renderBreakdownItem = (label, amount, icon) => (
    <View style={styles.breakdownRow} key={label}>
      <View style={styles.breakdownLabelGroup}>
        <MaterialCommunityIcons name={icon} size={18} color="#666" />
        <Text style={styles.breakdownLabel}>{label}</Text>
      </View>
      <Text style={styles.breakdownValue}>{formatCurrency(amount)}</Text>
    </View>
  );

  return (
    <ScreenWrapper>
      <ScrollView style={styles.scrollView}>
        <View style={styles.container}>
          <View style={styles.header}>
            <TouchableOpacity
              onPress={() => router.back()}
              style={styles.backButton}
            >
              <FontAwesome name="arrow-left" size={20} color="#264653" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>{t("Expense Prediction")}</Text>
          </View>

          {/* Input Sections */}
          <Text style={styles.sectionTitle}>{t("Select Field")}</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.fieldList}
          >
            {fields.map((f) => (
              <TouchableOpacity
                key={f._id}
                onPress={() => handleSelectField(f)}
                style={[
                  styles.fieldChip,
                  selectedField?._id === f._id && styles.activeChip,
                ]}
              >
                <Text
                  style={[
                    styles.fieldChipText,
                    selectedField?._id === f._id && styles.activeChipText,
                  ]}
                >
                  {f.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionTitle}>{t("Land Area (Acres)")}</Text>
              <TextInput
                style={styles.input}
                value={landArea}
                onChangeText={setLandArea}
                keyboardType="decimal-pad"
                placeholder="0.0"
              />
            </View>
            {hasSoilData && (
              <TouchableOpacity
                onPress={() => setUseSoilData(!useSoilData)}
                style={[
                  styles.soilToggle,
                  useSoilData && styles.soilToggleActive,
                ]}
              >
                <MaterialCommunityIcons
                  name="test-tube"
                  size={20}
                  color={useSoilData ? "#FFF" : "#2A9D8F"}
                />
                <Text
                  style={[
                    styles.soilText,
                    useSoilData && { color: "#FFF" },
                  ]}
                >
                  {t("Soil-Sync")}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          <Text style={styles.sectionTitle}>{t("Select Crop")}</Text>
          <TextInput
            style={styles.searchBar}
            placeholder={t("Search 30+ crops...")}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />

          <View style={styles.cropsGrid}>
            {filteredCrops.map((crop) => (
              <TouchableOpacity
                key={crop._id}
                style={[
                  styles.cropCard,
                  selectedCrop?._id === crop._id && styles.cropCardActive,
                ]}
                onPress={() => setSelectedCrop(crop)}
              >
                <MaterialCommunityIcons
                  name={crop.icon || "leaf"}
                  size={28}
                  color={selectedCrop?._id === crop._id ? "#FFF" : "#2A9D8F"}
                />
                <Text
                  style={[
                    styles.cropName,
                    selectedCrop?._id === crop._id && { color: "#FFF" },
                  ]}
                >
                  {t(crop.cropName)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Button
            title={t("Analyze Profitability")}
            onPress={handlePredictExpense}
            loading={loading}
          />

          {/* Results Section */}
          {prediction && (
            <View style={styles.resultContainer}>
              <View style={styles.totalCard}>
                <Text style={styles.totalLabel}>
                  {t("Total Estimated Investment")}
                </Text>
                <Text style={styles.totalAmount}>
                  {formatCurrency(prediction.totalExpense)}
                </Text>
              </View>

              <View style={styles.breakdownContainer}>
                <Text style={styles.sectionTitle}>{t("Cost Breakdown")}</Text>
                {prediction.breakdown &&
                  Object.entries(prediction.breakdown).map(([key, val]) =>
                    renderBreakdownItem(
                      t(key.charAt(0).toUpperCase() + key.slice(1)),
                      val,
                      "circle-outline",
                    ),
                  )}
              </View>

              {/* Revenue Comparison */}
              {(prediction.expectedRevenueMSP ||
                prediction.expectedRevenueMarket) && (
                  <>
                    <Text style={styles.sectionTitle}>
                      {t("Expected Revenue Scenarios")}
                    </Text>
                    <View style={styles.comparisonRow}>
                      {/* MSP Card */}
                      {prediction.expectedRevenueMSP !== null && (
                        <View
                          style={[
                            styles.revCard,
                            prediction.metadata?.recommendedChannel ===
                            "Government (MSP)" && styles.bestValueCard,
                          ]}
                        >
                          {prediction.metadata?.recommendedChannel ===
                            "Government (MSP)" && (
                              <View style={styles.bestBadge}>
                                <Text style={styles.bestText}>{t("BEST")}</Text>
                              </View>
                            )}
                          <Text style={styles.revLabel}>{t("Govt MSP")}</Text>
                          <Text style={styles.revVal}>
                            {formatCurrency(prediction.expectedRevenueMSP)}
                          </Text>
                          <Text style={styles.profitLabel}>
                            {t("Net Profit")}:{" "}
                            {formatCurrency(
                              prediction.expectedRevenueMSP -
                              prediction.totalExpense,
                            )}
                          </Text>
                        </View>
                      )}

                      {/* Market Card */}
                      {prediction.expectedRevenueMarket !== null && (
                        <View
                          style={[
                            styles.revCard,
                            { borderColor: "#E9C46A" },
                            prediction.metadata?.recommendedChannel ===
                            "Marketplace" && styles.bestValueCardMarket,
                          ]}
                        >
                          {prediction.metadata?.recommendedChannel ===
                            "Marketplace" && (
                              <View
                                style={[
                                  styles.bestBadge,
                                  { backgroundColor: "#E9C46A" },
                                ]}
                              >
                                <Text style={styles.bestText}>{t("BEST")}</Text>
                              </View>
                            )}
                          <Text style={styles.revLabel}>{t("Market Price")}</Text>
                          <Text style={styles.revVal}>
                            {formatCurrency(prediction.expectedRevenueMarket)}
                          </Text>
                          <Text style={styles.locationTag}>
                            <FontAwesome name="map-marker" size={10} />{" "}
                            {getTranslatedLocation(prediction.metadata?.locationUsed)}
                          </Text>
                          <Text
                            style={[styles.profitLabel, { color: "#E9C46A" }]}
                          >
                            {t("Net Profit")}:{" "}
                            {formatCurrency(
                              prediction.expectedRevenueMarket -
                              prediction.totalExpense,
                            )}
                          </Text>
                        </View>
                      )}
                    </View>
                  </>
                )}
            </View>
          )}
        </View>
      </ScrollView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  scrollView: { flex: 1 },
  container: { padding: 20, paddingBottom: 40 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 20,
    marginBottom: 10,
  },
  backButton: { marginRight: 15 },
  headerTitle: { fontSize: 24, fontWeight: "bold", color: "#264653" },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#264653",
    marginVertical: 10,
  },
  fieldList: { marginBottom: 15 },
  fieldChip: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#DDD",
    marginRight: 10,
  },
  activeChip: { backgroundColor: "#264653", borderColor: "#264653" },
  activeChipText: { color: "#FFF" },
  row: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 10,
    marginBottom: 15,
  },
  input: {
    backgroundColor: "#FFF",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#DDD",
    padding: 12,
    fontSize: 16,
  },
  soilToggle: {
    height: 50,
    paddingHorizontal: 15,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#2A9D8F",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  soilToggleActive: { backgroundColor: "#2A9D8F" },
  soilText: { fontWeight: "600", color: "#2A9D8F" },
  searchBar: {
    backgroundColor: "#F0F0F0",
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
  },
  cropsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 20,
  },
  cropCard: {
    width: "30%",
    height: 90,
    backgroundColor: "#FFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#EEE",
    alignItems: "center",
    justifyContent: "center",
    padding: 5,
  },
  cropCardActive: { backgroundColor: "#2A9D8F", borderColor: "#2A9D8F" },
  cropName: {
    fontSize: 12,
    fontWeight: "600",
    color: "#2A9D8F",
    marginTop: 5,
    textAlign: "center",
  },
  resultContainer: { marginTop: 20 },
  totalCard: {
    backgroundColor: "#264653",
    padding: 20,
    borderRadius: 15,
    alignItems: "center",
  },
  totalLabel: { color: "#AAA", fontSize: 12 },
  totalAmount: { color: "#FFF", fontSize: 32, fontWeight: "bold" },
  breakdownContainer: {
    marginTop: 15,
    backgroundColor: "#F9F9F9",
    borderRadius: 12,
    padding: 15,
  },
  breakdownRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#EEE",
  },
  breakdownLabelGroup: { flexDirection: "row", alignItems: "center", gap: 8 },
  breakdownLabel: { fontSize: 14, color: "#555" },
  breakdownValue: { fontSize: 14, fontWeight: "600", color: "#264653" },
  comparisonRow: { flexDirection: "row", gap: 10 },
  revCard: {
    flex: 1,
    padding: 15,
    backgroundColor: "#FFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#2A9D8F",
    position: "relative",
  },
  bestValueCard: {
    borderWidth: 2,
    shadowColor: "#2A9D8F",
    shadowOpacity: 0.2,
    elevation: 4,
  },
  bestValueCardMarket: { borderWidth: 2, borderColor: "#E9C46A", elevation: 4 },
  bestBadge: {
    position: "absolute",
    top: -10,
    right: 10,
    backgroundColor: "#2A9D8F",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  bestText: { color: "#FFF", fontSize: 8, fontWeight: "bold" },
  revLabel: { fontSize: 11, color: "#666", fontWeight: "bold" },
  revVal: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#264653",
    marginVertical: 3,
  },
  locationTag: { fontSize: 9, color: "#888", marginBottom: 5 },
  profitLabel: { fontSize: 10, color: "#2A9D8F", fontWeight: "600" },
});
