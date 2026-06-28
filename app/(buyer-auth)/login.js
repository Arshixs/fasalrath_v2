import { useRouter } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Text, View } from "react-native";
// import { API_BASE_URL } from "../../secret";
const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL;
import { BUYER_COLOR } from "../../constants";
import Button from "../../src/components/common/Button";
import Input from "../../src/components/common/Input";
import ScreenWrapper from "../../src/components/common/ScreenWrapper";
import { styles } from "../../src/styles/auth/LoginScreenStyles";

export default function BuyerLoginScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const [mobileNumber, setMobileNumber] = useState("");
  const [loading, setLoading] = useState(false);

  const handleContinue = async () => {
    if (mobileNumber.length !== 10) {
      return Alert.alert(
        t("Invalid Input"),
        t("Enter a valid 10-digit number."),
      );
    }

    setLoading(true);
    const fullPhoneNumber = `+91${mobileNumber}`;

    try {
      // Check if buyer exists
      const checkRes = await fetch(
        `${API_BASE_URL}/api/buyer/auth/buyer-exist`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phone: fullPhoneNumber }),
        },
      );

      const checkData = await checkRes.json();

      if (checkRes.status === 404 || checkData.exists === false) {
        // New buyer → redirect to registration
        router.push({
          pathname: "/(buyer-auth)/register",
          params: { phone: fullPhoneNumber },
        });
      } else if (checkRes.ok && checkData.exists === true) {
        router.push({
          pathname: "/(buyer-auth)/otp",
          params: { mobileNumber: fullPhoneNumber, role: "buyer", triggerSend: "true" },
        });
      } else {
        Alert.alert(
          t("Error"),
          t(checkData.message || "Something went wrong."),
        );
      }
    } catch (err) {
      console.error(err);
      Alert.alert(
        t("Network Error"),
        t("Check your connection and IP address."),
      );
    } finally {
      setLoading(false);
    }
  };

  const handleNumberEnter = (text) => {
    const filtered = text.replace(/[^0-9]/g, "");
    if (text !== filtered) {
      Alert.alert(
        t("Invalid Input"),
        t("Please type the mobile number using English digits (0–9) only."),
      );
    }
    setMobileNumber(filtered);
  };

  return (
    <ScreenWrapper>
      <View style={styles.container}>
        <Text style={styles.title}>{t("Buyer Login")}</Text>
        <Text style={styles.subtitle}>
          {t("Access the post-harvest marketplace")}
        </Text>

        <Input
          label={t("Mobile Number")}
          value={mobileNumber}
          onChangeText={handleNumberEnter}
          placeholder={t("e.g., 9876543210")}
          keyboardType="phone-pad"
          maxLength={10}
        />

        <Button
          title={t("Send OTP")}
          onPress={handleContinue}
          loading={loading}
          color={BUYER_COLOR}
        />
      </View>
    </ScreenWrapper>
  );
}
