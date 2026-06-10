import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User } from '../types';

const mockUsers: User[] = [
  { id: 'p1', username: 'player1', password: '123456', role: 'player', name: '张三', phone: '13800001111' },
  { id: 'h1', username: 'host1', password: '123456', role: 'host', name: '李四', phone: '13800002222' },
  { id: 'm1', username: 'manager1', password: '123456', role: 'manager', name: '王五', phone: '13800003333' },
  { id: 'f1', username: 'finance1', password: '123456', role: 'finance', name: '赵六', phone: '13800004444' },
];

interface AuthState {
  currentUser: User | null;
  isAuthenticated: boolean;
}

interface AuthActions {
  login: (username: string, password: string) => boolean;
  setUser: (user: User | null) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState & AuthActions>()(
  persist(
    (set) => ({
      currentUser: null,
      isAuthenticated: false,
      login: (username: string, password: string) => {
        const found = mockUsers.find(
          (u) => u.username === username && u.password === password
        );
        if (found) {
          set({ currentUser: found, isAuthenticated: true });
          return true;
        }
        return false;
      },
      setUser: (user: User | null) => {
        set({ currentUser: user, isAuthenticated: !!user });
      },
      logout: () => {
        set({ currentUser: null, isAuthenticated: false });
      },
    }),
    {
      name: 'mystery-auth',
    }
  )
);
