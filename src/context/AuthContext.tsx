import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase.ts';
import { useLanguage } from './LanguageContext.tsx';

type AuthErrorKey = 'popupClosed' | 'popupBlocked' | 'genericError';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  signingIn: boolean;
  authError: string | null;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { t } = useLanguage();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [authErrorKey, setAuthErrorKey] = useState<AuthErrorKey | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const loginWithGoogle = async () => {
    setSigningIn(true);
    setAuthErrorKey(null);
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (error: unknown) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code: string }).code)
          : '';
      if (
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request'
      ) {
        setAuthErrorKey('popupClosed');
      } else if (code === 'auth/popup-blocked') {
        setAuthErrorKey('popupBlocked');
      } else {
        setAuthErrorKey('genericError');
      }
    } finally {
      setSigningIn(false);
    }
  };

  const logout = async () => {
    setAuthErrorKey(null);
    await signOut(auth);
  };

  const authError = authErrorKey ? t.auth[authErrorKey] : null;

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        signingIn,
        authError,
        loginWithGoogle,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
