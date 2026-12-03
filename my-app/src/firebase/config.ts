import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import type { Auth } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';
import { initializeAuth, getAuth } from 'firebase/auth';
// Firebase exposes this helper only in its React Native runtime entry, not its shared TypeScript declarations.
// @ts-expect-error React Native-only Firebase Auth export
import { getReactNativePersistence } from 'firebase/auth';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ==============================
// Firebase Config (.env values)
// ==============================

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY ?? '',
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN ?? '',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? '',
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET ?? '',
  messagingSenderId:
    process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? '',
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID ?? '',
};

// Check if Firebase is configured
export const isFirebaseConfigured =
  Object.values(firebaseConfig).every(Boolean);

if (!isFirebaseConfigured) {
  if (__DEV__) {
    console.warn('Firebase is not configured. App running in demo mode.');
  } else {
    throw new Error(
      'Firebase is not configured. Set the EXPO_PUBLIC_FIREBASE_* variables for this production build.'
    );
  }
}

// ==============================
// Initialize Firebase App
// ==============================

let app: FirebaseApp | null = null;

if (isFirebaseConfigured) {
  app =
    getApps().length === 0
      ? initializeApp(firebaseConfig)
      : getApps()[0];
}

// ==============================
// Initialize Auth with AsyncStorage persistence
// ==============================

let _auth: Auth | null = null;
let _authInitAttempted = false;

function initAuth() {
  if (!app || _auth || _authInitAttempted) return;
  _authInitAttempted = true;

  if (Platform.OS === 'web') {
    _auth = getAuth(app);
    return;
  }

  try {
    _auth = initializeAuth(app, {
      persistence: getReactNativePersistence(AsyncStorage),
    });
  } catch {
    // Already initialized — get existing instance
    _auth = getAuth(app);
  }
}

export const getAuthInstance = (): Auth | null => {
  initAuth();
  return _auth;
};

// ==============================
// Firestore
// ==============================

export const db: Firestore | null = app
  ? getFirestore(app)
  : null;

export default app;