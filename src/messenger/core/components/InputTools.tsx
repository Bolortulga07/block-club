import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { messengerTheme } from "../messengerTheme";
import { getAttachmentUrl } from "../utils/endpoints";
import {
  isAllowedImageFile,
  isImagePickerAvailable,
  pickImages,
  uploadFile,
  unsupportedImageUploadMessage,
} from "../services/upload";
import {
  AttachmentIcon,
  CloseIcon,
  ImageIcon,
  MenuIcon,
  PaperclipIcon,
  SendIcon,
} from "./Icons";
import PersistentMenu from "./PersistentMenu";
import type { PickedFile, UploadedAttachment } from "../types/internal";
import type { ErxesAttachment, ErxesPersistentMenuItem } from "../types/public";

const isDarkColor = (color?: string): boolean => {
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

export type InputToolsProps = {
  onSend: (text: string, attachments?: ErxesAttachment[]) => void;
  bgColor: string;
  textColor?: string;
  backgroundColor?: string;
  sendIcon?: React.ReactNode;
  subDomain: string;
  sending?: boolean;
  persistentMenus?: ErxesPersistentMenuItem[];
  placeholder?: string;
};

const InputTools = ({
  onSend,
  bgColor,
  textColor = messengerTheme.colors.primaryForeground,
  backgroundColor = messengerTheme.colors.background,
  subDomain,
  sending = false,
  persistentMenus,
  placeholder = "Type message...",
}: InputToolsProps) => {
  const [input, setInput] = useState<string>("");
  const [attachments, setAttachments] = useState<UploadedAttachment[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [showMenu, setShowMenu] = useState(false);
  const errorTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const canAttach = useMemo(() => isImagePickerAvailable(), []);
  const hasMenu = Boolean(persistentMenus && persistentMenus.length > 0);
  const dark = useMemo(() => isDarkColor(backgroundColor), [backgroundColor]);

  const composerColors = useMemo(
    () => ({
      pill: dark ? "#222224" : "#F4F4F5", // Зураг дээрх шиг саарал background
      border: dark ? "#2D2D33" : "transparent",
      text: dark ? "#FFFFFF" : "#000000",
      placeholder: dark ? "#8E8E93" : "#8E8E93",
      icon: dark ? "#9CA3AF" : "#6B7280",
      stripLabel: dark ? "#A6A6B0" : messengerTheme.colors.mutedText,
    }),
    [dark],
  );

  const trimmed = input.trim();
  const canSend =
    (trimmed.length > 0 || attachments.length > 0) && !uploading && !sending;

  useEffect(() => {
    return () => {
      if (errorTimerRef.current) {
        clearTimeout(errorTimerRef.current);
      }
    };
  }, []);

  const showUploadError = (message: string) => {
    if (errorTimerRef.current) {
      clearTimeout(errorTimerRef.current);
    }
    setUploadError(message);
    errorTimerRef.current = setTimeout(() => {
      setUploadError("");
    }, 3500);
  };

  const handleSend = () => {
    if (!canSend) return;
    onSend(
      trimmed,
      attachments.map(({ url, name, type, size }) => ({
        url,
        name,
        type,
        size,
      })),
    );
    setInput("");
    setAttachments([]);
    setShowMenu(false);
  };

  const runUpload = async (files: PickedFile[], fallbackError: string) => {
    if (files.length === 0) return;
    setUploading(true);
    try {
      for (const file of files) {
        try {
          const uploaded = await uploadFile(file, subDomain);
          setAttachments((prev) => [...prev, uploaded]);
        } catch (err) {
          console.log("attachment upload failed", err);
          const message = err instanceof Error ? err.message : "";
          showUploadError(
            message.includes("Invalid configured file type")
              ? "This file type is not allowed."
              : message || fallbackError,
          );
        }
      }
    } finally {
      setUploading(false);
    }
  };

  const handleAttach = async () => {
    setUploadError("");
    setShowMenu(false);
    const files = await pickImages();
    if (files.length === 0) return;
    const valid = files.filter(isAllowedImageFile);
    if (valid.length < files.length) {
      showUploadError(unsupportedImageUploadMessage);
    }
    await runUpload(valid, "Image upload failed. Please try again.");
  };

  const removeAttachment = (index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  };

  const handleMenuSendText = (text: string) => {
    onSend(text, []);
    setShowMenu(false);
  };

  const total = attachments.length + (uploading ? 1 : 0);

  return (
    <View style={[styles.wrapper, { backgroundColor }]}>
      {showMenu && hasMenu ? (
        <PersistentMenu
          items={persistentMenus}
          onSendText={handleMenuSendText}
        />
      ) : null}

      {uploadError ? (
        <View style={styles.toast}>
          <Text style={styles.toastText}>{uploadError}</Text>
        </View>
      ) : null}

      {total > 0 ? (
        <View style={styles.strip}>
          <Text
            style={[styles.stripLabel, { color: composerColors.stripLabel }]}
          >
            {uploading
              ? `${attachments.length} of ${total} uploaded`
              : `${attachments.length} attached`}
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.stripRow}
            keyboardShouldPersistTaps="handled"
          >
            {attachments.map((att, index) => (
              <View key={`${att.url}-${index}`} style={styles.tile}>
                {att.type?.startsWith("image/") ? (
                  <Image
                    source={{ uri: getAttachmentUrl(att.url, subDomain) }}
                    style={styles.tileImage}
                  />
                ) : (
                  <View style={styles.tileFile}>
                    <Text style={styles.tileFileText} numberOfLines={2}>
                      {att.name}
                    </Text>
                  </View>
                )}
                <TouchableOpacity
                  style={styles.tileRemove}
                  onPress={() => removeAttachment(index)}
                  hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                >
                  <CloseIcon color="#fff" size={9} />
                </TouchableOpacity>
              </View>
            ))}
            {uploading ? (
              <View style={[styles.tile, styles.tileLoading]}>
                <ActivityIndicator color={bgColor} size="small" />
              </View>
            ) : null}
          </ScrollView>
        </View>
      ) : null}

      {/* Зураг дээрхтэй ижилхэн pill хэлбэрийн Input Box */}
      <View
        style={[
          styles.pill,
          {
            backgroundColor: composerColors.pill,
            borderColor: composerColors.border,
          },
        ]}
      >
        {/* Menu Icon байвал зүүн талд нь гаргана */}
        {hasMenu ? (
          <TouchableOpacity
            style={styles.iconButton}
            hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
            onPress={() => setShowMenu((v) => !v)}
          >
            <MenuIcon color={composerColors.icon} size={20} />
          </TouchableOpacity>
        ) : null}

        {/* Текст оруулах хэсэг */}
        <TextInput
          placeholder={placeholder}
          selectionColor={bgColor}
          underlineColorAndroid="transparent"
          style={[styles.textInput, { color: composerColors.text }]}
          placeholderTextColor={composerColors.placeholder}
          value={input}
          onChangeText={setInput}
          onFocus={() => setShowMenu(false)}
          onSubmitEditing={handleSend}
          returnKeyType="send"
          autoCorrect={false}
          multiline
        />

        {/* Баруун талын 2 айкон: Зураг сонгох & Файл хавсаргах */}
        <View style={styles.rightIconsGroup}>
          {trimmed.length === 0 ? (
            <>
              <TouchableOpacity
                style={styles.iconButton}
                onPress={handleAttach}
                hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
              >
                <ImageIcon color={composerColors.icon} size={22} />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.iconButton}
                onPress={handleAttach}
                hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
              >
                <PaperclipIcon color={composerColors.icon} size={22} />
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity
              activeOpacity={0.85}
              disabled={!canSend}
              style={[
                styles.sendButton,
                { backgroundColor: bgColor },
                !canSend && styles.sendButtonDisabled,
              ]}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              onPress={handleSend}
            >
              <SendIcon color={textColor} size={16} />
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
};

export default InputTools;

const styles = StyleSheet.create({
  wrapper: {
    paddingHorizontal: messengerTheme.spacing.md || 12,
    paddingTop: messengerTheme.spacing.xs || 6,
    paddingBottom:
      Platform.OS === "ios"
        ? messengerTheme.spacing.xl
        : messengerTheme.spacing.sm,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: messengerTheme.colors.inputBackground,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "transparent",
    borderRadius: 24,
    paddingLeft: 14,
    paddingRight: 10,
    paddingVertical: Platform.OS === "ios" ? 6 : 2,
    minHeight: 46,
    ...messengerTheme.shadow.card,
  },
  textInput: {
    flex: 1,
    fontSize: 15,
    color: messengerTheme.colors.text,
    paddingHorizontal: 6,
    paddingTop: Platform.OS === "ios" ? 8 : 6,
    paddingBottom: Platform.OS === "ios" ? 8 : 6,
    maxHeight: 120,
    minHeight: 36,
  },
  rightIconsGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  iconButton: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  menuButton: {
    width: 32,
    height: 32,
    marginRight: 2,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  sendButton: {
    width: 32,
    height: 32,
    marginLeft: 4,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  sendButtonDisabled: {
    opacity: 0.4,
  },

  toast: {
    marginHorizontal: 6,
    marginBottom: messengerTheme.spacing.sm,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: messengerTheme.radius.md,
    backgroundColor: "#fee2e2",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "#fecaca",
  },
  toastText: {
    color: messengerTheme.colors.danger,
    fontSize: 12,
    lineHeight: 16,
  },
  strip: {
    paddingHorizontal: 6,
    paddingBottom: messengerTheme.spacing.sm,
    gap: 6,
  },
  stripLabel: {
    fontSize: 11,
    color: messengerTheme.colors.mutedText,
  },
  stripRow: {
    flexDirection: "row",
    gap: messengerTheme.spacing.sm,
    paddingTop: 2,
    paddingRight: 8,
  },
  tile: {
    width: 56,
    height: 56,
    borderRadius: messengerTheme.radius.md,
    backgroundColor: "#F1F2F4",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: messengerTheme.colors.border,
    overflow: "hidden",
  },
  tileImage: {
    width: 56,
    height: 56,
    borderRadius: messengerTheme.radius.md,
  },
  tileFile: {
    width: 56,
    height: 56,
    borderRadius: messengerTheme.radius.md,
    backgroundColor: messengerTheme.colors.background,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: messengerTheme.colors.border,
    alignItems: "center",
    justifyContent: "center",
    padding: 4,
  },
  tileFileText: {
    fontSize: 9,
    lineHeight: 11,
    color: messengerTheme.colors.mutedText,
    textAlign: "center",
  },
  tileLoading: {
    alignItems: "center",
    justifyContent: "center",
    ...messengerTheme.shadow.card,
  },
  tileRemove: {
    position: "absolute",
    top: 3,
    right: 3,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "rgba(0,0,0,0.55)",
    alignItems: "center",
    justifyContent: "center",
  },
});
