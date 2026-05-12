

import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import AsyncStorage from "@react-native-async-storage/async-storage";

// THE FIX: Import from the underlying @firebase/auth package
// @ts-ignore
import { initializeAuth, getReactNativePersistence } from '@firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyCIfywkuwq3-UNdRPVjDhD12hE0360fLOE",
  authDomain: "sukigo-2c4fb.firebaseapp.com",
  projectId: "sukigo-2c4fb",
  storageBucket: "sukigo-2c4fb.firebasestorage.app",
  messagingSenderId: "146331296426",
  appId: "1:146331296426:web:95c7c6e963557a95c4a6d3"
};

const app = initializeApp(firebaseConfig);

// Initialize Auth with persistence using AsyncStorage
export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage)
});

export const db = getFirestore(app);