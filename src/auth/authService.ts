/**
 * Auth service — calls erxes Client Portal GraphQL mutations for
 * registration and login. All requests go to the same gateway endpoint
 * used by the messenger. Uses x-app-token header for CP auth.
 */

import AsyncStorage from "@react-native-async-storage/async-storage";

import { ERXES_CONFIG, CLIENT_PORTAL_TOKEN } from "../config/erxes";
import { normalizeApiUrl } from "../messenger/core/utils/endpoints";
import type {
  AuthTokens,
  AuthUser,
  LoginResult,
  Membership,
  RegisterResult,
} from "./types";

const AUTH_STORAGE_KEY = "@block_club_auth";
const USER_STORAGE_KEY = "@block_club_user";

// ---------------------------------------------------------------------------
// GraphQL mutations / queries
// ---------------------------------------------------------------------------

const REGISTER_MUTATION = `
  mutation ClientPortalUserRegister(
    $firstName: String!
    $lastName: String!
    $email: String!
    $password: String!
  ) {
    clientPortalUserRegister(
      firstName: $firstName
      lastName: $lastName
      email: $email
      password: $password
    ) {
      _id
      email
      firstName
      lastName
      __typename
    }
  }
`;

const LOGIN_MUTATION = `
  mutation ClientPortalUserLoginWithCredentials(
    $email: String!
    $password: String!
  ) {
    clientPortalUserLoginWithCredentials(
      email: $email
      password: $password
    )
  }
`;

// Confirmed via GraphQL Playground introspection: the correct query is
// `clientPortalCurrentUser`. IMPORTANT: `ClientPortalUser` has NO dedicated
// `membership` field (confirmed by inspecting the full type via
// getClientPortalUsers). Membership status/validUntil is either stored in
// `customFieldsData` / `propertiesData` (erxes' generic custom-field
// mechanism) or lives in a completely separate system. Fetching both here
// so we can inspect the actual shape for a real logged-in user.
const CURRENT_USER_QUERY = `
  query ClientPortalCurrentUser {
    clientPortalCurrentUser {
      _id
      email
      firstName
      lastName
      phone
      customFieldsData
      propertiesData
    }
  }
`;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const getHttpUrl = (): string => {
  const { httpUrl } = normalizeApiUrl(ERXES_CONFIG.apiUrl);
  return httpUrl;
};

type GraphQLError = {
  message: string;
  extensions?: Record<string, unknown>;
};

type GraphQLResponse<T = unknown> = {
  data?: T;
  errors?: GraphQLError[];
};

/**
 * Executes a GraphQL operation against the erxes gateway.
 * Pass `authToken` for queries/mutations that require the logged-in
 * user's session (adds an Authorization header alongside the CP app token).
 */
const executeGraphQL = async <T>(
  query: string,
  variables: Record<string, unknown>,
  authToken?: string,
): Promise<T> => {
  const httpUrl = getHttpUrl();

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "x-app-token": CLIENT_PORTAL_TOKEN,
  };
  if (authToken) {
    // TODO: confirm erxes CP expects `Authorization: Bearer <token>` for
    // authenticated queries — some erxes deployments instead expect the
    // token via a cookie set by the login mutation, in which case this
    // header may be unnecessary (or a differently-named header is used,
    // e.g. `client-portal-token`). Check network tab on erxes' own CP
    // frontend, or ask backend team, to confirm.
    headers.Authorization = `Bearer ${authToken}`;
  }

  const response = await fetch(httpUrl, {
    method: "POST",
    headers,
    body: JSON.stringify({ query, variables }),
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error(`Auth request failed: ${response.status}`);
  }

  const json = (await response.json()) as GraphQLResponse<T>;

  if (json.errors && json.errors.length > 0) {
    const first = json.errors[0];
    throw new Error(first?.message ?? "Unknown auth error");
  }

  if (!json.data) {
    throw new Error("Auth returned empty response");
  }

  return json.data;
};

