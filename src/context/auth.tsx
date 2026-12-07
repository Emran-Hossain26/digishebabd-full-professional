// Auth context — local-mode authentication against the `users` collection.
// Roles: customer < staff < admin < super_admin. In Supabase mode this is
// replaced by Supabase Auth (see docs) — the UI never changes.

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { db } from "@/data/store";
import type { Role, User } from "@/data/types";
import { uid } from "@/data/ids";
import { hashPassword, verifyPassword } from "@/lib/crypto";
import { useData } from "@/data/store";
import { CLOUD_MODE, getSupabase } from "@/data/supabase-client";

export const ROLE_RANK: Record<Role, number> = { customer: 0, reseller: 0, staff: 1, admin: 2, super_admin: 3 };

export const ROLE_LABEL: Record<Role, string> = {
  customer: "Customer",
  reseller: "Reseller",
  staff: "Moderator",
  admin: "Admin",
  super_admin: "Super Admin",
};

type AuthContextValue = {
  user: User | null;
  /** True while a cloud session is being restored on page load. */
  loading: boolean;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  isStaffOrAbove: boolean;
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  register: (name: string, email: string, phone: string, password: string) => Promise<{ ok: boolean; error?: string; notice?: string }>;
  logout: () => void;
  updateProfile: (patch: Partial<Pick<User, "name" | "phone">>) => Promise<{ ok: boolean; error?: string }>;
  changePassword: (current: string, next: string) => Promise<{ ok: boolean; error?: string }>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

const SESSION_KEY = "dsb:session";

function LocalAuthProvider({ children }: { children: ReactNode }) {
  const users = useData("users");
  const [userId, setUserId] = useState<string | null>(() => localStorage.getItem(SESSION_KEY));

  const user = useMemo(() => {
    if (!userId) return null;
    const u = users.find((x) => x.id === userId);
    if (!u || u.blocked) return null;
    return u;
  }, [userId, users]);

  // If the session user disappeared or got blocked, drop the session.
  // (Skipped while the users collection is transiently empty — e.g. mid-import.)
  useEffect(() => {
    if (userId && !user && users.length > 0) {
      localStorage.removeItem(SESSION_KEY);
      setUserId(null);
    }
  }, [userId, user, users.length]);

  const login = useCallback(
    async (email: string, password: string) => {
      const u = users.find((x) => x.email.toLowerCase() === email.trim().toLowerCase());
      if (!u) return { ok: false, error: "No account found with this email" };
      if (u.blocked) return { ok: false, error: "This account has been blocked. Contact support." };
      const good = await verifyPassword(password, u.passHash);
      if (!good) return { ok: false, error: "Incorrect password" };
      localStorage.setItem(SESSION_KEY, u.id);
      setUserId(u.id);
      await db.logActivity(u.email, "Signed in");
      return { ok: true };
    },
    [users],
  );

  const register = useCallback(
    async (name: string, email: string, phone: string, password: string) => {
      const emailLc = email.trim().toLowerCase();
      if (users.some((x) => x.email.toLowerCase() === emailLc))
        return { ok: false, error: "An account with this email already exists" };
      const passHash = await hashPassword(password);
      const newUser: User = {
        id: uid("user"),
        name: name.trim(),
        email: emailLc,
        phone: phone.trim(),
        passHash,
        role: "customer",
        blocked: false,
        createdAt: new Date().toISOString(),
      };
      await db.put("users", newUser);
      await db.logActivity(emailLc, "Created an account");
      localStorage.setItem(SESSION_KEY, newUser.id);
      setUserId(newUser.id);
      return { ok: true };
    },
    [users],
  );

  const logout = useCallback(() => {
    localStorage.removeItem(SESSION_KEY);
    setUserId(null);
  }, []);

  const updateProfile = useCallback(
    async (patch: Partial<Pick<User, "name" | "phone">>) => {
      if (!user) return { ok: false, error: "Not signed in" };
      await db.patch("users", user.id, patch);
      return { ok: true };
    },
    [user],
  );

  const changePassword = useCallback(
    async (current: string, next: string) => {
      if (!user) return { ok: false, error: "Not signed in" };
      const good = await verifyPassword(current, user.passHash);
      if (!good) return { ok: false, error: "Current password is incorrect" };
      const passHash = await hashPassword(next);
      await db.patch("users", user.id, { passHash });
      await db.logActivity(user.email, "Changed password");
      return { ok: true };
    },
    [user],
  );

  const value: AuthContextValue = {
    user,
    loading: false,
    isAdmin: !!user && ROLE_RANK[user.role] >= ROLE_RANK.admin,
    isSuperAdmin: !!user && user.role === "super_admin",
    isStaffOrAbove: !!user && ROLE_RANK[user.role] >= ROLE_RANK.staff,
    login,
    register,
    logout,
    updateProfile,
    changePassword,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}

// ─── Cloud mode: Supabase Auth ───────────────────────────────────────────────
// Accounts live in Supabase Auth; the matching row in dsb_profiles (created by a database
// trigger) carries the name, phone and role. Roles can only be changed by a super admin.

function CloudAuthProvider({ children }: { children: ReactNode }) {
  const users = useData("users");
  const [authId, setAuthId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let off: (() => void) | undefined;
    let alive = true;
    void getSupabase().then(async (sb) => {
      const { data } = await sb.auth.getSession();
      if (!alive) return;
      setAuthId(data.session?.user.id ?? null);
      setLoading(false);
      const sub = sb.auth.onAuthStateChange((_e, session) => setAuthId(session?.user.id ?? null));
      off = () => sub.data.subscription.unsubscribe();
    });
    return () => {
      alive = false;
      off?.();
    };
  }, []);

  const user = useMemo(() => {
    if (!authId) return null;
    const u = users.find((x) => x.id === authId);
    return u && !u.blocked ? u : null;
  }, [authId, users]);

  const login = useCallback(async (email: string, password: string) => {
    const sb = await getSupabase();
    const { error } = await sb.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
    if (error) return { ok: false, error: /confirm/i.test(error.message) ? "Please confirm your email first (check your inbox)." : "Incorrect email or password" };
    await db.refresh();
    return { ok: true };
  }, []);

  const register = useCallback(async (name: string, email: string, phone: string, password: string) => {
    const sb = await getSupabase();
    const { data, error } = await sb.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: { data: { name: name.trim(), phone: phone.trim() } },
    });
    if (error) return { ok: false, error: error.message };
    if (!data.session) return { ok: true, notice: "Account created. Check your email to confirm it, then sign in." };
    await db.refresh();
    return { ok: true };
  }, []);

  const logout = useCallback(() => {
    void getSupabase().then(async (sb) => {
      await sb.auth.signOut();
      await db.refresh();
    });
  }, []);

  const updateProfile = useCallback(
    async (patch: Partial<Pick<User, "name" | "phone">>) => {
      if (!user) return { ok: false, error: "Not signed in" };
      await db.patch("users", user.id, patch);
      return { ok: true };
    },
    [user],
  );

  const changePassword = useCallback(
    async (current: string, next: string) => {
      if (!user) return { ok: false, error: "Not signed in" };
      const sb = await getSupabase();
      const check = await sb.auth.signInWithPassword({ email: user.email, password: current });
      if (check.error) return { ok: false, error: "Current password is incorrect" };
      const { error } = await sb.auth.updateUser({ password: next });
      return error ? { ok: false, error: error.message } : { ok: true };
    },
    [user],
  );

  const value: AuthContextValue = {
    user,
    loading,
    isAdmin: !!user && ROLE_RANK[user.role] >= ROLE_RANK.admin,
    isSuperAdmin: !!user && user.role === "super_admin",
    isStaffOrAbove: !!user && ROLE_RANK[user.role] >= ROLE_RANK.staff,
    login,
    register,
    logout,
    updateProfile,
    changePassword,
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  return CLOUD_MODE ? <CloudAuthProvider>{children}</CloudAuthProvider> : <LocalAuthProvider>{children}</LocalAuthProvider>;
}
