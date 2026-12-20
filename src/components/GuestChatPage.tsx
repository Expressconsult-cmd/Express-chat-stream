import {ArrowLeft, KeyRound, Lock, MessageSquare, Users} from 'lucide-react';
import React, {useEffect, useState} from 'react';
import {
  extractPasscodeFromInput,
  extractThreadIdFromInput,
  useDirectChat,
} from '../hooks/useDirectChat';
import type {ChatPublicLookup} from '../types/chat';
import {ChatView} from './ChatView';
import {ThemeToggleButton} from './ThemeToggleButton';

export function GuestChatPage({
  initialJoinTarget,
  initialPasscode,
  onExitToLanding,
  onOpenSignIn,
}: {
  initialJoinTarget?: string | null;
  initialPasscode?: string | null;
  onExitToLanding: () => void;
  onOpenSignIn: () => void;
}) {
  const directChat = useDirectChat({isChatTabActive: true});
  const {lookupThreadByLink, joinWithPasscode, threads, leaveGuestSession} =
    directChat;

  const [displayNameInput, setDisplayNameInput] = useState('');
  const [linkOrIdInput, setLinkOrIdInput] = useState(
    () => initialJoinTarget || '',
  );
  const [passcodeInput, setPasscodeInput] = useState(
    () => initialPasscode || '',
  );
  const [showLinkField, setShowLinkField] = useState(
    () => !initialJoinTarget,
  );
  const [roomPreview, setRoomPreview] = useState<ChatPublicLookup | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);

  useEffect(() => {
    const cleanId = extractThreadIdFromInput(linkOrIdInput);
    if (!cleanId) {
      setRoomPreview(null);
      setLookupError(null);
      return;
    }
    let cancelled = false;
    void lookupThreadByLink(cleanId)
      .then((info) => {
        if (cancelled) return;
        setRoomPreview(info);
        setLookupError(
          info ? null : 'This chat link could not be found or has ended.',
        );
      })
      .catch(() => {
        if (!cancelled) setRoomPreview(null);
      });
    return () => {
      cancelled = true;
    };
  }, [linkOrIdInput, lookupThreadByLink]);

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = displayNameInput.trim();
    if (!cleanName) {
      setJoinError('Please enter your display name so people know who joined.');
      return;
    }
    const cleanPasscode = extractPasscodeFromInput(passcodeInput);
    if (cleanPasscode.length < 4) {
      setJoinError('Enter the chat passcode provided with your invite link.');
      return;
    }

    setJoining(true);
    setJoinError(null);
    try {
      await joinWithPasscode({
        threadIdOrLink: linkOrIdInput.trim(),
        passcode: cleanPasscode,
        guestDisplayName: cleanName,
      });
    } catch (err) {
      setJoinError(
        err instanceof Error ? err.message : 'Unable to unlock this chat.',
      );
    } finally {
      setJoining(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B0F17] text-slate-900 dark:text-slate-100 flex flex-col transition-colors">
      {/* Compact Header */}
      <header className="border-b border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0E1420]">
        <div className="max-w-[1440px] mx-auto px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                leaveGuestSession();
                onExitToLanding();
              }}
              className="flex items-center gap-2.5 whitespace-nowrap shrink-0"
            >
              <img
                src="/assets/aistudio/STREAMCHATLOGO_32b03311.jpg"
                alt="StreamChat"
                referrerPolicy="no-referrer"
                className="h-9 w-auto rounded-md object-contain shrink-0 border border-slate-300 dark:border-slate-700/70"
              />
              <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                StreamChat
              </span>
            </a>
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              <span aria-hidden="true">·</span>
              <MessageSquare className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>Passcode Chat Access (No Sign-In Needed)</span>
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <ThemeToggleButton />
            {threads.length > 0 && (
              <button
                type="button"
                onClick={() => leaveGuestSession()}
                className="px-3 py-1.5 text-xs font-medium border border-slate-300 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Switch Name
              </button>
            )}
            <button
              type="button"
              onClick={onOpenSignIn}
              className="px-3.5 py-2 text-xs font-semibold bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 rounded-lg transition-colors whitespace-nowrap"
            >
              Creator Sign In
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-6 py-6 flex flex-col">
        {threads.length === 0 ? (
          <div className="flex-1 flex items-center justify-center py-6">
            <div className="w-full max-w-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] rounded-2xl p-6 sm:p-7 shadow-lg dark:shadow-none space-y-5">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400">
                  <KeyRound className="w-4 h-4" />
                  <span>Instant Chat Access</span>
                </div>
                <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  {roomPreview
                    ? `Join "${roomPreview.title}"`
                    : 'Join a Chat with Passcode'}
                </h1>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  No account or sign-in required. Enter your name and the chat passcode to connect right away.
                </p>
              </div>

              {roomPreview && (
                <div className="p-3.5 rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/35 space-y-1 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                      <span>
                        {roomPreview.type === 'group'
                          ? 'Group Chat'
                          : 'Direct 1-on-1 Chat'}
                      </span>
                    </span>
                    <span className="font-mono text-[11px] text-slate-600 dark:text-slate-300">
                      {roomPreview.memberCount}/{roomPreview.maxMembers} joined
                    </span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300">
                    Hosted by {roomPreview.creatorName}
                    {roomPreview.description
                      ? ` · ${roomPreview.description}`
                      : ''}
                  </p>
                  {(!roomPreview.inviteEnabled || roomPreview.isFull) && (
                    <p className="text-rose-600 dark:text-rose-400 font-medium pt-1">
                      {roomPreview.isFull
                        ? 'This conversation is currently at member capacity.'
                        : 'New joins are currently paused by the host.'}
                    </p>
                  )}
                </div>
              )}

              {lookupError && (
                <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200">
                  {lookupError}
                </div>
              )}

              <form onSubmit={handleJoinSubmit} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Your Display Name
                  </label>
                  <input
                    type="text"
                    required
                    value={displayNameInput}
                    onChange={(e) => setDisplayNameInput(e.target.value)}
                    maxLength={80}
                    placeholder="Enter your name"
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-[#0B0F17] border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                  />
                </div>

                {showLinkField ? (
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                        Chat Link or ID (Optional if passcode entered)
                      </label>
                    </div>
                    <input
                      type="text"
                      value={linkOrIdInput}
                      onChange={(e) => setLinkOrIdInput(e.target.value)}
                      placeholder="Paste shared chat link or ID..."
                      className="w-full px-3.5 py-2.5 text-xs font-mono bg-slate-50 dark:bg-[#0B0F17] border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                ) : (
                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="truncate">
                      Invite link attached
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowLinkField(true)}
                      className="text-blue-600 dark:text-blue-400 hover:underline shrink-0"
                    >
                      Change link
                    </button>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Chat Passcode
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      required
                      value={passcodeInput}
                      onChange={(e) =>
                        setPasscodeInput(e.target.value.toUpperCase())
                      }
                      maxLength={16}
                      placeholder="Enter passcode (e.g. 7K9M2P)"
                      className="w-full pl-10 pr-3.5 py-2.5 text-sm font-mono uppercase tracking-wider bg-slate-50 dark:bg-[#0B0F17] border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                {joinError && (
                  <p className="text-xs text-rose-600 dark:text-rose-400 leading-relaxed">
                    {joinError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={joining}
                  className="w-full py-2.5 px-4 text-sm font-semibold bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-xl transition-colors"
                >
                  {joining ? 'Unlocking Chat...' : 'Enter Chat'}
                </button>
              </form>

              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <button
                  type="button"
                  onClick={onExitToLanding}
                  className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Home</span>
                </button>
                <span>No sign-in required</span>
              </div>
            </div>
          </div>
        ) : (
          <ChatView chat={directChat} />
        )}
      </main>
    </div>
  );
}
