import React from 'react';
import { Dimensions, Linking, StyleSheet, Text, View } from 'react-native';
import dayjs from 'dayjs';
import HTML from 'react-native-render-html';

import { messengerTheme } from '../messengerTheme';
import { getBotMessageHtml, isBotMessage } from '../utils/bot';
import { stripHtml } from '../utils/stripHtml';
import type { ErxesMessage } from '../types/public';
import Attachment from './Attachment';
import Avatar from './Avatar';
import { BrainIcon } from './Icons';

const { width } = Dimensions.get('window');

const INCOMING_MAX = width * 0.8;
const OUTGOING_MAX = width * 0.78;
const AVATAR_SIZE = 32;
const DARK_BUBBLE_COLOR = '#17171A';
const DARK_BUBBLE_TEXT = '#F4F4F5';
const DARK_MUTED_TEXT = '#A6A6B0';

const isDarkColor = (color?: string): boolean => {
  if (!color) {
    return false;
  }
  const normalized = color.trim().toLowerCase();
  if (normalized === 'black') {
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

export type MessageProps = {
  item: ErxesMessage;
  bgColor: string;
  textColor?: string;
  backgroundColor?: string;
  isFirstInGroup?: boolean;
  isLastInGroup?: boolean;
};

// A single chat row. Distinguishes:
//   - outgoing (customer)  -> right-aligned bubble (item.customerId present)
//   - bot (fromBot)        -> left bubble + brain avatar, HTML from botData
//   - operator             -> left bubble + operator Avatar
// Grouping props collapse avatar/name/time within a run of same-sender
// messages.
const Message = ({
  item,
  bgColor,
  textColor = messengerTheme.colors.outgoingText,
  backgroundColor,
  isFirstInGroup = true,
  isLastInGroup = true,
}: MessageProps) => {
  const showName = isFirstInGroup;
  const showAvatar = isLastInGroup;
  const showTime = isLastInGroup;

  const isOutgoing = Boolean(item?.customerId);
  const isBot = isBotMessage(item);
  const name = item?.user?.details?.fullName || item?.user?.details?.firstName;

  const displayHtml = isBot ? getBotMessageHtml(item) : item?.content || '';
  const strippedContent = stripHtml(displayHtml, { withoutCut: true });
  const hasContent = !!strippedContent && strippedContent.trim().length > 0;
  const hasAttachments = item?.attachments && item.attachments.length > 0;
  const dark = isDarkColor(backgroundColor);
  const sharedBubbleColor = dark ? DARK_BUBBLE_COLOR : undefined;
  const incomingTextColor = dark
    ? DARK_BUBBLE_TEXT
    : messengerTheme.colors.incomingText;
  const outgoingTextColor = dark ? DARK_BUBBLE_TEXT : textColor;
  const mutedTextColor = dark
    ? DARK_MUTED_TEXT
    : messengerTheme.colors.mutedText;

  const rowSpacing = {
    marginTop: isFirstInGroup ? messengerTheme.spacing.md : 2,
  };

  if (isOutgoing) {
    return (
      <View style={[styles.outgoingRow, rowSpacing]}>
        <View style={styles.outgoingColumn}>
          {hasContent ? (
            <View
              style={[
                styles.outgoingBubble,
                { backgroundColor: sharedBubbleColor || bgColor },
              ]}
            >
              <Text style={[styles.outgoingText, { color: outgoingTextColor }]}>
                {item?.content}
              </Text>
            </View>
          ) : null}
          {hasAttachments ? (
            <View style={styles.attachmentWrap}>
              <Attachment attachments={item.attachments!} />
            </View>
          ) : null}
          {showTime ? (
            <Text style={[styles.timestamp, styles.timestampRight]}>
              {dayjs(item?.createdAt).format('hh:mm A')}
            </Text>
          ) : null}
        </View>
      </View>
    );
  }

  if (isBot) {
    return (
      <View style={[styles.incomingRow, rowSpacing]}>
        {showAvatar ? (
          <View style={[styles.botAvatar, { backgroundColor: bgColor }]}>
            <BrainIcon
              color={messengerTheme.colors.primaryForeground}
              size={18}
            />
          </View>
        ) : (
          <View style={styles.avatarSpacer} />
        )}
        <View style={styles.incomingColumn}>
          {showName ? (
            <Text
              numberOfLines={1}
              style={[styles.senderName, { color: mutedTextColor }]}
            >
              AI Agent
            </Text>
          ) : null}
          {hasContent ? (
            <View
              style={[
                styles.botBubble,
                sharedBubbleColor ? { backgroundColor: sharedBubbleColor } : {},
              ]}
            >
              <RenderHTML html={displayHtml} textColor={incomingTextColor} />
            </View>
          ) : null}
          {showTime ? (
            <Text style={[styles.timestamp, styles.timestampLeft]}>
              {dayjs(item?.createdAt).format('hh:mm A')}
            </Text>
          ) : null}
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.incomingRow, rowSpacing]}>
      {showAvatar ? (
        <Avatar
          user={item?.user ?? undefined}
          bgColor={bgColor}
          size={AVATAR_SIZE}
          name={name}
        />
      ) : (
        <View style={styles.avatarSpacer} />
      )}
      <View style={styles.incomingColumn}>
        {showName && name ? (
          <Text
            numberOfLines={1}
            style={[styles.senderName, { color: mutedTextColor }]}
          >
            {name}
          </Text>
        ) : null}
        {hasContent ? (
          <View
            style={[
              styles.incomingBubble,
              sharedBubbleColor ? { backgroundColor: sharedBubbleColor } : {},
            ]}
          >
            <RenderHTML html={item?.content || ''} textColor={incomingTextColor} />
          </View>
        ) : null}
        {hasAttachments ? (
          <View style={styles.attachmentWrap}>
            <Attachment attachments={item.attachments!} />
          </View>
        ) : null}
        {showTime ? (
          <Text style={[styles.timestamp, styles.timestampLeft]}>
            {dayjs(item?.createdAt).format('hh:mm A')}
          </Text>
        ) : null}
      </View>
    </View>
  );
};

export default Message;

const styles = StyleSheet.create({
  incomingRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginTop: messengerTheme.spacing.md,
    maxWidth: INCOMING_MAX,
    alignSelf: 'flex-start',
  },
  incomingColumn: {
    marginLeft: messengerTheme.spacing.sm,
    flexShrink: 1,
  },
  avatarSpacer: { width: AVATAR_SIZE, height: AVATAR_SIZE },
  senderName: {
    fontSize: 11,
    color: messengerTheme.colors.mutedText,
    fontWeight: '500',
    marginBottom: 3,
    marginLeft: 4,
  },
  botAvatar: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  incomingBubble: {
    backgroundColor: messengerTheme.colors.incomingBubble,
    paddingHorizontal: messengerTheme.spacing.md,
    paddingVertical: 8,
    borderRadius: messengerTheme.radius.bubble,
    borderBottomLeftRadius: messengerTheme.radius.tail,
    alignSelf: 'flex-start',
    ...messengerTheme.shadow.bubble,
  },
  botBubble: {
    backgroundColor: messengerTheme.colors.background,
    paddingHorizontal: messengerTheme.spacing.md,
    paddingVertical: 8,
    borderRadius: messengerTheme.radius.bubble,
    borderBottomLeftRadius: messengerTheme.radius.tail,
    alignSelf: 'flex-start',
    ...messengerTheme.shadow.bubble,
  },
  outgoingRow: {
    marginTop: messengerTheme.spacing.md,
    maxWidth: OUTGOING_MAX,
    alignSelf: 'flex-end',
  },
  outgoingColumn: { alignItems: 'flex-end' },
  outgoingBubble: {
    paddingHorizontal: messengerTheme.spacing.md,
    paddingVertical: 8,
    borderRadius: messengerTheme.radius.bubble,
    borderBottomRightRadius: messengerTheme.radius.tail,
    alignSelf: 'flex-end',
    ...messengerTheme.shadow.bubble,
  },
  outgoingText: {
    color: messengerTheme.colors.outgoingText,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
  },
  attachmentWrap: { marginTop: 4 },
  timestamp: {
    color: messengerTheme.colors.subtleText,
    fontSize: 10,
    marginTop: 4,
  },
  timestampLeft: { textAlign: 'left', marginLeft: 4 },
  timestampRight: { textAlign: 'right', marginRight: 2 },
});

const RenderHTML = React.memo(function RenderHTML({
  html,
  textColor,
}: {
  html: string;
  textColor: string;
}) {
  const renderersProps = {
    a: {
      onPress: (_event: unknown, url: string) => {
        Linking.openURL(url).catch(() => {});
      },
    },
  };

  return (
    <HTML
      contentWidth={INCOMING_MAX - AVATAR_SIZE - 24}
      source={{ html }}
      baseStyle={{ color: textColor, fontSize: 14, lineHeight: 20 }}
      tagsStyles={{
        p: { color: textColor, margin: 0 },
        a: { color: '#3B85F4' },
        li: { color: textColor },
        ol: { color: textColor },
        ul: { color: textColor },
      }}
      ignoredDomTags={['meta', 'script', 'font', 'title']}
      ignoredStyles={['borderStyle']}
      renderersProps={renderersProps}
      defaultTextProps={{ selectable: true, style: { color: textColor } }}
    />
  );
});
