// Storage keys used by the messenger core. Centralized so host code (logout
// flows, debug tooling) can target them without hardcoding strings.

export const MESSENGER_STORAGE_KEYS = {
  cachedCustomerId: 'cachedCustomerId',
  conversationId: 'conversationId',
} as const;

export type MessengerStorageKey =
  (typeof MESSENGER_STORAGE_KEYS)[keyof typeof MESSENGER_STORAGE_KEYS];

export type MessengerStore = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
};

/**
 * Clear the messenger's persisted identity and conversation pointer. Call on
 * logout / account switch so the next user does not inherit the previous
 * customer session.
 */
export const clearMessengerStorage = async (
  store: MessengerStore
): Promise<void> => {
  await Promise.all([
    store.removeItem(MESSENGER_STORAGE_KEYS.cachedCustomerId),
    store.removeItem(MESSENGER_STORAGE_KEYS.conversationId),
  ]);
};
