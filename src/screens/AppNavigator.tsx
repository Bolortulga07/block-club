/**
 * AppNavigator — drives conversation navigation using erxes messenger.
 *
 * Uses the host-layer ConversationScreen which wraps ErxesMessenger with
 * hideConversationHeader=true so we render our own Block Club header.
 * The ConversationDrawer reads real conversation data from MessengerProvider.
 *
 * Real skill APIs used:
 * - useMessengerActions() → sdkRef, openConversation, startNewConversation
 * - useMessenger() → conversations, activeConversationId, unreadCount
 * - ConversationScreen (host) → wraps ErxesMessenger with callbacks wired to
 *   MessengerProvider (onConversationsChange, onUnreadCountChange, etc.)
 * - The core handles: connect, widgetsConversations query,
 *   conversationMessageInserted + adminMessageInserted subscriptions,
 *   widgetsConversationDetail query, widgetsInsertMessage mutation.
 */

import React, { useCallback, useMemo, useState } from "react";
import { StatusBar } from "expo-status-bar";

import { ERXES_CONFIG } from "../config/erxes";
import ConversationScreen from "../messenger/host/ConversationScreen";
import Header from "../components/Header";
import ConversationDrawer from "../components/ConversationDrawer";
import ProfileScreen from "../screens/ProfileScreen";

type AppNavigatorProps = {
  onLogout: () => void;
};

/**
 * Navigation model:
 * - `selectedId` — conversation the user tapped in the drawer (existing chat).
 * - `newChatNonce` — a changing value that forces a fresh/blank conversation.
 * - `profileVisible` — whether the ProfileScreen is shown over the messenger.
 * - The host ConversationScreen drives sdkRef.openConversation(id) /
 *   sdkRef.startNewConversation() based on these via its internal useEffect.
 */
const AppNavigator: React.FC<AppNavigatorProps> = ({ onLogout }) => {
  // Local UI state only
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [selectedId, setSelectedId] = useState<string | undefined>(undefined);
  const [newChatNonce, setNewChatNonce] = useState<number | undefined>(
    undefined,
  );
  const [profileVisible, setProfileVisible] = useState(false);

  const handleMenuPress = useCallback(() => setDrawerVisible(true), []);
  const handleDrawerClose = useCallback(() => setDrawerVisible(false), []);

  const handleLogout = useCallback(() => {
    setDrawerVisible(false);
    onLogout();
  }, [onLogout]);

  // Open a real conversation from the drawer
  const handleOpenConversation = useCallback((conversationId: string) => {
    setDrawerVisible(false);
    setNewChatNonce(undefined);
    setSelectedId(conversationId);
  }, []);

  // Start a new conversation via the SDK's start-new flow
  const handleStartNew = useCallback(() => {
    setDrawerVisible(false);
    setSelectedId(undefined);
    setNewChatNonce(Date.now());
  }, []);

  // QR/grid button — TODO: wire real action
  const handleQRPress = useCallback(() => {
    // TODO: Wire QR code or member grid action
  }, []);

  // Open the profile screen from the drawer's account card
  const handleOpenProfile = useCallback(() => {
    setDrawerVisible(false);
    setProfileVisible(true);
  }, []);

  // Back button on ProfileScreen returns to the messenger
  const handleProfileBack = useCallback(() => {
    setProfileVisible(false);
  }, []);

  // Render the Block Club header above the conversation
  const renderHeader = useMemo(
    () => () => (
      <Header
        onMenuPress={handleMenuPress}
        onNotificationPress={handleQRPress}
      />
    ),
    [handleMenuPress, handleQRPress],
  );

  if (profileVisible) {
    return (
      <>
        <StatusBar style="light" />
        <ProfileScreen onBackPress={handleProfileBack} />
      </>
    );
  }

  return (
    <>
      <StatusBar style="light" />
      {/*
        ConversationScreen (host) mounts ErxesMessenger which:
          - connects via useConnect (widgetsMessengerConnect mutation)
          - fetches conversations via useConversationsList
            (widgetsConversations query + per-conversation subscriptions)
          - listens for admin messages via useAdminMessageSubscription
            (adminMessageInserted subscription)
          - renders ConversationDetail which fetches the thread
            (widgetsConversationDetail query), subscribes to new messages
            (conversationMessageInserted), and sends messages
            (widgetsInsertMessage mutation).
        It pushes conversations/unread/bgColor up to MessengerProvider via
        callbacks, which the drawer reads through useMessenger().
        ConversationScreen already renders its own SafeAreaView internally.
      */}
      <ConversationScreen
        config={ERXES_CONFIG}
        id={selectedId}
        newChatNonce={newChatNonce}
        renderHeader={renderHeader}
        disableKeyboardAvoidingView={false}
      />

      <ConversationDrawer
        visible={drawerVisible}
        onClose={handleDrawerClose}
        onLogout={handleLogout}
        onStartNew={handleStartNew}
        onOpenConversation={handleOpenConversation}
        onOpenProfile={handleOpenProfile}
      />
    </>
  );
};

export default AppNavigator;
