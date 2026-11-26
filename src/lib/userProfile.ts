import type { User } from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase.ts';

export type AuthProviderKind = 'password' | 'google';

export interface UserProfileRecord {
  uid: string;
  email: string;
  displayName: string;
  companyName: string;
  jobTitle: string;
  authProvider: AuthProviderKind;
  photoUrl: string;
  createdAt: string | null;
  updatedAt: string | null;
  lastLoginAt: string | null;
}

// Schema boundaries synchronized verbatim with firebase-blueprint.json
export const USER_PROFILE_LIMITS = {
  UID_MAX: 128,
  EMAIL_MIN: 3,
  EMAIL_MAX: 180,
  DISPLAY_NAME_MIN: 1,
  DISPLAY_NAME_MAX: 120,
  COMPANY_NAME_MAX: 160,
  JOB_TITLE_MAX: 120,
  PHOTO_URL_MAX: 500,
  EMAIL_REGEX: /^[^@\s]+@[^@\s]+\.[^@\s]+$/,
  UID_REGEX: /^[a-zA-Z0-9_-]+$/,
} as const;

function sanitizeText(value: string | null | undefined, maxLength: number): string {
  return (value ?? '').trim().slice(0, maxLength);
}

function sanitizeDisplayName(
  preferred: string | null | undefined,
  email: string
): string {
  const cleaned = sanitizeText(preferred, USER_PROFILE_LIMITS.DISPLAY_NAME_MAX);
  if (cleaned.length >= USER_PROFILE_LIMITS.DISPLAY_NAME_MIN) {
    return cleaned;
  }
  const fallback = email.split('@')[0]?.trim() || 'User';
  return fallback.slice(0, USER_PROFILE_LIMITS.DISPLAY_NAME_MAX);
}

function sanitizePhotoUrl(url: string | null | undefined): string {
  const trimmed = (url ?? '').trim();
  if (!trimmed || trimmed.length > USER_PROFILE_LIMITS.PHOTO_URL_MAX) {
    return '';
  }
  return trimmed.startsWith('https://') ? trimmed : '';
}

function timestampToIso(value: unknown): string | null {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (
    typeof value === 'object' &&
    value !== null &&
    'toDate' in value &&
    typeof (value as { toDate: () => Date }).toDate === 'function'
  ) {
    try {
      return (value as { toDate: () => Date }).toDate().toISOString();
    } catch {
      return null;
    }
  }
  return null;
}

function detectAuthProvider(
  user: User,
  explicit?: AuthProviderKind
): AuthProviderKind {
  if (explicit) return explicit;
  const hasGoogle = user.providerData.some(
    (provider) => provider.providerId === 'google.com'
  );
  return hasGoogle ? 'google' : 'password';
}

function normalizeSnapshotData(
  uid: string,
  data: Record<string, unknown>,
  fallbackEmail: string,
  fallbackProvider: AuthProviderKind
): UserProfileRecord {
  const email =
    typeof data.email === 'string' && data.email ? data.email : fallbackEmail;
  return {
    uid,
    email,
    displayName: sanitizeDisplayName(
      typeof data.displayName === 'string' ? data.displayName : null,
      email
    ),
    companyName:
      typeof data.companyName === 'string'
        ? sanitizeText(data.companyName, USER_PROFILE_LIMITS.COMPANY_NAME_MAX)
        : '',
    jobTitle:
      typeof data.jobTitle === 'string'
        ? sanitizeText(data.jobTitle, USER_PROFILE_LIMITS.JOB_TITLE_MAX)
        : '',
    authProvider:
      data.authProvider === 'google' || data.authProvider === 'password'
        ? data.authProvider
        : fallbackProvider,
    photoUrl: sanitizePhotoUrl(
      typeof data.photoUrl === 'string' ? data.photoUrl : ''
    ),
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
    lastLoginAt: timestampToIso(data.lastLoginAt),
  };
}

