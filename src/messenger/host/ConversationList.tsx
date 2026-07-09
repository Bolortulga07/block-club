import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { stripHtml } from 'string-strip-html';

import { useMessenger } from './MessengerProvider';
import type { ErxesConversation } from '../core';

type Props = {
  onOpenConversation: (conversationId: string) => void;
  onStartNew: () => void;
};

// Host conversation list rendered PURELY from MessengerProvider state — it
// owns no GraphQL. Drop it into a drawer, a sidebar, a home tab, or a modal;
// it is UI only. Unread logic mirrors the core: count operator messages the
// customer has not read yet, suppressing the count for the active
// conversation.
//
// onOpenConversation / onStartNew let the host decide navigation (navigate to
// a screen, close a drawer, etc.). The provider's openConversation /
// startNewConversation imperatively drive the SDK; this component only
// signals intent.

const getInitials = (name: string): string =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join('');

const ConversationList: React.FC<Props> = ({
  onOpenConversation,
  onStartNew,
}) => {
  const { conversations, activeConversationId } = useMessenger();

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Conversations</Text>

      <TouchableOpacity
        style={styles.newChatButton}
        activeOpacity={0.85}
        onPress={onStartNew}
      >
        <Text style={styles.newChatText}>Start a new conversation</Text>
      </TouchableOpacity>

      {conversations.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>No conversations yet</Text>
          <Text style={styles.emptySubtitle}>
            Start a new chat and we'll be happy to help.
          </Text>
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false}>
          {conversations.map((item: ErxesConversation) => {
            const fullName = item?.participatedUsers?.[0]?.details?.fullName;
            const name = fullName || 'Support';
            const isActive = item?._id === activeConversationId;

            const messages = item?.messages || [];
            const lastMessage = messages[messages.length - 1];
            const rawUnreadCount = messages.filter(
              (m) => !m?.isCustomerRead && m?.userId != null
            ).length;
            const unreadCount = isActive ? 0 : rawUnreadCount;
            const isUnread = Boolean(
              !isActive &&
                unreadCount > 0 &&
                !lastMessage?.isCustomerRead &&
                !lastMessage?.customerId
            );
            const preview =
              isUnread && unreadCount > 1
                ? `${unreadCount} new messages`
                : stripHtml(lastMessage?.content || item?.content || '').result;

            return (
              <TouchableOpacity
                key={item?._id}
                style={[styles.row, isActive && styles.rowActive]}
                activeOpacity={0.75}
                onPress={() => onOpenConversation(item?._id)}
              >
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{getInitials(name)}</Text>
                  {isUnread ? <View style={styles.unreadDot} /> : null}
                </View>
                <View style={styles.body}>
                  <Text
                    style={[styles.name, isUnread && styles.nameUnread]}
                    numberOfLines={1}
                  >
                    {name}
                  </Text>
                  {preview ? (
                    <Text
                      style={[
                        styles.preview,
                        isUnread && styles.previewUnread,
                      ]}
                      numberOfLines={1}
                    >
                      {preview}
                    </Text>
                  ) : null}
                </View>
                {isUnread ? (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </Text>
                  </View>
                ) : null}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
};

export default ConversationList;

const BRAND = '#345DEB';

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  title: { fontSize: 16, fontWeight: '700', marginBottom: 12 },
  newChatButton: {
    backgroundColor: BRAND,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginBottom: 12,
  },
  newChatText: { color: '#fff', fontWeight: '600' },
  emptyState: { alignItems: 'center', paddingTop: 48, paddingHorizontal: 24 },
  emptyTitle: { fontSize: 15, fontWeight: '600' },
  emptySubtitle: { marginTop: 6, color: '#8E8E99', textAlign: 'center' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: 12,
    marginBottom: 6,
  },
  rowActive: { backgroundColor: 'rgba(0,0,0,0.05)' },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#E6E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontWeight: '700', color: '#1F2024' },
  unreadDot: {
    position: 'absolute',
    top: -1,
    right: -1,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: BRAND,
    borderWidth: 2,
    borderColor: '#fff',
  },
  body: { flex: 1, marginLeft: 12 },
  name: { fontSize: 14, fontWeight: '600', color: '#1F2024' },
  nameUnread: { fontWeight: '800' },
  preview: { marginTop: 3, fontSize: 13, color: '#8E8E99' },
  previewUnread: { color: '#1F2024', fontWeight: '600' },
  badge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 6,
    marginLeft: 8,
    backgroundColor: BRAND,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
});
