import { FontAwesome } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
// import { API_BASE_URL } from "../../secret";
import { VENDOR_COLOR } from "../../constants";
import Button from "../../src/components/common/Button";
import Input from "../../src/components/common/Input";
import ScreenWrapper from "../../src/components/common/ScreenWrapper";

export default function VendorRegistrationScreen() {
  const router = useRouter();
  const { phone } = useLocalSearchParams(); // Get phone passed from Login Screen
  const { t } = useTranslation();

  // Form state (Matched with your Mongoose Vendor Model)
  // Removed Email/Password as they aren't in your updated schema
  const [name, setName] = useState("");
  const [organizationName, setorganizationName] = useState("");
  const [gstNumber, setGstNumber] = useState("");
  const [address, setAddress] = useState("");

  const handleRegister = async () => {
    if (!name || !organizationName || !gstNumber || !address) {
      return Alert.alert(t("Missing Fields"), t("Please fill in all details."));
    }

    // Prepare Profile Data to be saved AFTER verification
    // We stringify it to pass it securely via params
    const pendingProfileData = JSON.stringify({
      name,
      organizationName: organizationName,
      gstNumber,
      address,
    });

    // Navigate to OTP Screen
    router.push({
      pathname: "/(vendor-auth)/otp",
      params: {
        mobileNumber: phone,
        role: "vendor",
        pendingProfile: pendingProfileData,
        triggerSend: "true",
      },
    });
  };

  return (
    <ScreenWrapper>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.container}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <FontAwesome name="arrow-left" size={20} />
          </TouchableOpacity>

          <Text style={styles.title}>{t("New Vendor Profile")}</Text>
          <Text style={styles.subtitle}>
            {t("Registering for:")}{" "}
            <Text style={{ fontWeight: "bold" }}>{phone}</Text>
          </Text>

          {/* Personal Details */}
          <Text style={styles.sectionTitle}>{t("Owner Details")}</Text>
          <Input
            label={t("Full Name")}
            value={name}
            onChangeText={setName}
            placeholder={t("e.g. Ramesh Kumar")}
          />

          {/* Organisation Details */}
          <Text style={styles.sectionTitle}>
            {t("Shop / Business Details")}
          </Text>
          <Input
            label={t("Shop/Organization Name")}
            value={organizationName}
            onChangeText={setorganizationName}
            placeholder={t("e.g. Kisan Bhandar")}
          />
          <Input
            label={t("GST Number")}
            value={gstNumber}
            onChangeText={setGstNumber}
            autoCapitalize="characters"
            placeholder={t("e.g. 22AAAAA0000A1Z5")}
          />
          <Input
            label={t("Business Address")}
            value={address}
            onChangeText={setAddress}
            placeholder={t("Shop No, Market, City")}
            multiline
          />

          <Button
            title={t("Send OTP & Verify")}
            onPress={handleRegister}
            loading={false}
            style={{ marginTop: 24 }}
            color={VENDOR_COLOR}
          />
        </View>
      </ScrollView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    paddingTop: 40,
  },
  backButton: {
    marginBottom: 20,
    alignSelf: "flex-start",
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: "#666",
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: VENDOR_COLOR,
    marginTop: 16,
    marginBottom: 12,
  },
});
