import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Linking,
  Alert,
} from "react-native";
import { FontAwesome, MaterialCommunityIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import ScreenWrapper from "../src/components/common/ScreenWrapper";

export default function TrackDeliveryScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const params = useLocalSearchParams();

  // Extract query parameters
  const cropName = params.cropName || t("Crop Needs");
  const farmerName = params.farmerName || t("Unknown Farmer");
  const quantity = params.quantity || "10";
  const unit = params.unit || "ton";

  // Dummy Driver Data
  const driverName = "Ramesh Singh";
  const driverPhone = "+919876543210";
  const vehicleNumber = "UP 65 AB 2026";

  const handleCallDriver = () => {
    const telUrl = `tel:${driverPhone}`;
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

  // Timeline Steps
  const steps = [
    {
      title: t("Order Confirmed"),
      desc: t("Contract agreed and order confirmed by farmer"),
      time: "25 Jun, 09:30 AM",
      status: "completed", // completed, active, pending
      icon: "check-circle",
    },
    {
      title: t("Quality Approved"),
      desc: t("Quality check successfully done at storage hub"),
      time: "25 Jun, 11:15 AM",
      status: "completed",
      icon: "certificate",
    },
    {
      title: t("Dispatched"),
      desc: t("Consignment loaded and dispatched from farm gate"),
      time: "25 Jun, 02:00 PM",
      status: "completed",
      icon: "truck-delivery",
    },
    {
      title: t("Out for Delivery"),
      desc: t("Driver is nearby your warehouse location"),
      time: t("Expected: Today, 06:00 PM"),
      status: "active",
      icon: "map-marker-radius",
    },
    {
      title: t("Delivered"),
      desc: t("Awaiting cargo offloading and verification"),
      time: "--",
      status: "pending",
      icon: "package-variant-closed",
    },
  ];

  return (
    <ScreenWrapper style={styles.wrapper}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <FontAwesome name="arrow-left" size={20} color="#264653" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t("Delivery Tracking")}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {/* Consignment Info */}
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <View style={styles.cropIconContainer}>
              <MaterialCommunityIcons name="sprout" size={28} color="#2A9D8F" />
            </View>
            <View style={styles.cropTextContainer}>
              <Text style={styles.cropLabel}>{t("Crop Name")}</Text>
              <Text style={styles.cropValue}>{cropName}</Text>
            </View>
            <View style={styles.qtyContainer}>
              <Text style={styles.qtyLabel}>{t("Quantity")}</Text>
              <Text style={styles.qtyValue}>{quantity} {t(unit)}</Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.farmerRow}>
            <MaterialCommunityIcons name="account" size={20} color="#666" />
            <Text style={styles.farmerLabel}>{t("Farmer")}:</Text>
            <Text style={styles.farmerValue}>{farmerName}</Text>
          </View>
        </View>

        {/* Interactive Route Map Simulation (Premium Design Element) */}
        <View style={styles.mapCard}>
          <Text style={styles.mapTitle}>{t("Logistics Status")}</Text>
          <View style={styles.simulationContainer}>
            <View style={styles.routeLine}>
              <View style={styles.routeCompletedLine} />
              <View style={[styles.routeDot, styles.startDot]} />
              <View style={[styles.routeDot, styles.endDot]} />
              {/* Truck Icon moving */}
              <View style={styles.truckIconContainer}>
                <MaterialCommunityIcons name="truck" size={22} color="#FFF" />
              </View>
            </View>
            <View style={styles.routeLabelsRow}>
              <Text style={styles.routeLabel}>{t("Farm Gate")}</Text>
              <Text style={[styles.routeLabel, styles.currentLabel]}>{t("In Transit")}</Text>
              <Text style={styles.routeLabel}>{t("Your Warehouse")}</Text>
            </View>
          </View>
        </View>

        {/* Driver Details Card */}
        <View style={styles.driverCard}>
          <View style={styles.driverAvatar}>
            <MaterialCommunityIcons name="steering" size={24} color="#FFF" />
          </View>
          <View style={styles.driverInfo}>
            <Text style={styles.driverNameText}>{driverName}</Text>
            <Text style={styles.vehicleNoText}>{vehicleNumber}</Text>
            <Text style={styles.phoneText}>{driverPhone}</Text>
          </View>
          <TouchableOpacity
            style={styles.callButton}
            onPress={handleCallDriver}
            activeOpacity={0.7}
          >
            <FontAwesome name="phone" size={18} color="#FFF" />
          </TouchableOpacity>
        </View>

        {/* Tracking Timeline */}
        <View style={styles.timelineCard}>
          <Text style={styles.sectionTitle}>{t("Status Details")}</Text>
          {steps.map((step, idx) => {
            const isCompleted = step.status === "completed";
            const isActive = step.status === "active";

            return (
              <View key={idx} style={styles.timelineItem}>
                {/* Visual Line */}
                <View style={styles.leftCol}>
                  <View
                    style={[
                      styles.indicatorCircle,
                      isCompleted && styles.circleCompleted,
                      isActive && styles.circleActive,
                    ]}
                  >
                    <MaterialCommunityIcons
                      name={step.icon}
                      size={16}
                      color={isCompleted || isActive ? "#FFF" : "#A0AEC0"}
                    />
                  </View>
                  {idx < steps.length - 1 && (
                    <View
                      style={[
                        styles.connectorLine,
                        isCompleted && styles.lineCompleted,
                      ]}
                    />
                  )}
                </View>

                {/* Content */}
                <View style={styles.rightCol}>
                  <View style={styles.stepHeader}>
                    <Text
                      style={[
                        styles.stepTitle,
                        isActive && styles.stepTitleActive,
                      ]}
                    >
                      {step.title}
                    </Text>
                    <Text style={styles.stepTime}>{step.time}</Text>
                  </View>
                  <Text style={styles.stepDesc}>{step.desc}</Text>
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>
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
  container: {
    padding: 20,
  },
  infoCard: {
    backgroundColor: "#FFF",
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  cropIconContainer: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: "#EBF7F5",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  cropTextContainer: {
    flex: 1,
  },
  cropLabel: {
    fontSize: 12,
    color: "#888",
  },
  cropValue: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#264653",
    marginTop: 2,
  },
  qtyContainer: {
    alignItems: "flex-end",
  },
  qtyLabel: {
    fontSize: 12,
    color: "#888",
  },
  qtyValue: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#2A9D8F",
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: "#F0F0F0",
    marginVertical: 14,
  },
  farmerRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  farmerLabel: {
    fontSize: 14,
    color: "#666",
    marginLeft: 6,
  },
  farmerValue: {
    fontSize: 14,
    fontWeight: "600",
    color: "#264653",
    marginLeft: 6,
  },
  mapCard: {
    backgroundColor: "#FFF",
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  mapTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#264653",
    marginBottom: 12,
  },
  simulationContainer: {
    backgroundColor: "#F8F9FA",
    borderRadius: 12,
    paddingVertical: 24,
    paddingHorizontal: 16,
  },
  routeLine: {
    height: 6,
    backgroundColor: "#E2E8F0",
    borderRadius: 3,
    position: "relative",
    marginHorizontal: 10,
    marginBottom: 12,
  },
  routeCompletedLine: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: "70%",
    backgroundColor: "#2A9D8F",
    borderRadius: 3,
  },
  routeDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: "#CBD5E0",
    position: "absolute",
    top: -4,
  },
  startDot: {
    left: 0,
    backgroundColor: "#2A9D8F",
  },
  endDot: {
    right: 0,
  },
  truckIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#2A9D8F",
    justifyContent: "center",
    alignItems: "center",
    position: "absolute",
    left: "65%",
    top: -13,
    shadowColor: "#2A9D8F",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  routeLabelsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  routeLabel: {
    fontSize: 11,
    color: "#888",
    fontWeight: "600",
  },
  currentLabel: {
    color: "#2A9D8F",
  },
  driverCard: {
    backgroundColor: "#FFF",
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    flexDirection: "row",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  driverAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#2A9D8F",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  driverInfo: {
    flex: 1,
  },
  driverNameText: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#264653",
  },
  vehicleNoText: {
    fontSize: 12,
    color: "#666",
    marginTop: 2,
  },
  phoneText: {
    fontSize: 12,
    color: "#888",
    marginTop: 2,
  },
  callButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#E76F51",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#E76F51",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  timelineCard: {
    backgroundColor: "#FFF",
    borderRadius: 16,
    padding: 16,
    marginBottom: 40,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#264653",
    marginBottom: 16,
  },
  timelineItem: {
    flexDirection: "row",
    marginBottom: 16,
  },
  leftCol: {
    alignItems: "center",
    marginRight: 12,
    position: "relative",
  },
  indicatorCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#EDF2F7",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 2,
  },
  circleCompleted: {
    backgroundColor: "#2A9D8F",
  },
  circleActive: {
    backgroundColor: "#F4A261",
  },
  connectorLine: {
    width: 2,
    flex: 1,
    backgroundColor: "#EDF2F7",
    position: "absolute",
    top: 28,
    bottom: -16,
    left: 13,
    zIndex: 1,
  },
  lineCompleted: {
    backgroundColor: "#2A9D8F",
  },
  rightCol: {
    flex: 1,
    paddingBottom: 8,
  },
  stepHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  stepTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#718096",
  },
  stepTitleActive: {
    color: "#F4A261",
  },
  stepTime: {
    fontSize: 11,
    color: "#A0AEC0",
  },
  stepDesc: {
    fontSize: 12,
    color: "#718096",
    marginTop: 4,
    lineHeight: 18,
  },
});
