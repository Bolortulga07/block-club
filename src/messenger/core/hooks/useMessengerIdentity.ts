// Resolve cached customer / guest visitor identity from storage. Returns a
// stable connection object that ErxesMessenger then passes into Widget.

import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { MESSENGER_STORAGE_KEYS } from '../storage/keys';
import { createObjectIdLikeString } from '../utils/objectId';
import type { CustomerConnection } from '../types/internal';

const readCachedCustomerId = async (): Promise<string | null> => {
  try {
    const value = await AsyncStorage.getItem(
      MESSENGER_STORAGE_KEYS.cachedCustomerId
    );
    if (value === null) {
      return null;
    }
    try {
      return JSON.parse(value) as string;
    } catch {
      return value;
    }
  } catch {
    return null;
  }
};

const readCachedConversationId = async (): Promise<string | null> => {
  try {
    return await AsyncStorage.getItem(MESSENGER_STORAGE_KEYS.conversationId);
  } catch {
    return null;
  }
};

export type IdentityState = {
  ready: boolean;
  connection: CustomerConnection;
  cachedConversationId: string | null;
};

/**
 * Resolve the cached customer / guest visitor identity and the cached
 * conversation id. While loading, `ready` is false so the caller can render
 * a loading state.
 */
export const useMessengerIdentity = (
  initialStartNewConversation: boolean
): IdentityState => {
  const [state, setState] = useState<IdentityState>({
    ready: false,
    connection: { cachedCustomerId: null, visitorId: null },
    cachedConversationId: null,
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const cachedCustomerId = await readCachedCustomerId();
      const cachedConversationId = await readCachedConversationId();

      if (cancelled) {
        return;
      }

      const connection: CustomerConnection = cachedCustomerId
        ? { cachedCustomerId, visitorId: null }
        : { cachedCustomerId: null, visitorId: createObjectIdLikeString() };

      if (initialStartNewConversation) {
        try {
          await AsyncStorage.removeItem(
            MESSENGER_STORAGE_KEYS.conversationId
          );
        } catch {
          // best-effort
        }
        setState({ ready: true, connection, cachedConversationId: '' });
        return;
      }

      setState({
        ready: true,
        connection,
        cachedConversationId: cachedConversationId ?? null,
      });
    })();
    return () => {
      cancelled = true;
    };
  }, [initialStartNewConversation]);

  return state;
};

/**
 * Standalone hook for components that only need to read/update the cached
 * customer id (e.g. seeding from a host user model). Returns the current
 * value and a setter that persists the new value to AsyncStorage.
 */
export const useCachedCustomerId = (): [
  string | null,
  (next: string | null) => Promise<void>,
] => {
  const [value, setValue] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    readCachedCustomerId().then((id) => {
      if (!cancelled) {
        setValue(id);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const update = async (next: string | null) => {
    setValue(next);
    try {
      if (next) {
        await AsyncStorage.setItem(
          MESSENGER_STORAGE_KEYS.cachedCustomerId,
          JSON.stringify(next)
        );
      } else {
        await AsyncStorage.removeItem(
          MESSENGER_STORAGE_KEYS.cachedCustomerId
        );
      }
    } catch {
      // best-effort
    }
  };

  return [value, update];
};
