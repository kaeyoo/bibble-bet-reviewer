import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  addDoc,
  setDoc,
  deleteDoc,
  doc,
  query,
  where,
  orderBy,
  onSnapshot,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
// Every build uses the named `bibble-bet-db` database. Google AI Studio created it in the
// project's free "AI shared quota" group, so it needs no billing.
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

export const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
};

export function handleFirestoreError(error, operationType, path) {
  const u = auth.currentUser;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: u?.uid ?? null,
      email: u?.email ?? null,
      emailVerified: u?.emailVerified ?? null,
      isAnonymous: u?.isAnonymous ?? null,
      tenantId: u?.tenantId ?? null,
      providerInfo:
        u?.providerData?.map((p) => ({
          providerId: p.providerId,
          email: p.email,
        })) || [],
    },
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function getStandaloneUrl() {
  const url = new URL(window.location.href);
  if (url.hostname === '127.0.0.1') {
    url.hostname = 'localhost';
  }
  return url;
}

export function isEmbeddedWebview() {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export async function signInWithGooglePopup() {
  const standaloneUrl = getStandaloneUrl();
  if (window.location.hostname === '127.0.0.1') {
    window.location.replace(standaloneUrl.toString());
    return null;
  }

  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    const result = await signInWithPopup(auth, provider);
    return result.user;
  } catch (err) {
    const code = err?.code || '';
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/popup-closed-by-user' ||
      code === 'auth/cancelled-popup-request' ||
      code === 'auth/unauthorized-domain'
    ) {
      const wrapped = new Error(code);
      wrapped.authCode = code;
      wrapped.standaloneUrl = standaloneUrl.toString();
      throw wrapped;
    }
    throw err;
  }
}

export async function ensureSignedIn() {
  if (auth.currentUser) return auth.currentUser;
  return await signInWithGooglePopup();
}

export async function signOutUser() {
  await signOut(auth);
}

export function subscribeAuth(callback) {
  return onAuthStateChanged(auth, callback);
}

export function subscribeUserCollection(colName, uid, onItems, onError) {
  const q = query(collection(db, colName), where('ownerId', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0));
      onItems(rows);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, colName);
      } catch (wrapped) {
        if (onError) onError(wrapped);
      }
    }
  );
}

export async function createUserDoc(colName, payload) {
  try {
    const ref = await addDoc(collection(db, colName), payload);
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, colName);
  }
}

export async function setUserDoc(colName, docId, payload) {
  try {
    await setDoc(doc(db, colName, docId), payload);
    return docId;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `${colName}/${docId}`);
  }
}

export async function removeUserDoc(colName, docId) {
  try {
    await deleteDoc(doc(db, colName, docId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `${colName}/${docId}`);
  }
}
