// Lightweight icons drawn with plain Views / react-native-svg so the messenger
// UI looks finished without pulling in an icon library.

import React from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

export type IconProps = {
  color?: string;
  size?: number;
};

export const BrainIcon = ({ color = '#FFFFFF', size = 20 }: IconProps) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path
      d="M15.5 13a3.5 3.5 0 0 0 -3.5 3.5v1a3.5 3.5 0 0 0 7 0v-1.8"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M8.5 13a3.5 3.5 0 0 1 3.5 3.5v1a3.5 3.5 0 0 1 -7 0v-1.8"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M17.5 16a3.5 3.5 0 0 0 0 -7h-.5"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M19 9.3v-2.8a3.5 3.5 0 0 0 -7 0"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M6.5 16a3.5 3.5 0 0 1 0 -7h.5"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Path
      d="M5 9.3v-2.8a3.5 3.5 0 0 1 7 0v10"
      stroke={color}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

export const BackIcon = ({ color = '#FFFFFF', size = 18 }: IconProps) => {
  const arm = size * 0.5;
  const thickness = Math.max(2, Math.round(size * 0.12));
  return (
    <View
      style={{
        width: size,
        height: size,
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <View
        style={{
          width: arm,
          height: arm,
          transform: [{ translateX: arm * 0.18 }],
        }}
      >
        <View
          style={{
            position: 'absolute',
            top: '50%',
            left: 0,
            width: arm,
            height: thickness,
            backgroundColor: color,
            borderRadius: thickness,
            transform: [{ translateY: -thickness / 2 }, { rotate: '45deg' }],
          }}
        />
        <View
          style={{
            position: 'absolute',
            bottom: '50%',
            left: 0,
            width: arm,
            height: thickness,
            backgroundColor: color,
            borderRadius: thickness,
            transform: [{ translateY: thickness / 2 }, { rotate: '-45deg' }],
          }}
        />
      </View>
    </View>
  );
};

export const SendIcon = ({ color = '#FFFFFF', size = 18 }: IconProps) => {
  const arm = size * 0.42;
  const thickness = Math.max(2, Math.round(size * 0.12));
  return (
    <View
      style={{
        width: size,
        height: size,
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <View
        style={{
          position: 'absolute',
          width: size * 0.62,
          height: thickness,
          backgroundColor: color,
          borderRadius: thickness,
        }}
      />
      <View
        style={{
          position: 'absolute',
          right: size * 0.18,
          top: '50%',
          width: arm,
          height: thickness,
          backgroundColor: color,
          borderRadius: thickness,
          transform: [
            { translateY: -thickness / 2 },
            { rotate: '-45deg' },
          ],
          transformOrigin: 'right' as const,
        }}
      />
      <View
        style={{
          position: 'absolute',
          right: size * 0.18,
          bottom: '50%',
          width: arm,
          height: thickness,
          backgroundColor: color,
          borderRadius: thickness,
          transform: [{ translateY: thickness / 2 }, { rotate: '45deg' }],
          transformOrigin: 'right' as const,
        }}
      />
    </View>
  );
};

export const CloseIcon = ({ color = '#FFFFFF', size = 18 }: IconProps) => {
  const thickness = Math.max(2, Math.round(size * 0.12));
  return (
    <View
      style={{
        width: size,
        height: size,
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <View
        style={{
          position: 'absolute',
          width: size,
          height: thickness,
          backgroundColor: color,
          borderRadius: thickness,
          transform: [{ rotate: '45deg' }],
        }}
      />
      <View
        style={{
          position: 'absolute',
          width: size,
          height: thickness,
          backgroundColor: color,
          borderRadius: thickness,
          transform: [{ rotate: '-45deg' }],
        }}
      />
    </View>
  );
};

export const AttachmentIcon = ({ color = '#71717A', size = 20 }: IconProps) => {
  const thickness = Math.max(2, Math.round(size * 0.1));
  return (
    <View
      style={{
        width: size,
        height: size,
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <View
        style={{
          width: size * 0.5,
          height: size * 0.86,
          borderWidth: thickness,
          borderColor: color,
          borderRadius: size * 0.25,
          transform: [{ rotate: '45deg' }],
        }}
      />
    </View>
  );
};

export const MenuIcon = ({ color = '#71717A', size = 20 }: IconProps) => {
  const thickness = Math.max(2, Math.round(size * 0.1));
  const bar = {
    width: size * 0.82,
    height: thickness,
    backgroundColor: color,
    borderRadius: thickness,
    marginVertical: size * 0.1,
  };
  return (
    <View
      style={{
        width: size,
        height: size,
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <View style={bar} />
      <View style={bar} />
      <View style={bar} />
    </View>
  );
};
