import { FontAwesome } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState, useCallback } from "react";
import { useFocusEffect } from "@react-navigation/native";
import {
  Dimensions,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Modal,
  FlatList,
} from "react-native";
import { useTranslation } from "react-i18next";
import ScreenWrapper from "../../src/components/common/ScreenWrapper";

const { width } = Dimensions.get("window");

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

const CROP_ITEMS = [
  // Crops
  { id: "Wheat", en: "Wheat", hi: "गेहूं", category: "crop", icon: "🌾", bg: "#E8F5E9" },
  { id: "Paddy", en: "Paddy", hi: "धान", category: "crop", icon: "🌾", bg: "#E8F5E9" },
  { id: "Rice", en: "Rice", hi: "चावल", category: "crop", icon: "🍚", bg: "#E3F2FD" },
  { id: "Maize", en: "Maize", hi: "मक्का", category: "crop", icon: "🌽", bg: "#FFFDE7" },
  { id: "Barley", en: "Barley", hi: "जौ", category: "crop", icon: "🌾", bg: "#E8F5E9" },
  { id: "Mustard", en: "Mustard", hi: "सरसों", category: "crop", icon: "🌱", bg: "#F1F8E9" },
  { id: "Groundnut", en: "Groundnut", hi: "मूंगफली", category: "crop", icon: "🥜", bg: "#EFEBE9" },
  { id: "Soyabean", en: "Soyabean", hi: "सोयाबीन", category: "crop", icon: "🫘", bg: "#F5F5F5" },
  { id: "Gram", en: "Gram", hi: "चना", category: "crop", icon: "🫘", bg: "#F5F5F5" },
 // { id: "Sugarcane", en: "Sugarcane", hi: "गन्ना", category: "crop", icon: "🎋", bg: "#E8F5E9" },
  { id: "Bajra", en: "Bajra", hi: "बाजरा", category: "crop", icon: "🌾", bg: "#E8F5E9" },
  { id: "Casprseed", en: "Casprseed", hi: "कैसप्रसीड (अरंडी)", category: "crop", icon: "🌱", bg: "#F1F8E9" },
  { id: "Cowpea", en: "Cowpea", hi: "लोबिया", category: "crop", icon: "🫘", bg: "#F5F5F5" },
  { id: "Jower", en: "Jower", hi: "ज्वार", category: "crop", icon: "🌾", bg: "#E8F5E9" },
  { id: "Kodo milled", en: "Kodo Milled", hi: "कोदो बाजरा", category: "crop", icon: "🌾", bg: "#E8F5E9" },
  { id: "Lakh", en: "Lakh", hi: "लाख", category: "crop", icon: "🫘", bg: "#F5F5F5" },
  { id: "Lertil", en: "Lertil", hi: "लर्टिल", category: "crop", icon: "🫘", bg: "#F5F5F5" },
  { id: "Linseed", en: "Linseed", hi: "अलसी का बीज", category: "crop", icon: "🌱", bg: "#F1F8E9" },
  { id: "Masur", en: "Masur", hi: "मसूर", category: "crop", icon: "🫘", bg: "#F5F5F5" },
  { id: "Masur daal", en: "Masur Daal", hi: "मसूर दाल", category: "crop", icon: "🫘", bg: "#F5F5F5" },
  { id: "Moong", en: "Moong", hi: "मूंग", category: "crop", icon: "🫘", bg: "#F5F5F5" },
  { id: "Moong daal", en: "Moong Daal", hi: "मूंग दाल", category: "crop", icon: "🫘", bg: "#F5F5F5" },
  { id: "Pea", en: "Pea", hi: "मटर", category: "crop", icon: "🫛", bg: "#E8F5E9" },
  { id: "Seasanum", en: "Seasanum", hi: "तिल", category: "crop", icon: "🌱", bg: "#F1F8E9" },
  { id: "Sunflower", en: "Sunflower", hi: "सूरजमुखी", category: "crop", icon: "🌻", bg: "#FFFDE7" },
  { id: "Tur", en: "Tur", hi: "तुअर", category: "crop", icon: "🫘", bg: "#F5F5F5" },
  { id: "Tur daal", en: "Tur Daal", hi: "तुअर दाल", category: "crop", icon: "🫘", bg: "#F5F5F5" },
  { id: "Uad", en: "Uad", hi: "उड़द", category: "crop", icon: "🫘", bg: "#F5F5F5" },
  { id: "Uraddal", en: "Uraddal", hi: "उड़द दाल", category: "crop", icon: "🫘", bg: "#F5F5F5" },

  // Vegetables & Spices
  { id: "Potato", en: "Potato", hi: "आलू", category: "vegetable", icon: "🥔", bg: "#FFF3E0" },
  { id: "Onion", en: "Onion", hi: "प्याज", category: "vegetable", icon: "🧅", bg: "#FCE4EC" },
  { id: "Tomato", en: "Tomato", hi: "टमाटर", category: "vegetable", icon: "🍅", bg: "#FFEBEE" },
  //{ id: "Garlic", en: "Garlic", hi: "लहसुन", category: "vegetable", icon: "🧄", bg: "#F5F5F5" },
 // { id: "Ginger", en: "Ginger", hi: "अदरक", category: "vegetable", icon: "🫚", bg: "#EFEBE9" },
  //{ id: "Chilli", en: "Chilli", hi: "मिर्च", category: "vegetable", icon: "🌶️", bg: "#FFEBEE" }
];

