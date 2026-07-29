/**
 * Header -- Block Club app header with unread badge on hamburger button.
 *
 * Receives unreadCount from parent to show a green dot when unread
 * messages exist. Real unread count comes from useMessenger() via
 * MessengerProvider.
 */

import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import colors from "../theme/colors";
import { NotificationIcon } from "@/messenger/core/components/Icons";

type HeaderProps = {
  onMenuPress: () => void;
  onNotificationPress?: () => void;
  unreadCount?: number;
};

const Header: React.FC<HeaderProps> = ({
  onMenuPress,
  onNotificationPress,
  unreadCount = 0,
}) => {
  const hasUnread = unreadCount > 0;

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <TouchableOpacity style={styles.iconButton} onPress={onMenuPress}>
          <Ionicons name="menu" size={20} color={colors.textPrimary} />
          {hasUnread ? <View style={styles.unreadDot} /> : null}
        </TouchableOpacity>
        <View style={styles.titleContainer}>
          <Text style={styles.title}>Block Member</Text>
          <View style={styles.activeUnderline} />
        </View>
        <TouchableOpacity
          style={styles.iconButton}
          onPress={onNotificationPress}
        >
          <NotificationIcon size={20} color={colors.textPrimary} />
        </TouchableOpacity>
        s
      </View>
      <View style={styles.divider} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.background,
    paddingTop: 8,
    paddingBottom: 0,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    height: 52,
  },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  unreadDot: {
    position: "absolute",
    top: -3,
    right: -3,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.accent,
    borderWidth: 2,
    borderColor: colors.surface,
  },
  titleContainer: {
    alignItems: "center",
    flex: 1,
    marginHorizontal: 8,
  },
  title: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  activeUnderline: {
    width: 32,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: colors.accent,
    marginTop: 4,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
  },
});

export default Header;
