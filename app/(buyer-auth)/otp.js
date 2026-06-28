// File: app/(buyer-auth)/otp.js

import { FontAwesome } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Text, TouchableOpacity, View, TextInput, ScrollView, Platform } from "react-native";
// import { API_BASE_URL } from "../../secret";
const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL;
import { BUYER_COLOR } from "../../constants";
import Button from "../../src/components/common/Button";
import Input from "../../src/components/common/Input";
import ScreenWrapper from "../../src/components/common/ScreenWrapper";
import { useAuth } from "../../src/context/AuthContext";
import { styles } from "../../src/styles/auth/OTPScreenStyles";

export default function BuyerOTPScreen() {
  const router = useRouter();
  const { mobileNumber, pendingProfile, triggerSend } = useLocalSearchParams();
  const { signInBuyer } = useAuth();
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const { t } = useTranslation();
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    if (triggerSend === "true") {
      const sendOtpOnMount = async () => {
        setLoading(true);
        try {
          const res = await fetch(`${API_BASE_URL}/api/buyer/auth/send-otp`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ phone: mobileNumber }),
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
      const res = await fetch(`${API_BASE_URL}/api/buyer/auth/resend-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          phone: `${mobileNumber}`,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Failed to resend OTP");
      }

      alert(t("OTP sent again successfully"));

      // Start cooldown
      setCooldown(60);
    } catch (err) {
      alert(t(err.message) || t("Error resending OTP"));
    } finally {
      setResending(false);
    }
  };

  const handleVerifyOTP = async () => {
    if (!otp || otp.length !== 6) {
      return Alert.alert(
        t("Invalid OTP"),
        t("Please enter a valid 6-digit code."),
      );
    }
    setLoading(true);

    try {
      const verifyRes = await fetch(
        `${API_BASE_URL}/api/buyer/auth/verify-otp`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            phone: `${mobileNumber}`,
            otp: otp,
          }),
        },
      );

      const verifyData = await verifyRes.json();

      if (!verifyRes.ok) {
        throw new Error(verifyData.message || t("Verification failed"));
      }

      const { token, buyer } = verifyData;
      let finalBuyerData = { ...buyer, token };

      if (pendingProfile) {
        const profileData = JSON.parse(pendingProfile);

        const updateRes = await fetch(
          `${API_BASE_URL}/api/buyer/auth/update-profile`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(profileData),
          },
        );

        const updateData = await updateRes.json();

        if (!updateRes.ok) {
          Alert.alert(
            t("Warning"),
            t(
              "OTP Verified but Profile Update failed. Please update profile in settings.",
            ),
          );
        } else {
          finalBuyerData = { ...finalBuyerData, ...updateData.buyer };
        }
      }

      await signInBuyer(finalBuyerData);
    } catch (err) {
      console.error(err);
      Alert.alert(t("Error"), t(err.message) || t("Something went wrong"));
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
            <Text style={styles.subtitleHighlight}>{mobileNumber}</Text>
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
                      isFocused && [styles.otpBoxFocused, { borderColor: BUYER_COLOR }],
                      digit !== "" && [styles.otpBoxFilled, { borderColor: BUYER_COLOR, backgroundColor: BUYER_COLOR + "0A" }],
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
            color={BUYER_COLOR}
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
                    { color: BUYER_COLOR, marginBottom: 16 },
                  ]}
                >
                  {resending ? t("Sending...") : t("Didn't receive code? Resend")}
                </Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity onPress={() => router.back()}>
              <Text style={[styles.resendText, { color: BUYER_COLOR }]}>
                {t("Change Number")}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    </ScreenWrapper>
  );
}
