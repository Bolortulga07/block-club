// Public, stable types for the Erxes Messenger integration. These are the only
// types host code should depend on. Internal types live in `./internal`.

import type { ImageSourcePropType } from 'react-native';

/**
 * Minimal configuration the messenger needs to connect to a backend.
 */
export type ErxesMessengerConfig = {
  /**
   * Erxes gateway endpoint. Accepts any of:
   *   - "example.erxes.io"                    (bare host, /gateway/graphql is used)
   *   - "https://example.erxes.io/gateway"    (full gateway URL)
   *   - "https://example.erxes.io/gateway/graphql" (full GraphQL URL)
   * The WebSocket endpoint is derived from this value.
   */
  apiUrl: string;

  /**
   * Messenger integration id to connect to. Required.
   */
  brandId: string;
};

/**
 * Optional customer identity. When `erxesCustomerId` is supplied the host
 * should also seed it into storage (see `seedCachedCustomerId` in the host
 * integration) so the messenger reconnects as that customer instead of
 * minting a fresh guest visitor.
 */
export type ErxesCustomerIdentity = {
  erxesCustomerId?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
};

/**
 * Theme overrides that win over the backend `uiOptions`. Leave undefined to
 * use the integration's configured colors.
 */
export type ErxesMessengerTheme = {
  primaryColor?: string;
  primaryForegroundColor?: string;
  backgroundColor?: string;
};

/**
 * Host callbacks. All optional. The messenger pushes state up; the host never
 * owns GraphQL.
 */
export type ErxesMessengerCallbacks = {
  onConversationsChange?: (conversations: ErxesConversation[]) => void;
  onUnreadCountChange?: (count: number) => void;
  onBackgroundColorChange?: (color: string) => void;
  onNewMessage?: (message: ErxesMessage) => void;
};

/**
 * Imperative handle returned via `ref`. Lets the host drive the messenger
 * without remounting it.
 */
export type ErxesMessengerHandle = {
  /** Open an existing conversation by id. Marks it as read. */
  openConversation: (conversationId: string) => void;
  /** Drop the persisted conversation id so the next message starts a new one. */
  startNewConversation: () => void;
};

/**
 * Public props for `<ErxesMessenger>`.
 */
export type ErxesMessengerProps = {
  config: ErxesMessengerConfig;
  customer?: ErxesCustomerIdentity;
  theme?: ErxesMessengerTheme;
  callbacks?: ErxesMessengerCallbacks;

  /** Open a specific conversation on mount/update. */
  conversationId?: string;
  /** Force a fresh conversation. A changing nonce remounts the chat. */
  startNewConversation?: boolean;

  /** Render as a floating launcher (true) or inline (false, default). */
  showWidget?: boolean;
  /** Hide the built-in chat header so the host can render its own. */
  hideConversationHeader?: boolean;
  /** Disable the built-in KeyboardAvoidingView when the host provides one. */
  disableKeyboardAvoidingView?: boolean;

  /** Called when the user taps the built-in back button. */
  onBack?: () => void;

  /**
   * Optional brand logo / operator avatar fallbacks. When omitted the UI
   * falls back to icons/initials (no asset bundled by the template).
   */
  logoSource?: ImageSourcePropType;
  avatarSource?: ImageSourcePropType;
};

// ---------------------------------------------------------------------------
// GraphQL response shapes (public-facing subset)
// ---------------------------------------------------------------------------

export type ErxesUserDetails = {
  fullName?: string;
  shortName?: string;
  firstName?: string;
  lastName?: string;
  avatar?: string;
  description?: string;
  position?: string;
  location?: string;
};

export type ErxesUser = {
  _id: string;
  details?: ErxesUserDetails;
};

export type ErxesAttachment = {
  url: string;
  name?: string;
  size?: number;
  type?: string;
};

export type ErxesEngageData = {
  content?: string;
  kind?: string;
  sentAs?: string;
  messageId?: string;
  brandId?: string;
};

export type ErxesMessage = {
  _id: string;
  conversationId: string;
  customerId?: string | null;
  userId?: string | null;
  user?: ErxesUser | null;
  content?: string;
  createdAt: string;
  isCustomerRead?: boolean;
  internal?: boolean;
  fromBot?: boolean;
  contentType?: string;
  engageData?: ErxesEngageData;
  botData?: unknown;
  messengerAppData?: unknown;
  attachments?: ErxesAttachment[];
};

export type ErxesConversation = {
  _id: string;
  content?: string;
  createdAt?: string;
  participatedUsers?: ErxesUser[];
  messages?: ErxesMessage[];
};

export type ErxesPersistentMenuItem = {
  type?: 'button' | 'link' | string;
  text: string;
  link?: string;
};

export type ErxesMessengerData = {
  showLauncher?: boolean;
  messages?: { welcome?: string; away?: string; thank?: string };
  persistentMenus?: ErxesPersistentMenuItem[];
  [key: string]: unknown;
};

export type ErxesUiOptions = {
  primary?: { DEFAULT?: string; foreground?: string };
  color?: string;
  textColor?: string;
  backgroundColor?: string;
  logo?: string;
  [key: string]: unknown;
};

export type ErxesBrand = {
  _id?: string;
  name?: string;
  [key: string]: unknown;
};

export type ErxesConnectResult = {
  customerId?: string | null;
  visitorId?: string | null;
  integrationId?: string;
  languageCode?: string;
  uiOptions?: ErxesUiOptions;
  messengerData?: ErxesMessengerData;
  brand?: ErxesBrand;
};
