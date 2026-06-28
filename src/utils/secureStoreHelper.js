import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

export const setItemAsync = async (key, value) => {
  if (Platform.OS === "web") {
    try {
      localStorage.setItem(key, value);
    } catch (e) {
      console.error("localStorage setItem failed:", e);
    }
    return;
  }
  await SecureStore.setItemAsync(key, value);
};

export const getItemAsync = async (key) => {
  if (Platform.OS === "web") {
    try {
      return localStorage.getItem(key);
    } catch (e) {
      console.error("localStorage getItem failed:", e);
      return null;
    }
  }
  return await SecureStore.getItemAsync(key);
};

export const deleteItemAsync = async (key) => {
  if (Platform.OS === "web") {
    try {
      localStorage.removeItem(key);
    } catch (e) {
      console.error("localStorage removeItem failed:", e);
    }
    return;
  }
  await SecureStore.deleteItemAsync(key);
};
