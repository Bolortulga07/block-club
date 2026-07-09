// Host integration entry. Import from here to wire the messenger into a host
// app in one go.

export {
  default as MessengerProvider,
  useMessenger,
  useMessengerActions,
} from './MessengerProvider';
export { default as ConversationScreen } from './ConversationScreen';
export type { ErxesMessengerConfig } from './messengerConfig';
export { default as ConversationList } from './ConversationList';

export {
  mapCustomerToSdkProps,
  seedCachedCustomerId,
} from './messengerConfig';

export {
  decideNotificationTarget,
  getNotificationConversationId,
  isChatNotification,
  pickMostRecentConversationId,
} from './notificationConversationId';
export type { NotificationTarget } from './notificationConversationId';
