// File: app/(auth)/otp.js

import { FontAwesome } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Text, TouchableOpacity, View, TextInput, ScrollView, Platform } from "react-native";
// import { API_BASE_URL } from "../../secret";
const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL;
import { FARMER_COLOR } from "../../constants";
import Button from "../../src/components/common/Button";
import Input from "../../src/components/common/Input";
import ScreenWrapper from "../../src/components/common/ScreenWrapper";
import { useAuth } from "../../src/context/AuthContext";
import { styles } from "../../src/styles/auth/OTPScreenStyles";

export default function OTPScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { mobileNumber, triggerSend } = useLocalSearchParams();
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const inputRef = useRef(null);

  const { setUser, signInFarmer } = useAuth();
  const cleanMobile = mobileNumber ? (mobileNumber.startsWith("+91") ? mobileNumber : `+91${mobileNumber}`) : "";

  useEffect(() => {
    if (triggerSend === "true") {
      const sendOtpOnMount = async () => {
        setLoading(true);
        try {
          const res = await fetch(`${API_BASE_URL}/api/farmer-auth/send-otp`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ phone: cleanMobile }),
          });

          const data = await res.json();

          if (!res.ok) {
            throw new Error(data.message || t("Failed to send OTP"));
          }
          setCooldown(60);
        } catch (err) {
          Alert.alert(t("Error"), t(err.message) || t("Failed to send OTP"));
          router.back();
        } finally {
          setLoading(false);
        }
      };
      sendOtpOnMount();
    }
  }, [triggerSend, mobileNumber]);

  useEffect(() => {
    if (cooldown === 0) return;

    const timer = setInterval(() => {
      setCooldown((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [cooldown]);

  const handleResendOtp = async () => {
    if (cooldown > 0) return;

    setResending(true);

    try {
      const res = await fetch(`${API_BASE_URL}/api/farmer-auth/resend-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          phone: cleanMobile,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Failed to resend OTP");
      }

      Alert.alert(t("Success"), t("OTP sent again successfully"));

      // Start cooldown
      setCooldown(60);
    } catch (err) {
      Alert.alert(t("Error"), t(err.message) || t("Error resending OTP"));
    } finally {
      setResending(false);
    }
  };

  const handleVerifyOTP = async () => {
    if (otp.length !== 6) return Alert.alert(t("Invalid Input"), t("Enter a valid 6-digit OTP."));

    setLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/api/farmer-auth/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: cleanMobile,
          otp: otp,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || t("Invalid or Expired OTP."));
      }

      const data = await res.json();
      const { token, farmer } = data;

      // Navigate only once based on profile completion
      if (data.isProfileComplete) {
        await signInFarmer({ ...farmer, token });
        // signInFarmer navigates to /(drawer)/(tabs) automatically
      } else {
        // New farmer — profile incomplete, go to register page
        // isProfileComplete:false tells _layout.js guard to NOT redirect to dashboard
        const farmerData = { ...farmer, token, role: "farmer", isProfileComplete: false };
        const SecureStore = require("../../src/utils/secureStoreHelper");
        await SecureStore.setItemAsync("user", JSON.stringify(farmerData));
        setUser(farmerData);
        router.replace("/(auth)/register");
      }
    } catch (err) {
      Alert.alert(t("Error"), t(err.message) || t("Failed to verify OTP"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenWrapper keyboardAvoiding={Platform.OS === "ios"}>
      <View style={styles.container}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <FontAwesome name="arrow-left" size={20} color="#264653" />
        </TouchableOpacity>

        <ScrollView
          contentContainerStyle={styles.scrollContainer}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.title}>{t("Verify OTP")}</Text>
          <Text style={styles.subtitle}>
            {t("Enter the 6-digit code sent to")}
            {"\n"}
            <Text style={styles.subtitleHighlight}>{cleanMobile}</Text>
          </Text>

          <Text style={styles.inputLabel}>{t("OTP Code")}</Text>
          <View style={styles.otpWrapper}>
            <View style={styles.otpContainer} pointerEvents="none">
              {Array.from({ length: 6 }).map((_, index) => {
                const digit = otp[index] || "";
                const isFocused = index === otp.length;
                return (
                  <View
                    key={index}
                    style={[
                      styles.otpBox,
                      isFocused && [styles.otpBoxFocused, { borderColor: FARMER_COLOR }],
                      digit !== "" && [styles.otpBoxFilled, { borderColor: FARMER_COLOR, backgroundColor: FARMER_COLOR + "0A" }],
                    ]}
                  >
                    <Text style={styles.otpBoxText}>{digit}</Text>
                  </View>
                );
              })}
            </View>

            <TextInput
              ref={inputRef}
              value={otp}
              onChangeText={(text) => {
                const clean = text.replace(/[^0-9]/g, "");
                setOtp(clean.slice(0, 6));
              }}
              keyboardType="number-pad"
              maxLength={6}
              style={styles.hiddenInput}
              autoFocus={true}
              selectionColor="transparent"
              autoCorrect={false}
              spellCheck={false}
            />
          </View>

          <Button
            title={t("Verify & Proceed")}
            onPress={handleVerifyOTP}
            loading={loading}
            style={{ marginTop: 20 }}
          />

          <View style={styles.resendContainer}>
            {cooldown > 0 ? (
              <Text
                style={[styles.resendText, { color: "#888", marginBottom: 16 }]}
              >
                {t("Resend OTP in")} {cooldown}s
              </Text>
            ) : (
              <TouchableOpacity onPress={handleResendOtp} disabled={resending}>
                <Text
                  style={[
                    styles.resendText,
                    { color: FARMER_COLOR, marginBottom: 16 },
                  ]}
                >
                  {resending ? t("Sending...") : t("Didn't receive code? Resend")}
                </Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity onPress={() => router.back()}>
              <Text style={[styles.resendText, { color: FARMER_COLOR }]}>
                {t("Change Number")}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    </ScreenWrapper>
  );
}
