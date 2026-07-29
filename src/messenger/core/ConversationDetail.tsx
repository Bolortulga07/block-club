import React, { useCallback, useContext, useEffect, useMemo } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

import MessengerContext from "./context";
import { messengerTheme } from "./messengerTheme";
import { buildChatRows } from "./utils/messages";
import { isBotMessage } from "./utils/bot";
import { getAttachmentUrl } from "./utils/endpoints";
import { InitialMessage } from "./constants";
import { MESSENGER_STORAGE_KEYS } from "./storage/keys";
import { useConversationDetail } from "./hooks/useConversationDetail";
import { useTypingStatus } from "./hooks/useTypingStatus";
import { useReadMarker } from "./hooks/useReadMarker";
import { BrainIcon, BackIcon } from "./components/Icons";
import DateSeparator from "./components/DateSeparator";
import InputTools from "./components/InputTools";
import Message from "./components/Message";
import TypingIndicator from "./components/TypingIndicator";
import WelcomeMessage from "./components/WelcomeMessage";
import type { ErxesAttachment, ErxesUser } from "./types/public";

const isDarkHexColor = (color?: string): boolean => {
  if (!color) {
    return false;
  }
  const normalized = color.trim().toLowerCase();
  if (normalized === "black") {
    return true;
  }
  if (!/^#[0-9a-f]{6}$/.test(normalized)) {
    return false;
  }
  const r = parseInt(normalized.slice(1, 3), 16);
  const g = parseInt(normalized.slice(3, 5), 16);
  const b = parseInt(normalized.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.45;
};

const initialsOf = (name?: string): string => {
  const display = (name || "").trim();
  if (!display) {
    return "S";
  }
  const parts = display.split(/\s+/);
  const first = parts[0]?.charAt(0) || "";
  const last = parts[1]?.charAt(0) || "";
  const out = `${first}${last}`.toUpperCase();
  return out || "S";
};

const findAgent = (
  participated: ErxesUser[] | undefined,
  supporters: ErxesUser[] | undefined,
): ErxesUser | null => {
  if (participated && participated.length > 0) {
    return participated[0];
  }
  if (supporters && supporters.length > 0) {
    return supporters[0];
  }
  return null;
};

const ConversationDetail = () => {
  const ctx = useContext(MessengerContext);

  // All hooks are called unconditionally so the order is stable across renders.
  // When the provider is missing the values fall back to safe defaults; we
  // return null after the hooks below.
  const bgColor = ctx?.bgColor ?? messengerTheme.colors.primary;
  const textColor = ctx?.textColor ?? messengerTheme.colors.primaryForeground;
  const backgroundColor =
    ctx?.backgroundColor ?? messengerTheme.colors.background;
  const integrationId = ctx?.integrationId ?? "";
  const customerId = ctx?.customerId ?? null;
  const visitorId = ctx?.visitorId ?? null;
  const greetings = ctx?.greetings;
  const conversationId = ctx?.conversationId ?? null;
  const hideConversationHeader = ctx?.hideConversationHeader ?? false;
  const disableKeyboardAvoidingView = ctx?.disableKeyboardAvoidingView ?? false;
  const avatarSource = ctx?.avatarSource;
  const subDomain = ctx?.subDomain ?? "";
  const brand = ctx?.brand;

  const markRead = useReadMarker(useCallback(() => {}, []));
  const isBotTyping = useTypingStatus(conversationId);

  const { messages, sending, detail, isInitialLoading, send } =
    useConversationDetail({
      conversationId,
      integrationId,
      customerId,
      visitorId,
      onRead: markRead,
    });

  // Keep the open conversation marked as read.
  useEffect(() => {
    if (!conversationId) {
      return;
    }
    markRead(conversationId);
  }, [conversationId, markRead]);

  const isLastMessageFromBot = isBotMessage(messages[0]);
  const showAiStatus = isLastMessageFromBot || isBotTyping;

  const lastAgent = useMemo<ErxesUser | null>(() => {
    const fromMessages = messages.find(
      (m) => !m?.customerId && !m?.fromBot && m?.user,
    );
    return (
      fromMessages?.user ||
      findAgent(detail?.participatedUsers, detail?.supporters) ||
      null
    );
  }, [messages, detail?.participatedUsers, detail?.supporters]);

  // Build grouped rows (welcome -> date separators -> grouped messages) in
  // chronological order, then reverse for the inverted FlatList.
  const invertedRows = useMemo(() => {
    const chronological = [...messages].reverse();
    const rows = buildChatRows(
      chronological,
      greetings?.messages?.welcome || InitialMessage.WELCOME,
    );
    return [...rows].reverse();
  }, [messages, greetings]);

  if (!ctx) {
    return null;
  }

  const onSend = (text: string, attachments?: ErxesAttachment[]) => {
    send(text, attachments);
  };

  if (isInitialLoading) {
    return (
      <View style={[styles.fullCenter, { backgroundColor }]}>
        <ActivityIndicator color={bgColor} size="large" />
      </View>
    );
  }

  const renderItem = ({ item }: { item: (typeof invertedRows)[number] }) => {
    if (item.type === "welcome") {
      return <WelcomeMessage content={item.content} />;
    }
    if (item.type === "date") {
      return <DateSeparator label={item.label} />;
    }
    return (
      <Message
        item={item.item}
        bgColor={bgColor}
        textColor={textColor}
        backgroundColor={backgroundColor}
        isFirstInGroup={item.isFirstInGroup}
        isLastInGroup={item.isLastInGroup}
      />
    );
  };

  const chatContent = (
    <>
      <TouchableWithoutFeedback onPress={() => Keyboard.dismiss()}>
        <FlatList
          contentContainerStyle={styles.contentStyle}
          showsVerticalScrollIndicator={false}
          data={invertedRows}
          keyExtractor={(item) => item.id}
          onEndReachedThreshold={0.2}
          renderItem={renderItem}
          ItemSeparatorComponent={() => null}
          keyboardShouldPersistTaps="handled"
          inverted
        />
      </TouchableWithoutFeedback>
      {isBotTyping ? (
        <View style={styles.typingWrap}>
          <TypingIndicator />
        </View>
      ) : null}
      <InputTools
        onSend={onSend}
        bgColor={bgColor}
        textColor={textColor}
        backgroundColor={backgroundColor}
        sendIcon={ctx.sendIcon}
        subDomain={subDomain}
        sending={sending}
        persistentMenus={
          (detail?.persistentMenus as never) ||
          (greetings?.persistentMenus as never)
        }
      />
    </>
  );

  return (
    <View style={[styles.root, { backgroundColor }]}>
      {hideConversationHeader ? null : (
        <Header
          brand={brand}
          bgColor={bgColor}
          textColor={textColor}
          users={detail?.participatedUsers as ErxesUser[] | undefined}
          supporters={detail?.supporters}
          isOnline={detail?.isOnline}
          subDomain={subDomain}
          avatarSource={avatarSource}
          isLastMessageFromBot={showAiStatus}
        />
      )}
      {hideConversationHeader ? (
        <CompactStatusBar
          agent={lastAgent}
          brand={brand}
          backgroundColor={backgroundColor}
          bgColor={bgColor}
          isAiActive={showAiStatus}
          isOnline={detail?.isOnline}
          subDomain={subDomain}
          avatarSource={avatarSource}
        />
      ) : null}
      {disableKeyboardAvoidingView ? (
        <View style={[styles.chatArea, { backgroundColor }]}>
          {chatContent}
        </View>
      ) : (
        <KeyboardAvoidingView
          style={[styles.chatArea, { backgroundColor }]}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          keyboardVerticalOffset={0}
        >
          {chatContent}
        </KeyboardAvoidingView>
      )}
    </View>
  );
};

export default ConversationDetail;

// Compact status header used when the host renders its own navigation header
// (hideConversationHeader). Shows the AI/agent identity and online state.
const CompactStatusBar = ({
  agent,
  brand,
  backgroundColor,
  bgColor,
  isAiActive,
  isOnline,
  subDomain,
  avatarSource,
}: {
  agent: ErxesUser | null;
  brand: import("./types/public").ErxesBrand | undefined;
  backgroundColor: string;
  bgColor: string;
  isAiActive: boolean;
  isOnline?: boolean;
  subDomain: string;
  avatarSource?: import("react-native").ImageSourcePropType;
}) => {
  const dark = isDarkHexColor(backgroundColor);
  const surfaceColor = dark ? "#111113" : "#FFFFFF";
  const borderColor = dark ? "#24242A" : messengerTheme.colors.border;
  const titleColor = dark ? "#F4F4F5" : messengerTheme.colors.text;
  const subtitleColor = dark ? "#A6A6B0" : messengerTheme.colors.mutedText;
  const title = isAiActive
    ? "AI agent"
    : agent?.details?.fullName || brand?.name || "Support";
  const subtitle = isAiActive
    ? "Automated · replies instantly"
    : isOnline
      ? "Online · usually replies in a few minutes"
      : "Usually replies in a few minutes";

  const avatarUri = agent?.details?.avatar
    ? getAttachmentUrl(agent.details.avatar, subDomain)
    : undefined;
  const uploadedAvatar = avatarUri ? { uri: avatarUri } : avatarSource;

  return (
    <View
      style={[styles.statusBar, { backgroundColor: surfaceColor, borderColor }]}
    >
      {isAiActive ? (
        <View style={[styles.statusAiAvatar, { backgroundColor: bgColor }]}>
          <BrainIcon
            color={messengerTheme.colors.primaryForeground}
            size={22}
          />
        </View>
      ) : agent ? (
        <View style={styles.statusAvatarWrap}>
          {uploadedAvatar ? (
            <Image source={uploadedAvatar} style={styles.statusAvatar} />
          ) : (
            <View
              style={[
                styles.statusAvatar,
                styles.statusAvatarFallback,
                { backgroundColor: bgColor },
              ]}
            >
              <Text style={styles.statusAiAvatarText}>
                {initialsOf(agent?.details?.fullName)}
              </Text>
            </View>
          )}
          {isOnline ? <View style={styles.statusOnlineDot} /> : null}
        </View>
      ) : (
        <View style={[styles.statusAiAvatar, { backgroundColor: bgColor }]}>
          <Text style={styles.statusAiAvatarText}>S</Text>
        </View>
      )}

      <View style={styles.statusTextWrap}>
        <View style={styles.statusTitleRow}>
          <Text
            numberOfLines={1}
            style={[styles.statusTitle, { color: titleColor }]}
          >
            {title}
          </Text>
          {isAiActive ? (
            <View style={[styles.statusAiBadge, { borderColor: bgColor }]}>
              <Text style={[styles.statusAiBadgeText, { color: bgColor }]}>
                AI
              </Text>
            </View>
          ) : null}
        </View>
        <Text
          numberOfLines={1}
          style={[styles.statusSubtitle, { color: subtitleColor }]}
        >
          {subtitle}
        </Text>
      </View>
    </View>
  );
};

// Built-in conversation header (used when hideConversationHeader is false).
// Hosts that render their own header should pass hideConversationHeader.
const Header = ({
  brand,
  bgColor,
  textColor,
  users,
  supporters,
  isOnline,
  subDomain,
  avatarSource,
  isLastMessageFromBot,
}: {
  brand?: import("./types/public").ErxesBrand;
  bgColor: string;
  textColor: string;
  users?: ErxesUser[];
  supporters?: ErxesUser[];
  isOnline?: boolean;
  subDomain: string;
  avatarSource?: import("react-native").ImageSourcePropType;
  isLastMessageFromBot: boolean;
}) => {
  const ctx = useContext(MessengerContext);
  if (!ctx) {
    return null;
  }
  const {
    onBack,
    setConversationId,
    setShow,
    showWidget,
    startNewConversation,
  } = ctx;

  const agent = findAgent(users, supporters);
  const title = isLastMessageFromBot
    ? "AI agent"
    : agent?.details?.fullName || brand?.name || "Support";
  const subtitle = isLastMessageFromBot
    ? "Automated · replies instantly"
    : agent
      ? "usually replies in a few minutes"
      : null;

  const avatarUri = agent?.details?.avatar
    ? getAttachmentUrl(agent.details.avatar, subDomain)
    : undefined;
  const uploadedAvatar = avatarUri ? { uri: avatarUri } : avatarSource;

  const androidTop =
    Platform.OS === "android" ? StatusBar.currentHeight || 0 : 0;

  const handleBack = async () => {
    try {
      await AsyncStorage.removeItem(MESSENGER_STORAGE_KEYS.conversationId);
    } catch {
      // ignore
    }
    if (startNewConversation) {
      setConversationId("");
      if (showWidget) {
        setShow?.(true);
      } else {
        onBack?.();
      }
      return;
    }
    setConversationId(null);
  };

  return (
    <SafeAreaView style={{ backgroundColor: bgColor }}>
      <View style={[styles.header, { paddingTop: androidTop + 6 }]}>
        <TouchableOpacity
          onPress={handleBack}
          style={styles.backButton}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <BackIcon color={textColor} size={18} />
        </TouchableOpacity>

        {isLastMessageFromBot ? (
          <View style={[styles.headerBotAvatar, { backgroundColor: bgColor }]}>
            <BrainIcon color={textColor} size={20} />
          </View>
        ) : agent ? (
          <View style={styles.avatarWrap}>
            {uploadedAvatar ? (
              <Image
                source={uploadedAvatar}
                style={styles.avatar}
                resizeMode="cover"
              />
            ) : (
              <View
                style={[
                  styles.avatar,
                  styles.avatarFallback,
                  { backgroundColor: bgColor },
                ]}
              >
                <Text style={[styles.avatarFallbackText, { color: textColor }]}>
                  {initialsOf(agent?.details?.fullName)}
                </Text>
              </View>
            )}
            {isOnline ? <View style={styles.onlineDot} /> : null}
          </View>
        ) : null}

        <View style={styles.headerTextWrap}>
          <Text
            numberOfLines={1}
            style={[styles.headerTitle, { color: textColor }]}
          >
            {title}
            {isLastMessageFromBot ? (
              <Text style={[styles.headerAiBadge, { color: textColor }]}>
                {" "}
                AI
              </Text>
            ) : null}
          </Text>
          {subtitle ? (
            <Text
              numberOfLines={1}
              style={[styles.headerSubtitle, { color: textColor }]}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: messengerTheme.colors.background,
  },
  chatArea: {
    flex: 1,
    backgroundColor: messengerTheme.colors.background,
  },
  fullCenter: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: messengerTheme.colors.background,
  },
  contentStyle: {
    flexGrow: 1,
    paddingHorizontal: messengerTheme.spacing.lg,
    paddingVertical: messengerTheme.spacing.md,
  },
  typingWrap: {
    paddingHorizontal: messengerTheme.spacing.lg,
    paddingBottom: messengerTheme.spacing.xs,
  },
  statusBar: {
    marginHorizontal: messengerTheme.spacing.lg,
    marginTop: messengerTheme.spacing.sm,
    marginBottom: messengerTheme.spacing.xs,
    minHeight: 56,
    borderRadius: messengerTheme.radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: messengerTheme.spacing.sm,
    paddingVertical: messengerTheme.spacing.sm,
  },
  statusAiAvatar: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  statusAiAvatarText: {
    color: messengerTheme.colors.primaryForeground,
    fontSize: 12,
    fontWeight: "800",
  },
  statusAvatarWrap: { width: 40, height: 40 },
  statusAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  statusAvatarFallback: {
    alignItems: "center",
    justifyContent: "center",
  },
  statusOnlineDot: {
    position: "absolute",
    right: -1,
    bottom: -1,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: messengerTheme.colors.online,
    borderWidth: 2,
    borderColor: "#111113",
  },
  statusTextWrap: {
    flex: 1,
    marginLeft: messengerTheme.spacing.sm,
  },
  statusTitleRow: { flexDirection: "row", alignItems: "center" },
  statusTitle: { flexShrink: 1, fontSize: 14, fontWeight: "700" },
  statusAiBadge: {
    marginLeft: 5,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
    borderWidth: StyleSheet.hairlineWidth,
  },
  statusAiBadgeText: { fontSize: 10, lineHeight: 12, fontWeight: "800" },
  statusSubtitle: { marginTop: 2, fontSize: 12 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: messengerTheme.spacing.md,
    paddingBottom: messengerTheme.spacing.md,
    paddingTop: 6,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.16)",
  },
  avatarWrap: { marginLeft: messengerTheme.spacing.md },
  headerBotAvatar: {
    width: 36,
    height: 36,
    borderRadius: 10,
    marginLeft: messengerTheme.spacing.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255,255,255,0.35)",
    backgroundColor: "rgba(255,255,255,0.18)",
    alignItems: "center",
    justifyContent: "center",
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  avatarFallback: {
    alignItems: "center",
    justifyContent: "center",
  },
  avatarFallbackText: { fontSize: 13, fontWeight: "700" },
  onlineDot: {
    position: "absolute",
    right: 0,
    bottom: 0,
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: messengerTheme.colors.online,
    borderWidth: 2,
    borderColor: messengerTheme.colors.primary,
  },
  headerTextWrap: { flex: 1, marginLeft: messengerTheme.spacing.md },
  headerTitle: {
    color: messengerTheme.colors.primaryForeground,
    fontWeight: "600",
    fontSize: 16,
  },
  headerAiBadge: {
    color: messengerTheme.colors.primaryForeground,
    fontSize: 11,
    fontWeight: "800",
  },
  headerSubtitle: {
    color: "rgba(255,255,255,0.65)",
    fontSize: 12,
    marginTop: 1,
  },
});
