/**
 * Block Club — Erxes Messenger App
 *
 * Uses the erxes messenger skill for real-time chat.
 * MessengerProvider bridges core state to host UI.
 * Auth is static/test for now; real auth will replace it later.
 */

import 'react-native-get-random-values';
import React, { useState, useCallback } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import {
  MessengerProvider,
} from './src/messenger/host';

import AuthScreen from './src/screens/AuthScreen';
import AppNavigator from './src/screens/AppNavigator';

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const handleLogin = useCallback(() => {
    // TODO: Validate credentials against real auth backend.
    // For now, immediately grant access to the hardcoded test user:
    //   name: "aa cc"
    //   initials: "AC"
    setIsAuthenticated(true);
  }, []);

  const handleLogout = useCallback(() => {
    // TODO: Clear auth tokens, erxes cached customer, etc.
    setIsAuthenticated(false);
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <MessengerProvider>
          {isAuthenticated ? (
            <AppNavigator onLogout={handleLogout} />
          ) : (
            <AuthScreen onLogin={handleLogin} />
          )}
        </MessengerProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
