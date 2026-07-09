/* eslint-disable no-bitwise */
// Lightweight, React Native-compatible replacement for bson's ObjectId.
//
// Only used to mint a guest `visitorId`, which the erxes backend accepts as a
// plain String. Returns the same shape an ObjectId stringifies to: 24 lowercase
// hex characters (4-byte big-endian timestamp + 8 random bytes).
//
// REQUIRES: `react-native-get-random-values` imported once at app entry (or
// before this runs) so crypto.getRandomValues is polyfilled on device.

const HEX = '0123456789abcdef';

const bytesToHex = (bytes: Uint8Array): string => {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    const byte = bytes[i] as number;
    out += HEX[(byte >> 4) & 0xf];
    out += HEX[byte & 0xf];
  }
  return out;
};

const getRandomBytes = (length: number): Uint8Array => {
  const bytes = new Uint8Array(length);
  const cryptoObj =
    typeof globalThis !== 'undefined'
      ? (globalThis as { crypto?: { getRandomValues?: (b: Uint8Array) => void } })
          .crypto
      : undefined;

  if (cryptoObj?.getRandomValues) {
    cryptoObj.getRandomValues(bytes);
    return bytes;
  }

  // Fallback for environments without the polyfill (e.g. Jest). Not
  // cryptographically strong — only a guest id.
  for (let i = 0; i < length; i++) {
    bytes[i] = Math.floor(Math.random() * 256);
  }
  return bytes;
};

export const createObjectIdLikeString = (): string => {
  const bytes = new Uint8Array(12);
  const timestamp = Math.floor(Date.now() / 1000);
  bytes[0] = (timestamp >> 24) & 0xff;
  bytes[1] = (timestamp >> 16) & 0xff;
  bytes[2] = (timestamp >> 8) & 0xff;
  bytes[3] = timestamp & 0xff;
  bytes.set(getRandomBytes(8), 4);
  return bytesToHex(bytes);
};