export async function syncUserProfileOnAuth(
  user: User,
  options?: {
    authProvider?: AuthProviderKind;
    displayName?: string;
    companyName?: string;
    jobTitle?: string;
  }
): Promise<UserProfileRecord> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const email = sanitizeText(user.email, USER_PROFILE_LIMITS.EMAIL_MAX);
  const authProvider = detectAuthProvider(user, options?.authProvider);

  if (!email || !USER_PROFILE_LIMITS.EMAIL_REGEX.test(email)) {
    throw new Error('Authenticated user does not have a valid email address.');
  }

  let existingSnap;
  try {
    existingSnap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const resolvedDisplayName = sanitizeDisplayName(
    options?.displayName ?? user.displayName,
    email
  );
  const resolvedPhotoUrl = sanitizePhotoUrl(user.photoURL);

  if (!existingSnap.exists()) {
    const newDoc = {
      uid: user.uid,
      email,
      displayName: resolvedDisplayName,
      companyName: sanitizeText(
        options?.companyName,
        USER_PROFILE_LIMITS.COMPANY_NAME_MAX
      ),
      jobTitle: sanitizeText(options?.jobTitle, USER_PROFILE_LIMITS.JOB_TITLE_MAX),
      authProvider,
      photoUrl: resolvedPhotoUrl,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      lastLoginAt: serverTimestamp(),
    };

    try {
      await setDoc(ref, newDoc);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }

    const nowIso = new Date().toISOString();
    return {
      uid: user.uid,
      email,
      displayName: newDoc.displayName,
      companyName: newDoc.companyName,
      jobTitle: newDoc.jobTitle,
      authProvider,
      photoUrl: newDoc.photoUrl,
      createdAt: nowIso,
      updatedAt: nowIso,
      lastLoginAt: nowIso,
    };
  }

  const existingData = existingSnap.data() as Record<string, unknown>;
  const keptDisplayName =
    typeof existingData.displayName === 'string' &&
    existingData.displayName.trim().length > 0
      ? sanitizeText(
          existingData.displayName,
          USER_PROFILE_LIMITS.DISPLAY_NAME_MAX
        )
      : resolvedDisplayName;

  const loginSyncPayload = {
    email,
    displayName: options?.displayName
      ? sanitizeDisplayName(options.displayName, email)
      : keptDisplayName,
    photoUrl: resolvedPhotoUrl || sanitizePhotoUrl(
      typeof existingData.photoUrl === 'string' ? existingData.photoUrl : ''
    ),
    updatedAt: serverTimestamp(),
    lastLoginAt: serverTimestamp(),
  };

  try {
    await updateDoc(ref, loginSyncPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  const normalized = normalizeSnapshotData(
    user.uid,
    existingData,
    email,
    authProvider
  );
  const nowIso = new Date().toISOString();
  return {
    ...normalized,
    email: loginSyncPayload.email,
    displayName: loginSyncPayload.displayName,
    photoUrl: loginSyncPayload.photoUrl,
    updatedAt: nowIso,
    lastLoginAt: nowIso,
  };
}

export async function updateUserProfileDetails(
  uid: string,
  input: {
    displayName: string;
    companyName: string;
    jobTitle: string;
  }
): Promise<{ displayName: string; companyName: string; jobTitle: string }> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  const displayName = sanitizeText(
    input.displayName,
    USER_PROFILE_LIMITS.DISPLAY_NAME_MAX
  );
  if (displayName.length < USER_PROFILE_LIMITS.DISPLAY_NAME_MIN) {
    throw new Error('Display name is required.');
  }

  const companyName = sanitizeText(
    input.companyName,
    USER_PROFILE_LIMITS.COMPANY_NAME_MAX
  );
  const jobTitle = sanitizeText(input.jobTitle, USER_PROFILE_LIMITS.JOB_TITLE_MAX);

  try {
    await updateDoc(ref, {
      displayName,
      companyName,
      jobTitle,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  return { displayName, companyName, jobTitle };
}
