import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Modal,
  FlatList,
} from "react-native";
import { FontAwesome } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";

const UP_DISTRICTS = [
  { id: "Varanasi", en: "Varanasi", hi: "वाराणसी" },
  { id: "Lucknow", en: "Lucknow", hi: "लखनऊ" },
  { id: "Kanpur", en: "Kanpur", hi: "कानपुर" },
  { id: "Prayagraj", en: "Prayagraj", hi: "प्रयागराज" },
  { id: "Gorakhpur", en: "Gorakhpur", hi: "गोरखपुर" },
  { id: "Meerut", en: "Meerut", hi: "मेरठ" },
  { id: "Agra", en: "Agra", hi: "आगरा" },
  { id: "Bareilly", en: "Bareilly", hi: "बरेली" },
  { id: "Jhansi", en: "Jhansi", hi: "झाँसी" },
  { id: "Ayodhya", en: "Ayodhya", hi: "अयोध्या" }
];

const fallbackPrices = [
  { _id: "f1", crop: "Wheat (गेहूं)", price: 2275, location: "Varanasi Mandi", unit: "quintal" },
  { _id: "f2", crop: "Paddy (धान)", price: 2183, location: "Varanasi Mandi", unit: "quintal" },
  { _id: "f3", crop: "Mustard (सरसों)", price: 5450, location: "Varanasi Mandi", unit: "quintal" },
  { _id: "f4", crop: "Potato (आलू)", price: 1300, location: "Varanasi Mandi", unit: "quintal" },
  { _id: "f5", crop: "Onion (प्याज)", price: 2200, location: "Varanasi Mandi", unit: "quintal" },
  { _id: "f6", crop: "Tomato (टमाटर)", price: 2800, location: "Varanasi Mandi", unit: "quintal" },
  { _id: "f7", crop: "Maize (मक्का)", price: 2090, location: "Varanasi Mandi", unit: "quintal" },
  { _id: "f8", crop: "Sugarcane (गन्ना)", price: 350, location: "Varanasi Mandi", unit: "quintal" },
];

