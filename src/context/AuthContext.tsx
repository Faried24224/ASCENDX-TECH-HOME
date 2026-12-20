import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  slugifyFirestoreId,
} from '../firebase';

export const NIGERIAN_STATES = [
  'Lagos',
  'Abuja (FCT)',
  'Rivers (Port Harcourt)',
  'Kano',
  'Oyo (Ibadan)',
  'Enugu',
  'Kaduna',
  'Ogun',
  'Delta',
  'Anambra',
  'Edo',
  'Akwa Ibom',
] as const;

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  phone: string;
  deliveryState: string;
  address: string;
  wishlistIds: string[];
}

export interface OrderRecord {
  orderId: string;
  orderNo: string;
  itemCount: number;
  itemsSummary: string;
  deliveryLabel: string;
  paymentMethod: string;
  subtotalUsd: number;
  shippingNgn: number;
  totalNgn: number;
  status: 'confirmed' | 'processing' | 'dispatched' | 'delivered';
  createdAtLabel: string;
}

export interface CloudBagItem {
  itemId: string;
  productId: string;
  name: string;
  brand: string;
  priceUsd: number;
  qty: number;
  image: string;
}

interface SignUpPayload {
  fullName: string;
  email: string;
  phone: string;
  deliveryState: string;
  password: string;
}

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  orders: OrderRecord[];
  authReady: boolean;
  emailVerified: boolean;
  profileReady: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (data: SignUpPayload) => Promise<{ needsVerification: boolean }>;
  resendVerification: () => Promise<void>;
  refreshVerification: () => Promise<boolean>;
  updateUserProfile: (patch: {
    fullName: string;
    phone: string;
    deliveryState: string;
    address: string;
  }) => Promise<void>;
  syncWishlistToCloud: (wishlistIds: string[]) => Promise<void>;
  loadCloudBag: () => Promise<CloudBagItem[]>;
  upsertCloudBagItem: (item: CloudBagItem) => Promise<void>;
  deleteCloudBagItem: (itemId: string) => Promise<void>;
  clearCloudBag: (itemIds: string[]) => Promise<void>;
  recordOrder: (input: {
    orderNo: string;
    itemCount: number;
    itemsSummary: string;
    deliveryLabel: string;
    paymentMethod: string;
    subtotalUsd: number;
    shippingNgn: number;
    totalNgn: number;
  }) => Promise<OrderRecord | null>;
  loadOrders: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const ALLOWED_STATES = new Set<string>(['', ...NIGERIAN_STATES]);

function clampStr(val: string, max: number): string {
  return val.trim().slice(0, max);
}

