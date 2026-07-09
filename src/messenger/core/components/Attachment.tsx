import React, { useContext, useState } from 'react';
import {
  Dimensions,
  Image,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import MessengerContext from '../context';
import { getAttachmentUrl } from '../utils/endpoints';
import { messengerTheme } from '../messengerTheme';
import type { ErxesAttachment } from '../types/public';
import { AttachmentIcon, BackIcon } from './Icons';

const window = Dimensions.get('window');
const COL_WIDTH = window.width / 2;
const PREVIEW_SIZE = window.width;
const IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'heic', 'bmp'];

const getExtension = (value?: string): string => {
  const clean = (value || '').split('?')[0] || '';
  const withoutHash = clean.split('#')[0] || '';
  return withoutHash.split('.').pop()?.toLowerCase() || '';
};

const isImageAttachment = (att: ErxesAttachment): boolean => {
  const type = (att?.type || '').toLowerCase();
  if (type) {
    return type.startsWith('image/');
  }
  const ext = getExtension(att?.url) || getExtension(att?.name);
  return IMAGE_EXTENSIONS.includes(ext);
};

const formatSize = (size?: number): string => {
  if (!size || size <= 0) {
    return '';
  }
  if (size < 1024) {
    return `${size} B`;
  }
  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(0)} KB`;
  }
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
};

type Props = {
  attachments: ErxesAttachment[];
};

const Attachment = ({ attachments }: Props) => {
  const ctx = useContext(MessengerContext);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const subDomain = ctx?.subDomain ?? '';

  if (!attachments || attachments.length === 0) {
    return null;
  }

  const imageItems = attachments.filter(isImageAttachment);
  const fileItems = attachments.filter((a) => !isImageAttachment(a));

  const renderImage = (
    mWidth: number,
    uri: string,
    index: number
  ) => {
    const url = getAttachmentUrl(uri, subDomain) ?? '';
    return (
      <Pressable key={index} onPress={() => setPreviewUrl(url)}>
        <Image
          style={{
            width: mWidth,
            height: mWidth,
            borderRadius: 6,
            backgroundColor: 'transparent',
            marginVertical: 8,
          }}
          source={{ uri: url }}
        />
      </Pressable>
    );
  };

  const renderPreview = () => (
    <Modal
      visible={!!previewUrl}
      transparent
      animationType="fade"
      onRequestClose={() => setPreviewUrl(null)}
    >
      <View style={styles.previewRoot}>
        <TouchableOpacity
          style={styles.previewBackButton}
          onPress={() => setPreviewUrl(null)}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <BackIcon color={messengerTheme.colors.primaryForeground} size={20} />
        </TouchableOpacity>

        <ScrollView
          contentContainerStyle={styles.previewContent}
          maximumZoomScale={4}
          minimumZoomScale={1}
          centerContent
          showsHorizontalScrollIndicator={false}
          showsVerticalScrollIndicator={false}
        >
          {previewUrl ? (
            <Image
              source={{ uri: previewUrl }}
              style={styles.previewImage}
              resizeMode="contain"
            />
          ) : null}
        </ScrollView>
      </View>
    </Modal>
  );

  const renderFiles = () => {
    if (fileItems.length === 0) {
      return null;
    }
    return (
      <View style={styles.fileList}>
        {fileItems.map((att, index) => {
          const url = getAttachmentUrl(att.url, subDomain) ?? '';
          const ext = (
            getExtension(att.url) ||
            getExtension(att.name) ||
            ''
          )
            .slice(0, 4)
            .toUpperCase();
          const sizeLabel = formatSize(att.size);
          return (
            <TouchableOpacity
              key={`${att.url}-${index}`}
              style={styles.fileCard}
              activeOpacity={0.75}
              onPress={() => Linking.openURL(url).catch(() => {})}
            >
              <View style={styles.fileIcon}>
                {ext ? (
                  <Text style={styles.fileExt}>{ext}</Text>
                ) : (
                  <AttachmentIcon
                    color={messengerTheme.colors.mutedText}
                    size={18}
                  />
                )}
              </View>
              <View style={styles.fileBody}>
                <Text style={styles.fileName} numberOfLines={1}>
                  {att.name || 'Attachment'}
                </Text>
                <Text style={styles.fileMeta}>
                  {sizeLabel ? `${sizeLabel} · ` : ''}Tap to open
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    );
  };

  const renderImageGrid = () => {
    if (imageItems.length === 0) {
      return null;
    }
    if (imageItems.length === 1) {
      return (
        <View style={{ marginTop: 10 }}>
          {renderImage(COL_WIDTH, imageItems[0].url, 0)}
        </View>
      );
    }
    if (imageItems.length === 2) {
      return (
        <View style={styles.gridRow}>
          {renderImage(COL_WIDTH / 2 - 2, imageItems[0].url, 0)}
          <View style={{ paddingLeft: 8 }}>
            {renderImage(COL_WIDTH / 2 - 2, imageItems[1].url, 1)}
          </View>
        </View>
      );
    }
    if (imageItems.length === 3) {
      return (
        <View style={styles.gridRow}>
          {renderImage(COL_WIDTH / 3 - 2, imageItems[0].url, 0)}
          <View style={{ paddingLeft: 8 }}>
            {renderImage(COL_WIDTH / 3 - 2, imageItems[1].url, 1)}
          </View>
          <View style={{ paddingLeft: 8 }}>
            {renderImage(COL_WIDTH / 3 - 2, imageItems[2].url, 2)}
          </View>
        </View>
      );
    }
    if (imageItems.length === 4) {
      return (
        <View style={styles.gridRow}>
          {renderImage(COL_WIDTH / 3 - 2, imageItems[0].url, 0)}
          <View style={{ paddingLeft: 8 }}>
            {renderImage(COL_WIDTH / 3 - 2, imageItems[1].url, 1)}
          </View>
          <View style={{ paddingLeft: 8 }}>
            {renderImage(COL_WIDTH / 3 - 2, imageItems[2].url, 2)}
          </View>
          <View style={{ paddingLeft: 8 }}>
            {renderImage(COL_WIDTH / 3 - 2, imageItems[3].url, 3)}
          </View>
        </View>
      );
    }
    const overflow = imageItems.length - 4;
    return (
      <View style={[styles.gridRow, { justifyContent: 'flex-start' }]}>
        {renderImage(COL_WIDTH / 3 - 2, imageItems[0].url, 0)}
        <View style={{ paddingLeft: 8 }}>
          {renderImage(COL_WIDTH / 3 - 2, imageItems[1].url, 1)}
        </View>
        <View style={{ paddingLeft: 8 }}>
          {renderImage(COL_WIDTH / 3 - 2, imageItems[2].url, 2)}
        </View>
        <View style={{ paddingLeft: 8 }}>
          <View>
            {renderImage(COL_WIDTH / 3 - 2, imageItems[3].url, 3)}
            <View style={styles.moreOverlay}>
              <Text style={styles.moreText}>{`+ ${overflow}`}</Text>
            </View>
          </View>
        </View>
      </View>
    );
  };

  return (
    <>
      {renderImageGrid()}
      {renderFiles()}
      {renderPreview()}
    </>
  );
};

export default Attachment;

const styles = StyleSheet.create({
  gridRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    flexDirection: 'row',
    marginTop: 10,
  },
  moreOverlay: {
    position: 'absolute',
    right: 0,
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: 'rgba(255,255,255,0.5)',
    marginLeft: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 6,
  },
  moreText: {
    color: '#686868',
    fontSize: 16,
    fontWeight: '500',
  },
  fileList: {
    marginTop: 10,
    gap: 8,
  },
  fileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: messengerTheme.colors.surface,
    borderRadius: messengerTheme.radius.md,
    borderWidth: 1,
    borderColor: messengerTheme.colors.border,
    padding: 10,
    minWidth: 200,
    maxWidth: PREVIEW_SIZE * 0.78,
  },
  fileIcon: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: messengerTheme.colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  fileExt: {
    fontSize: 11,
    fontWeight: '700',
    color: messengerTheme.colors.mutedText,
  },
  fileBody: { flex: 1 },
  fileName: {
    fontSize: 13,
    fontWeight: '600',
    color: messengerTheme.colors.text,
  },
  fileMeta: {
    marginTop: 2,
    fontSize: 11,
    color: messengerTheme.colors.mutedText,
  },
  previewRoot: { flex: 1, backgroundColor: '#000' },
  previewBackButton: {
    position: 'absolute',
    top: 54,
    left: 18,
    zIndex: 2,
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  previewContent: {
    minHeight: window.height,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewImage: {
    width: PREVIEW_SIZE,
    height: window.height,
  },
});
