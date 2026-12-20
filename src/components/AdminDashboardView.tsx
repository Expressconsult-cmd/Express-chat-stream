import {
  Ban,
  Check,
  FileText,
  Globe,
  Megaphone,
  RotateCcw,
  Save,
  Search,
  ShieldAlert,
  Trash2,
  UserCheck,
  UserCog,
  Users,
} from 'lucide-react';
import {useEffect, useMemo, useState} from 'react';
import {useAuth} from '../context/AuthContext';
import {
  clampString,
  DEFAULT_LANDING_CONFIG,
  DEFAULT_LEGAL_PAGES,
} from '../lib/defaults';
import {db, handleFirestoreError, OperationType} from '../lib/firebase';
import type {
  BroadcastAudience,
  BroadcastMessage,
  BroadcastSeverity,
  LandingConfig,
  LegalPageDoc,
  LegalPageSlug,
  UserAccount,
  UserRole,
  UserStatus,
} from '../types/platform';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';

type AdminTab = 'users' | 'landing' | 'legal' | 'broadcasts';

export function AdminDashboardView() {
  const {firebaseUser, profile, landingConfig, legalPages} = useAuth();
  const [tab, setTab] = useState<AdminTab>('users');

  // Users state
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | UserStatus>('all');
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [confirmDeleteUid, setConfirmDeleteUid] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  // User account governance draft (users manage their own studio defaults)
  const [editName, setEditName] = useState('');
  const [editRole, setEditRole] = useState<UserRole>('user');
  const [editStatus, setEditStatus] = useState<UserStatus>('active');
  const [editReason, setEditReason] = useState('');
  const [savingUser, setSavingUser] = useState(false);

  // Landing CMS draft
  const [cmsDraft, setCmsDraft] = useState<LandingConfig>(landingConfig);
  const [savingCms, setSavingCms] = useState(false);

  // Legal editor draft
  const [legalSlug, setLegalSlug] = useState<LegalPageSlug>('privacy');
  const [legalDraft, setLegalDraft] = useState<LegalPageDoc>(
    legalPages.privacy,
  );
  const [savingLegal, setSavingLegal] = useState(false);

  // Broadcast composer & list
  const [broadcasts, setBroadcasts] = useState<BroadcastMessage[]>([]);
  const [bTitle, setBTitle] = useState('');
  const [bBody, setBBody] = useState('');
  const [bSeverity, setBSeverity] = useState<BroadcastSeverity>('info');
  const [bAudience, setBAudience] = useState<BroadcastAudience>('all');
  const [sendingBroadcast, setSendingBroadcast] = useState(false);

  useEffect(() => {
    setCmsDraft(landingConfig);
  }, [landingConfig]);

  useEffect(() => {
    setLegalDraft(legalPages[legalSlug]);
  }, [legalSlug, legalPages]);

  // Admin live listeners for users & broadcasts
  useEffect(() => {
    const usersQ = query(collection(db, 'users'), limit(100));
    const unsubUsers = onSnapshot(
      usersQ,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as UserAccount);
        setUsers(list);
        setUsersLoading(false);
      },
      (error) => {
        setUsersLoading(false);
        handleFirestoreError(error, OperationType.LIST, 'users');
      },
    );

    const broadcastsQ = query(
      collection(db, 'broadcastMessages'),
      orderBy('createdAt', 'desc'),
      limit(40),
    );
    const unsubBroadcasts = onSnapshot(
      broadcastsQ,
      (snap) => {
        setBroadcasts(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<BroadcastMessage, 'id'>),
          })),
        );
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'broadcastMessages');
      },
    );

    return () => {
      unsubUsers();
      unsubBroadcasts();
    };
  }, []);

  const flash = (msg: string) => {
    setActionFeedback(msg);
    setTimeout(() => setActionFeedback(null), 3200);
  };

  const openUserInspector = (u: UserAccount) => {
    setSelectedUserId(u.uid);
    setEditName(u.displayName);
    setEditRole(u.role);
    setEditStatus(u.status);
    setEditReason(u.statusReason || '');
  };

  const quickSetStatus = async (
    u: UserAccount,
    nextStatus: UserStatus,
    defaultReason = '',
  ) => {
    if (!firebaseUser || u.uid === firebaseUser.uid) return;
    try {
      await updateDoc(doc(db, 'users', u.uid), {
        status: nextStatus,
        statusReason: clampString(defaultReason, 300),
        updatedAt: serverTimestamp(),
      });
      if (selectedUserId === u.uid) {
        setEditStatus(nextStatus);
        setEditReason(defaultReason);
      }
      flash(`Updated ${u.displayName} status to ${nextStatus}.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${u.uid}`);
    }
  };

  const handleDeleteUser = async (u: UserAccount) => {
    if (!firebaseUser || u.uid === firebaseUser.uid) return;
    try {
      await deleteDoc(doc(db, 'users', u.uid));
      await deleteDoc(doc(db, 'studioRooms', u.uid)).catch(() => undefined);
      await deleteDoc(doc(db, 'admins', u.uid)).catch(() => undefined);
      if (selectedUserId === u.uid) {
        setSelectedUserId(null);
      }
      setConfirmDeleteUid(null);
      flash(`Deleted account ${u.displayName}.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `users/${u.uid}`);
    }
  };

  const handleSaveSelectedUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !selectedUserId) return;
    const targetUser = users.find((u) => u.uid === selectedUserId);
    if (!targetUser) return;

    setSavingUser(true);
    try {
      const isSelf = targetUser.uid === firebaseUser.uid;
      const finalRole: UserRole = isSelf ? targetUser.role : editRole;
      const finalStatus: UserStatus = isSelf ? targetUser.status : editStatus;

      await updateDoc(doc(db, 'users', targetUser.uid), {
        displayName: clampString(editName || targetUser.displayName, 80),
        role: finalRole,
        status: finalStatus,
        statusReason: clampString(editReason, 300),
        updatedAt: serverTimestamp(),
      });

      if (!isSelf) {
        if (finalRole === 'admin') {
          await setDoc(doc(db, 'admins', targetUser.uid), {
            uid: targetUser.uid,
            email: targetUser.email,
            grantedBy: firebaseUser.uid,
            createdAt: serverTimestamp(),
          });
        } else {
          await deleteDoc(doc(db, 'admins', targetUser.uid)).catch(
            () => undefined,
          );
        }
      }

      flash(`Saved account settings for ${editName || targetUser.displayName}.`);
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.WRITE,
        `users/${selectedUserId}`,
      );
    } finally {
      setSavingUser(false);
    }
  };

  const handleSaveLandingCms = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setSavingCms(true);
    try {
      await setDoc(doc(db, 'landingConfig', 'main'), {
        heroEyebrow:
          clampString(cmsDraft.heroEyebrow, 100) ||
          DEFAULT_LANDING_CONFIG.heroEyebrow,
        heroTitle:
          clampString(cmsDraft.heroTitle, 180) ||
          DEFAULT_LANDING_CONFIG.heroTitle,
        heroSubtitle:
          clampString(cmsDraft.heroSubtitle, 600) ||
          DEFAULT_LANDING_CONFIG.heroSubtitle,
        primaryCtaLabel:
          clampString(cmsDraft.primaryCtaLabel, 60) || 'Create Free Account',
        secondaryCtaLabel:
          clampString(cmsDraft.secondaryCtaLabel, 60) || 'Sign In to Studio',
        announcementBarText: clampString(cmsDraft.announcementBarText, 180),
        announcementBarEnabled: Boolean(cmsDraft.announcementBarEnabled),
        capabilitiesHeading:
          clampString(cmsDraft.capabilitiesHeading, 140) ||
          DEFAULT_LANDING_CONFIG.capabilitiesHeading,
        capabilitiesSubheading:
          clampString(cmsDraft.capabilitiesSubheading, 400) ||
          DEFAULT_LANDING_CONFIG.capabilitiesSubheading,
        capabilities: cmsDraft.capabilities.slice(0, 6).map((c, idx) => ({
          id: clampString(c.id || `cap-${idx + 1}`, 40),
          title: clampString(c.title, 100) || `Capability ${idx + 1}`,
          description: clampString(c.description, 400) || 'Feature description',
          metric: clampString(c.metric, 60) || 'Real-time',
        })),
        workflowHeading:
          clampString(cmsDraft.workflowHeading, 140) ||
          DEFAULT_LANDING_CONFIG.workflowHeading,
        workflowSubheading:
          clampString(cmsDraft.workflowSubheading, 400) ||
          DEFAULT_LANDING_CONFIG.workflowSubheading,
        securityHeading:
          clampString(cmsDraft.securityHeading, 140) ||
          DEFAULT_LANDING_CONFIG.securityHeading,
        securitySubheading:
          clampString(cmsDraft.securitySubheading, 400) ||
          DEFAULT_LANDING_CONFIG.securitySubheading,
        securityItems: cmsDraft.securityItems.slice(0, 6).map((s, idx) => ({
          title: clampString(s.title, 100) || `Safeguard ${idx + 1}`,
          description: clampString(s.description, 400) || 'Security control',
        })),
        footerTagline:
          clampString(cmsDraft.footerTagline, 240) ||
          DEFAULT_LANDING_CONFIG.footerTagline,
        supportEmail:
          clampString(cmsDraft.supportEmail, 120) ||
          DEFAULT_LANDING_CONFIG.supportEmail,
        updatedAt: serverTimestamp(),
        updatedBy: firebaseUser.uid,
      });
      flash('Landing page updated and published live.');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'landingConfig/main');
    } finally {
      setSavingCms(false);
    }
  };

  const handleSaveLegalPage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setSavingLegal(true);
    try {
      await setDoc(doc(db, 'legalPages', legalSlug), {
        slug: legalSlug,
        title:
          clampString(legalDraft.title, 140) ||
          DEFAULT_LEGAL_PAGES[legalSlug].title,
        summary:
          clampString(legalDraft.summary, 400) ||
          DEFAULT_LEGAL_PAGES[legalSlug].summary,
        content:
          clampString(legalDraft.content, 25000) ||
          DEFAULT_LEGAL_PAGES[legalSlug].content,
        effectiveDate:
          clampString(legalDraft.effectiveDate, 40) || 'December 17, 2026',
        updatedAt: serverTimestamp(),
        updatedBy: firebaseUser.uid,
      });
      flash(`${legalDraft.title} updated and published.`);
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.WRITE,
        `legalPages/${legalSlug}`,
      );
    } finally {
      setSavingLegal(false);
    }
  };

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !bTitle.trim() || !bBody.trim()) return;
    setSendingBroadcast(true);
    const id = crypto.randomUUID();
    try {
      await setDoc(doc(db, 'broadcastMessages', id), {
        title: clampString(bTitle, 140),
        body: clampString(bBody, 2000),
        severity: bSeverity,
        targetAudience: bAudience,
        active: true,
        senderUid: firebaseUser.uid,
        senderName: clampString(
          profile?.displayName || firebaseUser.displayName || 'StreamChat Admin',
          80,
        ),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setBTitle('');
      setBBody('');
      flash('In-app broadcast sent to users.');
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.CREATE,
        `broadcastMessages/${id}`,
      );
    } finally {
      setSendingBroadcast(false);
    }
  };

  const toggleBroadcastActive = async (msg: BroadcastMessage) => {
    try {
      await updateDoc(doc(db, 'broadcastMessages', msg.id), {
        active: !msg.active,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.UPDATE,
        `broadcastMessages/${msg.id}`,
      );
    }
  };

  const deleteBroadcast = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'broadcastMessages', id));
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.DELETE,
        `broadcastMessages/${id}`,
      );
    }
  };

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (statusFilter !== 'all' && u.status !== statusFilter) return false;
      if (!q) return true;
      return (
        u.displayName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.roomId.toLowerCase().includes(q)
      );
    });
  }, [users, searchQuery, statusFilter]);

  const counts = useMemo(() => {
    let active = 0;
    let restricted = 0;
    let blocked = 0;
    for (const u of users) {
      if (u.status === 'active') active += 1;
      else if (u.status === 'restricted') restricted += 1;
      else if (u.status === 'blocked') blocked += 1;
    }
    return {
      total: users.length,
      active,
      restricted,
      blocked,
      liveBroadcasts: broadcasts.filter((b) => b.active).length,
    };
  }, [users, broadcasts]);

  const selectedUser = users.find((u) => u.uid === selectedUserId) || null;

  const inputClass =
    'w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-500';

  return (
    <div className="space-y-6">
      {/* KPI Overview */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          {label: 'Total Users', value: counts.total},
          {label: 'Active Creators', value: counts.active},
          {label: 'Restricted', value: counts.restricted},
          {label: 'Blocked', value: counts.blocked},
          {label: 'Live Notices', value: counts.liveBroadcasts},
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] rounded-xl px-4 py-3.5"
          >
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {kpi.label}
            </div>
            <div className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums mt-1">
              {kpi.value}
            </div>
          </div>
        ))}
      </div>

      {/* Sub-navigation & feedback */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg overflow-x-auto">
          {[
            {id: 'users' as const, label: 'User Accounts', icon: Users},
            {id: 'landing' as const, label: 'Landing Page CMS', icon: Globe},
            {id: 'legal' as const, label: 'Privacy, Terms & Security', icon: FileText},
            {id: 'broadcasts' as const, label: 'In-App Broadcasts', icon: Megaphone},
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                  tab === item.id
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {actionFeedback && (
          <span className="text-xs font-medium text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5" />
            <span>{actionFeedback}</span>
          </span>
        )}
      </div>

      {/* TAB 1: USER ACCOUNT MANAGEMENT */}
      {tab === 'users' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] rounded-xl overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by name, email, or room ID..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-0.5">
                {(['all', 'active', 'restricted', 'blocked'] as const).map(
                  (f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setStatusFilter(f)}
                      className={`px-2.5 py-1 text-[11px] font-medium rounded capitalize transition-colors whitespace-nowrap ${
                        statusFilter === f
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      {f}
                    </button>
                  ),
                )}
              </div>
            </div>

            {usersLoading ? (
              <div className="p-5 space-y-2">
                <div className="h-12 bg-slate-100 dark:bg-slate-900 rounded-lg animate-pulse" />
                <div className="h-12 bg-slate-100 dark:bg-slate-900 rounded-lg animate-pulse" />
                <div className="h-12 bg-slate-100 dark:bg-slate-900 rounded-lg animate-pulse" />
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                No user accounts match this filter.
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800/80">
                {filteredUsers.map((u) => {
                  const isSelf = u.uid === firebaseUser?.uid;
                  const isSelected = selectedUserId === u.uid;
                  return (
                    <div
                      key={u.uid}
                      className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                        isSelected
                          ? 'bg-blue-50 dark:bg-blue-950/25'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-900/50'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {u.displayName}
                          </span>
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            · {u.role === 'admin' ? 'Admin' : 'Creator'}
                          </span>
                          <span
                            className={`text-xs font-medium ${
                              u.status === 'blocked'
                                ? 'text-rose-600 dark:text-rose-400'
                                : u.status === 'restricted'
                                  ? 'text-amber-600 dark:text-amber-300'
                                  : 'text-emerald-600 dark:text-emerald-400'
                            }`}
                          >
                            ·{' '}
                            {u.status === 'blocked'
                              ? 'Blocked'
                              : u.status === 'restricted'
                                ? 'Restricted'
                                : 'Active'}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5 font-mono">
                          {u.email} · room: {u.roomId}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                        <button
                          type="button"
                          onClick={() => openUserInspector(u)}
                          className="px-2.5 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 rounded-md transition-colors whitespace-nowrap"
                        >
                          Manage
                        </button>

                        {!isSelf && (
                          <>
                            {u.status !== 'restricted' ? (
                              <button
                                type="button"
                                onClick={() =>
                                  quickSetStatus(
                                    u,
                                    'restricted',
                                    'Studio editing temporarily restricted by admin.',
                                  )
                                }
                                title="Restrict user studio writes"
                                className="px-2.5 py-1.5 text-xs font-medium bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/60 dark:hover:bg-amber-900/70 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-500/30 rounded-md transition-colors whitespace-nowrap"
                              >
                                Restrict
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => quickSetStatus(u, 'active', '')}
                                className="px-2.5 py-1.5 text-xs font-medium bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/70 text-emerald-800 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-500/30 rounded-md transition-colors whitespace-nowrap"
                              >
                                Restore
                              </button>
                            )}

                            {u.status !== 'blocked' ? (
                              <button
                                type="button"
                                onClick={() =>
                                  quickSetStatus(
                                    u,
                                    'blocked',
                                    'Account suspended by administrator.',
                                  )
                                }
                                title="Block account access"
                                className="px-2.5 py-1.5 text-xs font-medium bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/70 dark:hover:bg-rose-900/80 text-rose-700 dark:text-rose-200 border border-rose-300 dark:border-rose-500/30 rounded-md transition-colors whitespace-nowrap"
                              >
                                Block
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => quickSetStatus(u, 'active', '')}
                                className="px-2.5 py-1.5 text-xs font-medium bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/70 text-emerald-800 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-500/30 rounded-md transition-colors whitespace-nowrap"
                              >
                                Unblock
                              </button>
                            )}

                            {confirmDeleteUid === u.uid ? (
                              <button
                                type="button"
                                onClick={() => handleDeleteUser(u)}
                                className="px-2.5 py-1.5 text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white rounded-md transition-colors whitespace-nowrap"
                              >
                                Confirm Delete
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteUid(u.uid)}
                                title="Delete user account"
                                className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* RIGHT: SELECTED USER ACCOUNT GOVERNANCE */}
          <div className="lg:col-span-5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] rounded-xl p-5">
            {!selectedUser ? (
              <div className="py-12 text-center space-y-2">
                <UserCog className="w-7 h-7 text-slate-400 dark:text-slate-500 mx-auto" />
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Select a user to manage account access
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
                  Update role permissions, restrict or block account access, or add a moderation notice. Users manage their own overlay and studio defaults.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSaveSelectedUser} className="space-y-4">
                <div className="pb-3 border-b border-slate-200 dark:border-slate-800">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {selectedUser.displayName}
                  </h3>
                  <p className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {selectedUser.email} · room: {selectedUser.roomId}
                  </p>
                </div>

                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                    Display Name
                  </label>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    maxLength={80}
                    className={inputClass}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                      Account Role
                    </label>
                    <select
                      value={editRole}
                      disabled={selectedUser.uid === firebaseUser?.uid}
                      onChange={(e) => setEditRole(e.target.value as UserRole)}
                      className={`${inputClass} disabled:opacity-50`}
                    >
                      <option value="user">Creator (User)</option>
                      <option value="admin">Administrator</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                      Access Status
                    </label>
                    <select
                      value={editStatus}
                      disabled={selectedUser.uid === firebaseUser?.uid}
                      onChange={(e) =>
                        setEditStatus(e.target.value as UserStatus)
                      }
                      className={`${inputClass} disabled:opacity-50`}
                    >
                      <option value="active">Active</option>
                      <option value="restricted">Restricted</option>
                      <option value="blocked">Blocked</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                    Restriction / Suspension Reason
                  </label>
                  <input
                    type="text"
                    value={editReason}
                    onChange={(e) => setEditReason(e.target.value)}
                    maxLength={300}
                    placeholder="Optional message shown to the user..."
                    className={inputClass}
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <button
                    type="submit"
                    disabled={savingUser}
                    className="px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-lg transition-colors flex items-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{savingUser ? 'Saving...' : 'Save Changes'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: LANDING PAGE CMS */}
      {tab === 'landing' && (
        <form
          onSubmit={handleSaveLandingCms}
          className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] rounded-xl p-6 space-y-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Landing Page Live Content Editor
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Every headline, announcement banner, capability card, security item, and footer text updates the public landing page immediately.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCmsDraft(DEFAULT_LANDING_CONFIG)}
                className="px-3 py-2 text-xs font-medium bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Defaults</span>
              </button>
              <button
                type="submit"
                disabled={savingCms}
                className="px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-lg transition-colors flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                <span>
                  {savingCms ? 'Publishing...' : 'Save & Publish Landing'}
                </span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Hero Eyebrow
              </label>
              <input
                type="text"
                value={cmsDraft.heroEyebrow}
                onChange={(e) =>
                  setCmsDraft((p) => ({...p, heroEyebrow: e.target.value}))
                }
                maxLength={100}
                className={inputClass}
              />
            </div>

            <div className="flex items-end gap-3">
              <div className="flex-1">
                <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                  Top Announcement Strip
                </label>
                <input
                  type="text"
                  value={cmsDraft.announcementBarText}
                  onChange={(e) =>
                    setCmsDraft((p) => ({
                      ...p,
                      announcementBarText: e.target.value,
                    }))
                  }
                  maxLength={180}
                  className={inputClass}
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 pb-2 cursor-pointer whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={cmsDraft.announcementBarEnabled}
                  onChange={(e) =>
                    setCmsDraft((p) => ({
                      ...p,
                      announcementBarEnabled: e.target.checked,
                    }))
                  }
                  className="rounded accent-blue-600"
                />
                <span>Show Strip</span>
              </label>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Hero Headline
              </label>
              <input
                type="text"
                value={cmsDraft.heroTitle}
                onChange={(e) =>
                  setCmsDraft((p) => ({...p, heroTitle: e.target.value}))
                }
                maxLength={180}
                className={inputClass}
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Hero Subtitle
              </label>
              <textarea
                rows={2}
                value={cmsDraft.heroSubtitle}
                onChange={(e) =>
                  setCmsDraft((p) => ({...p, heroSubtitle: e.target.value}))
                }
                maxLength={600}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Primary CTA Label
              </label>
              <input
                type="text"
                value={cmsDraft.primaryCtaLabel}
                onChange={(e) =>
                  setCmsDraft((p) => ({...p, primaryCtaLabel: e.target.value}))
                }
                maxLength={60}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Secondary CTA Label
              </label>
              <input
                type="text"
                value={cmsDraft.secondaryCtaLabel}
                onChange={(e) =>
                  setCmsDraft((p) => ({
                    ...p,
                    secondaryCtaLabel: e.target.value,
                  }))
                }
                maxLength={60}
                className={inputClass}
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                  Features Section Heading
                </label>
                <input
                  type="text"
                  value={cmsDraft.capabilitiesHeading}
                  onChange={(e) =>
                    setCmsDraft((p) => ({
                      ...p,
                      capabilitiesHeading: e.target.value,
                    }))
                  }
                  maxLength={140}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                  Features Section Subheading
                </label>
                <input
                  type="text"
                  value={cmsDraft.capabilitiesSubheading}
                  onChange={(e) =>
                    setCmsDraft((p) => ({
                      ...p,
                      capabilitiesSubheading: e.target.value,
                    }))
                  }
                  maxLength={400}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {cmsDraft.capabilities.map((cap, idx) => (
                <div
                  key={cap.id}
                  className="p-3.5 bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-lg space-y-2.5"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={cap.title}
                      onChange={(e) =>
                        setCmsDraft((p) => ({
                          ...p,
                          capabilities: p.capabilities.map((c, i) =>
                            i === idx ? {...c, title: e.target.value} : c,
                          ),
                        }))
                      }
                      className="px-2.5 py-1.5 text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                    />
                    <input
                      type="text"
                      value={cap.metric}
                      onChange={(e) =>
                        setCmsDraft((p) => ({
                          ...p,
                          capabilities: p.capabilities.map((c, i) =>
                            i === idx ? {...c, metric: e.target.value} : c,
                          ),
                        }))
                      }
                      className="px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded text-blue-600 dark:text-blue-300 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={cap.description}
                    onChange={(e) =>
                      setCmsDraft((p) => ({
                        ...p,
                        capabilities: p.capabilities.map((c, i) =>
                          i === idx ? {...c, description: e.target.value} : c,
                        ),
                      }))
                    }
                    className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-500"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Workflow Heading
              </label>
              <input
                type="text"
                value={cmsDraft.workflowHeading}
                onChange={(e) =>
                  setCmsDraft((p) => ({...p, workflowHeading: e.target.value}))
                }
                maxLength={140}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Workflow Subheading
              </label>
              <input
                type="text"
                value={cmsDraft.workflowSubheading}
                onChange={(e) =>
                  setCmsDraft((p) => ({
                    ...p,
                    workflowSubheading: e.target.value,
                  }))
                }
                maxLength={400}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Security Heading
              </label>
              <input
                type="text"
                value={cmsDraft.securityHeading}
                onChange={(e) =>
                  setCmsDraft((p) => ({...p, securityHeading: e.target.value}))
                }
                maxLength={140}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Support Email
              </label>
              <input
                type="email"
                value={cmsDraft.supportEmail}
                onChange={(e) =>
                  setCmsDraft((p) => ({...p, supportEmail: e.target.value}))
                }
                maxLength={120}
                className={inputClass}
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Footer Tagline
              </label>
              <input
                type="text"
                value={cmsDraft.footerTagline}
                onChange={(e) =>
                  setCmsDraft((p) => ({...p, footerTagline: e.target.value}))
                }
                maxLength={240}
                className={inputClass}
              />
            </div>
          </div>
        </form>
      )}

      {/* TAB 3: PRIVACY, TERMS & SECURITY EDITOR */}
      {tab === 'legal' && (
        <form
          onSubmit={handleSaveLegalPage}
          className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] rounded-xl p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div className="flex items-center gap-2">
              {(['privacy', 'terms', 'security'] as LegalPageSlug[]).map(
                (slug) => (
                  <button
                    key={slug}
                    type="button"
                    onClick={() => setLegalSlug(slug)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                      legalSlug === slug
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
                    }`}
                  >
                    {slug === 'privacy'
                      ? 'Privacy Policy'
                      : slug === 'terms'
                        ? 'Terms & Conditions'
                        : 'Security Overview'}
                  </button>
                ),
              )}
            </div>

            <button
              type="submit"
              disabled={savingLegal}
              className="px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-lg transition-colors flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{savingLegal ? 'Publishing...' : 'Publish Document'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Document Title
              </label>
              <input
                type="text"
                value={legalDraft.title}
                onChange={(e) =>
                  setLegalDraft((p) => ({...p, title: e.target.value}))
                }
                maxLength={140}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Effective Date
              </label>
              <input
                type="text"
                value={legalDraft.effectiveDate}
                onChange={(e) =>
                  setLegalDraft((p) => ({...p, effectiveDate: e.target.value}))
                }
                maxLength={40}
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
              Summary
            </label>
            <input
              type="text"
              value={legalDraft.summary}
              onChange={(e) =>
                setLegalDraft((p) => ({...p, summary: e.target.value}))
              }
              maxLength={400}
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
              Full Policy Text
            </label>
            <textarea
              rows={14}
              value={legalDraft.content}
              onChange={(e) =>
                setLegalDraft((p) => ({...p, content: e.target.value}))
              }
              maxLength={25000}
              className={`${inputClass} leading-relaxed`}
            />
          </div>
        </form>
      )}

      {/* TAB 4: GLOBAL IN-APP BROADCASTS */}
      {tab === 'broadcasts' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSendBroadcast}
            className="lg:col-span-5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] rounded-xl p-5 space-y-4"
          >
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Send In-App Broadcast
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Deliver a real-time announcement banner to every matching StreamChat user dashboard.
              </p>
            </div>

            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Title
              </label>
              <input
                type="text"
                value={bTitle}
                onChange={(e) => setBTitle(e.target.value)}
                maxLength={140}
                placeholder="e.g. Scheduled Maintenance or New Overlay Pack"
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                  Severity
                </label>
                <select
                  value={bSeverity}
                  onChange={(e) =>
                    setBSeverity(e.target.value as BroadcastSeverity)
                  }
                  className={inputClass}
                >
                  <option value="info">Information</option>
                  <option value="warning">Advisory Warning</option>
                  <option value="urgent">Urgent Security / Alert</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                  Target Users
                </label>
                <select
                  value={bAudience}
                  onChange={(e) =>
                    setBAudience(e.target.value as BroadcastAudience)
                  }
                  className={inputClass}
                >
                  <option value="all">All Users</option>
                  <option value="active">Active Users Only</option>
                  <option value="restricted">Restricted Users Only</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Message
              </label>
              <textarea
                rows={4}
                value={bBody}
                onChange={(e) => setBBody(e.target.value)}
                maxLength={2000}
                placeholder="Write the announcement that will appear inside user dashboards..."
                className={inputClass}
              />
            </div>

            <button
              type="submit"
              disabled={sendingBroadcast || !bTitle.trim() || !bBody.trim()}
              className="w-full py-2.5 px-4 text-xs font-semibold bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              <Megaphone className="w-3.5 h-3.5" />
              <span>
                {sendingBroadcast ? 'Broadcasting...' : 'Send Across All Users'}
              </span>
            </button>
          </form>

          <div className="lg:col-span-7 border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Broadcast History ({broadcasts.length})
              </h3>
            </div>
            {broadcasts.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                No global announcements have been sent yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800/80">
                {broadcasts.map((msg) => (
                  <div
                    key={msg.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap text-xs">
                        {msg.severity === 'urgent' ? (
                          <ShieldAlert className="w-3.5 h-3.5 text-rose-500 dark:text-rose-400 shrink-0" />
                        ) : msg.severity === 'warning' ? (
                          <Ban className="w-3.5 h-3.5 text-amber-500 dark:text-amber-300 shrink-0" />
                        ) : (
                          <UserCheck className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                        )}
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {msg.title}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400">
                          · {msg.active ? 'Live' : 'Paused'} · Audience:{' '}
                          {msg.targetAudience}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {msg.body}
                      </p>
                      <div className="text-[11px] text-slate-500">
                        Sent by {msg.senderName}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleBroadcastActive(msg)}
                        className="px-2.5 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-md transition-colors whitespace-nowrap"
                      >
                        {msg.active ? 'Pause' : 'Resume'}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteBroadcast(msg.id)}
                        title="Delete broadcast"
                        className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