function sanitizeState(val: string): string {
  return ALLOWED_STATES.has(val) ? val : 'Lagos';
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [authReady, setAuthReady] = useState(false);
  const [profileReady, setProfileReady] = useState(false);

  const ensureProfile = useCallback(
    async (
      firebaseUser: User,
      defaults?: { fullName?: string; phone?: string; deliveryState?: string }
    ): Promise<UserProfile | null> => {
      if (!firebaseUser.emailVerified || !firebaseUser.email) {
        return null;
      }
      const userPath = `users/${firebaseUser.uid}`;
      const userRef = doc(db, 'users', firebaseUser.uid);
      try {
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          const data = snap.data();
          const loaded: UserProfile = {
            uid: firebaseUser.uid,
            fullName: typeof data.fullName === 'string' ? data.fullName : firebaseUser.displayName || 'Customer',
            email: typeof data.email === 'string' ? data.email : firebaseUser.email,
            phone: typeof data.phone === 'string' ? data.phone : '',
            deliveryState: typeof data.deliveryState === 'string' ? data.deliveryState : 'Lagos',
            address: typeof data.address === 'string' ? data.address : '',
            wishlistIds: Array.isArray(data.wishlistIds) ? data.wishlistIds.slice(0, 50) : [],
          };
          setProfile(loaded);
          return loaded;
        }

        const initialFullName = clampStr(
          defaults?.fullName || firebaseUser.displayName || firebaseUser.email.split('@')[0] || 'Customer',
          100
        );
        const initialPhone = clampStr(defaults?.phone || '', 32);
        const initialState = sanitizeState(defaults?.deliveryState || 'Lagos');

        await setDoc(userRef, {
          uid: firebaseUser.uid,
          fullName: initialFullName,
          email: clampStr(firebaseUser.email, 150),
          phone: initialPhone,
          deliveryState: initialState,
          address: '',
          wishlistIds: [],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        const created: UserProfile = {
          uid: firebaseUser.uid,
          fullName: initialFullName,
          email: firebaseUser.email,
          phone: initialPhone,
          deliveryState: initialState,
          address: '',
          wishlistIds: [],
        };
        setProfile(created);
        return created;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, userPath);
      }
    },
    []
  );

  const loadOrders = useCallback(async () => {
    const current = auth.currentUser;
    if (!current || !current.emailVerified) {
      setOrders([]);
      return;
    }
    const ordersPath = `users/${current.uid}/orders`;
    try {
      const q = query(
        collection(db, 'users', current.uid, 'orders'),
        where('userId', '==', current.uid),
        limit(25)
      );
      const snap = await getDocs(q);
      const withTime = snap.docs.map((d) => {
        const data = d.data();
        const ts: Date | null = data.createdAt?.toDate ? data.createdAt.toDate() : null;
        return {
          sortMs: ts ? ts.getTime() : 0,
          record: {
            orderId: d.id,
            orderNo: typeof data.orderNo === 'string' ? data.orderNo : d.id,
            itemCount: typeof data.itemCount === 'number' ? data.itemCount : 0,
            itemsSummary: typeof data.itemsSummary === 'string' ? data.itemsSummary : '',
            deliveryLabel: typeof data.deliveryLabel === 'string' ? data.deliveryLabel : '',
            paymentMethod: typeof data.paymentMethod === 'string' ? data.paymentMethod : '',
            subtotalUsd: typeof data.subtotalUsd === 'number' ? data.subtotalUsd : 0,
            shippingNgn: typeof data.shippingNgn === 'number' ? data.shippingNgn : 0,
            totalNgn: typeof data.totalNgn === 'number' ? data.totalNgn : 0,
            status:
              data.status === 'processing' ||
              data.status === 'dispatched' ||
              data.status === 'delivered'
                ? data.status
                : 'confirmed',
            createdAtLabel: ts
              ? ts.toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })
              : 'Just now',
          } satisfies OrderRecord,
        };
      });
      withTime.sort((a, b) => b.sortMs - a.sortMs);
      setOrders(withTime.map((x) => x.record));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, ordersPath);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setProfileReady(false);
      if (!nextUser) {
        setProfile(null);
        setOrders([]);
        setAuthReady(true);
        setProfileReady(true);
        return;
      }

      if (nextUser.emailVerified) {
        try {
          await ensureProfile(nextUser);
        } catch {
          // structured error already logged in handleFirestoreError
        }
      } else {
        setProfile(null);
      }
      setAuthReady(true);
      setProfileReady(true);
    });
    return unsub;
  }, [ensureProfile]);

  const signInWithGoogle = async () => {
    const res = await signInWithPopup(auth, googleProvider);
    await ensureProfile(res.user);
  };

  const signInWithEmail = async (email: string, password: string) => {
    const res = await signInWithEmailAndPassword(auth, email.trim(), password);
    if (res.user.emailVerified) {
      await ensureProfile(res.user);
    }
  };

  const signUpWithEmail = async (data: SignUpPayload) => {
    const res = await createUserWithEmailAndPassword(auth, data.email.trim(), data.password);
    const trimmedName = clampStr(data.fullName, 100);
    await updateProfile(res.user, { displayName: trimmedName });
    try {
      window.sessionStorage.setItem(
        `ascendx-pending-profile-${res.user.uid}`,
        JSON.stringify({
          fullName: trimmedName,
          phone: clampStr(data.phone, 32),
          deliveryState: sanitizeState(data.deliveryState),
        })
      );
    } catch {
      // ignore session storage errors
    }
    if (!res.user.emailVerified) {
      await sendEmailVerification(res.user);
      return { needsVerification: true };
    }
    await ensureProfile(res.user, {
      fullName: trimmedName,
      phone: data.phone,
      deliveryState: data.deliveryState,
    });
    return { needsVerification: false };
  };

  const resendVerification = async () => {
    if (!auth.currentUser) return;
    await sendEmailVerification(auth.currentUser);
  };

  const refreshVerification = async () => {
    if (!auth.currentUser) return false;
    await reload(auth.currentUser);
    const refreshed = auth.currentUser;
    if (refreshed.emailVerified) {
      setUser(refreshed);
      let pendingDefaults: { fullName?: string; phone?: string; deliveryState?: string } | undefined;
      try {
        const raw = window.sessionStorage.getItem(`ascendx-pending-profile-${refreshed.uid}`);
        if (raw) {
          pendingDefaults = JSON.parse(raw);
          window.sessionStorage.removeItem(`ascendx-pending-profile-${refreshed.uid}`);
        }
      } catch {
        // ignore session storage errors
      }
      await ensureProfile(refreshed, pendingDefaults);
      return true;
    }
    return false;
  };

  const updateUserProfile = async (patch: {
    fullName: string;
    phone: string;
    deliveryState: string;
    address: string;
  }) => {
    const current = auth.currentUser;
    if (!current || !current.emailVerified) return;
    const cleanFullName = clampStr(patch.fullName, 100);
    const cleanPhone = clampStr(patch.phone, 32);
    const cleanState = sanitizeState(patch.deliveryState);
    const cleanAddress = clampStr(patch.address, 200);
    if (!cleanFullName) throw new Error('Full name is required.');

    const path = `users/${current.uid}`;
    try {
      await updateDoc(doc(db, 'users', current.uid), {
        fullName: cleanFullName,
        phone: cleanPhone,
        deliveryState: cleanState,
        address: cleanAddress,
        updatedAt: serverTimestamp(),
      });
      await updateProfile(current, { displayName: cleanFullName });
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              fullName: cleanFullName,
              phone: cleanPhone,
              deliveryState: cleanState,
              address: cleanAddress,
            }
          : prev
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const syncWishlistToCloud = useCallback(async (wishlistIds: string[]) => {
    const current = auth.currentUser;
    if (!current || !current.emailVerified) return;
    const bounded = wishlistIds.slice(0, 50).map((id) => clampStr(id, 128)).filter(Boolean);
    const path = `users/${current.uid}`;
    try {
      await updateDoc(doc(db, 'users', current.uid), {
        wishlistIds: bounded,
        updatedAt: serverTimestamp(),
      });
      setProfile((prev) => (prev ? { ...prev, wishlistIds: bounded } : prev));
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }, []);

  const loadCloudBag = useCallback(async (): Promise<CloudBagItem[]> => {
    const current = auth.currentUser;
    if (!current || !current.emailVerified) return [];
    const bagPath = `users/${current.uid}/bag`;
    try {
      const q = query(
        collection(db, 'users', current.uid, 'bag'),
        where('userId', '==', current.uid),
        limit(30)
      );
      const snap = await getDocs(q);
      return snap.docs.map((d) => {
        const data = d.data();
        return {
          itemId: d.id,
          productId: typeof data.productId === 'string' ? data.productId : d.id,
          name: typeof data.name === 'string' ? data.name : '',
          brand: typeof data.brand === 'string' ? data.brand : '',
          priceUsd: typeof data.priceUsd === 'number' ? data.priceUsd : 0,
          qty: typeof data.qty === 'number' ? Math.max(1, Math.min(20, Math.round(data.qty))) : 1,
          image: typeof data.image === 'string' ? data.image : '',
        };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, bagPath);
    }
  }, []);

  const upsertCloudBagItem = useCallback(async (item: CloudBagItem) => {
    const current = auth.currentUser;
    if (!current || !current.emailVerified) return;
    const safeItemId = slugifyFirestoreId(item.itemId);
    const safeProductId = slugifyFirestoreId(item.productId);
    const safeQty = Math.max(1, Math.min(20, Math.round(item.qty)));
    const path = `users/${current.uid}/bag/${safeItemId}`;
    try {
      const ref = doc(db, 'users', current.uid, 'bag', safeItemId);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, {
          qty: safeQty,
          priceUsd: Math.max(0, Math.min(50000, Number(item.priceUsd))),
          name: clampStr(item.name, 160),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          itemId: safeItemId,
          userId: current.uid,
          productId: safeProductId,
          name: clampStr(item.name, 160),
          brand: clampStr(item.brand, 60),
          priceUsd: Math.max(0, Math.min(50000, Number(item.priceUsd))),
          qty: safeQty,
          image: clampStr(item.image, 400),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }, []);

  const deleteCloudBagItem = useCallback(async (itemId: string) => {
    const current = auth.currentUser;
    if (!current || !current.emailVerified) return;
    const safeItemId = slugifyFirestoreId(itemId);
    const path = `users/${current.uid}/bag/${safeItemId}`;
    try {
      await deleteDoc(doc(db, 'users', current.uid, 'bag', safeItemId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }, []);

  const clearCloudBag = useCallback(async (itemIds: string[]) => {
    const current = auth.currentUser;
    if (!current || !current.emailVerified) return;
    await Promise.all(itemIds.map((id) => deleteCloudBagItem(id)));
  }, [deleteCloudBagItem]);

  const recordOrder = useCallback(
    async (input: {
      orderNo: string;
      itemCount: number;
      itemsSummary: string;
      deliveryLabel: string;
      paymentMethod: string;
      subtotalUsd: number;
      shippingNgn: number;
      totalNgn: number;
    }): Promise<OrderRecord | null> => {
      const current = auth.currentUser;
      if (!current || !current.emailVerified) return null;
      const orderId = slugifyFirestoreId(`ord-${Date.now()}-${Math.floor(Math.random() * 999)}`);
      const path = `users/${current.uid}/orders/${orderId}`;
      const cleanRecord = {
        orderId,
        userId: current.uid,
        orderNo: clampStr(input.orderNo, 24),
        itemCount: Math.max(1, Math.min(100, Math.round(input.itemCount))),
        itemsSummary: clampStr(input.itemsSummary, 1000),
        deliveryLabel: clampStr(input.deliveryLabel, 120),
        paymentMethod: input.paymentMethod,
        subtotalUsd: Math.max(0, Math.min(250000, Math.round(input.subtotalUsd * 100) / 100)),
        shippingNgn: Math.max(0, Math.min(5000000, Math.round(input.shippingNgn))),
        totalNgn: Math.max(0, Math.min(500000000, Math.round(input.totalNgn))),
        status: 'confirmed' as const,
        createdAt: serverTimestamp(),
      };
      try {
        await setDoc(doc(db, 'users', current.uid, 'orders', orderId), cleanRecord);
        const uiOrder: OrderRecord = {
          orderId,
          orderNo: cleanRecord.orderNo,
          itemCount: cleanRecord.itemCount,
          itemsSummary: cleanRecord.itemsSummary,
          deliveryLabel: cleanRecord.deliveryLabel,
          paymentMethod: cleanRecord.paymentMethod,
          subtotalUsd: cleanRecord.subtotalUsd,
          shippingNgn: cleanRecord.shippingNgn,
          totalNgn: cleanRecord.totalNgn,
          status: 'confirmed',
          createdAtLabel: 'Just now',
        };
        setOrders((prev) => [uiOrder, ...prev].slice(0, 20));
        return uiOrder;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    []
  );

  const signOut = async () => {
    await firebaseSignOut(auth);
    setProfile(null);
    setOrders([]);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        orders,
        authReady,
        emailVerified: Boolean(user?.emailVerified),
        profileReady,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        resendVerification,
        refreshVerification,
        updateUserProfile,
        syncWishlistToCloud,
        loadCloudBag,
        upsertCloudBagItem,
        deleteCloudBagItem,
        clearCloudBag,
        recordOrder,
        loadOrders,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
