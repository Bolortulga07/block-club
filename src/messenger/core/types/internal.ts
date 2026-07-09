// Internal types not exported through the public API. These describe how the
// messenger wires itself together. Host code should never import from here.

import type { ReactNode } from 'react';
import type {
  ErxesAttachment,
  ErxesBrand,
  ErxesConnectResult,
  ErxesConversation,
  ErxesCustomerIdentity,
  ErxesMessengerData,
  ErxesMessage,
  ErxesUser,
} from './public';

/** React context shared by Widget, ConversationDetail, and message components. */
export type MessengerContextValue = {
  // Ids
  customerId?: string | null;
  visitorId?: string | null;
  // Resolved theme colors (host overrides > uiOptions > theme defaults)
  bgColor: string;
  textColor: string;
  backgroundColor: string;
  // Optional brand/operator images
  logoUrl?: string;
  logoSource?: import('react-native').ImageSourcePropType;
  avatarSource?: import('react-native').ImageSourcePropType;
  // Customer identity + brand
  brand?: ErxesBrand;
  greetings?: ErxesMessengerData;
  // Conversation routing
  integrationId: string;
  conversationId: string | null;
  setConversationId: (id: string | null) => void;
  // Unread
  totalUnreadCount: number;
  markConversationRead: (id?: string | null) => Promise<unknown>;
  // Connection
  setShow?: (show: boolean) => void;
  showWidget?: boolean;
  hideConversationHeader?: boolean;
  disableKeyboardAvoidingView?: boolean;
  startNewConversation?: boolean;
  onBack?: () => void;
  // Icons
  backIcon?: ReactNode;
  newChatIcon?: ReactNode;
  sendIcon?: ReactNode;
  // Domain
  subDomain: string;
};

export type CustomerConnection = {
  cachedCustomerId: string | null;
  visitorId: string | null;
};

export type WidgetProps = {
  // Connection
  connection: CustomerConnection;
  setConnection: (next: CustomerConnection) => void;

  // Identity + theme + data
  customer: ErxesCustomerIdentity;
  primaryColor?: string;
  primaryForegroundColor?: string;
  backgroundColor?: string;
  properties?: Record<string, unknown>;

  // Conversation routing
  subDomain: string;
  brandId: string;
  cachedConversationId: string | null;
  conversationId?: string;
  startNewConversation?: boolean;

  // UI
  showWidget: boolean;
  hideConversationHeader?: boolean;
  disableKeyboardAvoidingView?: boolean;
  onBack?: () => void;
  backIcon?: ReactNode;
  newChatIcon?: ReactNode;
  sendIcon?: ReactNode;
  logoSource?: import('react-native').ImageSourcePropType;
  avatarSource?: import('react-native').ImageSourcePropType;

  // Launcher (used when showWidget=true)
  show: boolean;
  setShow: (show: boolean) => void;

  // Host callbacks
  onConversationsChange?: (conversations: ErxesConversation[]) => void;
  onUnreadCountChange?: (count: number) => void;
  onBackgroundColorChange?: (color: string) => void;
  onNewMessage?: (message: ErxesMessage) => void;
};

/** A row in the inverted FlatList rendered by ConversationDetail. */
export type ChatRow =
  | { type: 'welcome'; id: string; content?: string }
  | { type: 'date'; id: string; label: string }
  | {
      type: 'message';
      id: string;
      item: ErxesMessage;
      isFirstInGroup: boolean;
      isLastInGroup: boolean;
    };

export type UploadedAttachment = ErxesAttachment & {
  name: string;
  type: string;
};

export type PickedFile = {
  uri: string;
  name: string;
  type: string;
  size?: number;
};

export type UploadResponseType = 'text' | 'json';

export type UploadOptions = {
  url?: string;
  kind?: string;
  userId?: string;
  responseType?: UploadResponseType;
  maxHeight?: number;
  maxWidth?: number;
  extraFormData?: Array<{ key: string; value: string }>;
};

export type ConnectMutationResult = {
  data?: { widgetsMessengerConnect?: ErxesConnectResult };
  errors?: ReadonlyArray<{ message: string }>;
};

export type ConversationsQueryResult = {
  widgetsConversations?: ErxesConversation[];
};

export type ConversationDetailQueryResult = {
  widgetsConversationDetail?: {
    _id: string;
    messages?: ErxesMessage[];
    operatorStatus?: string;
    isOnline?: boolean;
    supporters?: ErxesUser[];
    participatedUsers?: Array<ErxesUser & { links?: unknown }>;
    persistentMenus?: unknown;
  };
};

export type InsertMessageResult = {
  data?: {
    widgetsInsertMessage?: ErxesMessage;
  };
  errors?: ReadonlyArray<{ message: string }>;
};
