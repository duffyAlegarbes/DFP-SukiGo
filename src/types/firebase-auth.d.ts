// src/types/firebase-auth.d.ts
declare module 'firebase/auth/react-native' {
  import { Auth, Persistence, User, Unsubscribe } from 'firebase/auth';
  import { AsyncStorageStatic } from '@react-native-async-storage/async-storage';

  export function getReactNativePersistence(storage: AsyncStorageStatic): Persistence;
  export function initializeAuth(app: any, deps: { persistence: Persistence }): Auth;
  
  export function onAuthStateChanged(
    auth: Auth, 
    next: (user: User | null) => any
  ): Unsubscribe;
}