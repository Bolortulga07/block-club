// Operator avatar: shows the uploaded avatar when present, otherwise renders
// initials on a brand-colored circle. No bundled image asset required.

import React, { useContext } from 'react';
import { Image, Text, View } from 'react-native';

import MessengerContext from '../context';
import { getAttachmentUrl } from '../utils/endpoints';
import type { ErxesUser } from '../types/public';

type Props = {
  user?: ErxesUser;
  bgColor: string;
  size?: number;
  name?: string;
};

const Avatar = ({ user, bgColor, size = 40, name }: Props) => {
  const ctx = useContext(MessengerContext);
  const subDomain = ctx?.subDomain ?? '';
  const url = getAttachmentUrl(user?.details?.avatar, subDomain);

  const dimension = {
    width: size,
    height: size,
    borderRadius: size / 2,
  };

  if (!url) {
    const displayName = user?.details?.fullName || name || '';
    const first = displayName.split(' ')[0]?.charAt(0)?.toUpperCase() || '';
    const last = displayName.split(' ')[1]?.charAt(0)?.toUpperCase() || '';
    return (
      <View
        style={[
          dimension,
          {
            backgroundColor: bgColor,
            alignItems: 'center',
            justifyContent: 'center',
          },
        ]}
      >
        <Text
          style={{ color: '#fff', fontWeight: '600', fontSize: size * 0.34 }}
        >
          {first}
          {last ? `.${last}` : ''}
        </Text>
      </View>
    );
  }
  return (
    <Image
      source={{ uri: url, cache: 'force-cache' }}
      style={dimension}
      resizeMode="cover"
    />
  );
};

export default Avatar;
