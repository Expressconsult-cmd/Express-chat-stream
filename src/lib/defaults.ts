import type {
  LandingConfig,
  LegalPageDoc,
  LegalPageSlug,
  StudioRoomConfig,
} from '../types/platform';

export const DEFAULT_LANDING_CONFIG: LandingConfig = {
  heroEyebrow: 'Multi-Platform Broadcast & Overlay Studio',
  heroTitle: 'Unify live chat, animated lower-thirds, and broadcast audio in one click.',
  heroSubtitle:
    'Aggregate Twitch, YouTube Live, Kick, TikTok, and Discord comments alongside 18+ customizable lower-third templates, animated transition effects, scrolling tickers, Voice Notes On Air, and instant passcode group chat for OBS.',
  primaryCtaLabel: 'Create Free Account',
  secondaryCtaLabel: 'Sign In to Studio',
  announcementBarText:
    'New: 18+ Lower-Third Templates with Animated Light-Sweep Effects, Voice Notes "Play On Air" Waveform, & Instant Passcode Chat.',
  announcementBarEnabled: true,
  capabilitiesHeading: 'Built for live producers, creators, and broadcast teams',
  capabilitiesSubheading:
    'Every chat stream, animated lower-third template, scrolling ticker, voice note waveform, and transparent OBS source lives inside one fast control surface.',
  capabilities: [
    {
      id: 'cap-aggregation',
      title: '01. Live Multi-Platform Chat Feed',
      description:
        'Connect Twitch, YouTube Live, Kick, and custom webhooks simultaneously with native Unicode emoji, platform emotes, and one-click OBS casting.',
      metric: 'Sub-50ms WebSocket relay',
    },
    {
      id: 'cap-one-click',
      title: '02. 18+ Modular Lower-Thirds & Effects',
      description:
        'Choose from Classic Sacred Gold, Obsidian Gold Plate, Skewed Amber Split, Violet Kinetic Bars, Orbital Ring Fold, and Live News Straps with toggleable animated light sweeps, wipes, and slides.',
      metric: '18 animated templates',
    },
    {
      id: 'cap-ratios',
      title: '03. Voice Notes On Air & Waveform',
      description:
        'Queue voice notes from chat or mic, preview privately in the Ready-to-Air desk, and air a sleek animated Web Audio waveform banner with live captions.',
      metric: 'Real-time Web Audio',
    },
    {
      id: 'cap-ticker',
      title: '04. Full-Width Ticker & Passcode Chat',
      description:
        'Run continuous top or bottom marquees with urgent Alert Overrides alongside private direct and group chats guests can join via link and passcode.',
      metric: '16:9 · 9:16 · 4K transparent',
    },
  ],
  workflowHeading: 'From viewer message or voice note to broadcast graphic in seconds',
  workflowSubheading:
    'Keep chat locked at your reading position, trigger animated lower-thirds or scrolling alerts, and feed pure transparent browser sources to OBS Studio, Streamlabs, or vMix.',
  securityHeading: 'Enterprise-grade account protection and broadcast isolation',
  securitySubheading:
    'StreamChat protects creator rooms, personal profiles, and overlay endpoints with strict role separation and verified sessions.',
  securityItems: [
    {
      title: 'Verified Identity & Role Isolation',
      description:
        'Creator accounts require verified authentication, with strict rule-level separation between studio owners and platform administrators.',
    },
    {
      title: 'Private Room Keys & Safe Rendering',
      description:
        'Incoming chat and emotes are sanitized and rendered safely without raw HTML injection, isolating each studio room in memory.',
    },
    {
      title: 'Real-Time Moderation & Access Controls',
      description:
        'Administrators can pause, restrict, or revoke compromised accounts immediately and broadcast urgent security notices across active workspaces.',
    },
  ],
  footerTagline:
    'Low-latency live chat aggregation and broadcast overlay studio for modern multi-platform creators.',
  supportEmail: 'support@streamchat.studio',
};

