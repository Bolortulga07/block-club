/**
 * Block Club — Erxes Messenger App
 *
 * Uses the erxes messenger skill for real-time chat.
 * MessengerProvider bridges core state to host UI.
 * Auth uses erxes Client Portal (CP) via AuthProvider.
 */

import "react-native-get-random-values";
import React, { useCallback, useMemo, useState } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { MessengerProvider } from "./src/messenger/host";
import { AuthProvider, useAuth } from "./src/auth/authContext";
import { useNotifications } from "./src/notifications/useNotifications";

import AuthScreen from "./src/screens/AuthScreen";
import AppNavigator from "./src/screens/AppNavigator";

/**
 * Inner app that reads auth state and renders the correct screen.
 * Wrapped by AuthProvider in the outer App component.
 */
const AppContent: React.FC = () => {
  const { isAuthenticated, isRestoringSession, logout, user } = useAuth();

  // Notifications — request permission and register push token after login
  const { permissionGranted: _permissionGranted } = useNotifications(
    isAuthenticated,
    0, // unreadCount will be wired from messenger via AppNavigator
  );

  const handleLogout = useCallback(() => {
    logout();
  }, [logout]);

  if (isRestoringSession) {
    // Show nothing (or a splash) while restoring session
    return null;
  }

  if (!isAuthenticated) {
    return <AuthScreen />;
  }

  return <AppNavigator onLogout={handleLogout} user={user} />;
};

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AuthProvider>
          <MessengerProvider>
            <AppContent />
          </MessengerProvider>
        </AuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
