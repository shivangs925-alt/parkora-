import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile,
  User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from './firebase';
import { demoStore } from './demoStore';
import { UserProfile } from '../types';

export async function fetchUserProfile(firebaseUser: User): Promise<UserProfile> {
  if (!db) {
    throw new Error('Firestore is not initialized.');
  }
  const tokenResult = await firebaseUser.getIdTokenResult();
  const isAdminClaim = tokenResult.claims.admin === true;

  const userRef = doc(db, 'users', firebaseUser.uid);
  const snap = await getDoc(userRef);

  if (snap.exists()) {
    const data = snap.data();
    return {
      uid: firebaseUser.uid,
      fullName: data.fullName || firebaseUser.displayName || 'ParkSmart User',
      email: data.email || firebaseUser.email || '',
      phone: data.phone || '',
      vehicleNumber: data.vehicleNumber || '',
      role: isAdminClaim ? 'admin' : 'user',
      disabled: Boolean(data.disabled),
      createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : String(data.createdAt || new Date().toISOString()),
    };
  }

  const profile: UserProfile = {
    uid: firebaseUser.uid,
    fullName: firebaseUser.displayName || 'ParkSmart User',
    email: firebaseUser.email || '',
    phone: '',
    vehicleNumber: '',
    role: isAdminClaim ? 'admin' : 'user',
    disabled: false,
    createdAt: new Date().toISOString(),
  };

  await setDoc(userRef, {
    uid: profile.uid,
    fullName: profile.fullName,
    email: profile.email,
    phone: profile.phone,
    vehicleNumber: profile.vehicleNumber,
    role: 'user',
    createdAt: serverTimestamp(),
  });

  return profile;
}

export async function loginWithEmail(
  email: string,
  password: string,
  rememberMe: boolean
): Promise<UserProfile> {
  if (!isFirebaseConfigured || !auth) {
    return demoStore.loginDemo(email);
  }

  await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);
  const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
  return fetchUserProfile(credential.user);
}

export async function loginWithGoogle(): Promise<UserProfile> {
  if (!isFirebaseConfigured || !auth) {
    throw new Error('Google Sign-In requires Firebase credentials in .env. Use Demo Sign-In below to explore.');
  }
  const provider = new GoogleAuthProvider();
  const credential = await signInWithPopup(auth, provider);
  return fetchUserProfile(credential.user);
}

export async function registerWithEmail(input: {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  vehicleNumber?: string;
}): Promise<UserProfile> {
  if (!isFirebaseConfigured || !auth || !db) {
    return demoStore.registerDemo({
      fullName: input.fullName,
      email: input.email,
      phone: input.phone,
      vehicleNumber: input.vehicleNumber,
    });
  }

  const credential = await createUserWithEmailAndPassword(auth, input.email.trim(), input.password);
  await updateProfile(credential.user, { displayName: input.fullName.trim() });

  const userRef = doc(db, 'users', credential.user.uid);
  await setDoc(userRef, {
    uid: credential.user.uid,
    fullName: input.fullName.trim(),
    email: input.email.trim().toLowerCase(),
    phone: input.phone.trim(),
    vehicleNumber: (input.vehicleNumber || '').trim().toUpperCase(),
    role: 'user',
    createdAt: serverTimestamp(),
  });

  return fetchUserProfile(credential.user);
}

export async function requestPasswordReset(email: string): Promise<void> {
  if (!isFirebaseConfigured || !auth) {
    return;
  }
  await sendPasswordResetEmail(auth, email.trim());
}

export async function updateCurrentUserProfile(
  uid: string,
  updates: { fullName: string; phone: string; vehicleNumber: string }
): Promise<UserProfile> {
  if (!isFirebaseConfigured || !auth || !db) {
    return demoStore.updateUserProfile(uid, updates);
  }

  if (auth.currentUser) {
    await updateProfile(auth.currentUser, { displayName: updates.fullName.trim() });
  }
  const userRef = doc(db, 'users', uid);
  await updateDoc(userRef, {
    fullName: updates.fullName.trim(),
    phone: updates.phone.trim(),
    vehicleNumber: updates.vehicleNumber.trim().toUpperCase(),
  });

  if (!auth.currentUser) {
    throw new Error('No authenticated user.');
  }
  return fetchUserProfile(auth.currentUser);
}

export async function changeUserPassword(newPassword: string): Promise<void> {
  if (!isFirebaseConfigured || !auth) {
    return;
  }
  if (!auth.currentUser) {
    throw new Error('You must be signed in to change your password.');
  }
  await updatePassword(auth.currentUser, newPassword);
}

export async function logoutUser(): Promise<void> {
  if (!isFirebaseConfigured || !auth) {
    demoStore.setCurrentUid(null);
    return;
  }
  await signOut(auth);
}
