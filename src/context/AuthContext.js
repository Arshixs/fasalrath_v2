// File: src/context/AuthContext.js

import { useRouter } from "expo-router";
import * as SecureStore from "../utils/secureStoreHelper";
import React, { createContext, useContext, useEffect, useState } from "react";

const AuthContext = createContext(null);

export const useAuth = () => {
  return useContext(AuthContext);
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const loadUser = async () => {
      let userString = null;
      try {
        userString = await SecureStore.getItemAsync("user");
        if (userString) {
          setUser(JSON.parse(userString));
        }
      } catch (e) {
        console.error("Failed to load user data:", e);
      } finally {
        setIsLoading(false);
      }
    };
    loadUser();
  }, []);

  useEffect(() => {
    const persistUser = async () => {
      if (!isLoading && user) {
        try {
          const { profileImage, ...userToPersist } = user;
          await SecureStore.setItemAsync("user", JSON.stringify(userToPersist));
        } catch (e) {
          console.error("Failed to persist user data:", e);
        }
      }
    };
    persistUser();
  }, [user, isLoading]);

  const signInFarmer = async (userData) => {
    const farmerUser = { ...userData, role: "farmer" };
    const { profileImage, ...userToPersist } = farmerUser;
    await SecureStore.setItemAsync("user", JSON.stringify(userToPersist));
    setUser(farmerUser);
    router.replace("/(drawer)/(tabs)");
  };

  const signInVendor = async (vendorData) => {
    const vendorUser = { ...vendorData, role: "vendor" };
    const { profileImage, ...userToPersist } = vendorUser;
    await SecureStore.setItemAsync("user", JSON.stringify(userToPersist));
    setUser(vendorUser);
    router.replace("/(vendor-tabs)");
  };

  const signInBuyer = async (buyerData) => {
    const buyerUser = { ...buyerData, role: "buyer" };
    const { profileImage, ...userToPersist } = buyerUser;
    await SecureStore.setItemAsync("user", JSON.stringify(userToPersist));
    setUser(buyerUser);
    router.replace("/(buyer-tabs)");
  };

  const signInGovt = async (govtData) => {
    const govtUser = { ...govtData, role: "govt" };
    const { profileImage, ...userToPersist } = govtUser;
    await SecureStore.setItemAsync("user", JSON.stringify(userToPersist));
    setUser(govtUser);

    // Route based on profile completion and verification status
    if (!govtUser.profileComplete) {
      router.replace("/(govt-auth)/complete-profile");
    } else if (govtUser.verificationStatus !== "verified") {
      router.replace("/(govt-auth)/verification-pending");
    } else {
      router.replace("/(govt-tabs)");
    }
  };

  const signOut = async () => {
    await SecureStore.deleteItemAsync("user");
    setUser(null);
    router.replace("/welcome");
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        isLoading,
        signInFarmer,
        signInVendor,
        signInBuyer,
        signInGovt,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
