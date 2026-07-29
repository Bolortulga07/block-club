/**
 * Notification service — handles Expo push notification permission,
 * token registration, and local notification scheduling.
 *
 * Uses expo-notifications for permission and token management.
 * Push token is registered with erxes CP if the mutation is available.
 */

import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { ERXES_CONFIG, CLIENT_PORTAL_TOKEN } from '../config/erxes';
import { normalizeApiUrl } from '../messenger/core/utils/endpoints';

// ---------------------------------------------------------------------------
// Notification handler — called when a notification is received
// ---------------------------------------------------------------------------

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

// ---------------------------------------------------------------------------
// Permission
// ---------------------------------------------------------------------------

export const requestNotificationPermission =
  async (): Promise<boolean> => {
    const { status: existingStatus } =
      await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      return false;
    }

    // Android needs a notification channel
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('messages', {
        name: 'Messages',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#006B45',
      });
    }

    return true;
  };

// ---------------------------------------------------------------------------
// Push token
// ---------------------------------------------------------------------------

export const getExpoPushToken = async (): Promise<string | null> => {
  try {
    const tokenData = await Notifications.getExpoPushTokenAsync();
    return tokenData.data ?? null;
  } catch {
    return null;
  }
};

/**
 * Register push token with erxes backend via clientPortalUserAddFcmToken.
 * This is best-effort — if the mutation doesn't exist or fails, we log and continue.
 */
export const registerPushToken = async (
  pushToken: string,
  deviceId: string
): Promise<boolean> => {
  try {
    const { httpUrl } = normalizeApiUrl(ERXES_CONFIG.apiUrl);

    const mutation = `
      mutation AddFcmToken($deviceId: String!, $token: String!, $platform: FcmPlatform!) {
        clientPortalUserAddFcmToken(deviceId: $deviceId, token: $token, platform: $platform) {
          _id
          __typename
        }
      }
    `;

    const platform = Platform.OS === 'ios' ? 'ios' : 'android';

    const response = await fetch(httpUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-app-token': CLIENT_PORTAL_TOKEN,
      },
      body: JSON.stringify({
        query: mutation,
        variables: { deviceId, token: pushToken, platform },
      }),
    });

    if (!response.ok) return false;

    const json = (await response.json()) as {
      errors?: Array<{ message: string }>;
    };
    return !json.errors || json.errors.length === 0;
  } catch {
    return false;
  }
};

// ---------------------------------------------------------------------------
// Listeners
// ---------------------------------------------------------------------------

export type NotificationListenerCleanup = () => void;

/**
 * Listen for notifications received while app is in foreground.
 * Returns a cleanup function.
 */
export const addForegroundNotificationListener = (
  handler: (notification: Notifications.Notification) => void
): NotificationListenerCleanup => {
  const subscription = Notifications.addNotificationReceivedListener(handler);
  return () => subscription.remove();
};

/**
 * Listen for notification taps (user interacted with notification).
 * Returns a cleanup function.
 */
export const addNotificationResponseListener = (
  handler: (response: Notifications.NotificationResponse) => void
): NotificationListenerCleanup => {
  const subscription =
    Notifications.addNotificationResponseReceivedListener(handler);
  return () => subscription.remove();
};

/**
 * Set the app badge count (iOS only, no-op on Android).
 */
export const setBadgeCount = async (count: number): Promise<void> => {
  try {
    await Notifications.setBadgeCountAsync(count);
  } catch {
    // best-effort
  }
};

/**
 * Generate a stable device ID for push token registration.
 * Uses a simple hash of the bundle identifier.
 */
export const getDeviceId = (): string => {
  const bundleId =
    Platform.OS === 'ios'
      ? 'com.blockclub.app'
      : 'com.blockclub.app';
  // Simple deterministic ID — in production use expo-device
  return `blockclub_${Platform.OS}`;
};