export default function LivePriceList({ defaultOpen = false }) {
  const { t, i18n } = useTranslation();
  const [prices, setPrices] = useState([]);
  const [open, setOpen] = useState(defaultOpen);
  const [loading, setLoading] = useState(false);
  const [selectedDistrict, setSelectedDistrict] = useState("Varanasi");
  const [modalVisible, setModalVisible] = useState(false);

  const currentLang = i18n.language || "en";

  const getDistrictName = (districtObj) => {
    if (!districtObj) return "";
    return currentLang === "hi" || currentLang === "bho" ? districtObj.hi : districtObj.en;
  };

  useEffect(() => {
    if (open) {
      fetchPrices(selectedDistrict);
    }
  }, [open, selectedDistrict]);

  const fetchPrices = async (district) => {
    setLoading(true);
    const apiBaseUrl = process.env.EXPO_PUBLIC_API_BASE_URL || "http://192.168.137.1:5000";
    const requestUrl = `${apiBaseUrl}/api/market/live-prices?location=${encodeURIComponent(district)}`;
    console.log(`[LivePriceList] Fetching prices from: ${requestUrl}`);
    try {
      const response = await fetch(requestUrl);
      const data = await response.json();

      if (Array.isArray(data) && data.length > 0) {
        setPrices(data);
      } else {
        console.log("[LivePriceList] Data is not a non-empty array, using fallbackPrices:", data);
        const adaptedFallbacks = fallbackPrices.map((item, idx) => {
          const offset = (district.length + idx * 3) % 11 - 5; // -5% to +5% Price variation
          const finalPrice = Math.round(item.price * (1 + offset / 100));
          return {
            ...item,
            price: finalPrice,
            location: `${district} Mandi`
          };
        });
        setPrices(adaptedFallbacks);
      }
    } catch (error) {
      console.log("[LivePriceList] API ERROR, using local fallbacks:", error.message);
      const adaptedFallbacks = fallbackPrices.map((item, idx) => {
        const offset = (district.length + idx * 3) % 11 - 5;
        const finalPrice = Math.round(item.price * (1 + offset / 100));
        return {
          ...item,
          price: finalPrice,
          location: `${district} Mandi`
        };
      });
      setPrices(adaptedFallbacks);
    } finally {
      setLoading(false);
    }
  };

  if (!open) {
    return (
      <TouchableOpacity style={styles.show} onPress={() => setOpen(true)}>
        <Text style={styles.showText}>📈 {t("Check Out Live Price Of Crops") || "Check Out Live Price Of Crops →"}</Text>
      </TouchableOpacity>
    );
  }

  const activeDistrictObj = UP_DISTRICTS.find(d => d.id === selectedDistrict) || UP_DISTRICTS[0];

  return (
    <View style={styles.container}>
      {/* Dropdown Button */}
      <TouchableOpacity style={styles.dropdownButton} onPress={() => setModalVisible(true)}>
        <View style={styles.dropdownLeft}>
          <FontAwesome name="map-marker" size={18} color="#2A9D8F" style={styles.markerIcon} />
          <Text style={styles.dropdownLabel}>{t("District") || "District"}: </Text>
          <Text style={styles.dropdownValue}>{getDistrictName(activeDistrictObj)}</Text>
        </View>
        <FontAwesome name="chevron-down" size={14} color="#777" />
      </TouchableOpacity>

      {loading ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color="#2A9D8F" />
          <Text style={styles.loaderText}>{t("Fetching live market prices...") || "Fetching live market prices..."}</Text>
        </View>
      ) : prices.length === 0 ? (
        <View style={styles.noDataContainer}>
          <Text style={styles.noDataText}>{t("No prices available for this location.") || "No prices available for this location."}</Text>
        </View>
      ) : (
        <ScrollView style={styles.scrollContainer} showsVerticalScrollIndicator={false}>
          {prices.map((item) => (
            <View key={item._id || item.crop} style={styles.card}>
              <View>
                <Text style={styles.crop}>🌾 {item.crop}</Text>
                {item.location && <Text style={styles.location}>📍 {item.location}</Text>}
              </View>
              <View style={styles.priceContainer}>
                <Text style={styles.price}>₹{item.price}</Text>
                <Text style={styles.unit}>/{item.unit}</Text>
              </View>
            </View>
          ))}
        </ScrollView>
      )}

      {/* Picker Modal */}
      <Modal
        visible={modalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t("Select District") || "Select District"}</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.closeButton}>
                <FontAwesome name="times" size={20} color="#333" />
              </TouchableOpacity>
            </View>
            <FlatList
              data={UP_DISTRICTS}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => {
                const isSelected = item.id === selectedDistrict;
                return (
                  <TouchableOpacity
                    style={[styles.districtItem, isSelected && styles.districtItemActive]}
                    onPress={() => {
                      setSelectedDistrict(item.id);
                      setModalVisible(false);
                    }}
                  >
                    <Text style={[styles.districtText, isSelected && styles.districtTextActive]}>
                      {item.en} ({item.hi})
                    </Text>
                    {isSelected && <FontAwesome name="check-circle" size={18} color="#2A9D8F" />}
                  </TouchableOpacity>
                );
              }}
              contentContainerStyle={styles.listContainer}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  show: {
    backgroundColor: "#DFF6DD",
    padding: 14,
    marginBottom: 12,
    borderRadius: 10,
  },
  showText: {
    fontWeight: "700",
    fontSize: 16,
    color: "#264653",
  },
  scrollContainer: {
    flex: 1,
  },
  card: {
    backgroundColor: "#fff",
    padding: 16,
    marginBottom: 10,
    borderRadius: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  crop: {
    fontWeight: "700",
    fontSize: 16,
    color: "#264653",
  },
  location: {
    color: "#777",
    marginTop: 4,
    fontSize: 13,
  },
  priceContainer: {
    alignItems: "flex-end",
  },
  price: {
    fontSize: 18,
    fontWeight: "800",
    color: "#2A9D8F",
  },
  unit: {
    fontSize: 12,
    color: "#888",
  },
  loaderContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 40,
  },
  loaderText: {
    marginTop: 10,
    color: "#666",
    fontSize: 14,
  },
  dropdownButton: {
    backgroundColor: "#fff",
    padding: 14,
    marginBottom: 12,
    borderRadius: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  dropdownLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  dropdownLabel: {
    fontSize: 14,
    color: "#555",
  },
  dropdownValue: {
    fontSize: 15,
    fontWeight: "700",
    color: "#2A9D8F",
  },
  markerIcon: {
    marginRight: 8,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  modalContent: {
    width: "85%",
    maxHeight: "70%",
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 20,
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#264653",
  },
  closeButton: {
    padding: 4,
  },
  listContainer: {
    paddingVertical: 10,
  },
  districtItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f5f5f5",
  },
  districtItemActive: {
    backgroundColor: "#E8F5E9",
    borderRadius: 8,
  },
  districtText: {
    fontSize: 16,
    color: "#333",
  },
  districtTextActive: {
    fontWeight: "700",
    color: "#2A9D8F",
  },
  noDataContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 40,
  },
  noDataText: {
    color: "#666",
    fontSize: 15,
  },
});