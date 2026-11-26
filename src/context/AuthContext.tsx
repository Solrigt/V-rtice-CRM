import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase.ts';
import {
  syncUserProfileOnAuth,
  updateUserProfileDetails,
  type UserProfileRecord,
} from '../lib/userProfile.ts';
import { useLanguage } from './LanguageContext.tsx';

type AuthErrorKey =
  | 'popupClosed'
  | 'popupBlocked'
  | 'genericError'
  | 'invalidCredentials'
  | 'emailInUse'
  | 'weakPassword'
  | 'invalidEmail'
  | 'tooManyRequests'
  | 'operationNotAllowed';

export interface RegisterInput {
  displayName: string;
  companyName?: string;
  email: string;
  password: string;
}

interface AuthContextValue {
  user: User | null;
  profile: UserProfileRecord | null;
  loading: boolean;
  signingIn: boolean;
  signingInMethod: 'google' | 'password' | 'register' | 'reset' | null;
  authError: string | null;
  authNotice: string | null;
  emailAuthNotEnabled: boolean;
  loginWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (input: RegisterInput) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<boolean>;
  updateProfileInfo: (input: {
    displayName: string;
    companyName: string;
    jobTitle: string;
  }) => Promise<void>;
  clearAuthFeedback: () => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function extractFirebaseAuthCode(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    return String((error as { code: string }).code);
  }
  return '';
}

function mapAuthErrorCode(code: string): AuthErrorKey {
  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'popupClosed';
    case 'auth/popup-blocked':
      return 'popupBlocked';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'invalidCredentials';
    case 'auth/email-already-in-use':
      return 'emailInUse';
    case 'auth/weak-password':
      return 'weakPassword';
    case 'auth/invalid-email':
      return 'invalidEmail';
    case 'auth/too-many-requests':
      return 'tooManyRequests';
    case 'auth/operation-not-allowed':
      return 'operationNotAllowed';
    default:
      return 'genericError';
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const { t } = useLanguage();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfileRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [signingInMethod, setSigningInMethod] = useState<
    'google' | 'password' | 'register' | 'reset' | null
  >(null);
  const [authErrorKey, setAuthErrorKey] = useState<AuthErrorKey | null>(null);
  const [authNoticeKey, setAuthNoticeKey] = useState<'resetSent' | null>(null);

  // Prevents onAuthStateChanged from racing with an in-progress registration profile creation
  const registrationInProgressRef = useRef(false);

  const clearAuthFeedback = useCallback(() => {
    setAuthErrorKey(null);
    setAuthNoticeKey(null);
  }, []);

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!active) return;

      if (!firebaseUser) {
        setUser(null);
        setProfile(null);
        setLoading(false);
        return;
      }

      if (registrationInProgressRef.current) {
        return;
      }

      setUser(firebaseUser);
      try {
        const syncedProfile = await syncUserProfileOnAuth(firebaseUser);
        if (active) {
          setProfile(syncedProfile);
        }
      } catch (err) {
        console.error('Failed to sync Firestore user profile:', err);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const loginWithGoogle = async () => {
    setSigningInMethod('google');
    setAuthErrorKey(null);
    setAuthNoticeKey(null);
    try {
      const credential = await signInWithPopup(auth, googleAuthProvider);
      const synced = await syncUserProfileOnAuth(credential.user, {
        authProvider: 'google',
      });
      setProfile(synced);
    } catch (error: unknown) {
      const code = extractFirebaseAuthCode(error);
      setAuthErrorKey(mapAuthErrorCode(code));
    } finally {
      setSigningInMethod(null);
    }
  };

  const loginWithEmail = async (email: string, password: string) => {
    setSigningInMethod('password');
    setAuthErrorKey(null);
    setAuthNoticeKey(null);
    try {
      const credential = await signInWithEmailAndPassword(
        auth,
        email.trim().toLowerCase(),
        password
      );
      const synced = await syncUserProfileOnAuth(credential.user, {
        authProvider: 'password',
      });
      setProfile(synced);
    } catch (error: unknown) {
      const code = extractFirebaseAuthCode(error);
      setAuthErrorKey(mapAuthErrorCode(code));
    } finally {
      setSigningInMethod(null);
    }
  };

  const registerWithEmail = async (input: RegisterInput) => {
    setSigningInMethod('register');
    setAuthErrorKey(null);
    setAuthNoticeKey(null);
    registrationInProgressRef.current = true;
    try {
      const normalizedEmail = input.email.trim().toLowerCase();
      const trimmedName = input.displayName.trim();
      const trimmedCompany = (input.companyName || '').trim();

      const credential = await createUserWithEmailAndPassword(
        auth,
        normalizedEmail,
        input.password
      );

      await updateProfile(credential.user, { displayName: trimmedName });
      // Refresh the ID token so backend API routes immediately receive the name claim
      await credential.user.getIdToken(true);

      const createdProfile = await syncUserProfileOnAuth(credential.user, {
        authProvider: 'password',
        displayName: trimmedName,
        companyName: trimmedCompany,
      });

      setProfile(createdProfile);
      setUser(credential.user);
      setLoading(false);
    } catch (error: unknown) {
      const code = extractFirebaseAuthCode(error);
      setAuthErrorKey(mapAuthErrorCode(code));
    } finally {
      registrationInProgressRef.current = false;
      setSigningInMethod(null);
    }
  };

  const sendPasswordReset = async (email: string): Promise<boolean> => {
    setSigningInMethod('reset');
    setAuthErrorKey(null);
    setAuthNoticeKey(null);
    try {
      await sendPasswordResetEmail(auth, email.trim().toLowerCase());
      setAuthNoticeKey('resetSent');
      return true;
    } catch (error: unknown) {
      const code = extractFirebaseAuthCode(error);
      if (code === 'auth/user-not-found') {
        // Avoid user enumeration: show same confirmation notice
        setAuthNoticeKey('resetSent');
        return true;
      }
      setAuthErrorKey(mapAuthErrorCode(code));
      return false;
    } finally {
      setSigningInMethod(null);
    }
  };

  const updateProfileInfo = async (input: {
    displayName: string;
    companyName: string;
    jobTitle: string;
  }) => {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      throw new Error('No authenticated user.');
    }

    const updated = await updateUserProfileDetails(currentUser.uid, input);
    if (currentUser.displayName !== updated.displayName) {
      await updateProfile(currentUser, { displayName: updated.displayName });
      await currentUser.getIdToken(true);
    }

    setProfile((prev) =>
      prev
        ? {
            ...prev,
            displayName: updated.displayName,
            companyName: updated.companyName,
            jobTitle: updated.jobTitle,
            updatedAt: new Date().toISOString(),
          }
        : prev
    );
  };

  const logout = async () => {
    setAuthErrorKey(null);
    setAuthNoticeKey(null);
    setProfile(null);
    await signOut(auth);
  };

  const authError = authErrorKey ? t.auth[authErrorKey] : null;
  const authNotice = authNoticeKey ? t.auth[authNoticeKey] : null;
  const emailAuthNotEnabled = authErrorKey === 'operationNotAllowed';
  const signingIn = signingInMethod !== null;

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        signingIn,
        signingInMethod,
        authError,
        authNotice,
        emailAuthNotEnabled,
        loginWithGoogle,
        loginWithEmail,
        registerWithEmail,
        sendPasswordReset,
        updateProfileInfo,
        clearAuthFeedback,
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
