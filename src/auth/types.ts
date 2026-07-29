export type AuthUser = {
  _id: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
};

export type AuthTokens = {
  token: string;
  refreshToken: string;
};

export type AuthState = {
  user: AuthUser | null;
  tokens: AuthTokens | null;
  isLoading: boolean;
  isRestoringSession: boolean;
};

export type LoginResult = {
  token: string;
  refreshToken: string;
  user?: AuthUser;
};

export type RegisterResult = {
  _id: string;
  email?: string;
  firstName?: string;
  lastName?: string;
};

export type AuthError = {
  message: string;
  field?: string;
};

// ---------------------------------------------------------------------------
// Membership
// ---------------------------------------------------------------------------
// NOTE: field names/values below are best-guess placeholders. Confirm the
// actual shape against your erxes Client Portal schema (GraphQL Playground
// introspection, or ask backend team what query exposes membership data)
// and adjust `MembershipStatus` + the fields here + the query in
// authService.ts (GET_MEMBERSHIP_QUERY) to match exactly.

export type MembershipStatus = "ACTIVE" | "EXPIRED" | "PENDING" | "CANCELLED";

export type Membership = {
  status: MembershipStatus;
  /** Human readable label, e.g. "ACTIVE Membership" */
  statusLabel?: string;
  /** ISO date string, e.g. "2026-10-20" */
  validUntil?: string;
  planName?: string;
};
