// Subscribe to bot typing status for a single conversation. The subscription
// is kept alive across conversation switches so returning to a still-typing
// conversation immediately shows the indicator.

import { useEffect, useRef, useState } from 'react';
import { useApolloClient } from '@apollo/client/react';

import { conversationBotTypingStatus } from '../graphql/subscriptions';

const parseTypingPayload = (value: unknown): boolean => {
  if (typeof value === 'boolean') {
    return value;
  }
  if (value && typeof value === 'object') {
    const obj = value as { typing?: unknown };
    return Boolean(obj.typing);
  }
  return Boolean(value);
};

export const useTypingStatus = (conversationId: string | null): boolean => {
  const client = useApolloClient();
  const [typingByConversation, setTypingByConversation] = useState<
    Record<string, boolean>
  >({});
  const subsRef = useRef<Record<string, { unsubscribe: () => void }>>({});

  // Subscribe once per conversation id; do not tear down on switch.
  useEffect(() => {
    if (!conversationId) {
      return;
    }
    if (subsRef.current[conversationId]) {
      return;
    }
    const observable = client.subscribe({
      query: conversationBotTypingStatus,
      variables: { _id: conversationId },
      fetchPolicy: 'network-only',
    });
    const sub = observable.subscribe({
      next: (payload) => {
        const data = (payload as { data?: unknown }).data as
          | { conversationBotTypingStatus?: unknown }
          | undefined;
        const status = data?.conversationBotTypingStatus;
        const isTyping = parseTypingPayload(status);
        setTypingByConversation((prev) => ({
          ...prev,
          [conversationId]: isTyping,
        }));
      },
      error: () => {
        setTypingByConversation((prev) => ({
          ...prev,
          [conversationId]: false,
        }));
      },
    });
    subsRef.current[conversationId] = sub;
  }, [client, conversationId]);

  // Tear down all per-conversation subscriptions on unmount.
  useEffect(() => {
    const subs = subsRef.current;
    return () => {
      Object.values(subs).forEach((sub) => sub?.unsubscribe?.());
    };
  }, []);

  return Boolean(conversationId && typingByConversation[conversationId]);
};
