import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  SafeAreaView,
  StyleSheet,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { ErxesMessenger, MESSENGER_STORAGE_KEYS } from '../core';
import { useMessengerActions } from './MessengerProvider';
import {
  ErxesMessengerConfig,
  seedCachedCustomerId,
} from './messengerConfig';

type Props = {
  config: ErxesMessengerConfig;
  id?: string;
  newChatNonce?: number | string;
  /**
   * Optional host header rendered above the conversation. When provided,
   * `<ErxesMessenger>` is rendered with `hideConversationHeader`.
   */
  renderHeader?: () => React.ReactNode;
  /**
   * When the host already wraps the screen in its own keyboard handling
   * (e.g. react-native-keyboard-controller), set this to `true` so the
   * built-in KeyboardAvoidingView is disabled.
   */
  disableKeyboardAvoidingView?: boolean;
};

// Host screen that renders a single conversation (detail) inline and bridges
// the SDK to the host MessengerProvider. Adapt the imports/props to your app:
//   - `config` carries apiUrl/brandId/theme (see messengerConfig).
//   - `id`            -> open an existing conversation.
//   - `newChatNonce`  -> a changing value forces a fresh/blank conversation.
//   - `renderHeader`  -> render your own header above <ErxesMessenger>.
//
// This screen owns NO GraphQL. All realtime/state lives in the core; the host
// just receives conversations / unread / background color via callbacks.

const ConversationScreen: React.FC<Props> = ({
  config,
  id,
  newChatNonce,
  renderHeader,
  disableKeyboardAvoidingView = true,
}) => {
  const {
    sdkRef,
    setConversations,
    setUnreadCount,
    setActiveConversationId,
    openConversation,
    startNewConversation,
  } = useMessengerActions();

  const [sdkReady, setSdkReady] = useState(false);
  const [chatBackground, setChatBackground] = useState('#ffffff');

  // Seed the known customer id (if any) BEFORE mounting the SDK so it
  // reconnects as that customer rather than a fresh guest visitor.
  useEffect(() => {
    let mounted = true;
    setSdkReady(false);
    seedCachedCustomerId(config.customer?.erxesCustomerId)
      .catch(() => {})
      .finally(() => {
        if (mounted) {
          setSdkReady(true);
        }
      });
    return () => {
      mounted = false;
    };
  }, [config.customer?.erxesCustomerId]);

  // Drive the imperative SDK based on the route intent (existing / new / none).
  // The core persists the conversationId internally; we just drive intent.
  useEffect(() => {
    if (!sdkReady) {
      return;
    }
    if (newChatNonce) {
      startNewConversation();
      AsyncStorage.removeItem(MESSENGER_STORAGE_KEYS.conversationId).catch(
        () => {}
      );
      return;
    }
    if (id) {
      openConversation(id);
      return;
    }
    setActiveConversationId(null);
  }, [
    id,
    newChatNonce,
    openConversation,
    sdkReady,
    setActiveConversationId,
    startNewConversation,
  ]);

  if (!sdkReady) {
    return (
      <View style={styles.center}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: chatBackground }]}
    >
      {renderHeader ? renderHeader() : null}
      <View style={[styles.flex, { backgroundColor: chatBackground }]}>
        <ErxesMessenger
          ref={sdkRef}
          config={config}
          customer={config.customer}
          theme={config.theme}
          callbacks={{
            onConversationsChange: setConversations,
            onUnreadCountChange: setUnreadCount,
            onBackgroundColorChange: setChatBackground,
          }}
          conversationId={id || undefined}
          startNewConversation={Boolean(newChatNonce || !id)}
          showWidget={false}
          hideConversationHeader={Boolean(renderHeader)}
          disableKeyboardAvoidingView={disableKeyboardAvoidingView}
        />
      </View>
    </SafeAreaView>
  );
};

export default React.memo(ConversationScreen);

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
