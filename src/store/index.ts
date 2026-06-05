import { create } from 'zustand';
import type { User, Material, Chapter, ReviewRecord, VersionSnapshot, Authorization } from '../../shared/types';
import { authAPI } from '../api';

interface AppState {
  user: User | null;
  isAuthenticated: boolean;
  loading: boolean;
  materials: Material[];
  chapters: Chapter[];
  reviews: ReviewRecord[];
  versions: VersionSnapshot[];
  authorizations: Authorization[];

  setUser: (user: User | null) => void;
  setLoading: (loading: boolean) => void;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
  checkAuth: () => void;

  setMaterials: (materials: Material[]) => void;
  setChapters: (chapters: Chapter[]) => void;
  setReviews: (reviews: ReviewRecord[]) => void;
  setVersions: (versions: VersionSnapshot[]) => void;
  setAuthorizations: (authorizations: Authorization[]) => void;
}

export const useAppStore = create<AppState>((set) => ({
  user: null,
  isAuthenticated: false,
  loading: false,
  materials: [],
  chapters: [],
  reviews: [],
  versions: [],
  authorizations: [],

  setUser: (user) => set({ user, isAuthenticated: !!user }),
  setLoading: (loading) => set({ loading }),

  login: async (username, password) => {
    set({ loading: true });
    try {
      const response = await authAPI.login(username, password);
      if (response.success) {
        authAPI.setAuth(response.data);
        set({ user: response.data.user, isAuthenticated: true, loading: false });
      } else {
        set({ loading: false });
        throw new Error(response.error || '登录失败');
      }
    } catch (error: any) {
      set({ loading: false });
      throw error.response?.data?.error || error.message;
    }
  },

  logout: () => {
    authAPI.logout();
    set({ user: null, isAuthenticated: false });
  },

  checkAuth: () => {
    const user = authAPI.getCurrentUser();
    if (user) {
      set({ user, isAuthenticated: true });
    }
  },

  setMaterials: (materials) => set({ materials }),
  setChapters: (chapters) => set({ chapters }),
  setReviews: (reviews) => set({ reviews }),
  setVersions: (versions) => set({ versions }),
  setAuthorizations: (authorizations) => set({ authorizations }),
}));
