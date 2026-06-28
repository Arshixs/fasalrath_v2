import React, { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { useRouter } from "expo-router";

const fallbackPrices = [
  { crop: "Wheat", price: 2275, location: "Varanasi", unit: "quintal" },
  { crop: "Paddy", price: 2183, location: "Varanasi", unit: "quintal" },
  { crop: "Mustard", price: 5450, location: "Varanasi", unit: "quintal" },
  { crop: "Potato", price: 1300, location: "Varanasi", unit: "quintal" },
  { crop: "Onion", price: 2200, location: "Varanasi", unit: "quintal" },
  { crop: "Tomato", price: 2800, location: "Varanasi", unit: "quintal" }
];

export default function MarketTicker() {
  const router = useRouter();
  const [prices, setPrices] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetchPrices = async () => {
    const apiBaseUrl = process.env.EXPO_PUBLIC_API_BASE_URL || "http://192.168.137.1:5000";
    const requestUrl = `${apiBaseUrl}/api/market/live-prices`;
    console.log(`[MarketTicker] Fetching prices from: ${requestUrl}`);
    try {
      const response = await fetch(requestUrl);
      const data = await response.json();
      if (Array.isArray(data) && data.length > 0) {
        setPrices(data);
      } else {
        console.log("[MarketTicker] Data is not a non-empty array, using fallbackPrices:", data);
        setPrices(fallbackPrices);
      }
    } catch (error) {
      console.warn("[MarketTicker] Failed to fetch live prices, using fallbacks:", error.message);
      setPrices(fallbackPrices);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPrices();
  }, []);

  useEffect(() => {
    if (prices.length <= 1) return;

    const interval = setInterval(() => {
      setCurrentIndex((prevIndex) => (prevIndex + 1) % prices.length);
    }, 3000); // Change text every 3 seconds

    return () => clearInterval(interval);
  }, [prices]);

  const getTickerText = () => {
    if (loading) {
      return "📈 Loading today's live crop market prices...";
    }
    if (prices.length === 0) {
      return "📈 Check Out Live Price Of Crops →";
    }
    const currentItem = prices[currentIndex];
    return `🌾 Live: ${currentItem.crop} - ₹${currentItem.price}/${currentItem.unit} • Tap to view all`;
  };

  return (
    <TouchableOpacity
      style={styles.container}
      activeOpacity={0.85}
      onPress={() => router.push("/live-market")}
    >
      <View style={styles.content}>
        <Text style={styles.text} numberOfLines={1}>
          {getTickerText()}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#EAF8E9",
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 8,
    height: 38,
    justifyContent: "center",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#A3D9A5",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  text: {
    fontSize: 13,
    fontWeight: "700",
    color: "#2C6B30",
  },
});