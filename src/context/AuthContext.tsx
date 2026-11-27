import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, isFirebaseConfigured } from '../services/firebase';
import { fetchUserProfile, logoutUser } from '../services/authService';
import { DEMO_ADMIN_UID, DEMO_USER_UID, demoStore } from '../services/demoStore';
import { UserProfile } from '../types';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  isDemoMode: boolean;
  isAdmin: boolean;
  setUser: React.Dispatch<React.SetStateAction<UserProfile | null>>;
  signInDemoAccount: (role: 'user' | 'admin') => void;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const isDemoMode = !isFirebaseConfigured;

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      const syncDemoUser = () => {
        const uid = demoStore.getCurrentUid();
        const found = uid ? demoStore.getUserByUid(uid) : undefined;
        setUser(found && !found.disabled ? found : null);
        setLoading(false);
      };
      syncDemoUser();
      return demoStore.subscribe(syncDemoUser);
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setUser(null);
        setLoading(false);
        return;
      }
      try {
        const profile = await fetchUserProfile(firebaseUser);
        if (profile.disabled) {
          await logoutUser();
          setUser(null);
        } else {
          setUser(profile);
        }
      } catch {
        setUser(null);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const signInDemoAccount = (role: 'user' | 'admin') => {
    const uid = role === 'admin' ? DEMO_ADMIN_UID : DEMO_USER_UID;
    demoStore.setCurrentUid(uid);
    const found = demoStore.getUserByUid(uid) || null;
    setUser(found);
  };

  const logout = async () => {
    await logoutUser();
    setUser(null);
  };

  const refreshProfile = async () => {
    if (!isFirebaseConfigured || !auth?.currentUser) {
      const uid = demoStore.getCurrentUid();
      setUser(uid ? demoStore.getUserByUid(uid) || null : null);
      return;
    }
    const profile = await fetchUserProfile(auth.currentUser);
    setUser(profile);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isDemoMode,
        isAdmin: user?.role === 'admin',
        setUser,
        signInDemoAccount,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