// Backward-compatible alias — existing callers of `executeMutation` keep working.
const executeMutation = executeGraphQL;

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export const authService = {
  async register(
    firstName: string,
    lastName: string,
    email: string,
    password: string,
  ): Promise<RegisterResult> {
    const data = await executeMutation<{
      clientPortalUserRegister: RegisterResult;
    }>(REGISTER_MUTATION, { firstName, lastName, email, password });

    const user = data.clientPortalUserRegister;
    if (!user?._id) {
      throw new Error("Registration succeeded but no user data returned");
    }
    return user;
  },

  async login(email: string, password: string): Promise<LoginResult> {
    const data = await executeMutation<{
      clientPortalUserLoginWithCredentials: unknown;
    }>(LOGIN_MUTATION, { email, password });

    const raw = data.clientPortalUserLoginWithCredentials;

    // Instance A: cookie-based session ("Success" гэж буцаана,
    // жинхэнэ token нь HttpOnly cookie дотор — JS-ээс унших боломжгүй)
    if (raw === "Success") {
      const { user } = await authService.getCurrentUser();

      const tokens: AuthTokens = { token: "", refreshToken: "" };
      await authService.saveSession(tokens, user ?? null);

      return { ...tokens, user };
    }

    // Instance B: token-based (хуучин SaaS-ийн зан төлөв) — response нь
    // JSON string бөгөөд дотроо { token, refreshToken } агуулна
    if (typeof raw === "string") {
      let parsed: { token?: string; refreshToken?: string };
      try {
        parsed = JSON.parse(raw) as { token?: string; refreshToken?: string };
      } catch {
        throw new Error("Failed to parse auth response");
      }

      if (!parsed.token) {
        throw new Error("Login failed: no token returned");
      }

      const tokens: AuthTokens = {
        token: parsed.token,
        refreshToken: parsed.refreshToken ?? "",
      };

      const user = decodeJwtUser(parsed.token) ?? undefined;
      await authService.saveSession(tokens, user ?? null);

      return { ...tokens, user };
    }

    throw new Error("Unexpected auth response format");
  },
  /**
   * Fetches the logged-in user's profile + membership from the server.
   * Requires a valid session token. Returns `membership: null` if the
   * server has no membership data for this user (e.g. never subscribed).
   */
  async getCurrentUser(): Promise<{
    user: AuthUser;
    membership: Membership | null;
  }> {
    const data = await executeGraphQL<{
      clientPortalCurrentUser:
        | (AuthUser & {
            customFieldsData?: unknown;
            propertiesData?: unknown;
          })
        | null;
    }>(CURRENT_USER_QUERY, {});

    const raw = data.clientPortalCurrentUser;
    if (!raw?._id) {
      throw new Error("Failed to load current user");
    }

    console.warn("[auth] customFieldsData:", raw.customFieldsData);
    console.warn("[auth] propertiesData:", raw.propertiesData);

    const { customFieldsData, propertiesData, ...user } = raw;
    return { user, membership: null };
  },

  async logout(): Promise<void> {
    try {
      await AsyncStorage.removeMany([AUTH_STORAGE_KEY, USER_STORAGE_KEY]);
    } catch {
      // best-effort cleanup
    }
  },

  async saveSession(tokens: AuthTokens, user: AuthUser | null): Promise<void> {
    try {
      await AsyncStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(tokens));
      if (user) {
        await AsyncStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
      }
    } catch {
      // best-effort persistence
    }
  },

  async loadSession(): Promise<{
    tokens: AuthTokens | null;
    user: AuthUser | null;
  }> {
    try {
      const map = await AsyncStorage.getMany([
        AUTH_STORAGE_KEY,
        USER_STORAGE_KEY,
      ]);
      const tokensRaw = map[AUTH_STORAGE_KEY];
      const userRaw = map[USER_STORAGE_KEY];
      const tokens = tokensRaw ? (JSON.parse(tokensRaw) as AuthTokens) : null;
      const user = userRaw ? (JSON.parse(userRaw) as AuthUser) : null;
      return { tokens, user };
    } catch {
      return { tokens: null, user: null };
    }
  },
};

// ---------------------------------------------------------------------------
// JWT helpers
// ---------------------------------------------------------------------------

function decodeJwtUser(token: string): AuthUser | null {
  try {
    const base64 = token.split(".")[1];
    if (!base64) return null;
    const payload = JSON.parse(atob(base64)) as Record<string, unknown>;
    // TEMP DEBUG: log what the JWT actually contains. Many erxes CP tokens
    // only carry `_id`/`userId` and no firstName/lastName — if so, this
    // will confirm it, and we should rely on getCurrentUser() instead of
    // JWT decoding for profile fields.
    console.warn("[auth] decoded JWT payload:", payload);
    return {
      _id: (payload._id ?? payload.sub ?? payload.userId ?? "") as string,
      email: (payload.email ?? payload.primaryEmail ?? "") as string,
      firstName: (payload.firstName ?? "") as string,
      lastName: (payload.lastName ?? "") as string,
      phone: (payload.phone ?? "") as string,
    };
  } catch {
    return null;
  }
}