export const DEFAULT_LEGAL_PAGES: Record<LegalPageSlug, LegalPageDoc> = {
  privacy: {
    slug: 'privacy',
    title: 'Privacy Policy',
    summary:
      'How StreamChat collects, uses, isolates, and protects creator account information and connected stream metadata.',
    effectiveDate: 'December 17, 2026',
    content: `1. Information We Collect
StreamChat collects only the information required to operate your studio workspace: your verified account identifier, email address, display name, optional profile image URL, and your saved studio overlay configurations (such as room slug, theme preset, aspect ratio, and overlay scale preferences).

2. Live Stream Chat Processing
Public messages ingested from connected platforms (Twitch, YouTube Live, Kick, or custom webhooks) are relayed over encrypted WebSocket connections to your active studio room and OBS browser overlay sources. StreamChat does not sell viewer chat logs or share message streams with third-party advertising networks.

3. Data Isolation & Access Control
Your personal account record is isolated using strict database access rules so only you and authorized platform administrators can view your account metadata. Overlay output URLs expose only the active studio visual stage for your chosen room ID without exposing your email address or private account settings.

4. Cookies, Local Preferences & Security
StreamChat uses essential authentication session storage managed by Firebase Authentication and local UI preferences (such as your active room key). We do not use third-party behavioral ad trackers.

5. Account Deletion & Contact
You may request permanent deletion or correction of your account records at any time by contacting our support team or through administrator moderation controls.`,
  },
  terms: {
    slug: 'terms',
    title: 'Terms & Conditions',
    summary:
      'Rules governing acceptable use, multi-platform stream integration, account status enforcement, and service availability.',
    effectiveDate: 'December 17, 2026',
    content: `1. Acceptance of Terms
By creating an account or signing into StreamChat, you agree to abide by these Terms & Conditions and all applicable platform guidelines for Twitch, YouTube, Kick, TikTok, Discord, and any connected streaming destinations.

2. Account Responsibilities
You are responsible for maintaining the security of your login credentials and any custom room IDs or webhook endpoints you connect to your studio. You must not share administrative access or attempt to access rooms or records belonging to other creators without authorization.

3. Acceptable Broadcast Conduct
StreamChat may not be used to distribute unlawful, abusive, harassing, or malicious content, automate spam across external chat channels, or attempt to bypass authentication, rate limits, or database security rules.

4. Account Restriction, Suspension & Deletion
Platform administrators reserve the right to restrict studio editing privileges, suspend (block) access, or permanently delete accounts that violate these terms, abuse connected platform APIs, or pose security risks to the service.

5. Service Modifications
StreamChat continuously updates overlay tools, platform connectors, and broadcast capabilities. Features and integrations may evolve as upstream streaming platforms update their public APIs.`,
  },
  security: {
    slug: 'security',
    title: 'Security & Trust Overview',
    summary:
      'Technical safeguards protecting authentication, database isolation, overlay sanitization, and administrator governance.',
    effectiveDate: 'December 17, 2026',
    content: `1. Verified Authentication & Role Separation
All dashboard and studio persistence routes require verified user authentication. Administrative permissions are strictly verified via hardened server-side database security rules and verified admin identity records—never via client-modifiable fields.

2. Zero-Trust Database Rules
Every read and write operation in Firestore enforces strict schema validation, field allowlists, immutable ownership checks, string length bounds, and server-side timestamps (request.time).

3. Safe Content & Emote Sanitization
All viewer messages, usernames, badges, and custom emotes are parsed into structured text and verified image tokens rendered through safe framework bindings, preventing cross-site scripting inside OBS browser sources.

4. Transport & Session Protection
All web traffic, authentication exchanges, and real-time WebSocket overlay sync operate over TLS/HTTPS in production. Restricted or blocked accounts are enforced in real time across both active client sessions and database write rules.

5. Reporting Security Issues
If you discover a potential vulnerability or suspicious account activity, contact our security desk promptly so administrators can investigate and broadcast timely workspace alerts.`,
  },
};

export function clampString(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function sanitizeRoomSlug(raw: string, fallback = 'studio-live'): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '')
    .slice(0, 48);
  return cleaned || fallback;
}

export function createDefaultStudioRoomConfig(
  uid: string,
  roomId: string,
): Omit<StudioRoomConfig, 'updatedAt'> {
  return {
    ownerUid: uid,
    roomId: sanitizeRoomSlug(roomId, `studio-${uid.slice(0, 8).toLowerCase()}`),
    aspectRatio: '16:9',
    theme: 'broadcast-pro',
    lowerThirdScale: 1.05,
    bannerScale: 1.15,
    tickerScale: 1,
    tickerEnabled: false,
    chatDockEnabled: true,
  };
}
