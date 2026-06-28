import React, { useEffect } from "react";
import { Stack, useRouter, useSegments } from "expo-router";
import { AuthProvider, useAuth } from "../src/context/AuthContext";
import { ActivityIndicator, View } from "react-native";
import '../src/i18n';

const RootLayout = () => {
  const { user, isLoading, signOut } = useAuth(); 
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return; 

    if (user && !user.role) {
      signOut(); 
      return; 
    }

    const inAuthGroup = segments[0] === '(auth)' || 
                        segments[0] === '(vendor-auth)' || 
                        segments[0] === '(buyer-auth)' ||
                        segments[0] === '(govt-auth)';
    const atRootIndex = segments.length === 0;

    if (user) {
      // Role-based redirect on app startup / session restore
      // BUT: if farmer profile is incomplete, let them go to register page
      if (inAuthGroup || atRootIndex) {
        if (user.role === 'farmer') {
          if (user.isProfileComplete === false) {
            // New farmer — allow register page to load
            if (atRootIndex) router.replace('/(auth)/register');
          } else {
            router.replace('/(drawer)/(tabs)');
          }
        } else if (user.role === 'buyer') {
          router.replace('/(buyer-tabs)');
        } else if (user.role === 'vendor') {
          router.replace('/(vendor-tabs)');
        } else if (user.role === 'govt') {
          router.replace('/(govt-tabs)');
        }
      }
    } else {
      if (!inAuthGroup && !atRootIndex) {
        router.replace('/welcome');
      }
    }
  }, [user, isLoading, segments, router, signOut]); 

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" color="#2A9D8F" />
      </View>
    );
  }
  
  return (
    <Stack screenOptions={{ headerShown: false }} initialRouteName="welcome">
      {/* Group Stacks (Layouts) */}
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(vendor-tabs)" />
      <Stack.Screen name="(vendor-auth)" />

      {/* ---  BUYER LAYOUTS --- */}
      <Stack.Screen name="(buyer-tabs)" />
      <Stack.Screen name="(buyer-auth)" />

      {/* ---  Govt LAYOUTS --- */}
      <Stack.Screen name="(govt-tabs)" />
      <Stack.Screen name="(govt-auth)" />

      {/* Root Index Screen */}
      <Stack.Screen name="welcome" />

      {/* --- (All your top-level screens remain here) --- */}
      <Stack.Screen name="expense-prediction" />
      <Stack.Screen name="field-details" />
      <Stack.Screen name="iot-devices" />
      <Stack.Screen name="add-edit-product" />
      <Stack.Screen name="chat-screen" />
      <Stack.Screen name="expense-tracker" />
      <Stack.Screen name="expense-calculator" />
      <Stack.Screen name="transaction-history" />
      <Stack.Screen name="leaderboard" />

      {/* --- BUYER TOP-LEVEL SCREENS --- */}
      <Stack.Screen name="post-requirement" />
      <Stack.Screen name="listing-details" />
      <Stack.Screen name="bidding-room" />
      <Stack.Screen name="buyer-invoices" />
      <Stack.Screen name="track-delivery" />

      {/* --- GOVT TOP-LEVEL SCREENS --- */}
      <Stack.Screen name="approval-details" />
      <Stack.Screen name="listing-violation" />
    </Stack>
  );
};

// Main export
export default function Layout() {
  return (
    <AuthProvider>
      <RootLayout />
    </AuthProvider>
  );
}