export default function PriceForecastScreen() {
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const [selectedCrop, setSelectedCrop] = useState(null);
  const [selectedDistrict, setSelectedDistrict] = useState("Varanasi");
  const [modalVisible, setModalVisible] = useState(false);
  const [timeframe, setTimeframe] = useState("3months");

  useFocusEffect(
    useCallback(() => {
      setSelectedCrop(null);
    }, [])
  );

  const currentLang = i18n.language || "en";

  const timeframes = [
    { value: "1month", label: t("1 Month") || "1 Month" },
    { value: "3months", label: t("3 Months") || "3 Months" },
    { value: "6months", label: t("6 Months") || "6 Months" },
  ];

  const getDistrictName = (districtObj) => {
    if (!districtObj) return "";
    return currentLang === "hi" || currentLang === "bho" ? districtObj.hi : districtObj.en;
  };

  const activeDistrictObj = UP_DISTRICTS.find(d => d.id === selectedDistrict) || UP_DISTRICTS[0];

  const renderCropItem = (item) => {
    const isSelected = selectedCrop === item.id;
    return (
      <TouchableOpacity
        key={item.id}
        style={[styles.gridCard, isSelected && styles.gridCardSelected]}
        onPress={() => setSelectedCrop(item.id)}
      >
        <View style={[styles.iconCircle, { backgroundColor: item.bg || "#F5F5F5" }]}>
          <Text style={styles.cardIcon}>{item.icon}</Text>
        </View>
        <Text style={[styles.nameEn, isSelected && styles.nameSelected]}>
          {currentLang === "hi" || currentLang === "bho" ? item.hi : item.en}
        </Text>
        <Text style={styles.nameHi}>
          {currentLang === "hi" || currentLang === "bho" ? item.en : item.hi}
        </Text>
        
        {/* Subtle Checkmark indicator */}
        <View style={styles.cardFooter}>
          <Text style={[styles.actionText, isSelected && styles.actionTextSelected]}>
            {isSelected ? t("Selected") || "Selected" : t("View Forecast") || "View Forecast"}
          </Text>
          <FontAwesome 
            name={isSelected ? "check-circle" : "chevron-right"} 
            size={12} 
            color={isSelected ? "#2A9D8F" : "#B0BEC5"} 
          />
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <ScreenWrapper>
      <View style={styles.mainContainer}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <FontAwesome name="arrow-left" size={20} color="#264653" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{t("Price Forecast") || "Price Forecast"}</Text>
        </View>

        <Text style={styles.subtitle}>
          {t("Select a crop or vegetable below to view and implement price forecast model.") || 
           "Select a crop or vegetable below to view and implement price forecast model."}
        </Text>

        {/* District selector Dropdown */}
        <TouchableOpacity style={styles.dropdownButton} onPress={() => setModalVisible(true)}>
          <View style={styles.dropdownLeft}>
            <FontAwesome name="map-marker" size={18} color="#2A9D8F" style={styles.markerIcon} />
            <Text style={styles.dropdownLabel}>{t("District") || "District"}: </Text>
            <Text style={styles.dropdownValue}>{getDistrictName(activeDistrictObj)}</Text>
          </View>
          <FontAwesome name="chevron-down" size={14} color="#777" />
        </TouchableOpacity>

        {/* Timeframe Selection */}
        <View style={styles.timeframeContainer}>
          {timeframes.map((tf) => (
            <TouchableOpacity
              key={tf.value}
              style={[
                styles.timeframeButton,
                timeframe === tf.value && styles.timeframeButtonSelected,
              ]}
              onPress={() => setTimeframe(tf.value)}
            >
              <Text
                style={[
                  styles.timeframeText,
                  timeframe === tf.value && styles.timeframeTextSelected,
                ]}
              >
                {tf.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          {/* Crops Section */}
          <Text style={styles.categoryTitle}>🌾 {t("Crops") || "Crops (फसलें)"}</Text>
          <View style={styles.gridContainer}>
            {CROP_ITEMS.filter(item => item.category === "crop").map(renderCropItem)}
          </View>

          {/* Vegetables Section */}
          <Text style={[styles.categoryTitle, { marginTop: 25 }]}>
            🥔 {t("Vegetables & Spices") || "Vegetables & Spices (सब्जियां और मसाले)"}
          </Text>
          <View style={[styles.gridContainer, { marginBottom: 30 }]}>
            {CROP_ITEMS.filter(item => item.category === "vegetable").map(renderCropItem)}
          </View>
        </ScrollView>

        {/* Selected Placeholder Alert */}
        {selectedCrop && (
          <View style={styles.placeholderCard}>
            <View style={styles.placeholderHeader}>
              <FontAwesome name="code" size={18} color="#2A9D8F" style={{ marginRight: 8 }} />
              <Text style={styles.placeholderTitle}>
                {t("Selected Crop") || "Selected"}: {selectedCrop} ({timeframes.find(t => t.value === timeframe)?.label})
              </Text>
            </View>
            <Text style={styles.placeholderText}>
              {t("You can now implement your machine learning prediction model logic for this crop over the selected timeframe.") ||
               "You can now implement your machine learning prediction model logic for this crop over the selected timeframe."}
            </Text>
          </View>
        )}
      </View>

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
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 10,
    marginBottom: 8,
  },
  backButton: {
    marginRight: 15,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: "bold",
    color: "#264653",
  },
  subtitle: {
    fontSize: 14,
    color: "#666",
    marginBottom: 16,
    lineHeight: 18,
  },
  dropdownButton: {
    backgroundColor: "#fff",
    padding: 14,
    marginBottom: 16,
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
  scrollView: {
    flex: 1,
  },
  categoryTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#264653",
    marginBottom: 12,
  },
  gridContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 12,
  },
  gridCard: {
    width: (width - 52) / 2,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1.5,
    borderColor: "#ECEFF1",
    alignItems: "center",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
  },
  gridCardSelected: {
    borderColor: "#2A9D8F",
    backgroundColor: "#F0F8F7",
  },
  iconCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  cardIcon: {
    fontSize: 26,
  },
  nameEn: {
    fontSize: 15,
    fontWeight: "700",
    color: "#264653",
    textAlign: "center",
  },
  nameSelected: {
    color: "#2A9D8F",
  },
  nameHi: {
    fontSize: 12,
    color: "#78909C",
    marginTop: 2,
    textAlign: "center",
  },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#ECEFF1",
    paddingTop: 8,
    width: "100%",
  },
  actionText: {
    fontSize: 11,
    color: "#90A4AE",
    marginRight: 4,
  },
  actionTextSelected: {
    color: "#2A9D8F",
    fontWeight: "600",
  },
  placeholderCard: {
    backgroundColor: "#E0F2F1",
    borderRadius: 12,
    padding: 16,
    marginTop: 10,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#B2DFDB",
  },
  placeholderHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 6,
  },
  placeholderTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#00695C",
  },
  placeholderText: {
    fontSize: 13,
    color: "#00796B",
    lineHeight: 18,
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
  timeframeContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  timeframeButton: {
    flex: 1,
    paddingVertical: 10,
    backgroundColor: "#FFFFFF",
    borderRadius: 8,
    marginHorizontal: 4,
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: "#E2E8F0",
  },
  timeframeButtonSelected: {
    backgroundColor: "#F0F8F7",
    borderColor: "#2A9D8F",
  },
  timeframeText: {
    fontSize: 13,
    color: "#555",
    fontWeight: "600",
  },
  timeframeTextSelected: {
    color: "#2A9D8F",
    fontWeight: "700",
  },
});
