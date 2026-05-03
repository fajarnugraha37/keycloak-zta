"use client";

import { create } from "zustand";

export interface UserPreferences {
  theme: "light" | "dark";
  sidebarCollapsed: boolean;
}

interface AppState {
  // Global UI
  toast: { message: string; type: "success" | "error" } | null;
  showToast: (message: string, type: "success" | "error") => void;
  clearToast: () => void;

  // User Preferences (truly global — CODE 3.4 tier 2)
  preferences: UserPreferences;
  setTheme: (theme: "light" | "dark") => void;
  toggleSidebar: () => void;

  // Current tenant / active workspace (truly global)
  activeWorkspace: "employee" | "manager" | "finance" | "admin";
  setActiveWorkspace: (ws: "employee" | "manager" | "finance" | "admin") => void;
}

export const useAppStore = create<AppState>((set) => ({
  toast: null,
  showToast: (message, type) => set({ toast: { message, type } }),
  clearToast: () => set({ toast: null }),

  preferences: { theme: "light", sidebarCollapsed: false },
  setTheme: (theme) => set((s) => ({ preferences: { ...s.preferences, theme } })),
  toggleSidebar: () => set((s) => ({ preferences: { ...s.preferences, sidebarCollapsed: !s.preferences.sidebarCollapsed } })),

  activeWorkspace: "employee",
  setActiveWorkspace: (ws) => set({ activeWorkspace: ws }),
}));
