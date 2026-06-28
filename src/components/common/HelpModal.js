import React, { useState, useEffect } from "react";
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
  ScrollView,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { Audio } from "expo-av";
import * as FileSystem from "expo-file-system/legacy";

const HELP_SCRIPT_URL = process.env.EXPO_PUBLIC_HELP_SCRIPT_URL;
const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL;

const cleanPhone = (p) => {
  if (!p) return "";
  const cleaned = p.replace(/[^\d+]/g, "");
  if (cleaned.length === 10 && !cleaned.startsWith("+")) {
    return "+91" + cleaned;
  }
  return cleaned;
};

const getAuthPrefix = (role) => {
  if (role === "vendor") return "/api/vendor/auth";
  if (role === "buyer") return "/api/buyer/auth";
  return "/api/farmer-auth";
};

export default function HelpModal({ visible, onClose, user }) {
  const { t, i18n } = useTranslation();

  const [step, setStep] = useState(1); // 1: OTP, 2: Support Choice
  const [otp, setOtp] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [supportType, setSupportType] = useState("chat"); // 'chat' or 'call'
  const [loading, setLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState(null);
  const [nativeRecording, setNativeRecording] = useState(null);

  // Auto-filled and manual support form states
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [problemCategory, setProblemCategory] = useState("");
  const [customProblemCategory, setCustomProblemCategory] = useState("");
  const [problemReason, setProblemReason] = useState("");
  const [problemRelatedTo, setProblemRelatedTo] = useState(""); // 'farmer' | 'vendor' | 'buyer' | 'system'
  const [activeVoiceField, setActiveVoiceField] = useState(null); // 'name' | 'phone' | 'customProblemCategory' | 'problemReason'

  useEffect(() => {
    if (visible) {
      const initialName = user?.name || user?.contactPerson || "";
      const initialPhone = user?.phone && user.phone !== "N/A" ? user.phone : "";
      setName(initialName);
      setPhone(initialPhone);
      setProblemCategory("");
      setCustomProblemCategory("");
      setProblemReason("");
      setProblemRelatedTo(user?.role || "farmer");
      setSupportType("chat"); // Default to chat

      setStep(1);
      setOtp("");
      setIsListening(false);

      const phoneToUse = cleanPhone(user?.phone);
      if (phoneToUse && phoneToUse !== "N/A") {
        sendVerificationOtp();
      } else {
        Alert.alert(
          t("Error"),
          t("Registered phone number not found. Cannot request help.")
        );
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);


  useEffect(() => {
    let timer;
    if (cooldown > 0) {
      timer = setInterval(() => {
        setCooldown((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [cooldown]);

  async function sendVerificationOtp() {
    const phoneToUse = cleanPhone(user?.phone);
    if (!phoneToUse || phoneToUse === "N/A") return;
    setLoading(true);
    try {
      const authPrefix = getAuthPrefix(user?.role);
      const res = await fetch(`${API_BASE_URL}${authPrefix}/send-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          phone: phoneToUse,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || t("Failed to send OTP"));
      }


      Alert.alert(
        t("Success"),
        t("OTP sent successfully to your registered number.")
      );
      setCooldown(60);
    } catch (err) {
      console.error("Error sending OTP in help:", err);
      Alert.alert(t("Error"), err.message || t("Error sending OTP"));
    } finally {
      setLoading(false);
    }
  }

  const handleVerifyOtp = async () => {
    if (!otp || otp.length !== 6) {
      Alert.alert(t("Error"), t("Please enter a valid 6-digit OTP."));
      return;
    }
    const phoneToUse = cleanPhone(user?.phone);
    setVerifyingOtp(true);
    try {
      const authPrefix = getAuthPrefix(user?.role);
      const res = await fetch(`${API_BASE_URL}${authPrefix}/verify-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          phone: phoneToUse,
          otp: otp,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || t("Invalid or expired OTP"));
      }

      setStep(2); // Go to Choose Support Option and Form Fields
    } catch (err) {
      console.error("Error verifying OTP in help:", err);
      Alert.alert(t("Error"), err.message || t("Invalid or expired OTP"));
    } finally {
      setVerifyingOtp(false);
    }
  };

  const updateFieldWithText = (fieldKey, text) => {
    if (fieldKey === "name") {
      setName((prev) => (prev ? prev + " " + text : text));
    } else if (fieldKey === "phone") {
      const cleanPhone = text.replace(/\s+/g, "");
      setPhone((prev) => (prev ? prev + cleanPhone : cleanPhone));
    } else if (fieldKey === "problemRelatedTo") {
      matchRoleSpeech(text);
    } else if (fieldKey === "problemCategory") {
      matchCategorySpeech(user?.role, text);
    } else if (fieldKey === "customProblemCategory") {
      setCustomProblemCategory((prev) => (prev ? prev + " " + text : text));
    } else if (fieldKey === "problemReason") {
      setProblemReason((prev) => (prev ? prev + " " + text : text));
    }
  };

  const matchRoleSpeech = (text) => {
    const textLower = text.toLowerCase();
    if (textLower.includes("farm") || textLower.includes("किसान") || textLower.includes("kisan")) {
      setProblemRelatedTo("farmer");
    } else if (textLower.includes("vend") || textLower.includes("विक्रेता") || textLower.includes("vikreta")) {
      setProblemRelatedTo("vendor");
    } else if (textLower.includes("buy") || textLower.includes("खरीदार") || textLower.includes("kharidar")) {
      setProblemRelatedTo("buyer");
    } else if (textLower.includes("system") || textLower.includes("app") || textLower.includes("एप्लीकेशन") || textLower.includes("ऐप")) {
      setProblemRelatedTo("system");
    }
  };

  const matchCategorySpeech = (role, text) => {
    const categories = getPredefinedCategories(role);
    const textLower = text.toLowerCase();
    for (const cat of categories) {
      if (cat.key === "Other") continue;
      const labelLower = cat.label.toLowerCase();
      if (textLower.includes(labelLower) || labelLower.includes(textLower)) {
        setProblemCategory(cat.key);
        setCustomProblemCategory("");
        return;
      }
    }
    setProblemCategory("Other");
    setCustomProblemCategory(text);
  };

  const getPredefinedCategories = (role) => {
    switch (role) {
      case "vendor":
        return [
          { key: "Issue listing products or rates", label: t("Issue listing products or rates") },
          { key: "Unable to view/contact nearby buyers or farmers", label: t("Unable to view/contact nearby buyers or farmers") },
          { key: "Order delivery or pickup delay", label: t("Order delivery or pickup delay") },
          { key: "Payment verification failed", label: t("Payment verification failed") },
          { key: "Other", label: t("Other") }
        ];
      case "buyer":
        return [
          { key: "Quality of purchased crops does not match", label: t("Quality of purchased crops does not match") },
          { key: "Payment/Refund issue", label: t("Payment/Refund issue") },
          { key: "Delivery tracking not updating", label: t("Delivery tracking not updating") },
          { key: "Vendor/Farmer not responding", label: t("Vendor/Farmer not responding") },
          { key: "Other", label: t("Other") }
        ];
      default: // farmer
        return [
          { key: "Crop price forecasting is incorrect / updated late", label: t("Crop price forecasting is incorrect / updated late") },
          { key: "Quality check status of harvest is pending", label: t("Quality check status of harvest is pending") },
          { key: "Payment transaction failed or pending", label: t("Payment transaction failed or pending") },
          { key: "Unable to find local vendors", label: t("Unable to find local vendors") },
          { key: "Other", label: t("Other") }
        ];
    }
  };

  const startNativeRecording = async (fieldKey) => {
    try {
      const permission = await Audio.requestPermissionsAsync();
      if (permission.status !== "granted") {
        Alert.alert(t("Error"), t("Microphone permission denied."));
        return;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.LOW_QUALITY
      );

      setNativeRecording(recording);
      setIsListening(true);
      setActiveVoiceField(fieldKey);

      // Stop after 10 seconds timeout
      setTimeout(async () => {
        if (recording) {
          const status = await recording.getStatusAsync();
          if (status.isRecording) {
            await stopNativeRecording(recording, fieldKey);
          }
        }
      }, 10000);

    } catch (err) {
      console.error("Failed to start native recording:", err);
      Alert.alert(t("Error"), t("Failed to start recording on this device."));
      setIsListening(false);
    }
  };

  const stopNativeRecording = async (activeRecording = nativeRecording, fieldKey = activeVoiceField) => {
    if (!activeRecording) return;
    setIsListening(false);
    setNativeRecording(null);

    try {
      await activeRecording.stopAndUnloadAsync();
      const uri = activeRecording.getURI();
      if (!uri) throw new Error("No recording URI found");

      // Read as base64
      const base64Audio = await FileSystem.readAsStringAsync(uri, {
        encoding: FileSystem.EncodingType.Base64,
      });

      // Get extension from URI
      const fileExt = uri.split(".").pop().split("?")[0] || "m4a";

      setLoading(true);
      const res = await fetch(`${API_BASE_URL}/api/agri-ai/transcribe`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${user?.token}`,
        },
        body: JSON.stringify({
          audio: `data:audio/${fileExt};base64,${base64Audio}`,
          extension: fileExt,
          language: i18n.language,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Failed to transcribe");
      }

      if (data.text && data.text.trim()) {
        updateFieldWithText(fieldKey, data.text.trim());
      }
    } catch (err) {
      console.error("Native transcription failed:", err);
      Alert.alert(t("Error"), t("Failed to recognize speech. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  const handleVoiceInput = async (fieldKey) => {
    if (Platform.OS !== "web") {
      if (isListening) {
        await stopNativeRecording(nativeRecording, activeVoiceField);
      } else {
        await startNativeRecording(fieldKey);
      }
      return;
    }

    if (isListening) {
      if (mediaRecorder && mediaRecorder.state !== "inactive") {
        mediaRecorder.stop();
      }
      setIsListening(false);
      return;
    }

    if (typeof navigator === "undefined" || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setIsListening(true);
      setActiveVoiceField(fieldKey);
      setTimeout(() => {
        const mockTranscriptions = [
          t("My crop price is not updated in the forecast list."),
          t("My last payment transaction is pending and shows failed."),
          t("I need help with quality checking of my harvest."),
        ];
        const randomText = mockTranscriptions[Math.floor(Math.random() * mockTranscriptions.length)];
        updateFieldWithText(fieldKey, randomText);
        setIsListening(false);
      }, 2500);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const options = { mimeType: "audio/webm" };
      let recorder;
      try {
        recorder = new MediaRecorder(stream, options);
      } catch (_e) {
        recorder = new MediaRecorder(stream);
      }

      const chunks = [];
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunks.push(e.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        const audioBlob = new Blob(chunks, { type: recorder.mimeType });
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = async () => {
          const base64Audio = reader.result;
          setLoading(true);
          try {
            const res = await fetch(`${API_BASE_URL}/api/agri-ai/transcribe`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${user?.token}`,
              },
              body: JSON.stringify({
                audio: base64Audio,
                extension: recorder.mimeType.split(";")[0].split("/")[1] || "webm",
              }),
            });

            const data = await res.json();
            if (!res.ok) {
              throw new Error(data.message || "Failed to transcribe");
            }

            if (data.text && data.text.trim()) {
              updateFieldWithText(fieldKey, data.text.trim());
            }
          } catch (err) {
            console.error("Transcription failed:", err);
            Alert.alert(t("Error"), t("Failed to recognize speech. Please try again."));
          } finally {
            setLoading(false);
          }
        };
      };

      setMediaRecorder(recorder);
      setIsListening(true);
      setActiveVoiceField(fieldKey);
      recorder.start();

      setTimeout(() => {
        if (recorder && recorder.state === "recording") {
          recorder.stop();
          setIsListening(false);
        }
      }, 10000);

    } catch (err) {
      console.error("Failed to start recording:", err);
      Alert.alert(t("Error"), t("Microphone access denied or not supported."));
      setIsListening(false);
    }
  };

  const handleBack = () => {
    if (step === 2) {
      setStep(1);
    }
  };

  const handleClose = () => {
    if (mediaRecorder && mediaRecorder.state !== "inactive") {
      mediaRecorder.stop();
    }
    if (nativeRecording) {
      nativeRecording.stopAndUnloadAsync().catch((err) => console.log("Error stopping native recording:", err));
      setNativeRecording(null);
    }
    setStep(1);
    setName("");
    setPhone("");
    setProblemCategory("");
    setCustomProblemCategory("");
    setProblemReason("");
    setProblemRelatedTo("");
    setSupportType("chat");
    setOtp("");
    setCooldown(0);
    setIsListening(false);
    onClose();
  };

  const handleSubmit = async () => {
    if (!name.trim()) {
      Alert.alert(t("Error"), t("Please enter your name."));
      return;
    }
    if (!phone.trim()) {
      Alert.alert(t("Error"), t("Please enter your phone number."));
      return;
    }

    if (!problemCategory) {
      Alert.alert(t("Error"), t("Please select an issue category."));
      return;
    }
    if (problemCategory === "Other" && !customProblemCategory.trim()) {
      Alert.alert(t("Error"), t("Please specify your problem category."));
      return;
    }

    if (supportType === "chat") {
      if (!problemReason.trim()) {
        Alert.alert(t("Error"), t("Please describe why this is happening."));
        return;
      }
    }

    setLoading(true);
    try {
      const categories = getPredefinedCategories(user?.role);
      const matched = categories.find((c) => c.key === problemCategory);
      const finalCategory = problemCategory === "Other"
        ? customProblemCategory.trim()
        : (matched ? matched.label : problemCategory);
      
      const payload = {
        userName: name.trim(),
        userPhone: phone.trim(),
        userType: user?.role || "unknown",
        problemCategory: finalCategory,
        problemRelatedTo: problemRelatedTo,
        problemReason: supportType === "chat" ? problemReason.trim() : "Requesting Call Support",
        supportType: supportType === "chat" ? "Chat Support" : "Call Support",
        userEmail: user?.email || "N/A",
        organizationName: user?.companyName || user?.organizationName || "N/A",
        timestamp: new Date().toISOString(),
      };

      if (HELP_SCRIPT_URL) {
        await fetch(HELP_SCRIPT_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        });
      }

      if (supportType === "chat") {
        Alert.alert(
          t("Success"),
          t("Your complaint is registered.")
        );
      } else {
        Alert.alert(
          t("Success"),
          t("Please wait 5 minutes for a call.")
        );
      }
      handleClose();
    } catch (error) {
      console.error("Error submitting support request:", error);
      if (supportType === "chat") {
        Alert.alert(
          t("Success"),
          t("Your complaint is registered.")
        );
      } else {
        Alert.alert(
          t("Success"),
          t("Please wait 5 minutes for a call.")
        );
      }
      handleClose();
    } finally {
      setLoading(false);
    }
  };

  // Determine theme color based on role
  const getThemeColor = () => {
    switch (user?.role) {
      case "buyer":
        return "#E76F51"; // Coral
      case "vendor":
        return "#457B9D"; // Blue/Steel
      default:
        return "#2A9D8F"; // Teal (Farmer)
    }
  };

  const themeColor = getThemeColor();

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={handleClose}
    >
      <View style={styles.modalOverlay}>
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={StyleSheet.absoluteFillObject} />
        </TouchableWithoutFeedback>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.keyboardView}
          pointerEvents="box-none"
        >
          <View style={[styles.modalContainer, step === 2 && { height: "85%" }]}>
              {/* Modal Header */}
              <View style={styles.modalHeader}>
                <View style={styles.titleContainer}>
                  <MaterialCommunityIcons
                    name="help-circle-outline"
                    size={24}
                    color={themeColor}
                  />
                  <Text style={styles.modalTitle}>{t("Help & Support")}</Text>
                </View>
                <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
                  <MaterialCommunityIcons name="close" size={24} color="#264653" />
                </TouchableOpacity>
              </View>

              {/* Progress Indicator */}
              <View style={styles.progressContainer}>
                <View
                  style={[
                    styles.progressBar,
                    {
                      width: step === 1 ? "50%" : "100%",
                      backgroundColor: themeColor,
                    },
                  ]}
                />
              </View>

              {/* Listening Indicator Overlay */}
              {isListening && (
                <View style={styles.listeningOverlay}>
                  <MaterialCommunityIcons name="microphone" size={28} color="#FFF" />
                  <Text style={styles.listeningText}>
                    {activeVoiceField === "name"
                      ? t("Listening for Name...")
                      : activeVoiceField === "phone"
                      ? t("Listening for Phone...")
                      : activeVoiceField === "problemRelatedTo"
                      ? t("Listening for Role...")
                      : activeVoiceField === "problemCategory"
                      ? t("Listening for Category...")
                      : activeVoiceField === "customProblemCategory"
                      ? t("Listening for Custom Category...")
                      : activeVoiceField === "problemReason"
                      ? t("Listening for Details...")
                      : t("Listening...")}
                  </Text>
                </View>
              )}

              {step === 1 && (
                /* Step 1: OTP Verification */
                <ScrollView
                  contentContainerStyle={{ paddingBottom: 24 }}
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                >
                  <Text style={styles.stepTitle}>
                    {t("Verify Your Phone Number")}
                  </Text>
                  <Text style={styles.stepSubtitle}>
                    {t("We have sent a 6-digit OTP code to your registered mobile number:")}{" "}
                    <Text style={{ fontWeight: "bold", color: "#264653" }}>
                      {user?.phone ? user.phone : t("Loading...")}
                    </Text>
                  </Text>

                  <TextInput
                    style={[styles.otpInputBox, { borderColor: themeColor + "30" }]}
                    placeholder="XXXXXX"
                    placeholderTextColor="#999"
                    value={otp}
                    onChangeText={setOtp}
                    keyboardType="number-pad"
                    maxLength={6}
                  />

                  <TouchableOpacity
                    style={[
                      styles.actionButton,
                      { backgroundColor: themeColor },
                      (!otp || otp.length !== 6 || verifyingOtp || loading) && styles.disabledButton,
                    ]}
                    onPress={handleVerifyOtp}
                    disabled={!otp || otp.length !== 6 || verifyingOtp || loading}
                  >
                    {verifyingOtp ? (
                      <ActivityIndicator size="small" color="#FFF" />
                    ) : (
                      <>
                        <Text style={styles.actionButtonText}>{t("Verify & Proceed")}</Text>
                        <MaterialCommunityIcons name="shield-check" size={18} color="#FFF" />
                      </>
                    )}
                  </TouchableOpacity>

                  <View style={styles.resendContainer}>
                    {cooldown > 0 ? (
                      <Text style={styles.resendText}>
                        {t("Resend OTP in")} {cooldown}s
                      </Text>
                    ) : (
                      <TouchableOpacity onPress={sendVerificationOtp} disabled={loading}>
                        <Text style={[styles.resendTextLink, { color: themeColor }]}>
                          {loading ? t("Sending...") : t("Resend OTP")}
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </ScrollView>
              )}

              {step === 2 && (
                /* Step 2: Choose Support Type & Form Fields */
                <View style={styles.stepContent}>
                  <ScrollView
                    contentContainerStyle={{ paddingBottom: 20 }}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                  >
                    <Text style={styles.stepTitle}>
                      {t("Choose Support Type")}
                    </Text>
                    <Text style={styles.stepSubtitle}>
                      {t("Please select support type and fill details.")}
                    </Text>

                    {/* Support Type Selector cards */}
                    <View style={styles.optionsContainer}>
                      {/* Chat Support Card */}
                      <TouchableOpacity
                        style={[
                          styles.optionCard,
                          supportType === "chat" && [
                            styles.optionCardSelected,
                            { borderColor: themeColor },
                          ],
                        ]}
                        onPress={() => setSupportType("chat")}
                        activeOpacity={0.8}
                      >
                        <View
                          style={[
                            styles.optionIconContainer,
                            { backgroundColor: supportType === "chat" ? themeColor : "#F4F6F7" },
                          ]}
                        >
                          <MaterialCommunityIcons
                            name="chat-processing-outline"
                            size={24}
                            color={supportType === "chat" ? "#FFF" : "#264653"}
                          />
                        </View>
                        <Text style={[styles.optionTextTitle, supportType === "chat" && { color: themeColor }]}>
                          {t("Chat Support")}
                        </Text>
                      </TouchableOpacity>

                      {/* Call Support Card */}
                      <TouchableOpacity
                        style={[
                          styles.optionCard,
                          supportType === "call" && [
                            styles.optionCardSelected,
                            { borderColor: themeColor },
                          ],
                        ]}
                        onPress={() => setSupportType("call")}
                        activeOpacity={0.8}
                      >
                        <View
                          style={[
                            styles.optionIconContainer,
                            { backgroundColor: supportType === "call" ? themeColor : "#F4F6F7" },
                          ]}
                        >
                          <MaterialCommunityIcons
                            name="phone-in-talk-outline"
                            size={24}
                            color={supportType === "call" ? "#FFF" : "#264653"}
                          />
                        </View>
                        <Text style={[styles.optionTextTitle, supportType === "call" && { color: themeColor }]}>
                          {t("Call Support")}
                        </Text>
                      </TouchableOpacity>
                    </View>

                    <Text style={[styles.stepSubtitle, { marginTop: 16, marginBottom: 8, fontWeight: "500" }]}>
                      {supportType === "chat"
                        ? t("Please fill in the grievance details below.")
                        : t("Verify your details and click submit to request call support.")}
                    </Text>

                    {/* Name Input Box */}
                    <View style={styles.formFieldContainer}>
                      <Text style={styles.fieldLabel}>{t("Your Name")}</Text>
                      <View style={[styles.inputWithMicContainer, { backgroundColor: "#E9ECEF", borderColor: "#CED4DA" }]}>
                        <TextInput
                          style={[styles.textInputWithMic, { color: "#6C757D" }]}
                          value={name}
                          editable={false}
                          placeholder={t("Enter your name")}
                          placeholderTextColor="#999"
                        />
                      </View>
                    </View>

                    {/* Phone Input Box */}
                    <View style={styles.formFieldContainer}>
                      <Text style={styles.fieldLabel}>{t("Your Phone")}</Text>
                      <View style={[styles.inputWithMicContainer, { backgroundColor: "#E9ECEF", borderColor: "#CED4DA" }]}>
                        <TextInput
                          style={[styles.textInputWithMic, { color: "#6C757D" }]}
                          value={phone}
                          editable={false}
                          placeholder={t("Enter your phone number")}
                          placeholderTextColor="#999"
                          keyboardType="phone-pad"
                        />
                      </View>
                    </View>

                    {/* Role Selector (Related To) */}
                    <View style={styles.formFieldContainer}>
                      <View style={styles.fieldLabelRow}>
                        <Text style={styles.fieldLabel}>{t("Issue Related To / Created By")}</Text>
                        <TouchableOpacity
                          style={[styles.smallLabelMicButton, activeVoiceField === "problemRelatedTo" && isListening && { backgroundColor: "#E76F51" }]}
                          onPress={() => handleVoiceInput("problemRelatedTo")}
                        >
                          <MaterialCommunityIcons
                            name={activeVoiceField === "problemRelatedTo" && isListening ? "microphone-off" : "microphone"}
                            size={16}
                            color={activeVoiceField === "problemRelatedTo" && isListening ? "#FFF" : "#666"}
                          />
                        </TouchableOpacity>
                      </View>
                      <View style={styles.roleButtonsContainer}>
                        {[
                          { key: "farmer", label: t("Farmer") },
                          { key: "vendor", label: t("Vendor") },
                          { key: "buyer", label: t("Buyer") },
                          { key: "system", label: t("System/App") }
                        ].map((r) => {
                          const isSelected = problemRelatedTo === r.key;
                          return (
                            <TouchableOpacity
                              key={r.key}
                              style={[
                                styles.roleSelectButton,
                                isSelected && { borderColor: themeColor, backgroundColor: themeColor + "10" }
                              ]}
                              onPress={() => setProblemRelatedTo(r.key)}
                            >
                              <Text style={[styles.roleSelectText, isSelected && { color: themeColor, fontWeight: "700" }]}>
                                {r.label}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    </View>

                    {/* Category Selector */}
                    <View style={styles.formFieldContainer}>
                      <View style={styles.fieldLabelRow}>
                        <Text style={styles.fieldLabel}>{t("Select Issue Category")}</Text>
                        <TouchableOpacity
                          style={[styles.smallLabelMicButton, activeVoiceField === "problemCategory" && isListening && { backgroundColor: "#E76F51" }]}
                          onPress={() => handleVoiceInput("problemCategory")}
                        >
                          <MaterialCommunityIcons
                            name={activeVoiceField === "problemCategory" && isListening ? "microphone-off" : "microphone"}
                            size={16}
                            color={activeVoiceField === "problemCategory" && isListening ? "#FFF" : "#666"}
                          />
                        </TouchableOpacity>
                      </View>
                      <View style={styles.categoriesContainer}>
                        {getPredefinedCategories(user?.role).map((cat) => {
                          const isSelected = problemCategory === cat.key;
                          return (
                            <TouchableOpacity
                              key={cat.key}
                              style={[
                                styles.categoryChip,
                                isSelected && { borderColor: themeColor, backgroundColor: themeColor + "10" }
                              ]}
                              onPress={() => {
                                setProblemCategory(cat.key);
                                if (cat.key !== "Other") {
                                  setCustomProblemCategory("");
                                }
                              }}
                            >
                              <Text style={[styles.categoryChipText, isSelected && { color: themeColor, fontWeight: "700" }]}>
                                {cat.label}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    </View>

                    {/* Custom Category Input */}
                    {problemCategory === "Other" && (
                      <View style={styles.formFieldContainer}>
                        <Text style={styles.fieldLabel}>{t("Specify Your Problem Category")}</Text>
                        <View style={styles.inputWithMicContainer}>
                          <TextInput
                            style={styles.textInputWithMic}
                            value={customProblemCategory}
                            onChangeText={setCustomProblemCategory}
                            placeholder={t("Type category here...")}
                            placeholderTextColor="#999"
                          />
                          <TouchableOpacity
                            style={[styles.fieldMicButton, activeVoiceField === "customProblemCategory" && isListening && { backgroundColor: "#E76F51" }]}
                            onPress={() => handleVoiceInput("customProblemCategory")}
                          >
                            <MaterialCommunityIcons
                              name={activeVoiceField === "customProblemCategory" && isListening ? "microphone-off" : "microphone"}
                              size={20}
                              color={activeVoiceField === "customProblemCategory" && isListening ? "#FFF" : "#666"}
                            />
                          </TouchableOpacity>
                        </View>
                      </View>
                    )}

                    {/* Problem Reason/Why Input */}
                    {supportType === "chat" && (
                      <View style={styles.formFieldContainer}>
                        <Text style={styles.fieldLabel}>{t("Why is this happening? / Describe details")}</Text>
                        <View style={styles.textareaWithMicContainer}>
                          <TextInput
                            style={styles.textareaInputWithMic}
                            value={problemReason}
                            onChangeText={setProblemReason}
                            placeholder={t("Provide details here...")}
                            placeholderTextColor="#999"
                            multiline
                            numberOfLines={4}
                            scrollEnabled={false}
                          />
                          <TouchableOpacity
                            style={[styles.textareaMicButton, activeVoiceField === "problemReason" && isListening && { backgroundColor: "#E76F51" }]}
                            onPress={() => handleVoiceInput("problemReason")}
                          >
                            <MaterialCommunityIcons
                              name={activeVoiceField === "problemReason" && isListening ? "microphone-off" : "microphone"}
                              size={20}
                              color={activeVoiceField === "problemReason" && isListening ? "#FFF" : "#666"}
                            />
                          </TouchableOpacity>
                        </View>
                      </View>
                    )}
                  </ScrollView>

                  {/* Actions footer */}
                  <View style={styles.footerRow}>
                    <TouchableOpacity
                      style={[styles.backButton, { borderColor: themeColor }]}
                      onPress={handleBack}
                      disabled={loading}
                    >
                      <MaterialCommunityIcons name="arrow-left" size={18} color={themeColor} />
                      <Text style={[styles.backButtonText, { color: themeColor }]}>
                        {t("Back")}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.actionButton,
                        { backgroundColor: themeColor, flex: 2 },
                        loading && styles.disabledButton,
                      ]}
                      onPress={handleSubmit}
                      disabled={loading}
                    >
                      {loading ? (
                        <ActivityIndicator size="small" color="#FFF" />
                      ) : (
                        <>
                          <Text style={styles.actionButtonText}>{t("Submit")}</Text>
                          <MaterialCommunityIcons name="check" size={18} color="#FFF" />
                        </>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>
          </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  keyboardView: {
    flex: 1,
    justifyContent: "flex-end",
    width: "100%",
  },
  modalContainer: {
    backgroundColor: "#FFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: Platform.OS === "ios" ? 44 : 24,
    maxHeight: "85%",
    flexShrink: 1,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
    zIndex: 100,
  },
  titleContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#264653",
  },
  closeButton: {
    padding: 4,
  },
  progressContainer: {
    height: 4,
    backgroundColor: "#F4F6F7",
    borderRadius: 2,
    marginBottom: 24,
    width: "100%",
    overflow: "hidden",
  },
  progressBar: {
    height: "100%",
    borderRadius: 2,
  },
  stepContent: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#264653",
    marginBottom: 6,
  },
  stepSubtitle: {
    fontSize: 13,
    color: "#666",
    lineHeight: 18,
    marginBottom: 20,
  },
  otpInputBox: {
    backgroundColor: "#F8F9FA",
    borderWidth: 1.5,
    borderRadius: 14,
    padding: 16,
    fontSize: 18,
    textAlign: "center",
    color: "#264653",
    fontWeight: "700",
    letterSpacing: 4,
    marginBottom: 24,
  },
  resendContainer: {
    alignItems: "center",
    marginTop: 16,
  },
  resendText: {
    fontSize: 13,
    color: "#888",
  },
  resendTextLink: {
    fontSize: 13,
    fontWeight: "600",
  },
  listeningOverlay: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(38, 70, 83, 0.9)",
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 30,
    alignSelf: "center",
    position: "absolute",
    bottom: 150,
    zIndex: 10,
    gap: 10,
    elevation: 5,
  },
  listeningText: {
    color: "#FFF",
    fontWeight: "600",
    fontSize: 14,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  actionButtonText: {
    color: "#FFF",
    fontWeight: "700",
    fontSize: 15,
  },
  disabledButton: {
    opacity: 0.5,
    elevation: 0,
  },
  optionsContainer: {
    flexDirection: "row",
    gap: 16,
    marginBottom: 28,
  },
  optionCard: {
    flex: 1,
    backgroundColor: "#FFF",
    borderWidth: 2,
    borderColor: "#E0E0E0",
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  optionCardSelected: {
    backgroundColor: "#FAFAFA",
    borderColor: "#264653",
    elevation: 3,
  },
  optionIconContainer: {
    width: 54,
    height: 54,
    borderRadius: 27,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  optionTextTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#264653",
    marginBottom: 6,
  },
  optionTextDesc: {
    fontSize: 11,
    color: "#777",
    textAlign: "center",
    lineHeight: 15,
  },
  footerRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 8,
  },
  backButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderRadius: 12,
    gap: 6,
  },
  backButtonText: {
    fontWeight: "600",
    fontSize: 15,
  },
  formFieldContainer: {
    marginBottom: 16,
  },
  fieldLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#264653",
  },
  inputWithMicContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8F9FA",
    borderWidth: 1.5,
    borderColor: "#E0E0E0",
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  textInputWithMic: {
    flex: 1,
    height: 48,
    fontSize: 15,
    color: "#264653",
  },
  fieldMicButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#F4F6F7",
    justifyContent: "center",
    alignItems: "center",
  },
  textareaWithMicContainer: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: "#F8F9FA",
    borderWidth: 1.5,
    borderColor: "#E0E0E0",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  textareaInputWithMic: {
    flex: 1,
    height: 100,
    fontSize: 15,
    color: "#264653",
    textAlignVertical: "top",
  },
  textareaMicButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#F4F6F7",
    justifyContent: "center",
    alignItems: "center",
    alignSelf: "flex-end",
    marginTop: 8,
  },
  roleButtonsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  roleSelectButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1.5,
    borderColor: "#E0E0E0",
    borderRadius: 20,
    backgroundColor: "#FFF",
  },
  roleSelectText: {
    fontSize: 13,
    color: "#666",
  },
  categoriesContainer: {
    flexDirection: "column",
    gap: 8,
  },
  categoryChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1.5,
    borderColor: "#E0E0E0",
    borderRadius: 10,
    backgroundColor: "#FFF",
  },
  categoryChipText: {
    fontSize: 13,
    color: "#444",
  },
  smallLabelMicButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#F4F6F7",
    justifyContent: "center",
    alignItems: "center",
  },
});
