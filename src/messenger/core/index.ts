// Public entry point for the Erxes Messenger integration. Importing from this
// file gives host code access to the component, all public types, default
// theme tokens, and the copy constants.

export { default as ErxesMessenger } from './ErxesMessenger';
export { default } from './ErxesMessenger';

export { messengerTheme } from './messengerTheme';
export type { MessengerTheme } from './messengerTheme';

export { WelcomeMessage, InitialMessage } from './constants';

export {
  MESSENGER_STORAGE_KEYS,
  clearMessengerStorage,
} from './storage/keys';
export type {
  MessengerStorageKey,
  MessengerStore,
} from './storage/keys';

export type {
  ErxesAttachment,
  ErxesBrand,
  ErxesConnectResult,
  ErxesConversation,
  ErxesCustomerIdentity,
  ErxesEngageData,
  ErxesMessage,
  ErxesMessengerCallbacks,
  ErxesMessengerConfig,
  ErxesMessengerData,
  ErxesMessengerHandle,
  ErxesMessengerProps,
  ErxesMessengerTheme,
  ErxesPersistentMenuItem,
  ErxesUiOptions,
  ErxesUser,
  ErxesUserDetails,
} from './types/public';
