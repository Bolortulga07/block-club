// Query + subscribe to the customer's conversation list. Drives the host list
// and the unread badge. All writes deduplicate by message _id.

import { useEffect, useMemo } from 'react';
import { useQuery } from '@apollo/client/react';

import { widgetsConversations } from '../graphql/queries';
import { conversationMessageInserted } from '../graphql/subscriptions';
import type { ErxesConversation, ErxesMessage } from '../types/public';

export type UseConversationsListArgs = {
  enabled: boolean;
  integrationId: string | undefined;
  customerId: string | null | undefined;
  visitorId: string | null | undefined;
};

const dedupeById = <T extends { _id: string }>(items: T[]): T[] => {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const item of items) {
    if (!seen.has(item._id)) {
      seen.add(item._id);
      out.push(item);
    }
  }
  return out;
};

export const useConversationsList = ({
  enabled,
  integrationId,
  customerId,
  visitorId,
}: UseConversationsListArgs): {
  conversations: ErxesConversation[];
  refetch: () => void;
  subscribeToMore: (
    options: Parameters<
      ReturnType<typeof useQuery>['subscribeToMore']
    >[0]
  ) => (() => void) | null;
} => {
  const { data, refetch, subscribeToMore } = useQuery<{
    widgetsConversations?: ErxesConversation[];
  }>(widgetsConversations, {
    variables: {
      integrationId: integrationId || '',
      customerId: customerId || null,
      visitorId: customerId ? null : visitorId || null,
    },
    skip: !enabled || !integrationId,
    fetchPolicy: 'network-only',
  });

  const conversations = useMemo<ErxesConversation[]>(
    () => data?.widgetsConversations || [],
    [data]
  );

  useEffect(() => {
    if (!conversations.length) {
      return;
    }

    const unsubscribers = conversations.map((conversation) =>
      subscribeToMore({
        document: conversationMessageInserted,
        variables: { _id: conversation._id },
        updateQuery: ((prev: any, { subscriptionData }: any) => {
          if (!prev?.widgetsConversations || !subscriptionData?.data) {
            return prev;
          }
          const newMessage = (subscriptionData.data as {
            conversationMessageInserted?: ErxesMessage;
          }).conversationMessageInserted;
          if (!newMessage) {
            return prev;
          }
          const list = prev.widgetsConversations as ErxesConversation[];
          const index = list.findIndex(
            (c) => c && c._id === newMessage.conversationId
          );
          if (index === -1) {
            refetch();
            return prev;
          }
          const current = list[index];
          if (!current) {
            return prev;
          }
          if (current.messages?.some((m) => m && m._id === newMessage._id)) {
            return prev;
          }
          const updated = [...list];
          updated[index] = {
            ...current,
            content: newMessage.content,
            createdAt: newMessage.createdAt,
            messages: dedupeById<ErxesMessage>([
              ...(current.messages || []),
              newMessage,
            ]),
          };
          return { ...prev, widgetsConversations: updated };
        }) as never,
      })
    );

    return () => {
      unsubscribers.forEach((u) => u && u());
    };
  }, [conversations, refetch, subscribeToMore]);

  return {
    conversations,
    refetch,
    subscribeToMore: subscribeToMore as (
      options: Parameters<
        ReturnType<typeof useQuery>['subscribeToMore']
      >[0]
    ) => (() => void) | null,
  };
};

/**
 * Count operator messages the customer has not yet read across all
 * conversations. A conversation whose last message is already read
 * contributes 0.
 */
export const countUnreadMessages = (
  conversations: ErxesConversation[] = []
): number =>
  conversations.reduce((acc, conversation) => {
    const messages = conversation.messages || [];
    const lastMessage = messages[messages.length - 1];
    if (lastMessage?.isCustomerRead) {
      return acc;
    }
    const unreadCount = messages.filter(
      (m) =>
        !m?.isCustomerRead &&
        m?.userId !== null &&
        m?.userId !== undefined
    ).length;
    return acc + unreadCount;
  }, 0);
