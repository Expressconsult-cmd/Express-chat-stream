import type {AspectRatioPreset, OverlayThemePreset} from './stream';

export type UserRole = 'user' | 'admin';
export type UserStatus = 'active' | 'restricted' | 'blocked';
export type LegalPageSlug = 'privacy' | 'terms' | 'security';
export type BroadcastSeverity = 'info' | 'warning' | 'urgent';
export type BroadcastAudience = 'all' | 'active' | 'restricted';

export interface LandingCapability {
  id: string;
  title: string;
  description: string;
  metric: string;
}

export interface LandingSecurityItem {
  title: string;
  description: string;
}

export interface LandingConfig {
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  primaryCtaLabel: string;
  secondaryCtaLabel: string;
  announcementBarText: string;
  announcementBarEnabled: boolean;
  capabilitiesHeading: string;
  capabilitiesSubheading: string;
  capabilities: LandingCapability[];
  workflowHeading: string;
  workflowSubheading: string;
  securityHeading: string;
  securitySubheading: string;
  securityItems: LandingSecurityItem[];
  footerTagline: string;
  supportEmail: string;
  updatedAt?: unknown;
  updatedBy?: string;
}

export interface LegalPageDoc {
  slug: LegalPageSlug;
  title: string;
  summary: string;
  content: string;
  effectiveDate: string;
  updatedAt?: unknown;
  updatedBy?: string;
}

export interface UserAccount {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  role: UserRole;
  status: UserStatus;
  statusReason: string;
  roomId: string;
  acceptedTerms: boolean;
  acceptedTermsAt?: unknown;
  createdAt?: unknown;
  updatedAt?: unknown;
  lastLoginAt?: unknown;
}

export interface StudioRoomConfig {
  ownerUid: string;
  roomId: string;
  aspectRatio: AspectRatioPreset;
  theme: OverlayThemePreset;
  lowerThirdScale: number;
  bannerScale: number;
  tickerScale: number;
  tickerEnabled: boolean;
  chatDockEnabled: boolean;
  updatedAt?: unknown;
}

export interface BroadcastMessage {
  id: string;
  title: string;
  body: string;
  severity: BroadcastSeverity;
  targetAudience: BroadcastAudience;
  active: boolean;
  senderUid: string;
  senderName: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}
