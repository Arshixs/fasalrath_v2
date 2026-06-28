import React, { useState, useEffect, useRef } from "react";
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import { useAuth } from "../src/context/AuthContext";
import { useTranslation } from "react-i18next";
import FontAwesome from "@expo/vector-icons/FontAwesome";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import ScreenWrapper from "../src/components/common/ScreenWrapper";
import { Audio } from "expo-av";
import * as FileSystem from "expo-file-system/legacy";

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL;

export default function SupportChatScreen() {
  const router = useRouter();
  const { userType } = useLocalSearchParams();
  const { user } = useAuth();
  const { t, i18n } = useTranslation();
  const authToken = user?.token;

  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState(null);
  const [nativeRecording, setNativeRecording] = useState(null);

  const flatListRef = useRef(null);

  // Initialize with welcome message
  useEffect(() => {
    setMessages([
      {
        id: "welcome",
        text: "Hello! Welcome to Grievance Support. How can we help you today?",
        sender: "assistant",
        createdAt: new Date(),
      },
    ]);
  }, []);

  const handleSend = async () => {
    if (newMessage.trim() === "" || loading) return;

    const userMsgText = newMessage.trim();
    const userMessage = {
      id: `msg-${Date.now()}`,
      text: userMsgText,
      sender: "me",
      createdAt: new Date(),
    };

    setMessages((prev) => [userMessage, ...prev]);
    setNewMessage("");
    setLoading(true);

    try {
      // Map existing messages to backend expected history array: { role: 'user'|'assistant', content: string }
      // We exclude the welcome message to keep history clean and context-focused
      const history = messages
        .filter((m) => m.id !== "welcome")
        .map((m) => ({
          role: m.sender === "me" ? "user" : "assistant",
          content: m.text,
        }))
        .reverse(); // backend expects chronological history

      const response = await fetch(`${API_BASE_URL}/api/agri-ai/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          message: userMsgText,
          history: history,
        }),
      });

      if (!response.ok) {
        throw new Error(t("Failed to connect to support assistant"));
      }

      const data = await response.json();
      const assistantMessage = {
        id: `msg-${Date.now() + 1}`,
        text: data.reply || t("I am here to help you. Could you describe your issue in detail?"),
        sender: "assistant",
        createdAt: new Date(),
      };

      setMessages((prev) => [assistantMessage, ...prev]);
    } catch (error) {
      console.error("Support chat error:", error);
      const errorMessage = {
        id: `msg-err-${Date.now()}`,
        text: t("Sorry, we encountered a connection issue. Please try again."),
        sender: "assistant",
        createdAt: new Date(),
        isError: true,
      };
      setMessages((prev) => [errorMessage, ...prev]);
    } finally {
      setLoading(false);
    }
  };

  const startNativeRecording = async () => {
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

      // Stop after 10 seconds timeout
      setTimeout(async () => {
        if (recording) {
          const status = await recording.getStatusAsync();
          if (status.isRecording) {
            await stopNativeRecording(recording);
          }
        }
      }, 10000);

    } catch (err) {
      console.error("Failed to start native recording:", err);
      Alert.alert(t("Error"), t("Failed to start recording on this device."));
      setIsListening(false);
    }
  };

  const stopNativeRecording = async (activeRecording = nativeRecording) => {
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
          Authorization: `Bearer ${authToken}`,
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
        setNewMessage((prev) => (prev ? prev + " " + data.text.trim() : data.text.trim()));
      }
    } catch (err) {
      console.error("Native transcription failed:", err);
      Alert.alert(t("Error"), t("Failed to recognize speech. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  const handleVoiceInput = async () => {
    if (Platform.OS !== "web") {
      if (isListening) {
        await stopNativeRecording();
      } else {
        await startNativeRecording();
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
      setTimeout(() => {
        const mockTranscriptions = [
          t("My crop price is not updated in the forecast list."),
          t("My last payment transaction is pending and shows failed."),
          t("I need help with quality checking of my harvest."),
        ];
        const randomText = mockTranscriptions[Math.floor(Math.random() * mockTranscriptions.length)];
        setNewMessage((prev) => (prev ? prev + " " + randomText : randomText));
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
                Authorization: `Bearer ${authToken}`,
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
              setNewMessage((prev) => (prev ? prev + " " + data.text.trim() : data.text.trim()));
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

  const renderMessageItem = ({ item }) => {
    const isMyMessage = item.sender === "me";
    return (
      <View
        style={[
          styles.messageBubble,
          isMyMessage ? styles.myMessage : styles.theirMessage,
          item.isError && styles.errorMessage,
        ]}
      >
        <Text style={isMyMessage ? styles.myText : styles.theirText}>
          {item.id === "welcome" ? t("Hello! Welcome to Grievance Support. How can we help you today?") : item.text}
        </Text>
      </View>
    );
  };

  const themeColor =
    userType === "vendor" ? "#457B9D" : userType === "buyer" ? "#E76F51" : "#2A9D8F";

  return (
    <ScreenWrapper keyboardAvoiding={false}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <FontAwesome name="arrow-left" size={20} color="#264653" />
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle}>{t("Grievance Support")}</Text>
          <Text style={styles.headerSubtitle}>
            {userType === "farmer"
              ? t("Farmer Support Desk")
              : userType === "vendor"
                ? t("Vendor Support Desk")
                : t("Buyer Support Desk")}
          </Text>
        </View>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardView}
        keyboardVerticalOffset={Platform.OS === "ios" ? 80 : 0}
      >
        <FlatList
          ref={flatListRef}
          data={messages}
          renderItem={renderMessageItem}
          keyExtractor={(item) => item.id}
          style={styles.chatList}
          contentContainerStyle={styles.chatListContent}
          inverted
        />

        {/* Loading Indicator */}
        {loading && (
          <View style={styles.loadingBubble}>
            <ActivityIndicator size="small" color={themeColor} />
            <Text style={styles.loadingText}>{t("AgriAI is typing...")}</Text>
          </View>
        )}

        {/* Listening Indicator Overlay */}
        {isListening && (
          <View style={styles.listeningOverlay}>
            <MaterialCommunityIcons name="microphone" size={28} color="#FFF" />
            <Text style={styles.listeningText}>{t("Listening... Speak now")}</Text>
          </View>
        )}

        {/* Input area */}
        <View style={styles.inputContainer}>
          <TouchableOpacity
            style={[
              styles.iconButton,
              isListening && { backgroundColor: "#E76F51" },
            ]}
            onPress={handleVoiceInput}
          >
            <MaterialCommunityIcons
              name={isListening ? "microphone-off" : "microphone"}
              size={24}
              color={isListening ? "#FFF" : "#666"}
            />
          </TouchableOpacity>

          <TextInput
            style={styles.textInput}
            value={newMessage}
            onChangeText={setNewMessage}
            placeholder={t("Describe your grievance...")}
            placeholderTextColor="#999"
            multiline
            editable={!loading}
          />

          <TouchableOpacity
            style={[styles.sendButton, { backgroundColor: themeColor }]}
            onPress={handleSend}
            disabled={loading || newMessage.trim() === ""}
          >
            <MaterialCommunityIcons name="send" size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 40,
    paddingBottom: 16,
    backgroundColor: "#FFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E0E0E0",
    zIndex: 100,
  },
  backButton: {
    marginRight: 16,
  },
  headerInfo: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#264653",
  },
  headerSubtitle: {
    fontSize: 12,
    color: "#666",
    marginTop: 2,
  },
  keyboardView: {
    flex: 1,
    backgroundColor: "#F8F9FA",
  },
  chatList: {
    flex: 1,
  },
  chatListContent: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  messageBubble: {
    maxWidth: "75%",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
    marginVertical: 6,
    elevation: 1,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
  },
  myMessage: {
    backgroundColor: "#FFFFFF",
    alignSelf: "flex-end",
    borderBottomRightRadius: 4,
    borderWidth: 1.5,
    borderColor: "#E0E0E0",
  },
  theirMessage: {
    backgroundColor: "#E5EBEA",
    alignSelf: "flex-start",
    borderBottomLeftRadius: 4,
  },
  errorMessage: {
    backgroundColor: "#FCEADE",
  },
  myText: {
    color: "#264653",
    fontSize: 15,
    lineHeight: 20,
  },
  theirText: {
    color: "#264653",
    fontSize: 15,
    lineHeight: 20,
  },
  loadingBubble: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: "#E5EBEA",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 16,
    marginHorizontal: 16,
    marginBottom: 8,
    gap: 8,
  },
  loadingText: {
    fontSize: 13,
    color: "#666",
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
    bottom: 80,
    zIndex: 10,
    gap: 10,
    elevation: 5,
  },
  listeningText: {
    color: "#FFF",
    fontWeight: "600",
    fontSize: 14,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: "#E0E0E0",
    backgroundColor: "#FFF",
    gap: 8,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F4F6F7",
    justifyContent: "center",
    alignItems: "center",
  },
  textInput: {
    flex: 1,
    backgroundColor: "#F4F6F7",
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    minHeight: 40,
    maxHeight: 120,
    fontSize: 15,
    color: "#264653",
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },
});
