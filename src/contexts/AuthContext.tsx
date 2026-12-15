import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signInWithPopup,
  signOut,
  type ConfirmationResult,
  type User,
} from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import {
  checkIsAdminUser,
  ensureCustomerProfile,
  fetchCustomerAddresses,
} from '../services/firestoreService';
import type { CustomerProfile, SavedAddress } from '../types/order';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  profile: CustomerProfile | null;
  addresses: SavedAddress[];
  signInWithGoogle: () => Promise<void>;
  sendPhoneOtp: (
    phoneNumberE164: string,
    recaptchaContainerId: string
  ) => Promise<ConfirmationResult>;
  signOutUser: () => Promise<void>;
  refreshCustomerData: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);

  const loadCustomerData = async (currentUser: User) => {
    try {
      const [adminFlag, prof, addrList] = await Promise.all([
        checkIsAdminUser(
          currentUser.uid,
          currentUser.email,
          currentUser.emailVerified
        ),
        ensureCustomerProfile(currentUser.uid, {
          fullName:
            currentUser.displayName ||
            (currentUser.phoneNumber ? 'Phone Customer' : 'Nanban Customer'),
          phone: currentUser.phoneNumber || '',
          email: currentUser.email || '',
        }),
        fetchCustomerAddresses(currentUser.uid),
      ]);
      setIsAdmin(adminFlag);
      setProfile(prof);
      setAddresses(addrList);
    } catch {
      setIsAdmin(false);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        await loadCustomerData(nextUser);
      } else {
        setIsAdmin(false);
        setProfile(null);
        setAddresses([]);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const signInWithGoogle = async () => {
    await signInWithPopup(auth, googleProvider);
  };

  const sendPhoneOtp = async (
    phoneNumberE164: string,
    recaptchaContainerId: string
  ): Promise<ConfirmationResult> => {
    const existingVerifier = (
      window as unknown as { __nakRecaptcha?: RecaptchaVerifier }
    ).__nakRecaptcha;
    if (existingVerifier) {
      try {
        existingVerifier.clear();
      } catch {
        // Ignore clear errors
      }
    }
    const verifier = new RecaptchaVerifier(auth, recaptchaContainerId, {
      size: 'invisible',
    });
    (
      window as unknown as { __nakRecaptcha?: RecaptchaVerifier }
    ).__nakRecaptcha = verifier;
    return signInWithPhoneNumber(auth, phoneNumberE164, verifier);
  };

  const signOutUser = async () => {
    await signOut(auth);
  };

  const refreshCustomerData = async () => {
    if (user) {
      await loadCustomerData(user);
    }
  };

  const getIdToken = async () => {
    if (!auth.currentUser) return null;
    return auth.currentUser.getIdToken();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        isAdmin,
        profile,
        addresses,
        signInWithGoogle,
        sendPhoneOtp,
        signOutUser,
        refreshCustomerData,
        getIdToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
