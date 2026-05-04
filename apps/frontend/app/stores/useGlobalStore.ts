import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface Toast {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
}

export interface UserSession {
  sub: string;
  email: string;
  full_name: string;
  department_id: string;
  roles: string[];
}

interface GlobalState {
  toasts: Toast[];
  addToast: (toast: Omit<Toast, 'id'>) => void;
  removeToast: (id: string) => void;
  
  user: UserSession | null;
  setUser: (user: UserSession | null) => void;
}

/**
 * Global Zustand Store
 * Exclusively for app-wide UI state and global session metadata.
 * Do NOT store Server State (React Query) here.
 */
export const useGlobalStore = create<GlobalState>()(
  persist(
    (set) => ({
      toasts: [],
      addToast: (toast) => {
        const id = crypto.randomUUID();
        set((state) => ({
          toasts: [...state.toasts, { ...toast, id }]
        }));
        // Auto remove after 5 seconds
        setTimeout(() => {
          set((state) => ({
            toasts: state.toasts.filter(t => t.id !== id)
          }));
        }, 5000);
      },
      removeToast: (id) => set((state) => ({
        toasts: state.toasts.filter(t => t.id !== id)
      })),
      
      user: null,
      setUser: (user) => set({ user })
    }),
    {
      name: 'kczta-session',
      partialize: (state) => ({ user: state.user }), // Only persist the user object
    }
  )
);
