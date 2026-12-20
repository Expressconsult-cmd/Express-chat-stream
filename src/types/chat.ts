export type ChatThreadType = 'direct' | 'group';

export type ChatMessageKind =
  | 'text'
  | 'emoji'
  | 'sticker'
  | 'file'
  | 'voice'
  | 'system';

export interface ChatThreadMember {
  uid: string;
  displayName: string;
  photoURL: string;
  role: 'owner' | 'member';
  isGuest?: boolean;
  joinedAt?: number;
}

export interface ChatThread {
  id: string;
  type: ChatThreadType;
  title: string;
  description: string;
  creatorUid: string;
  creatorName?: string;
  inviteCode: string;
  inviteEnabled: boolean;
  maxMembers: number;
  memberUids: string[];
  memberNames: Record<string, string>;
  members?: ChatThreadMember[];
  messageSeq: number;
  lastMessagePreview: string;
  lastMessageType: ChatMessageKind;
  lastMessageSenderUid: string;
  lastMessageSenderName: string;
  lastMessageAt?: number;
  createdAt?: number;
  updatedAt?: number;
  myLastReadSeq?: number;
  myMuted?: boolean;
}

export interface ChatThreadMessage {
  id: string;
  threadId: string;
  senderUid: string;
  senderName: string;
  senderPhoto: string;
  kind: ChatMessageKind;
  text: string;
  stickerId: string;
  stickerLabel: string;
  attachmentUrl: string;
  attachmentName: string;
  attachmentMime: string;
  attachmentSize: number;
  voiceDurationSec: number;
  replyToId: string;
  replyToPreview: string;
  reactions: Record<string, string[]>;
  deleted: boolean;
  createdAt?: number;
  updatedAt?: number;
}

export interface ChatPublicLookup {
  id: string;
  type: ChatThreadType;
  title: string;
  description: string;
  creatorName: string;
  inviteEnabled: boolean;
  memberCount: number;
  maxMembers: number;
  isFull: boolean;
}
