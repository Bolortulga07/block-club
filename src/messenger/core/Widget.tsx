import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from 'react';
import {
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useMutation } from '@apollo/client/react';

import MessengerContext from './context';
import { messengerTheme } from './messengerTheme';
import { widgetsSaveBrowserInfo } from './graphql/mutations';
import { getAttachmentUrl } from './utils/endpoints';
import { BrainIcon } from './components/Icons';
import { MESSENGER_STORAGE_KEYS } from './storage/keys';
import { useConnect } from './hooks/useConnect';
import {
  countUnreadMessages,
  useConversationsList,
} from './hooks/useConversationsList';
import { useAdminMessageSubscription } from './hooks/useAdminMessageSubscription';
import { useReadMarker } from './hooks/useReadMarker';
import ConversationDetail from './ConversationDetail';
import type {
  CustomerConnection,
  WidgetProps,
} from './types/internal';
import type {
  ErxesCustomerIdentity,
  ErxesMessengerHandle,
  ErxesMessage,
} from './types/public';

const Widget = forwardRef<ErxesMessengerHandle, WidgetProps>((props, ref) => {
  const {
    connection,
    setConnection,
    customer,
    primaryColor,
    primaryForegroundColor,
    backgroundColor,
    properties,
    subDomain,
    brandId,
    cachedConversationId,
    conversationId: targetConversationId,
    startNewConversation,
    showWidget,
    hideConversationHeader,
    disableKeyboardAvoidingView,
    onBack,
    backIcon,
    newChatIcon,
    sendIcon,
    logoSource,
    avatarSource,
    show,
    setShow,
    onConversationsChange,
    onUnreadCountChange,
    onBackgroundColorChange,
    onNewMessage,
  } = props;

  const [visibleLauncher, setVisibleLauncher] = React.useState<boolean>(false);
  const [conversationId, setConversationId] = React.useState<string | null>(
    cachedConversationId
  );
  const connectionRef = useRef(connection);
  connectionRef.current = connection;

  const { result, integrationId, error: connectError } = useConnect({
    brandId,
    connection,
    customer,
    enabled: Boolean(connection.cachedCustomerId || connection.visitorId),
    onConnectionUpdate: setConnection,
  });

  useEffect(() => {
    if (connectError) {
      console.log('[messenger] connect failed', connectError);
    }
  }, [connectError]);

  const { conversations, refetch: refetchConversations } = useConversationsList({
    enabled: Boolean(integrationId),
    integrationId,
    customerId: connection.cachedCustomerId,
    visitorId: connection.visitorId,
  });

  const totalUnreadCount = React.useMemo(
    () => countUnreadMessages(conversations),
    [conversations]
  );

  const refetchAfterMarkRef = useRef(refetchConversations);
  refetchAfterMarkRef.current = refetchConversations;
  const markConversationRead = useReadMarker(() =>
    refetchAfterMarkRef.current()
  );

  useEffect(() => {
    if (result) {
      const showLauncher = result.messengerData?.showLauncher;
      setVisibleLauncher(Boolean(showLauncher));
    }
  }, [result]);

  const openConversationById = React.useCallback(
    (id?: string | null) => {
      if (!id) {
        return;
      }
      AsyncStorage.setItem(MESSENGER_STORAGE_KEYS.conversationId, id).catch(
        () => {}
      );
      setConversationId(id);
      markConversationRead(id);
    },
    [markConversationRead]
  );

  // Imperative controls for the host (open a specific conversation or start a
  // fresh one) so it can drive navigation from its own header/drawer.
  useImperativeHandle(
    ref,
    () => ({
      openConversation: openConversationById,
      startNewConversation: () => {
        AsyncStorage.removeItem(
          MESSENGER_STORAGE_KEYS.conversationId
        ).catch(() => {});
        setConversationId('');
      },
    }),
    [openConversationById]
  );


  // Drive entry from `conversationId` / `startNewConversation` props.
  useEffect(() => {
    if (startNewConversation) {
      AsyncStorage.removeItem(
        MESSENGER_STORAGE_KEYS.conversationId
      ).catch(() => {});
      setConversationId('');
      return;
    }
    if (targetConversationId) {
      openConversationById(targetConversationId);
    }
  }, [openConversationById, startNewConversation, targetConversationId]);

  // Surface the conversation list to the host.
  useEffect(() => {
    onConversationsChange?.(conversations);
  }, [conversations, onConversationsChange]);

  // Surface the unread count to the host.
  useEffect(() => {
    onUnreadCountChange?.(totalUnreadCount);
  }, [totalUnreadCount, onUnreadCountChange]);

  // Customer-wide admin-message signal.
  useAdminMessageSubscription({
    customerId: connection.cachedCustomerId,
    onMessage: (message: ErxesMessage) => onNewMessage?.(message),
    onRefresh: refetchConversations,
  });

  // Optional analytics/presence ping. Runs once per customer id.
  const [runSaveBrowserInfo] = useMutation(widgetsSaveBrowserInfo);
  const lastPingedRef = useRef<string | null>(null);
  useEffect(() => {
    const customerId = connection.cachedCustomerId;
    if (!customerId || !properties) {
      return;
    }
    if (lastPingedRef.current === customerId) {
      return;
    }
    lastPingedRef.current = customerId;
    runSaveBrowserInfo({
      variables: { customerId, browserInfo: properties },
    }).catch((err) => {
      console.log('[messenger] save browser info failed', err);
    });
  }, [connection.cachedCustomerId, properties, runSaveBrowserInfo]);

  // Theme resolution: host overrides > backend uiOptions > theme defaults.
  const uiOptions = result?.uiOptions;
  const bgColor =
    primaryColor ||
    uiOptions?.primary?.DEFAULT ||
    (typeof uiOptions?.color === 'string' ? uiOptions.color : undefined) ||
    messengerTheme.colors.primary;
  const textColor =
    primaryForegroundColor ||
    uiOptions?.primary?.foreground ||
    (typeof uiOptions?.textColor === 'string' ? uiOptions.textColor : undefined) ||
    messengerTheme.colors.primaryForeground;
  const messengerBackgroundColor =
    backgroundColor ||
    (typeof uiOptions?.backgroundColor === 'string'
      ? uiOptions.backgroundColor
      : undefined) ||
    messengerTheme.colors.background;
  const logoUrl = uiOptions?.logo
    ? getAttachmentUrl(String(uiOptions.logo), subDomain)
    : undefined;

  useEffect(() => {
    onBackgroundColorChange?.(messengerBackgroundColor);
  }, [messengerBackgroundColor, onBackgroundColorChange]);

  if (!integrationId) {
    return null;
  }

  const launcherSource = logoUrl ? { uri: logoUrl } : logoSource;

  // Floating launcher mode.
  if (show) {
    if (!visibleLauncher) {
      return null;
    }
    return (
      <View style={styles.launcherRoot}>
        <TouchableOpacity
          style={[styles.widget, { backgroundColor: bgColor }]}
          onPress={() => setShow(false)}
        >
          {launcherSource ? (
            <Image
              source={launcherSource}
              style={styles.image}
              resizeMode="cover"
            />
          ) : (
            <BrainIcon color={textColor} size={26} />
          )}
          {totalUnreadCount > 0 ? (
            <View style={styles.unreadCountContainer}>
              <Text style={styles.unreadCountText}>
                {totalUnreadCount > 99 ? '99+' : totalUnreadCount}
              </Text>
            </View>
          ) : null}
        </TouchableOpacity>
      </View>
    );
  }

  const ctxValue = {
    customerId: connection.cachedCustomerId,
    visitorId: connection.visitorId,
    bgColor,
    textColor,
    backgroundColor: messengerBackgroundColor,
    logoUrl,
    logoSource,
    avatarSource,
    brand: result?.brand,
    greetings: result?.messengerData,
    integrationId,
    conversationId,
    setConversationId,
    totalUnreadCount,
    markConversationRead,
    setShow,
    showWidget,
    hideConversationHeader,
    disableKeyboardAvoidingView,
    startNewConversation,
    onBack,
    backIcon,
    newChatIcon,
    sendIcon,
    subDomain,
  };

  return (
    <MessengerContext.Provider value={ctxValue}>
      <View style={styles.container}>
        {/*
          The host drives the SDK with either an open conversation id or
          startNewConversation, so ConversationDetail is the rendered branch.
          A tabbed/list shell can be added at the host layer if desired.
        */}
        {conversationId !== null || startNewConversation ? (
          <ConversationDetail />
        ) : null}
      </View>
    </MessengerContext.Provider>
  );
});

Widget.displayName = 'Widget';

export default Widget;

const styles = StyleSheet.create({
  container: { flex: 1 },
  launcherRoot: { flex: 1, zIndex: 999 },
  widget: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    height: 60,
    width: 60,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 3,
    zIndex: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 3,
  },
  image: { width: 50, height: 50, borderRadius: 90 },
  unreadCountContainer: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: '#EF4444',
    minWidth: 20,
    height: 20,
    paddingHorizontal: 5,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  unreadCountText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
  },
});

// Re-export connection type for convenience.
export type { CustomerConnection, ErxesCustomerIdentity };
