/**
 * ConversationDrawer — slide-in drawer showing REAL conversations from erxes.
 *
 * Reads conversation data from MessengerProvider via useMessenger().
 * No hardcoded conversations — all rows come from the backend.
 *
 * Real skill APIs used:
 * - useMessenger() → conversations, activeConversationId, unreadCount
 */

import React, { useEffect, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Modal,
  ActivityIndicator,
  SafeAreaView,
  Easing,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import dayjs from "dayjs";

import { useMessenger } from "../messenger/host";
import type { ErxesConversation } from "../messenger/core";
import colors from "../theme/colors";
import { useSharedValue, withTiming } from "react-native-reanimated";

type ConversationDrawerProps = {
  visible: boolean;
  onClose: () => void;
  onLogout: () => void;
  onStartNew: () => void;
  onOpenConversation: (id: string) => void;
  onOpenProfile: () => void;
};

const SCREEN_WIDTH = Dimensions.get("window").width;
const DRAWER_WIDTH = SCREEN_WIDTH * 0.85;

// Derive display name for a conversation: agent > brand > "Support"
const getConversationName = (conv: ErxesConversation): string => {
  const agent = conv?.participatedUsers?.[0];
  return agent?.details?.fullName || "Support";
};

const getInitials = (name: string): string => {
  const display = (name || "").trim();
  if (!display) return "S";
  const parts = display.split(/\s+/).slice(0, 2);
  const initials = parts.map((w) => w.charAt(0).toUpperCase()).join("");
  return initials || "S";
};

// Strip HTML for a clean preview (erxes message content can be HTML)
const stripHtml = (html: string): string => html.replace(/<[^>]*>/g, "").trim();

const ConversationDrawer: React.FC<ConversationDrawerProps> = ({
  visible,
  onClose,
  onLogout,
  onStartNew,
  onOpenConversation,
  onOpenProfile,
}) => {
  const { conversations, activeConversationId } = useMessenger();

  const translateX = useSharedValue(-DRAWER_WIDTH);
  const backdropOpacity = useSharedValue(0);
  const handleOpenProfile = () => {
    handleDrawerClose();
    navigation.navigate("ProfileScreen");
  };
  useEffect(() => {
    if (visible) {
      translateX.value = withTiming(0, {
        duration: 300,
        easing: Easing.out(Easing.quad),
      });
      backdropOpacity.value = withTiming(1, { duration: 300 });
    } else {
      translateX.value = withTiming(-DRAWER_WIDTH, {
        duration: 250,
        easing: Easing.in(Easing.quad),
      });
      backdropOpacity.value = withTiming(0, { duration: 250 });
    }
  }, [visible]);

  const screenWidth = Dimensions.get("window").width;

  // Map raw conversations into view rows.
  const rows = useMemo(() => {
    return conversations.map((conv) => {
      const name = getConversationName(conv);
      const messages = conv?.messages || [];
      const lastMessage = messages[messages.length - 1];
      const preview = lastMessage?.content
        ? stripHtml(lastMessage.content)
        : conv?.content
          ? stripHtml(conv.content)
          : "";
      const unreadCount = messages.filter(
        (m) => !m?.isCustomerRead && m?.userId != null,
      ).length;
      const isActive = conv?._id === activeConversationId;
      const date = conv?.createdAt || lastMessage?.createdAt;

      return {
        id: conv._id,
        name,
        initials: getInitials(name),
        preview,
        unreadCount: isActive ? 0 : unreadCount,
        isActive,
        date: date ? dayjs(date).format("MMM D") : "",
      };
    });
  }, [conversations, activeConversationId]);

  if (!visible && translateX.value === -DRAWER_WIDTH) {
    return null;
  }

  return (
    <Modal
      visible={visible}
      animationType="none"
      transparent
      onRequestClose={onClose}
    >
      {/* Dimming backdrop on the right side (main screen stays dimmed/visible) */}
      <View style={styles.overlay}>
        {/* Drawer panel — 85% width */}
        <SafeAreaView style={[styles.drawer, { width: screenWidth * 0.85 }]}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Conversations</Text>
            <TouchableOpacity style={styles.closeButton} onPress={onClose}>
              <Ionicons name="close" size={24} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>
          <View style={styles.divider} />

          <ScrollView
            style={styles.content}
            showsVerticalScrollIndicator={false}
          >
            {/* New conversation card */}
            <TouchableOpacity
              style={styles.newChatCard}
              activeOpacity={0.8}
              onPress={onStartNew}
            >
              <View style={styles.newChatIcon}>
                <Ionicons name="add" size={22} color={colors.textPrimary} />
              </View>
              <Text style={styles.newChatText}>Start a new conversation</Text>
            </TouchableOpacity>

            {/* Loading state — conversations array is empty until SDK fetches */}
            {conversations.length === 0 ? (
              <View style={styles.emptyState}>
                <ActivityIndicator color={colors.textSecondary} size="small" />
                <Text style={styles.emptyTitle}>Loading conversations…</Text>
                <Text style={styles.emptySubtitle}>
                  New conversations will appear here.
                </Text>
              </View>
            ) : (
              rows.map((conv) => (
                <TouchableOpacity
                  key={conv.id}
                  style={[
                    styles.conversationRow,
                    conv.isActive && styles.conversationRowActive,
                  ]}
                  activeOpacity={0.75}
                  onPress={() => onOpenConversation(conv.id)}
                >
                  <View style={styles.conversationAvatar}>
                    <Text style={styles.conversationAvatarText}>
                      {conv.initials}
                    </Text>
                  </View>
                  <View style={styles.conversationBody}>
                    <Text style={styles.conversationTitle} numberOfLines={1}>
                      {conv.name}
                    </Text>
                    {conv.preview ? (
                      <Text
                        style={[
                          styles.conversationSubtitle,
                          conv.unreadCount > 0 &&
                            styles.conversationSubtitleUnread,
                        ]}
                        numberOfLines={1}
                      >
                        {conv.preview}
                      </Text>
                    ) : null}
                  </View>
                  <View style={styles.conversationMeta}>
                    {conv.unreadCount > 0 ? (
                      <View style={styles.unreadBadge}>
                        <Text style={styles.unreadBadgeText}>
                          {conv.unreadCount > 99 ? "99+" : conv.unreadCount}
                        </Text>
                      </View>
                    ) : null}
                    {conv.date ? (
                      <Text style={styles.conversationDate}>{conv.date}</Text>
                    ) : null}
                  </View>
                </TouchableOpacity>
              ))
            )}
          </ScrollView>

          {/* Bottom account card */}
          <View style={styles.accountCard}>
            <TouchableOpacity
              style={styles.accountInfo}
              activeOpacity={0.7}
              onPress={onOpenProfile}
            >
              <View style={styles.accountAvatar}>
                <Text style={styles.accountAvatarText}>AC</Text>
              </View>
              <Text style={styles.accountName}>aa cc</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.logoutButton} onPress={onLogout}>
              <Ionicons
                name="log-out-outline"
                size={22}
                color={colors.dangerText}
              />
            </TouchableOpacity>
          </View>
        </SafeAreaView>
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={onClose}
        />
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    flexDirection: "row",
  },
  backdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
  },
  drawer: {
    flex: 1,
    backgroundColor: colors.background,
    borderLeftWidth: 1,
    borderLeftColor: colors.border,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
  },
  headerTitle: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: "700",
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
  },
  content: {
    flex: 1,
    paddingHorizontal: 12,
    paddingTop: 12,
  },
  newChatCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
  },
  newChatIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  newChatText: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: "600",
  },
  emptyState: {
    alignItems: "center",
    paddingTop: 40,
    paddingHorizontal: 24,
  },
  emptyTitle: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: "600",
    marginTop: 12,
  },
  emptySubtitle: {
    color: colors.textSecondary,
    fontSize: 13,
    marginTop: 6,
    textAlign: "center",
  },
  conversationRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 12,
    marginBottom: 4,
  },
  conversationRowActive: {
    backgroundColor: colors.surface,
  },
  conversationAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  conversationAvatarText: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: "700",
  },
  conversationBody: {
    flex: 1,
  },
  conversationTitle: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: "600",
  },
  conversationSubtitle: {
    color: colors.textSecondary,
    fontSize: 13,
    marginTop: 2,
  },
  conversationSubtitleUnread: {
    color: colors.textPrimary,
    fontWeight: "600",
  },
  conversationMeta: {
    alignItems: "flex-end",
    marginLeft: 8,
  },
  unreadBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 6,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  unreadBadgeText: {
    color: colors.textPrimary,
    fontSize: 10,
    fontWeight: "700",
  },
  conversationDate: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  accountCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 14,
    marginHorizontal: 12,
    marginBottom: 12,
  },
  accountInfo: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  accountAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  accountAvatarText: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: "700",
  },
  accountName: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: "600",
  },
  logoutButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
});

export default ConversationDrawer;
