import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface AppState {
  activeRole: 'buyer' | 'seller'; // Current view
  user: any | null;
  setUser: (userData: any) => void;
  setActiveRole: (role: 'buyer' | 'seller') => void;
  logout: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      activeRole: 'buyer',
      user: null,
      setUser: (userData) => set({ 
        user: userData, 
        activeRole: userData?.activeRole || 'buyer' 
      }),
      setActiveRole: (role) => set({ activeRole: role }),
      logout: () => {
        set({ user: null, activeRole: 'buyer' });
        AsyncStorage.removeItem('suki-storage');
      },
    }),
    { name: 'suki-storage', storage: createJSONStorage(() => AsyncStorage) }
  )
);