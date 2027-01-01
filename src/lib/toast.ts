/**
 * Toast notification state (Zustand).
 * Toasts appear at the top of the screen with auto-dismiss.
 */

import { create } from "zustand";

export interface Toast {
  id: string;
  message: string;
  type: "success" | "warning" | "error" | "info";
  duration?: number;
}

interface ToastState {
  toasts: Toast[];
  show: (toast: Omit<Toast, "id">) => string;
  hide: (id: string) => void;
  clear: () => void;
}

const DEFAULT_DURATION = 4000;

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],

  show: (toast) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    set((state) => ({
      toasts: [...state.toasts.filter((t) => t.type === toast.type || t.type !== "info"), { ...toast, id }],
    }));
    // Auto-dismiss.
    setTimeout(() => {
      set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
    }, toast.duration ?? DEFAULT_DURATION);
    return id;
  },

  hide: (id) => {
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
  },

  clear: () => {
    set({ toasts: [] });
  },
}));
