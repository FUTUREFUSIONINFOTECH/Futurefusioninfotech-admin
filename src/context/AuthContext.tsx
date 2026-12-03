import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  BOOTSTRAP_ADMIN_EMAIL,
  OperationType,
  auth,
  db,
  googleAuthProvider,
  handleFirestoreError,
} from '../lib/firebase';
import {
  ROLE_PERMISSIONS,
  RolePermissionSet,
  UserProfile,
  UserRole,
  resolveLoginEmail,
} from '../types/domain';

export interface CredentialAuthResult {
  ok: boolean;
  error?: string;
  providerNotEnabled?: boolean;
  needsVerification?: boolean;
}

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  role: UserRole;
  permissions: RolePermissionSet;
  isStaff: boolean;
  isAdmin: boolean;
  emailVerified: boolean;
  loading: boolean;
  authError: string | null;
  clearAuthError: () => void;
  signInWithGoogle: () => Promise<void>;
  signInWithCredentials: (identifier: string, password: string) => Promise<CredentialAuthResult>;
  registerWithCredentials: (
    identifier: string,
    password: string,
    displayName: string
  ) => Promise<CredentialAuthResult>;
  sendPasswordReset: (identifier: string) => Promise<CredentialAuthResult>;
  resendVerificationEmail: () => Promise<CredentialAuthResult>;
  refreshAuthSession: () => Promise<boolean>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function mapFirebaseAuthError(err: any): {
  message: string;
  providerNotEnabled?: boolean;
} {
  const code = err?.code || '';
  if (code === 'auth/operation-not-allowed' || code === 'auth/configuration-not-found') {
    return {
      providerNotEnabled: true,
      message:
        'Email/Password sign-in is not yet enabled in Firebase Console (Authentication -> Sign-in method -> Email/Password). Enable it there or use Google Sign-In below.',
    };
  }
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found'
  ) {
    return { message: 'Invalid username/email or password. Please check your credentials.' };
  }
  if (code === 'auth/email-already-in-use') {
    return { message: 'An account with this email/username already exists. Please sign in instead.' };
  }
  if (code === 'auth/weak-password') {
    return { message: 'Password must be at least 6 characters long.' };
  }
  if (code === 'auth/invalid-email') {
    return { message: 'Please enter a valid username or email address.' };
  }
  if (code === 'auth/too-many-requests') {
    return { message: 'Too many login attempts. Please wait a moment and try again.' };
  }
  return { message: err?.message || 'Authentication failed. Please try again.' };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [emailVerified, setEmailVerified] = useState(false);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  async function syncUserProfile(user: User | null) {
    setFirebaseUser(user);
    setAuthError(null);
    if (!user) {
      setProfile(null);
      setEmailVerified(false);
      setLoading(false);
      return;
    }

    setEmailVerified(Boolean(user.emailVerified));

    // Firestore security rules require email_verified == true for user profile creation and PII reads.
    if (!user.emailVerified) {
      setProfile(null);
      setLoading(false);
      return;
    }

    try {
      const userRef = doc(db, 'users', user.uid);
      let snap;
      try {
        snap = await getDoc(userRef);
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
      }

      const isBootstrap =
        user.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL && user.emailVerified;

      if (!snap || !snap.exists()) {
        const initialRole: UserRole = isBootstrap ? 'super_admin' : 'customer';
        const newProfile: UserProfile = {
          uid: user.uid,
          email: user.email || '',
          displayName: user.displayName || user.email?.split('@')[0] || 'User',
          role: initialRole,
          department: isBootstrap ? 'Executive' : 'Client',
          phone: '',
          status: 'active',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        try {
          await setDoc(userRef, newProfile);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}`);
        }
        setProfile({ ...newProfile, id: user.uid });
      } else {
        const data = snap.data() as UserProfile;
        if (isBootstrap && data.role !== 'super_admin') {
          try {
            await updateDoc(userRef, {
              role: 'super_admin',
              updatedAt: serverTimestamp(),
            });
            data.role = 'super_admin';
          } catch (err) {
            console.warn('Could not sync bootstrap role:', err);
          }
        }
        setProfile({ ...data, id: snap.id });
      }
    } catch (err: any) {
      setAuthError(err?.message || 'Unable to synchronize user profile.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      syncUserProfile(user);
    });
    return () => unsub();
  }, []);

  const signInWithGoogle = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (err: any) {
      setAuthError(err?.message || 'Google sign-in failed. Please try again.');
    }
  };

  const signInWithCredentials = async (
    identifier: string,
    password: string
  ): Promise<CredentialAuthResult> => {
    setAuthError(null);
    const resolvedEmail = resolveLoginEmail(identifier);
    if (!resolvedEmail || !password) {
      const msg = 'Please enter both username/email and password.';
      setAuthError(msg);
      return { ok: false, error: msg };
    }
    try {
      const cred = await signInWithEmailAndPassword(auth, resolvedEmail, password);
      if (!cred.user.emailVerified) {
        return { ok: true, needsVerification: true };
      }
      return { ok: true };
    } catch (err: any) {
      const mapped = mapFirebaseAuthError(err);
      setAuthError(mapped.message);
      return {
        ok: false,
        error: mapped.message,
        providerNotEnabled: mapped.providerNotEnabled,
      };
    }
  };

  const registerWithCredentials = async (
    identifier: string,
    password: string,
    displayName: string
  ): Promise<CredentialAuthResult> => {
    setAuthError(null);
    const resolvedEmail = resolveLoginEmail(identifier);
    if (!resolvedEmail || password.length < 6) {
      const msg = 'Please provide a valid email/username and password (at least 6 characters).';
      setAuthError(msg);
      return { ok: false, error: msg };
    }
    try {
      const cred = await createUserWithEmailAndPassword(auth, resolvedEmail, password);
      if (displayName.trim()) {
        await updateProfile(cred.user, { displayName: displayName.trim() }).catch(() => {});
      }
      await sendEmailVerification(cred.user).catch(() => {});
      return { ok: true, needsVerification: !cred.user.emailVerified };
    } catch (err: any) {
      const mapped = mapFirebaseAuthError(err);
      setAuthError(mapped.message);
      return {
        ok: false,
        error: mapped.message,
        providerNotEnabled: mapped.providerNotEnabled,
      };
    }
  };

  const sendPasswordReset = async (identifier: string): Promise<CredentialAuthResult> => {
    setAuthError(null);
    const resolvedEmail = resolveLoginEmail(identifier);
    if (!resolvedEmail) {
      const msg = 'Enter your registered email or username to receive a password reset link.';
      setAuthError(msg);
      return { ok: false, error: msg };
    }
    try {
      await sendPasswordResetEmail(auth, resolvedEmail);
      return { ok: true };
    } catch (err: any) {
      const mapped = mapFirebaseAuthError(err);
      setAuthError(mapped.message);
      return { ok: false, error: mapped.message, providerNotEnabled: mapped.providerNotEnabled };
    }
  };

  const resendVerificationEmail = async (): Promise<CredentialAuthResult> => {
    if (!auth.currentUser) {
      return { ok: false, error: 'Please sign in first.' };
    }
    try {
      await sendEmailVerification(auth.currentUser);
      return { ok: true };
    } catch (err: any) {
      return { ok: false, error: err?.message || 'Unable to send verification email right now.' };
    }
  };

  const refreshAuthSession = async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    await auth.currentUser.getIdToken(true);
    await syncUserProfile(auth.currentUser);
    return Boolean(auth.currentUser.emailVerified);
  };

  const signOut = async () => {
    await firebaseSignOut(auth);
    setProfile(null);
    setEmailVerified(false);
  };

  const role: UserRole = profile?.role || 'customer';
  const permissions = ROLE_PERMISSIONS[role];
  const isAdmin =
    role === 'super_admin' ||
    (firebaseUser?.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL && Boolean(firebaseUser?.emailVerified));
  const isStaff = isAdmin || role !== 'customer';

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        role,
        permissions,
        isStaff,
        isAdmin,
        emailVerified,
        loading,
        authError,
        clearAuthError: () => setAuthError(null),
        signInWithGoogle,
        signInWithCredentials,
        registerWithCredentials,
        sendPasswordReset,
        resendVerificationEmail,
        refreshAuthSession,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
