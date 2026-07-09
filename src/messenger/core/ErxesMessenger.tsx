// Top-level entry point. Resolves the cached customer / guest visitor identity
// from storage, then mounts the messenger's own Apollo client and the Widget.
//
// Identity rules:
//   - A cached customerId (set after a successful connect, or seeded by the
//     host from the authenticated user's erxesCustomerId) reconnects as that
//     customer.
//   - With no cached customerId, a guest visitorId is minted so anonymous
//     chat still works. The backend may later upgrade the visitor to a
//     customer; the returned customerId is persisted by the Widget.

import 'react-native-get-random-values';
import React, { forwardRef, useEffect, useMemo, useRef, useState } from 'react';

import ApolloContainer from './apollo/ApolloContainer';
import Widget from './Widget';
import { useMessengerIdentity } from './hooks/useMessengerIdentity';
import { normalizeApiUrl } from './utils/endpoints';
import type {
  ErxesMessengerHandle,
  ErxesMessengerProps,
} from './types/public';
import type { CustomerConnection } from './types/internal';

const EMPTY_IDENTITY: ErxesMessengerProps['customer'] = {};

const ErxesMessenger = forwardRef<ErxesMessengerHandle, ErxesMessengerProps>(
  (props, ref) => {
    const {
      config,
      customer = EMPTY_IDENTITY,
      theme,
      callbacks,
      conversationId,
      startNewConversation = false,
      showWidget = false,
      hideConversationHeader = false,
      disableKeyboardAvoidingView = false,
      onBack,
      logoSource,
      avatarSource,
    } = props;

    if (!config?.apiUrl) {
      throw new Error(
        'ErxesMessenger: config.apiUrl is required (e.g. "example.erxes.io" or "https://example.erxes.io/gateway/graphql").'
      );
    }
    if (!config?.brandId) {
      throw new Error('ErxesMessenger: config.brandId is required.');
    }

    const [show, setShow] = useState<boolean>(showWidget);
    const initialStartNewRef = useRef(startNewConversation);

    // The startNewConversation prop is consumed once; use a changing nonce
    // (route param) to start another fresh chat.
    useEffect(() => {
      if (startNewConversation) {
        initialStartNewRef.current = true;
      }
    }, [startNewConversation]);

    const { ready, connection: initialConnection, cachedConversationId } =
      useMessengerIdentity(initialStartNewRef.current);

    // Widget needs to update connection (when the backend upgrades a visitor
    // to a customer). Hoist connection state here and pass the setter down.
    const [connection, setConnection] = useState<CustomerConnection>(
      initialConnection
    );
    useEffect(() => {
      setConnection(initialConnection);
    }, [initialConnection]);

    const subDomain = useMemo(
      () => normalizeApiUrl(config.apiUrl).subDomain,
      [config.apiUrl]
    );

    if (
      !ready ||
      (!connection.cachedCustomerId && !connection.visitorId)
    ) {
      return null;
    }

    return (
      <ApolloContainer apiUrl={config.apiUrl}>
        <Widget
          ref={ref}
          connection={connection}
          setConnection={setConnection}
          customer={customer}
          primaryColor={theme?.primaryColor}
          primaryForegroundColor={theme?.primaryForegroundColor}
          backgroundColor={theme?.backgroundColor}
          subDomain={subDomain}
          brandId={config.brandId}
          cachedConversationId={cachedConversationId}
          conversationId={conversationId}
          startNewConversation={startNewConversation}
          showWidget={showWidget}
          hideConversationHeader={hideConversationHeader}
          disableKeyboardAvoidingView={disableKeyboardAvoidingView}
          onBack={onBack}
          logoSource={logoSource}
          avatarSource={avatarSource}
          show={show}
          setShow={setShow}
          onConversationsChange={callbacks?.onConversationsChange}
          onUnreadCountChange={callbacks?.onUnreadCountChange}
          onBackgroundColorChange={callbacks?.onBackgroundColorChange}
          onNewMessage={callbacks?.onNewMessage}
        />
      </ApolloContainer>
    );
  }
);

ErxesMessenger.displayName = 'ErxesMessenger';

export default ErxesMessenger;
