/**
 * Authentication state (Zustand).
 * Holds the current user, login/unlock state, and app-lock timer.
 */

import { create } from "zustand";

import { verifyPin } from "@/lib/pin";
import { getUserByUsername, writeAuditLog } from "@/db";

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isUnlocked: boolean;
  failedAttempts: number;
  isLockedOut: boolean;
  lockoutUntil: number | null;

  login: (username: string, pin: string) => Promise<boolean>;
  verifyUnlock: (pin: string) => Promise<boolean>;
  logout: () => void;
  recordFailedAttempt: () => void;
  resetAttempts: () => void;
  setLockedOut: (until: number | null) => void;
}

export interface User {
  id: string;
  username: string;
  role: "admin" | "cashier";
  pinHash: string | null;
  isActive: boolean;
}

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isAuthenticated: false,
  isUnlocked: false,
  failedAttempts: 0,
  isLockedOut: false,
  lockoutUntil: null,

  login: async (username, pin) => {
    const state = get();
    if (state.isLockedOut && state.lockoutUntil && Date.now() < state.lockoutUntil) {
      return false;
    }

    const user = await getUserByUsername(username);
    if (!user || !user.isActive) {
      get().recordFailedAttempt();
      await writeAuditLog({
        userId: null,
        action: "login_failed",
        entityType: "user",
        entityId: null,
        metadata: { username, reason: "user_not_found_or_inactive" },
      });
      return false;
    }

    const ok = user.pinHash ? await verifyPin(pin, user.pinHash) : false;
    if (!ok) {
      get().recordFailedAttempt();
      await writeAuditLog({
        userId: user.id,
        action: "login_failed",
        entityType: "user",
        entityId: user.id,
        metadata: { username, reason: "invalid_pin" },
      });
      return false;
    }

    get().resetAttempts();
    set({
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        pinHash: user.pinHash,
        isActive: user.isActive,
      },
      isAuthenticated: true,
      isUnlocked: true,
    });
    await writeAuditLog({
      userId: user.id,
      action: "login",
      entityType: "user",
      entityId: user.id,
    });
    return true;
  },

  verifyUnlock: async (pin) => {
    const state = get();
    if (!state.user) return false;
    const ok = await verifyPin(pin, state.user.pinHash as string);
    if (ok) {
      set({ isUnlocked: true });
    }
    return ok;
  },

  logout: () => {
    set({ user: null, isAuthenticated: false, isUnlocked: false, failedAttempts: 0, lockoutUntil: null });
  },

  recordFailedAttempt: () => {
    const state = get();
    const next = state.failedAttempts + 1;
    set({ failedAttempts: next });
    if (next >= MAX_FAILED_ATTEMPTS) {
      set({ isLockedOut: true, lockoutUntil: Date.now() + LOCKOUT_MS });
    }
  },

  resetAttempts: () => {
    set({ failedAttempts: 0 });
  },

  setLockedOut: (until) => {
    set({ isLockedOut: !!until, lockoutUntil: until });
  },
}));
