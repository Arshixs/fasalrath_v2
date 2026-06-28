import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { useRouter, useNavigation } from "expo-router";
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
  ScrollView,
} from "react-native";

import ScreenWrapper from "../../src/components/common/ScreenWrapper";
import { useAuth } from "../../src/context/AuthContext";
import {
  loadPestModel,
  runPestInference,
} from "../../src/services/pestInferenceService";

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL;

const CROPS = [
  {
    id: "maize",
    nameKey: "Maize",
    icon: "corn",
    color: "#E76F51",
    descriptionKey: "Scan and identify maize diseases"
  },
  {
    id: "chilly",
    nameKey: "Chilly",
    icon: "chili-hot",
    color: "#D90429",
    descriptionKey: "Scan and identify chilly diseases"
  },
  {
    id: "paddy",
    nameKey: "Paddy",
    icon: "sprout",
    color: "#2A9D8F",
    descriptionKey: "Scan and identify paddy diseases"
  },
  {
    id: "rice",
    nameKey: "Rice",
    icon: "barley",
    color: "#4EA8DE",
    descriptionKey: "Scan and identify rice diseases"
  },
  {
    id: "tomato",
    nameKey: "Tomato",
    icon: "food-apple",
    color: "#EF233C",
    descriptionKey: "Scan and identify tomato diseases"
  }
];

export default function PestDetectionScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const navigation = useNavigation();
  const { user } = useAuth();

  const [selectedCrop, setSelectedCrop] = useState(null);
  const [image, setImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [downloadingModel, setDownloadingModel] = useState(false);

  useEffect(() => {
    loadPestModel().catch(e => {
      console.error('Model preload failed:', e);
    });
  }, []);

  useEffect(() => {
    const unsubscribe = navigation.addListener("beforeRemove", (e) => {
      if (selectedCrop) {
        e.preventDefault();
        setSelectedCrop(null);
      }
    });

    return unsubscribe;
  }, [navigation, selectedCrop]);

  const processAndAnalyze = async (uri, cropId) => {
    setImage(uri);
    setLoading(true);
    setResult(null);
    try {
      const resized = await ImageManipulator.manipulateAsync(
        uri,
        [{ resize: { width: 384, height: 384 } }],
        { format: ImageManipulator.SaveFormat.JPEG }
      );

      const inferenceResult = await runPestInference(resized.uri, cropId);
      setResult(inferenceResult);

      if (user?.token) saveScanToDatabase(inferenceResult, cropId);
    } catch (error) {
      console.error(error);
      Alert.alert(t('Error'), t('Failed to analyze image.'));
    } finally {
      setLoading(false);
    }
  };

  const pickImage = async (useCamera = false, cropId) => {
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
      processAndAnalyze(result.assets[0].uri, cropId);
    }
  };

  const saveScanToDatabase = async (scanData, cropId) => {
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
          crop: cropId,
        }),
      });
    } catch (e) {
      console.log("Offline or failed to sync scan");
    }
  };

  // 1. Render Crop Selection Grid
  if (!selectedCrop) {
    return (
      <ScreenWrapper>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <MaterialCommunityIcons name="arrow-left" size={28} color="#264653" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{t("Disease Detection")}</Text>
          <View style={{ width: 28 }} />
        </View>

        <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
          <Text style={styles.selectionTitle}>{t("Select a Crop to Scan")}</Text>
          <View style={styles.gridContainer}>
            {CROPS.map((crop) => (
              <TouchableOpacity
                key={crop.id}
                style={styles.cropCard}
                onPress={() => {
                  setSelectedCrop(crop);
                  setImage(null);
                  setResult(null);
                }}
              >
                <View style={[styles.iconCircle, { backgroundColor: `${crop.color}15` }]}>
                  <MaterialCommunityIcons name={crop.icon} size={36} color={crop.color} />
                </View>
                <Text style={styles.cropName}>{t(crop.nameKey)}</Text>
                <Text style={styles.cropDesc}>{t(crop.descriptionKey)}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </ScreenWrapper>
    );
  }

  // 2. Render Scanner customized for selectedCrop
  const scannerTitleKey = `${selectedCrop.nameKey} Scanner`;

  return (
    <ScreenWrapper>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => setSelectedCrop(null)}>
          <MaterialCommunityIcons name="arrow-left" size={28} color="#264653" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t(scannerTitleKey)}</Text>
        <View style={{ width: 28 }} />
      </View>

      <View style={styles.container}>
        <View style={styles.imageContainer}>
          {image ? (
            <Image source={{ uri: image }} style={styles.previewImage} />
          ) : (
            <View style={styles.placeholder}>
              <MaterialCommunityIcons
                name={selectedCrop.icon}
                size={80}
                color={selectedCrop.color}
                style={{ opacity: 0.5 }}
              />
              <Text style={styles.placeholderText}>
                {t("Select an image to detect diseases")}
              </Text>
            </View>
          )}

          {(loading || downloadingModel) && (
            <View style={[styles.loadingOverlay, { backgroundColor: `${selectedCrop.color}CC` }]}>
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
            style={[styles.button, { backgroundColor: selectedCrop.color }]}
            onPress={() => pickImage(true, selectedCrop.id)}
          >
            <MaterialCommunityIcons name="camera" size={24} color="#FFF" />
            <Text style={styles.buttonText}>{t("Take Photo")}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.galleryButton, { borderColor: selectedCrop.color }]}
            onPress={() => pickImage(false, selectedCrop.id)}
          >
            <MaterialCommunityIcons name="image" size={24} color={selectedCrop.color} />
            <Text style={[styles.buttonText, { color: selectedCrop.color }]}>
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
  scrollContent: { paddingBottom: 30 },
  selectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#264653",
    marginBottom: 20,
    textAlign: "center"
  },
  gridContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 16
  },
  cropCard: {
    width: "47%",
    backgroundColor: "#FFF",
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    marginBottom: 8
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12
  },
  cropName: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#264653",
    marginBottom: 4,
    textAlign: "center"
  },
  cropDesc: {
    fontSize: 11,
    color: "#666",
    textAlign: "center",
    lineHeight: 15
  },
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
  galleryButton: {
    backgroundColor: "#FFF",
    borderWidth: 1,
  },
  buttonText: { fontSize: 16, fontWeight: "600", color: "#FFF" },
});
