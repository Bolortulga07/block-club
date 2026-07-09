// Adapter: extract a conversation id from an arbitrary push-notification
// payload, and classify whether a notification is chat-related.
//
// Notification payload shapes vary by provider and backend version, so this
// probes many common locations and nested JSON strings. ADAPT the key lists
// to match what your backend actually sends (inspect a real payload first —
// see the verification reference for how to dump one on-device).
//
// HOST POLICY for a chat notification WITHOUT a conversation id: do NOT
// silently start a blank new conversation. Prefer opening the most recent
// conversation or showing the conversation list. See `decideNotificationTarget`
// below.

import type { ErxesConversation } from '../core';

const parseJson = (
  value: unknown
): Record<string, unknown> | undefined => {
  if (value && typeof value === 'object') {
    return value as Record<string, unknown>;
  }
  if (typeof value !== 'string') {
    return undefined;
  }
  try {
    return JSON.parse(value) as Record<string, unknown>;
  } catch {
    return undefined;
  }
};

const firstStringValue = (...values: unknown[]): string | undefined => {
  for (const value of values) {
    if (value !== undefined && value !== null && String(value).length > 0) {
      return String(value);
    }
  }
  return undefined;
};

export const getNotificationConversationId = (
  data?: Record<string, unknown>
): string | undefined => {
  if (!data) {
    return undefined;
  }

  // Some providers nest the meaningful payload one level down as a JSON string.
  const payload = parseJson(data.data);
  const params = parseJson(data.params);
  const conversation = parseJson(data.conversation);
  const metadata = parseJson(data.metadata);

  return firstStringValue(
    // Explicit conversation id keys first.
    data.conversationId,
    data.conversation_id,
    data.contentTypeId,
    payload?.conversationId,
    payload?.conversation_id,
    payload?.contentTypeId,
    params?.conversationId,
    params?.conversation_id,
    params?.contentTypeId,
    conversation?.conversationId,
    conversation?.conversation_id,
    conversation?.contentTypeId,
    metadata?.conversationId,
    metadata?.conversation_id,
    metadata?.contentTypeId,
    // Generic id keys as a fallback.
    data.id,
    data._id,
    payload?.id,
    payload?._id,
    params?.id,
    params?._id,
    conversation?.id,
    conversation?._id,
    metadata?.id,
    metadata?._id
  );
};

export const isChatNotification = (
  data?: Record<string, unknown>
): boolean => {
  if (!data) {
    return false;
  }
  const text = [
    data.action,
    data.contentType,
    data.notificationType,
    data.type,
    data.screen,
    data.title,
    data.body,
    data.message,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  return (
    text.includes('chat') ||
    text.includes('conversation') ||
    text.includes('messenger') ||
    text.includes('openconversation')
  );
};

export type NotificationTarget =
  | { kind: 'conversation'; conversationId: string }
  | { kind: 'openMostRecentOrList' } // host decides: most-recent conversation, else list
  | { kind: 'ignore' };

/**
 * Centralize the routing decision so foreground, background, and cold-start
 * taps all behave identically. Never returns "create blank conversation".
 */
export const decideNotificationTarget = (
  data?: Record<string, unknown>
): NotificationTarget => {
  const conversationId = getNotificationConversationId(data);
  if (conversationId) {
    return { kind: 'conversation', conversationId };
  }
  if (isChatNotification(data)) {
    return { kind: 'openMostRecentOrList' };
  }
  return { kind: 'ignore' };
};

/**
 * Pick the most-recently-active conversation id from the list the core
 * surfaced via onConversationsChange — the safe default when a chat
 * notification carried no conversation id.
 */
export const pickMostRecentConversationId = (
  conversations: ErxesConversation[]
): string | undefined => {
  if (!conversations?.length) {
    return undefined;
  }

  const latestActivityAt = (conversation: ErxesConversation): number => {
    const stamps = [
      conversation?.createdAt,
      ...((conversation?.messages || []).map(
        (m) => m?.createdAt
      ) as Array<string | undefined>),
    ]
      .filter((t): t is string => Boolean(t))
      .map((t) => new Date(t).getTime())
      .filter((n) => !Number.isNaN(n));
    return stamps.length ? Math.max(...stamps) : 0;
  };

  return [...conversations].sort(
    (a, b) => latestActivityAt(b) - latestActivityAt(a)
  )[0]?._id;
};
