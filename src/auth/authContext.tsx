/**
 * AuthContext — provides session state and auth actions to the entire app.
 *
 * On mount, restores persisted session from AsyncStorage. Provides login,
 * register, logout, and the current user/tokens to all consumers.
 */

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { authService } from "./authService";
import type { AuthTokens, AuthUser, Membership } from "./types";

export type { AuthUser, AuthTokens, Membership } from "./types";

type AuthContextValue = {
  user: AuthUser | null;
  tokens: AuthTokens | null;
  membership: Membership | null;
  isLoading: boolean;
  isRestoringSession: boolean;
  isMembershipLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (
    firstName: string,
    lastName: string,
    email: string,
    password: string,
  ) => Promise<void>;
  logout: () => Promise<void>;
  /** Update user info in context (e.g. after profile edit). */
  setUser: (user: AuthUser | null) => void;
  /** Re-fetch membership from the server (e.g. after renewal). */
  refreshMembership: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [tokens, setTokens] = useState<AuthTokens | null>(null);
  const [membership, setMembership] = useState<Membership | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isRestoringSession, setIsRestoringSession] = useState(true);
  const [isMembershipLoading, setIsMembershipLoading] = useState(false);

  const refreshMembership = useCallback(async () => {
    if (!tokens?.token) {
      setMembership(null);
      return;
    }
    setIsMembershipLoading(true);
    try {
      const result = await authService.getCurrentUser(tokens.token);
      setMembership(result.membership);
      // Keep user in sync too, in case server has newer profile data.
      setUser((prev) => ({ ...prev, ...result.user }));
    } catch {
      // Non-fatal — leave whatever membership state we had. The profile
      // screen falls back to its own defaults if membership is null.
    } finally {
      setIsMembershipLoading(false);
    }
  }, [tokens?.token]);

  // Restore session on mount
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const session = await authService.loadSession();
        if (cancelled) return;
        if (session.tokens?.token) {
          setTokens(session.tokens);
          setUser(session.user);
        }
      } catch {
        // session restore failed — start fresh
      } finally {
        if (!cancelled) {
          setIsRestoringSession(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Fetch membership whenever we have a valid token (after restore or login).
  useEffect(() => {
    if (tokens?.token) {
      refreshMembership();
    } else {
      setMembership(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tokens?.token]);

  const login = useCallback(async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const result = await authService.login(email, password);
      const authTokens: AuthTokens = {
        token: result.token,
        refreshToken: result.refreshToken,
      };
      // Prefer user from login response, fallback to JWT-decoded
      const authUser: AuthUser | null = result.user ?? {
        _id: "",
        email,
        firstName: "",
        lastName: "",
      };
      setTokens(authTokens);
      setUser(authUser);
      await authService.saveSession(authTokens, authUser);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const register = useCallback(
    async (
      firstName: string,
      lastName: string,
      email: string,
      password: string,
    ) => {
      setIsLoading(true);
      try {
        await authService.register(firstName, lastName, email, password);
        // Registration succeeded — auto-login
        await login(email, password);
      } finally {
        setIsLoading(false);
      }
    },
    [login],
  );

  const logout = useCallback(async () => {
    await authService.logout();
    setTokens(null);
    setUser(null);
    setMembership(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      tokens,
      membership,
      isLoading,
      isRestoringSession,
      isMembershipLoading,
      isAuthenticated: Boolean(user),
      login,
      register,
      logout,
      setUser,
      refreshMembership,
    }),
    [
      user,
      tokens,
      membership,
      isLoading,
      isRestoringSession,
      isMembershipLoading,
      login,
      register,
      logout,
      refreshMembership,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

/**
 * Hook to access auth state and actions.
 * Must be used inside <AuthProvider>.
 */
export const useAuth = (): AuthContextValue => {
  const value = useContext(AuthContext);
  if (!value) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return value;
};
