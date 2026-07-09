import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react';

import {
  ErxesConversation,
  ErxesMessengerHandle,
} from '../core';

// Host state bridge between the messenger core and the host UI (drawer, list,
// header badge). The core pushes conversations / unread count up via SDK
// callbacks; the host reads them here and drives navigation via the imperative
// sdkRef. The provider owns NO GraphQL — it is pure host state.
//
// Split into a stable "actions" context and a changing "state" context so
// components that only dispatch (e.g. a header button) don't re-render on
// every new message.

type MessengerState = {
  conversations: ErxesConversation[];
  activeConversationId: string | null;
  unreadCount: number;
};

type MessengerActions = {
  sdkRef: React.RefObject<ErxesMessengerHandle | null>;
  setConversations: (conversations: ErxesConversation[]) => void;
  setActiveConversationId: (conversationId: string | null) => void;
  setUnreadCount: (count: number) => void;
  openConversation: (conversationId: string) => void;
  startNewConversation: () => void;
};

const MessengerStateContext = createContext<MessengerState | null>(null);
const MessengerActionsContext = createContext<MessengerActions | null>(null);

const MessengerProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const sdkRef = useRef<ErxesMessengerHandle | null>(null);
  const [conversations, setConversations] = useState<ErxesConversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<
    string | null
  >(null);
  const [unreadCount, setUnreadCount] = useState(0);

  const openConversation = useCallback((conversationId: string) => {
    if (!conversationId) {
      return;
    }
    sdkRef.current?.openConversation(conversationId);
    setActiveConversationId(conversationId);
  }, []);

  const startNewConversation = useCallback(() => {
    sdkRef.current?.startNewConversation();
    setActiveConversationId(null);
  }, []);

  const actions = useMemo<MessengerActions>(
    () => ({
      sdkRef,
      setConversations,
      setActiveConversationId,
      setUnreadCount,
      openConversation,
      startNewConversation,
    }),
    [openConversation, startNewConversation]
  );

  const value = useMemo<MessengerState>(
    () => ({ conversations, activeConversationId, unreadCount }),
    [conversations, activeConversationId, unreadCount]
  );

  return (
    <MessengerActionsContext.Provider value={actions}>
      <MessengerStateContext.Provider value={value}>
        {children}
      </MessengerStateContext.Provider>
    </MessengerActionsContext.Provider>
  );
};

export const useMessenger = (): MessengerState => {
  const value = useContext(MessengerStateContext);
  if (!value) {
    throw new Error('useMessenger must be used within a MessengerProvider');
  }
  return value;
};

export const useMessengerActions = (): MessengerActions => {
  const value = useContext(MessengerActionsContext);
  if (!value) {
    throw new Error(
      'useMessengerActions must be used within a MessengerProvider'
    );
  }
  return value;
};

export default MessengerProvider;
