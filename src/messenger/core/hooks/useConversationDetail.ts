// Query, subscribe, and send in a single conversation thread. Drives
// ConversationDetail. Hides internal messages, deduplicates by _id.

import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery } from '@apollo/client/react';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { widgetsConversationDetail } from '../graphql/queries';
import { widgetsInsertMessage } from '../graphql/mutations';
import { conversationMessageInserted } from '../graphql/subscriptions';
import { MESSENGER_STORAGE_KEYS } from '../storage/keys';
import type {
  ConversationDetailQueryResult,
  InsertMessageResult,
} from '../types/internal';
import type { ErxesAttachment, ErxesMessage } from '../types/public';

export type UseConversationDetailArgs = {
  conversationId: string | null;
  integrationId: string;
  customerId: string | null;
  visitorId: string | null;
  onRead: (id: string) => void;
};

const mergeUserDetails = (a: unknown, b: unknown): unknown => {
  if (!a && !b) return b;
  const base = (a as Record<string, unknown>) || {};
  const inc = (b as Record<string, unknown>) || {};
  return {
    ...base,
    ...inc,
    details: {
      ...((base.details as Record<string, unknown>) || {}),
      ...((inc.details as Record<string, unknown>) || {}),
    },
  };
};

const hasUserDetails = (user: unknown): boolean => {
  if (!user || typeof user !== 'object') return false;
  const details = (user as { details?: unknown }).details;
  if (!details || typeof details !== 'object') return false;
  const d = details as { fullName?: unknown; avatar?: unknown };
  return Boolean(d.fullName || d.avatar);
};

const hydrateIncomingMessageUser = (
  message: ErxesMessage,
  participants: Array<{ _id: string }>
): ErxesMessage => {
  if (message?.customerId || hasUserDetails(message?.user)) {
    return message;
  }
  const match = participants.find(
    (p) => p._id === (message?.user as { _id?: string } | null)?._id
  );
  if (!match) {
    return message;
  }
  return {
    ...message,
    user: mergeUserDetails(match, message?.user) as ErxesMessage['user'],
  };
};

export const useConversationDetail = ({
  conversationId,
  integrationId,
  customerId,
  visitorId,
  onRead,
}: UseConversationDetailArgs) => {
  const [messages, setMessages] = useState<ErxesMessage[]>([]);
  const [sending, setSending] = useState(false);
  const sendingRef = useRef(false);

  const { data, loading, refetch, subscribeToMore } = useQuery<{
    widgetsConversationDetail?: ConversationDetailQueryResult['widgetsConversationDetail'];
  }>(widgetsConversationDetail, {
    variables: { _id: conversationId || null, integrationId },
    fetchPolicy: 'network-only',
    skip: !conversationId,
  });

  // Subscribe to new messages for this conversation.
  useEffect(() => {
    if (!conversationId) {
      return;
    }
    const unsubscribe = subscribeToMore({
      document: conversationMessageInserted,
      variables: { _id: conversationId },
      updateQuery: ((prev: any, { subscriptionData }: any) => {
        if (!prev?.widgetsConversationDetail || !subscriptionData?.data) {
          return prev;
        }
        const message = (subscriptionData.data as {
          conversationMessageInserted?: ErxesMessage;
        }).conversationMessageInserted;
        if (!message) {
          return prev;
        }
        const detail = prev.widgetsConversationDetail;
        const existing = (detail.messages || []) as ErxesMessage[];
        const participants = (detail.participatedUsers || []) as Array<{
          _id: string;
        }>;
        const merged = mergeUserDetails(
          participants.find(
            (p) => p._id === (message?.user as { _id?: string } | null)?._id
          ),
          message?.user
        ) as ErxesMessage['user'];
        const hydrated: ErxesMessage = { ...message, user: merged };

        if (existing.some((m) => m && m._id === hydrated._id)) {
          return prev;
        }
        if (hydrated.internal) {
          return prev;
        }
        if (!hydrated.customerId) {
          setTimeout(() => onRead(conversationId), 0);
        }
        return {
          ...prev,
          widgetsConversationDetail: {
            ...detail,
            messages: [...existing, hydrated],
          },
        };
      }) as never,
    });
    return () => {
      unsubscribe && unsubscribe();
    };
  }, [conversationId, onRead, subscribeToMore]);

  // Hydrate participants from server payload.
  useEffect(() => {
    if (!conversationId) {
      setMessages([]);
      return;
    }
    const detail = data?.widgetsConversationDetail;
    if (!detail?.messages) {
      return;
    }
    const participants = (detail.participatedUsers || []) as Array<{
      _id: string;
    }>;
    const chronological = [...detail.messages]
      .reverse()
      .map((m) => hydrateIncomingMessageUser(m, participants));
    setMessages(chronological);
  }, [data, conversationId]);

  const [runSend] = useMutation<{
    widgetsInsertMessage?: ErxesMessage;
  }>(widgetsInsertMessage);

  const send = async (
    text: string,
    attachments?: ErxesAttachment[]
  ): Promise<void> => {
    if (sendingRef.current) {
      return;
    }
    sendingRef.current = true;
    setSending(true);
    try {
      const res = (await runSend({
        variables: {
          integrationId,
          customerId,
          visitorId,
          conversationId: conversationId || null,
          contentType: 'text',
          message: text,
          attachments:
            attachments && attachments.length > 0 ? attachments : undefined,
        },
      })) as InsertMessageResult | null;
      if (!res) {
        return;
      }
      if (res.errors && res.errors.length) {
        console.log('[messenger] send error', res.errors);
        return;
      }
      const inserted = res.data?.widgetsInsertMessage;
      if (!inserted) {
        return;
      }
      const nextId = inserted.conversationId;
      if (nextId && nextId !== conversationId) {
        try {
          await AsyncStorage.setItem(
            MESSENGER_STORAGE_KEYS.conversationId,
            nextId
          );
        } catch {
          // best-effort persistence
        }
      }
      setMessages((prev) => {
        if (prev.some((m) => m._id === inserted._id)) {
          return prev;
        }
        return [inserted, ...prev];
      });
      if (nextId && nextId !== conversationId) {
        refetch();
      }
    } catch (err) {
      console.log('[messenger] send failed', err);
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  };

  const detail = data?.widgetsConversationDetail;
  return {
    messages,
    sending,
    detail,
    isInitialLoading:
      loading && Boolean(conversationId) && messages.length === 0,
    send,
  };
};
