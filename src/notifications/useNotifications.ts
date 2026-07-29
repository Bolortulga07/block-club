/**
 * useNotifications — hook managing notification permission, push token
 * registration, and foreground notification listening.
 *
 * Should be called once after login in a top-level component.
 * Manages badge count based on unread conversation count from messenger.
 */

import { useEffect, useRef, useCallback, useState } from 'react';

import {
  requestNotificationPermission,
  getExpoPushToken,
  registerPushToken,
  addForegroundNotificationListener,
  addNotificationResponseListener,
  setBadgeCount,
  getDeviceId,
  type NotificationListenerCleanup,
} from './notificationService';

type UseNotificationsResult = {
  permissionGranted: boolean;
  pushTokenRegistered: boolean;
};

export const useNotifications = (
  isAuthenticated: boolean,
  unreadCount: number
): UseNotificationsResult => {
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [pushTokenRegistered, setPushTokenRegistered] = useState(false);
  const cleanupFns = useRef<NotificationListenerCleanup[]>([]);

  // Request permission and register token on auth
  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    let cancelled = false;

    (async () => {
      const granted = await requestNotificationPermission();
      if (cancelled) return;

      setPermissionGranted(granted);

      if (granted) {
        const token = await getExpoPushToken();
        if (cancelled || !token) return;

        const deviceId = getDeviceId();
        const registered = await registerPushToken(token, deviceId);
        if (!cancelled) {
          setPushTokenRegistered(registered);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  // Set up foreground + tap listeners
  useEffect(() => {
    if (!isAuthenticated) return;

    const cleanupForeground = addForegroundNotificationListener(
      (_notification) => {
        // In-app: notification received while app is open.
        // Badge update and conversation list refresh are handled
        // by the messenger's realtime subscription.
      }
    );

    const cleanupTap = addNotificationResponseListener((response) => {
      // User tapped a notification — could deep-link to a conversation.
      // The payload shape depends on backend config.
      const data = response.notification.request.content.data as Record<
        string,
        unknown
      >;
      // TODO: Navigate to conversation if data contains conversationId
      // This requires access to navigation — wire via a callback or event emitter.
    });

    cleanupFns.current.push(cleanupForeground, cleanupTap);

    return () => {
      cleanupFns.current.forEach((fn) => fn());
      cleanupFns.current = [];
    };
  }, [isAuthenticated]);

  // Update badge count when unread count changes
  useEffect(() => {
    setBadgeCount(unreadCount).catch(() => {});
  }, [unreadCount]);

  return { permissionGranted, pushTokenRegistered };
};
