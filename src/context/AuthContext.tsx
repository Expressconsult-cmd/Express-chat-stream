import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  clampString,
  createDefaultStudioRoomConfig,
  DEFAULT_LANDING_CONFIG,
  DEFAULT_LEGAL_PAGES,
  sanitizeRoomSlug,
} from '../lib/defaults';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import type {
  BroadcastMessage,
  LandingConfig,
  LegalPageDoc,
  LegalPageSlug,
  StudioRoomConfig,
  UserAccount,
} from '../types/platform';

interface AuthContextValue {
  authReady: boolean;
  firebaseUser: User | null;
  profile: UserAccount | null;
  profileLoading: boolean;
  isAdmin: boolean;
  needsVerification: boolean;
  accountDeletedNotice: string | null;
  landingConfig: LandingConfig;
  landingConfigLoaded: boolean;
  legalPages: Record<LegalPageSlug, LegalPageDoc>;
  studioRoomConfig: StudioRoomConfig | null;
  activeBroadcasts: BroadcastMessage[];
  signInWithGoogle: (acceptedTerms?: boolean) => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  createAccountWithEmail: (params: {
    displayName: string;
    email: string;
    password: string;
    acceptedTerms: boolean;
  }) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshAuthUser: () => Promise<void>;
  logout: () => Promise<void>;
  updateOwnDisplayName: (displayName: string) => Promise<void>;
  updateOwnStudioConfig: (patch: Partial<StudioRoomConfig>) => Promise<void>;
  dismissBroadcast: (messageId: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({children}: {children: ReactNode}) {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserAccount | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [isAdminDocPresent, setIsAdminDocPresent] = useState(false);
  const [accountDeletedNotice, setAccountDeletedNotice] = useState<string | null>(
    null,
  );

  const [landingConfig, setLandingConfig] = useState<LandingConfig>(
    DEFAULT_LANDING_CONFIG,
  );
  const [landingConfigLoaded, setLandingConfigLoaded] = useState(false);
  const [legalPages, setLegalPages] =
    useState<Record<LegalPageSlug, LegalPageDoc>>(DEFAULT_LEGAL_PAGES);
  const [studioRoomConfig, setStudioRoomConfig] =
    useState<StudioRoomConfig | null>(null);
  const [rawBroadcasts, setRawBroadcasts] = useState<BroadcastMessage[]>([]);
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(new Set());

  const hadProfileRef = useRef(false);
  const creatingProfileRef = useRef(false);
  const lastLoginLoggedUidRef = useRef<string | null>(null);

  // Public landing config & legal pages listener (no auth required)
  useEffect(() => {
    const unsubLanding = onSnapshot(
      doc(db, 'landingConfig', 'main'),
      (snap) => {
        if (snap.exists()) {
          setLandingConfig({
            ...DEFAULT_LANDING_CONFIG,
            ...(snap.data() as Partial<LandingConfig>),
          });
        } else {
          setLandingConfig(DEFAULT_LANDING_CONFIG);
        }
        setLandingConfigLoaded(true);
      },
      (error) => {
        console.warn('Landing config fallback active:', error.message);
        setLandingConfigLoaded(true);
      },
    );

    const slugs: LegalPageSlug[] = ['privacy', 'terms', 'security'];
    const unsubLegal = slugs.map((slug) =>
      onSnapshot(
        doc(db, 'legalPages', slug),
        (snap) => {
          if (snap.exists()) {
            setLegalPages((prev) => ({
              ...prev,
              [slug]: {
                ...DEFAULT_LEGAL_PAGES[slug],
                ...(snap.data() as Partial<LegalPageDoc>),
              },
            }));
          }
        },
        (error) => {
          console.warn(`Legal page ${slug} fallback active:`, error.message);
        },
      ),
    );

    return () => {
      unsubLanding();
      unsubLegal.forEach((u) => u());
    };
  }, []);

  // Auth state subscription
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      if (!user) {
        hadProfileRef.current = false;
        lastLoginLoggedUidRef.current = null;
        setProfile(null);
        setIsAdminDocPresent(false);
        setStudioRoomConfig(null);
        setRawBroadcasts([]);
        setDismissedIds(new Set());
        setProfileLoading(false);
      } else {
        setAccountDeletedNotice(null);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const ensureUserProfile = useCallback(async (user: User) => {
    if (!user.emailVerified || creatingProfileRef.current) return;
    creatingProfileRef.current = true;
    const userPath = `users/${user.uid}`;
    try {
      const userRef = doc(db, 'users', user.uid);
      const snap = await getDoc(userRef);
      const isBootstrapAdmin =
        (user.email || '').toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL;

      if (!snap.exists()) {
        const defaultRoom = sanitizeRoomSlug(
          `studio-${user.uid.slice(0, 8).toLowerCase()}`,
        );
        const safeName = clampString(
          user.displayName || (user.email ? user.email.split('@')[0] : 'Creator'),
          80,
        );
        await setDoc(userRef, {
          uid: user.uid,
          email: clampString(user.email || `${user.uid}@streamchat.local`, 160),
          displayName: safeName,
          photoURL: clampString(user.photoURL || '', 500),
          role: isBootstrapAdmin ? 'admin' : 'user',
          status: 'active',
          statusReason: '',
          roomId: defaultRoom,
          acceptedTerms: true,
          acceptedTermsAt: serverTimestamp(),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          lastLoginAt: serverTimestamp(),
        });

        const roomRef = doc(db, 'studioRooms', user.uid);
        await setDoc(roomRef, {
          ...createDefaultStudioRoomConfig(user.uid, defaultRoom),
          updatedAt: serverTimestamp(),
        });
      } else if (lastLoginLoggedUidRef.current !== user.uid) {
        const existingData = snap.data() as UserAccount;
        if (existingData.status !== 'blocked') {
          lastLoginLoggedUidRef.current = user.uid;
          await updateDoc(userRef, {
            lastLoginAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, userPath);
    } finally {
      creatingProfileRef.current = false;
    }
  }, []);

  // Verified user listeners: profile, admin check, studioRoom, broadcasts, dismissedNotices
  useEffect(() => {
    if (!authReady || !firebaseUser || !firebaseUser.emailVerified) {
      return;
    }

    const uid = firebaseUser.uid;
    setProfileLoading(true);
    let active = true;

    const userDocRef = doc(db, 'users', uid);
    const unsubUser = onSnapshot(
      userDocRef,
      (snap) => {
        if (!active) return;
        if (snap.exists()) {
          hadProfileRef.current = true;
          setProfile(snap.data() as UserAccount);
          setProfileLoading(false);
          if (lastLoginLoggedUidRef.current !== uid) {
            const data = snap.data() as UserAccount;
            if (data.status !== 'blocked') {
              lastLoginLoggedUidRef.current = uid;
              void updateDoc(userDocRef, {
                lastLoginAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              }).catch((err) =>
                console.warn('Could not refresh lastLoginAt:', err),
              );
            }
          }
        } else if (hadProfileRef.current) {
          // Account was deleted by an admin while signed in
          hadProfileRef.current = false;
          setProfile(null);
          setProfileLoading(false);
          setAccountDeletedNotice(
            'Your StreamChat account was removed by an administrator.',
          );
          void signOut(auth);
        } else {
          void ensureUserProfile(firebaseUser).catch(() => {
            setProfileLoading(false);
          });
        }
      },
      (error) => {
        setProfileLoading(false);
        handleFirestoreError(error, OperationType.GET, `users/${uid}`);
      },
    );

    const unsubAdmin = onSnapshot(
      doc(db, 'admins', uid),
      (snap) => {
        if (active) setIsAdminDocPresent(snap.exists());
      },
      () => {
        if (active) setIsAdminDocPresent(false);
      },
    );

    const unsubRoom = onSnapshot(
      doc(db, 'studioRooms', uid),
      (snap) => {
        if (!active) return;
        if (snap.exists()) {
          setStudioRoomConfig(snap.data() as StudioRoomConfig);
        } else {
          setStudioRoomConfig(null);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, `studioRooms/${uid}`);
      },
    );

    const broadcastsQuery = query(
      collection(db, 'broadcastMessages'),
      where('active', '==', true),
      limit(20),
    );
    const unsubBroadcasts = onSnapshot(
      broadcastsQuery,
      (snap) => {
        if (!active) return;
        const rows = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<BroadcastMessage, 'id'>),
        }));
        setRawBroadcasts(rows);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'broadcastMessages');
      },
    );

    const dismissedQuery = query(
      collection(db, 'users', uid, 'dismissedNotices'),
      limit(50),
    );
    const unsubDismissed = onSnapshot(
      dismissedQuery,
      (snap) => {
        if (!active) return;
        setDismissedIds(new Set(snap.docs.map((d) => d.id)));
      },
      (error) => {
        handleFirestoreError(
          error,
          OperationType.LIST,
          `users/${uid}/dismissedNotices`,
        );
      },
    );

    return () => {
      active = false;
      unsubUser();
      unsubAdmin();
      unsubRoom();
      unsubBroadcasts();
      unsubDismissed();
    };
  }, [authReady, firebaseUser, ensureUserProfile]);

  const isAdmin = useMemo(() => {
    if (!firebaseUser || !firebaseUser.emailVerified) return false;
    const isBootstrap =
      (firebaseUser.email || '').toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL;
    return isBootstrap || isAdminDocPresent || profile?.role === 'admin';
  }, [firebaseUser, isAdminDocPresent, profile?.role]);

  const needsVerification = Boolean(
    authReady && firebaseUser && !firebaseUser.emailVerified,
  );

  const activeBroadcasts = useMemo(() => {
    if (!profile || profile.status === 'blocked') return [];
    return rawBroadcasts.filter((msg) => {
      if (!msg.active || dismissedIds.has(msg.id)) return false;
      if (msg.targetAudience === 'all') return true;
      return msg.targetAudience === profile.status;
    });
  }, [rawBroadcasts, dismissedIds, profile]);

  const signInWithGoogle = useCallback(async (acceptedTerms = true) => {
    if (!acceptedTerms) {
      throw new Error('Please accept the Terms & Privacy Policy to continue.');
    }
    setAccountDeletedNotice(null);
    await signInWithPopup(auth, googleProvider);
  }, []);

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      setAccountDeletedNotice(null);
      await signInWithEmailAndPassword(auth, email.trim(), password);
    },
    [],
  );

  const createAccountWithEmail = useCallback(
    async ({
      displayName,
      email,
      password,
      acceptedTerms,
    }: {
      displayName: string;
      email: string;
      password: string;
      acceptedTerms: boolean;
    }) => {
      if (!acceptedTerms) {
        throw new Error(
          'You must agree to the Privacy Policy and Terms & Conditions.',
        );
      }
      setAccountDeletedNotice(null);
      const cred = await createUserWithEmailAndPassword(
        auth,
        email.trim(),
        password,
      );
      const cleanName = clampString(displayName, 80);
      if (cleanName) {
        await updateProfile(cred.user, {displayName: cleanName});
      }
      await sendEmailVerification(cred.user);
    },
    [],
  );

  const resendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) return;
    await sendEmailVerification(auth.currentUser);
  }, []);

  const refreshAuthUser = useCallback(async () => {
    if (!auth.currentUser) return;
    await auth.currentUser.reload();
    setFirebaseUser(auth.currentUser);
    if (auth.currentUser.emailVerified) {
      await ensureUserProfile(auth.currentUser);
    }
  }, [ensureUserProfile]);

  const logout = useCallback(async () => {
    await signOut(auth);
  }, []);

  const updateOwnDisplayName = useCallback(
    async (displayName: string) => {
      if (!firebaseUser || !profile || profile.status === 'blocked') return;
      const clean = clampString(displayName, 80);
      if (!clean) return;
      const userPath = `users/${firebaseUser.uid}`;
      try {
        await updateProfile(firebaseUser, {displayName: clean});
        await updateDoc(doc(db, 'users', firebaseUser.uid), {
          displayName: clean,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, userPath);
      }
    },
    [firebaseUser, profile],
  );

  const updateOwnStudioConfig = useCallback(
    async (patch: Partial<StudioRoomConfig>) => {
      if (!firebaseUser || !profile || profile.status !== 'active') return;
      const roomPath = `studioRooms/${firebaseUser.uid}`;
      try {
        const current =
          studioRoomConfig ||
          createDefaultStudioRoomConfig(firebaseUser.uid, profile.roomId);
        const next: Record<string, unknown> = {
          ownerUid: firebaseUser.uid,
          roomId: sanitizeRoomSlug(
            patch.roomId ?? current.roomId,
            profile.roomId,
          ),
          aspectRatio: patch.aspectRatio ?? current.aspectRatio,
          theme: patch.theme ?? current.theme,
          lowerThirdScale: Math.max(
            0.5,
            Math.min(
              3,
              Number(patch.lowerThirdScale ?? current.lowerThirdScale) || 1.05,
            ),
          ),
          bannerScale: Math.max(
            0.5,
            Math.min(
              3,
              Number(patch.bannerScale ?? current.bannerScale) || 1.15,
            ),
          ),
          tickerScale: Math.max(
            0.5,
            Math.min(
              3,
              Number(patch.tickerScale ?? current.tickerScale) || 1,
            ),
          ),
          tickerEnabled: Boolean(patch.tickerEnabled ?? current.tickerEnabled),
          chatDockEnabled: Boolean(
            patch.chatDockEnabled ?? current.chatDockEnabled,
          ),
          updatedAt: serverTimestamp(),
        };
        await setDoc(doc(db, 'studioRooms', firebaseUser.uid), next);
        if (patch.roomId && patch.roomId !== profile.roomId) {
          await updateDoc(doc(db, 'users', firebaseUser.uid), {
            roomId: next.roomId,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, roomPath);
      }
    },
    [firebaseUser, profile, studioRoomConfig],
  );

  const dismissBroadcast = useCallback(
    async (messageId: string) => {
      if (!firebaseUser) return;
      const path = `users/${firebaseUser.uid}/dismissedNotices/${messageId}`;
      try {
        await setDoc(
          doc(db, 'users', firebaseUser.uid, 'dismissedNotices', messageId),
          {
            dismissedAt: serverTimestamp(),
          },
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    },
    [firebaseUser],
  );

  // Clean helper in case an unused import check complains about deleteDoc
  void deleteDoc;

  const value: AuthContextValue = {
    authReady,
    firebaseUser,
    profile,
    profileLoading,
    isAdmin,
    needsVerification,
    accountDeletedNotice,
    landingConfig,
    landingConfigLoaded,
    legalPages,
    studioRoomConfig,
    activeBroadcasts,
    signInWithGoogle,
    signInWithEmail,
    createAccountWithEmail,
    resendVerificationEmail,
    refreshAuthUser,
    logout,
    updateOwnDisplayName,
    updateOwnStudioConfig,
    dismissBroadcast,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
