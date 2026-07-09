// Configuration contract for the Erxes messenger.
//
// COPY this file to your app (e.g. `src/messengerConfig.ts`) and fill it in
// from your environment / app config. DO NOT commit real ids, tokens, or
// URLs — read them from env (react-native-config, Expo extra, etc.).
//
// `apiUrl` here is documented three ways because different apps store it
// differently. The messenger core normalizes any of them internally — see
// `normalizeApiUrl` in the core.

import type {
  ErxesCustomerIdentity,
  ErxesMessengerTheme,
  ErxesMessengerConfig as PublicErxesMessengerConfig,
} from '../core';

export type ErxesMessengerConfig = PublicErxesMessengerConfig & {
  /** Optional known-customer identity forwarded to the connect mutation. */
  customer?: ErxesCustomerIdentity;
  /** Optional theme overrides (win over backend `uiOptions`). */
  theme?: ErxesMessengerTheme;
};

export type SdkIdentityProps = {
  email?: string | null;
  phone?: string;
  data?: Record<string, unknown>;
};

/**
 * Map YOUR authenticated user model onto the SDK props. Adapt the field names
 * to your user shape. Returning `email` marks the connection as a known user
 * (isUser: true) on the backend; omit it to stay an anonymous visitor.
 *
 * IMPORTANT: an email alone does NOT establish a trusted identity. Prefer
 * seeding the cached `erxesCustomerId` (see `seedCachedCustomerId` below)
 * when you have one, and let the backend's cached-customer / visitor
 * lifecycle resolve the rest. Never mix your app's authenticated Apollo
 * bearer token into the messenger's cookie-scoped client.
 */
export const mapCustomerToSdkProps = (
  customer?: ErxesCustomerIdentity
): SdkIdentityProps => {
  const safe = customer ?? {};
  return {
    email: safe.email ?? null,
    phone: safe.phone,
    data: {
      firstName: safe.firstName,
      lastName: safe.lastName,
      primaryEmail: safe.email,
    },
  };
};

import AsyncStorage from '@react-native-async-storage/async-storage';
import { MESSENGER_STORAGE_KEYS } from '../core';

/**
 * Seed a known customer id so the messenger reconnects as that customer
 * instead of a fresh guest. Call this BEFORE mounting `<ErxesMessenger>`
 * (e.g. in an effect keyed on the logged-in user). Uses the same
 * AsyncStorage key the core reads.
 */
export const seedCachedCustomerId = async (
  erxesCustomerId?: string
): Promise<void> => {
  if (!erxesCustomerId) {
    return;
  }
  await AsyncStorage.setItem(
    MESSENGER_STORAGE_KEYS.cachedCustomerId,
    JSON.stringify(erxesCustomerId)
  );
};

export type { ErxesCustomerIdentity, ErxesMessengerTheme };
