import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Alert,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

// IMPORTANT: Ensure these paths point to your actual file locations
import ScreenWrapper from "../../src/components/common/ScreenWrapper";
import { useAuth } from "../../src/context/AuthContext";
import {
  loadPestModel,
  runPestInference,
} from "../../src/services/pestInferenceService";

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL;

export default function PestDetectionScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { user } = useAuth();

  const [image, setImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const [downloadingModel, setDownloadingModel] = useState(false);

  // Remove downloadingModel state entirely
// Remove loadPestModel(user.token) call — no token needed

useEffect(() => {
  // Pre-load model in background, just like Flutter's initState
  loadPestModel().catch(e => {
    console.error('Model preload failed:', e);
  });
}, []);

const processAndAnalyze = async (uri) => {
  setImage(uri);
  setLoading(true);
  setResult(null);
  try {
    const resized = await ImageManipulator.manipulateAsync(
      uri,
      [{ resize: { width: 384, height: 384 } }],
      { format: ImageManipulator.SaveFormat.JPEG }
    );

    // No token needed for inference
    const inferenceResult = await runPestInference(resized.uri);
    setResult(inferenceResult);

    if (user?.token) saveScanToDatabase(inferenceResult);
  } catch (error) {
    console.error(error);
    Alert.alert(t('Error'), t('Failed to analyze image.'));
  } finally {
    setLoading(false);
  }
};

  const pickImage = async (useCamera = false) => {
    let result;
    const options = {
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 1,
    };

    if (useCamera) {
      await ImagePicker.requestCameraPermissionsAsync();
      result = await ImagePicker.launchCameraAsync(options);
    } else {
      result = await ImagePicker.launchImageLibraryAsync(options);
    }

    if (!result.canceled) {
      processAndAnalyze(result.assets[0].uri);
    }
  };

  
  const saveScanToDatabase = async (scanData) => {
    try {
      await fetch(`${API_BASE_URL}/api/ml/save`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${user.token}`,
        },
        body: JSON.stringify({
          diseaseLabel: scanData.labelKey,
          confidenceScore: scanData.confidence,
          isHealthy: scanData.isHealthy,
        }),
      });
    } catch (e) {
      console.log("Offline or failed to sync scan");
    }
  };

  return (
    <ScreenWrapper>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <MaterialCommunityIcons name="arrow-left" size={28} color="#264653" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t("Maize Scanner")}</Text>
        <View style={{ width: 28 }} />
      </View>

      <View style={styles.container}>
        <View style={styles.imageContainer}>
          {image ? (
            <Image source={{ uri: image }} style={styles.previewImage} />
          ) : (
            <View style={styles.placeholder}>
              <MaterialCommunityIcons
                name="corn"
                size={80}
                color="#2A9D8F"
                style={{ opacity: 0.5 }}
              />
              <Text style={styles.placeholderText}>
                {t("Select an image to detect diseases")}
              </Text>
            </View>
          )}

          {(loading || downloadingModel) && (
            <View style={styles.loadingOverlay}>
                <ActivityIndicator size="large" color="#FFF" />
                <Text style={styles.loadingText}>
                {downloadingModel ? t("Downloading AI Model (One time only)...") : t("Analyzing Leaf...")}
                </Text>
            </View>
            )}
        </View>

        {result && !loading && (
          <View
            style={[
              styles.resultCard,
              { backgroundColor: result.isHealthy ? "#E8F5E9" : "#FFEBEE" },
            ]}
          >
            <View style={styles.resultHeader}>
              <MaterialCommunityIcons
                name={result.isHealthy ? "check-decagram" : "alert-circle"}
                size={32}
                color={result.isHealthy ? "#2E7D32" : "#C62828"}
              />
              <Text
                style={[
                  styles.resultTitle,
                  { color: result.isHealthy ? "#2E7D32" : "#C62828" },
                ]}
              >
                {result.isHealthy
                  ? t("Crop is Healthy")
                  : t("Disease Detected")}
              </Text>
            </View>

            <View style={styles.resultDetails}>
              <Text style={styles.detailLabel}>{t("Classification")}:</Text>
              <Text style={styles.detailValue}>{t(result.labelKey)}</Text>

              <Text style={styles.detailLabel}>{t("Confidence")}:</Text>
              <Text style={styles.detailValue}>
                {result.confidence.toFixed(1)}%
              </Text>
            </View>
          </View>
        )}

        <View style={styles.actionContainer}>
          <TouchableOpacity
            style={[styles.button, styles.cameraButton]}
            onPress={() => pickImage(true)}
          >
            <MaterialCommunityIcons name="camera" size={24} color="#FFF" />
            <Text style={styles.buttonText}>{t("Take Photo")}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.galleryButton]}
            onPress={() => pickImage(false)}
          >
            <MaterialCommunityIcons name="image" size={24} color="#2A9D8F" />
            <Text style={[styles.buttonText, { color: "#2A9D8F" }]}>
              {t("Gallery")}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 20,
    backgroundColor: "#FFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E0E0E0",
  },
  headerTitle: { fontSize: 20, fontWeight: "bold", color: "#264653" },
  container: { flex: 1, padding: 20, backgroundColor: "#F8F9FA" },
  imageContainer: {
    width: "100%",
    aspectRatio: 1,
    backgroundColor: "#FFF",
    borderRadius: 16,
    overflow: "hidden",
    elevation: 2,
    marginBottom: 20,
  },
  previewImage: { width: "100%", height: "100%" },
  placeholder: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
    backgroundColor: "#F0F8F7",
  },
  placeholderText: {
    marginTop: 16,
    fontSize: 16,
    color: "#666",
    textAlign: "center",
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(42, 157, 143, 0.8)",
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    color: "#FFF",
    marginTop: 12,
    fontSize: 16,
    fontWeight: "bold",
  },
  resultCard: {
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.05)",
  },
  resultHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  resultTitle: { fontSize: 20, fontWeight: "bold", marginLeft: 12 },
  resultDetails: {
    backgroundColor: "rgba(255,255,255,0.6)",
    padding: 16,
    borderRadius: 8,
  },
  detailLabel: { fontSize: 14, color: "#666", marginBottom: 4 },
  detailValue: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#264653",
    marginBottom: 12,
  },
  actionContainer: { gap: 12 },
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
    borderRadius: 12,
    gap: 8,
  },
  cameraButton: { backgroundColor: "#2A9D8F" },
  galleryButton: {
    backgroundColor: "#FFF",
    borderWidth: 1,
    borderColor: "#2A9D8F",
  },
  buttonText: { fontSize: 16, fontWeight: "600", color: "#FFF" },
});
