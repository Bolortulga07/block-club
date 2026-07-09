// Resolve an arbitrary `apiUrl` value (bare host, full URL with /gateway, or
// full URL with /gateway/graphql) into the three pieces the messenger needs:
// the GraphQL HTTP endpoint, the GraphQL WebSocket endpoint, and a bare host
// for file uploads and attachment URLs.

export type NormalizedEndpoints = {
  /** Bare host without scheme or path, e.g. "example.erxes.io". */
  subDomain: string;
  /** Fully-qualified HTTP GraphQL endpoint, e.g. "https://example.erxes.io/gateway/graphql". */
  httpUrl: string;
  /** Fully-qualified WebSocket GraphQL endpoint, e.g. "wss://example.erxes.io/gateway/graphql". */
  wsUrl: string;
};

const stripTrailingSlash = (s: string): string =>
  s.endsWith('/') ? s.slice(0, -1) : s;

const removeScheme = (url: string): string =>
  url.replace(/^https?:\/\//i, '');

const toWebSocketScheme = (url: string): string =>
  url.replace(/^http:/i, 'ws:').replace(/^https:/i, 'wss:');

const isAbsoluteUrl = (s: string): boolean => /^https?:\/\//i.test(s);

export const normalizeApiUrl = (input: string): NormalizedEndpoints => {
  if (!input) {
    throw new Error('ErxesMessenger: apiUrl is required');
  }

  const trimmed = stripTrailingSlash(input.trim());

  if (isAbsoluteUrl(trimmed)) {
    const withoutScheme = removeScheme(trimmed);
    const subDomain = withoutScheme.split('/')[0] ?? withoutScheme;
    const hasGraphql = /\/graphql\/?$/i.test(trimmed);
    const hasGateway = /\/gateway\/?$/i.test(trimmed);
    const hasPath = hasGraphql || hasGateway || withoutScheme.includes('/');

    const basePath = hasGraphql
      ? trimmed.replace(/\/graphql\/?$/i, '')
      : hasGateway
        ? trimmed
        : hasPath
          ? trimmed
          : `${trimmed}/gateway`;

    const httpUrl = hasGraphql ? trimmed : `${basePath}/graphql`;
    const wsUrl = toWebSocketScheme(httpUrl);

    return { subDomain, httpUrl, wsUrl };
  }

  // Bare host.
  const subDomain = trimmed;
  const httpUrl = `https://${subDomain}/gateway/graphql`;
  const wsUrl = `wss://${subDomain}/gateway/graphql`;
  return { subDomain, httpUrl, wsUrl };
};

/** Convenience: download URL for a stored file key. */
export const getFileDownloadUrl = (subDomain: string, key: string): string =>
  `https://${subDomain}/gateway/read-file?key=${encodeURIComponent(key)}`;

/** Convenience: upload URL for a file (matches the erxes gateway). */
export const getFileUploadUrl = (
  subDomain: string,
  kind: string = 'main',
  maxHeight: number = 0,
  maxWidth: number = 0
): string =>
  `https://${subDomain}/gateway/upload-file?kind=${encodeURIComponent(
    kind
  )}&maxHeight=${maxHeight}&maxWidth=${maxWidth}`;

/** Resolve an attachment key or absolute URL to a fully-qualified URL. */
export const getAttachmentUrl = (
  value: string | undefined | null,
  subDomain: string
): string | undefined => {
  if (!value) {
    return undefined;
  }
  if (/^https?:\/\//i.test(value)) {
    return value;
  }
  return getFileDownloadUrl(subDomain, value);
};
