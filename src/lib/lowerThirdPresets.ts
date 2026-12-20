import type {
  LowerThirdDesignVariant,
  LowerThirdEmblemId,
  LowerThirdFontPairing,
  LowerThirdLogoShape,
  LowerThirdModeLayout,
  ModularLowerThirdState,
  TickerConfig,
} from '../types/stream';

export interface ModeLayoutMeta {
  id: LowerThirdModeLayout;
  label: string;
  description: string;
  primaryLabel: string;
  roleLabel: string;
  secondaryLabel: string;
  subtitleLabel: string;
  sample: Partial<ModularLowerThirdState>;
}

export const MODE_LAYOUTS: Record<LowerThirdModeLayout, ModeLayoutMeta> = {
  preacher: {
    id: 'preacher',
    label: 'Preacher / Speaker',
    description: 'Logo + Speaker Name + Role Badge + Theme/Topic + Optional Subtitle',
    primaryLabel: 'Speaker / Preacher Name',
    roleLabel: 'Role / Title Badge',
    secondaryLabel: 'Sermon Theme / Topic',
    subtitleLabel: 'Service / Session Subtitle (Optional)',
    sample: {
      primaryTitle: 'Rev. Dr. David Okonkwo',
      roleBadge: 'Senior Pastor',
      secondaryBar: 'Walking in Divine Favor & Restoration',
      subtitle: 'Sunday Morning Worship Service',
      showLogo: true,
      showBadge: true,
      showSecondary: true,
      showSubtitle: true,
    },
  },
  song: {
    id: 'song',
    label: 'Song / Worship',
    description: 'Logo + Song Title + Artist/Writer + Optional CCLI # or Verse Label',
    primaryLabel: 'Song Title',
    roleLabel: 'Artist / Songwriter',
    secondaryLabel: 'Verse Label or CCLI # (Optional)',
    subtitleLabel: 'Worship Leader / Choir (Optional)',
    sample: {
      primaryTitle: 'Great Is Thy Faithfulness',
      roleBadge: 'Thomas O. Chisholm',
      secondaryBar: 'Verse 1 · CCLI #18723',
      subtitle: 'Sanctuary Worship Team',
      showLogo: true,
      showBadge: true,
      showSecondary: true,
      showSubtitle: true,
    },
  },
  guest: {
    id: 'guest',
    label: 'Guest / Testimony',
    description: 'Logo + Guest Name + Location/Title + Subtitle',
    primaryLabel: 'Guest Full Name',
    roleLabel: 'Location / Title',
    secondaryLabel: 'Testimony / Segment Focus',
    subtitleLabel: 'Subtitle / Affiliation (Optional)',
    sample: {
      primaryTitle: 'Dr. Elizabeth Vance',
      roleBadge: 'Keynote Speaker',
      secondaryBar: 'Faith & Leadership in the Marketplace',
      subtitle: 'Annual Leadership Summit',
      showLogo: true,
      showBadge: true,
      showSecondary: true,
      showSubtitle: true,
    },
  },
  announcement: {
    id: 'announcement',
    label: 'Announcement / Alert',
    description: 'Logo + Title/Theme + Scrolling Ticker only',
    primaryLabel: 'Announcement Headline',
    roleLabel: 'Category Tag',
    secondaryLabel: 'Short Callout Line (Optional)',
    subtitleLabel: 'Time / Venue Note (Optional)',
    sample: {
      primaryTitle: 'Midweek Refuel Service This Wednesday',
      roleBadge: 'Announcement',
      secondaryBar: 'Doors open 6:00 PM · Main Auditorium & Online',
      subtitle: '',
      showLogo: true,
      showBadge: false,
      showSecondary: true,
      showSubtitle: false,
    },
  },
};

export type VariantCategory = 'all' | 'faith' | 'modern' | 'broadcast' | 'editorial';

export interface DesignVariantMeta {
  id: LowerThirdDesignVariant;
  name: string;
  category: Exclude<VariantCategory, 'all'>;
  tagline: string;
  defaultPaletteId: string;
  defaultPrimary: string;
  defaultAccent: string;
  defaultText: string;
  defaultFont: LowerThirdFontPairing;
  defaultLogoShape: LowerThirdLogoShape;
  defaultEmblem: LowerThirdEmblemId;
  defaultCornerStyle: 'sharp' | 'balanced' | 'pill';
}

export const DESIGN_VARIANTS: Record<LowerThirdDesignVariant, DesignVariantMeta> = {
  'sacred-gold': {
    id: 'sacred-gold',
    name: 'Classic Sacred / Royal Gold',
    category: 'faith',
    tagline: 'Overlapping gold bezel crest, chamfered royal bars & brass role tab',
    defaultPaletteId: 'royal-gold',
    defaultPrimary: '#0E1B31',
    defaultAccent: '#D4AF37',
    defaultText: '#FFFFFF',
    defaultFont: 'playfair-inter',
    defaultLogoShape: 'circle',
    defaultEmblem: 'sacred-crest',
    defaultCornerStyle: 'balanced',
  },
  'modern-glass': {
    id: 'modern-glass',
    name: 'Modern Minimalist / Glass',
    category: 'modern',
    tagline: 'Frosted glass bevel bars, glowing top edge & angled translucent badge',
    defaultPaletteId: 'modern-slate',
    defaultPrimary: '#1E293B',
    defaultAccent: '#60A5FA',
    defaultText: '#F8FAFC',
    defaultFont: 'outfit-jakarta',
    defaultLogoShape: 'rounded',
    defaultEmblem: 'modern-diamond',
    defaultCornerStyle: 'balanced',
  },
  'vibrant-contemporary': {
    id: 'vibrant-contemporary',
    name: 'Vibrant Contemporary / Gradient',
    category: 'faith',
    tagline: 'Glowing gradient logo rim, indigo-to-crimson ribbon & angled sub-bar',
    defaultPaletteId: 'indigo-crimson',
    defaultPrimary: '#2E1A6B',
    defaultAccent: '#E11D48',
    defaultText: '#FFFFFF',
    defaultFont: 'poppins-opensans',
    defaultLogoShape: 'rounded',
    defaultEmblem: 'sanctuary-arch',
    defaultCornerStyle: 'balanced',
  },
  'corporate-editorial': {
    id: 'corporate-editorial',
    name: 'Corporate / General Broadcast',
    category: 'broadcast',
    tagline: 'Metallic shield frame, slate-teal bar & slanted brass keynote badge',
    defaultPaletteId: 'slate-teal-gold',
    defaultPrimary: '#162836',
    defaultAccent: '#C59B43',
    defaultText: '#FFFFFF',
    defaultFont: 'montserrat-roboto',
    defaultLogoShape: 'rounded',
    defaultEmblem: 'broadcast-shield',
    defaultCornerStyle: 'balanced',
  },
  'cathedral-brass': {
    id: 'cathedral-brass',
    name: 'Cathedral Ivory & Brass',
    category: 'faith',
    tagline: 'Warm pearl alabaster plate, inlaid gold rules & classical serif poise',
    defaultPaletteId: 'cathedral-ivory',
    defaultPrimary: '#FAF7F0',
    defaultAccent: '#B45309',
    defaultText: '#1C1917',
    defaultFont: 'cormorant-jakarta',
    defaultLogoShape: 'circle',
    defaultEmblem: 'royal-crown',
    defaultCornerStyle: 'sharp',
  },
  'angled-ribbon': {
    id: 'angled-ribbon',
    name: 'Angled Broadcast Ribbon',
    category: 'broadcast',
    tagline: 'Dynamic slanted parallelogram ribbons with crisp accent slash',
    defaultPaletteId: 'midnight-blue',
    defaultPrimary: '#0F172A',
    defaultAccent: '#2563EB',
    defaultText: '#FFFFFF',
    defaultFont: 'oswald-roboto',
    defaultLogoShape: 'rounded',
    defaultEmblem: 'live-signal',
    defaultCornerStyle: 'sharp',
  },
  'podcast-neon': {
    id: 'podcast-neon',
    name: 'Studio Podcast Capsule',
    category: 'modern',
    tagline: 'Floating capsule rail with luminous rim & compact equalizer bar',
    defaultPaletteId: 'emerald-studio',
    defaultPrimary: '#0B131E',
    defaultAccent: '#10B981',
    defaultText: '#F8FAFC',
    defaultFont: 'outfit-jakarta',
    defaultLogoShape: 'circle',
    defaultEmblem: 'podcast-mic',
    defaultCornerStyle: 'pill',
  },
  'minimal-split': {
    id: 'minimal-split',
    name: 'Minimalist Floating Line',
    category: 'editorial',
    tagline: 'Clean floating typography over an expanding hairline divider rule',
    defaultPaletteId: 'obsidian-chrome',
    defaultPrimary: '#090D16',
    defaultAccent: '#F8FAFC',
    defaultText: '#FFFFFF',
    defaultFont: 'outfit-jakarta',
    defaultLogoShape: 'none',
    defaultEmblem: 'studio-spark',
    defaultCornerStyle: 'sharp',
  },
  'cinema-l3': {
    id: 'cinema-l3',
    name: 'Cinema Documentary Plate',
    category: 'editorial',
    tagline: 'Wide letterspaced editorial matte bar with subtle corner brackets',
    defaultPaletteId: 'warm-obsidian',
    defaultPrimary: '#141417',
    defaultAccent: '#EAB308',
    defaultText: '#FAFAF9',
    defaultFont: 'cormorant-jakarta',
    defaultLogoShape: 'rounded',
    defaultEmblem: 'global-reach',
    defaultCornerStyle: 'sharp',
  },
  'tech-keynote': {
    id: 'tech-keynote',
    name: 'Summit / Tech Keynote',
    category: 'modern',
    tagline: 'Chamfered obsidian stage card with electric gradient underline',
    defaultPaletteId: 'cyan-cobalt',
    defaultPrimary: '#0B1120',
    defaultAccent: '#38BDF8',
    defaultText: '#F8FAFC',
    defaultFont: 'montserrat-roboto',
    defaultLogoShape: 'rounded',
    defaultEmblem: 'studio-spark',
    defaultCornerStyle: 'balanced',
  },
  'warm-amber': {
    id: 'warm-amber',
    name: 'Sanctuary Warm Espresso',
    category: 'faith',
    tagline: 'Rich mahogany dark frame with glowing amber gold crest medallion',
    defaultPaletteId: 'deep-burgundy',
    defaultPrimary: '#2A0F14',
    defaultAccent: '#F59E0B',
    defaultText: '#FFFBEB',
    defaultFont: 'playfair-inter',
    defaultLogoShape: 'circle',
    defaultEmblem: 'worship-flame',
    defaultCornerStyle: 'balanced',
  },
  'broadcast-breaking': {
    id: 'broadcast-breaking',
    name: 'Live Broadcast / Headline',
    category: 'broadcast',
    tagline: 'High-contrast two-tier television strap with sharp corner flag',
    defaultPaletteId: 'crimson-news',
    defaultPrimary: '#111827',
    defaultAccent: '#DC2626',
    defaultText: '#FFFFFF',
    defaultFont: 'oswald-roboto',
    defaultLogoShape: 'none',
    defaultEmblem: 'live-signal',
    defaultCornerStyle: 'sharp',
  },
  'amber-circle-split': {
    id: 'amber-circle-split',
    name: 'Amber Orb Slanted Strap',
    category: 'broadcast',
    tagline: 'Overlapping circular amber medallion + skewed jet-black bars & accent lines',
    defaultPaletteId: 'amber-jet',
    defaultPrimary: '#0E0F12',
    defaultAccent: '#F59E0B',
    defaultText: '#FFFFFF',
    defaultFont: 'oswald-roboto',
    defaultLogoShape: 'circle',
    defaultEmblem: 'studio-spark',
    defaultCornerStyle: 'sharp',
  },
  'amber-circle-right': {
    id: 'amber-circle-right',
    name: 'Amber Orb Right-Lock',
    category: 'modern',
    tagline: 'Right-anchored circular emblem over dual slanted obsidian & gold bars',
    defaultPaletteId: 'amber-jet',
    defaultPrimary: '#0E0F12',
    defaultAccent: '#F59E0B',
    defaultText: '#FFFFFF',
    defaultFont: 'oswald-roboto',
    defaultLogoShape: 'circle',
    defaultEmblem: 'live-signal',
    defaultCornerStyle: 'sharp',
  },
  'orbital-ring-fold': {
    id: 'orbital-ring-fold',
    name: 'Orbital Folded Ribbon',
    category: 'faith',
    tagline: '3D framed left orb wrapped in an angled orange corner wedge & double gold rails',
    defaultPaletteId: 'slate-amber-fold',
    defaultPrimary: '#1F262E',
    defaultAccent: '#EA8C1E',
    defaultText: '#FACC15',
    defaultFont: 'playfair-inter',
    defaultLogoShape: 'circle',
    defaultEmblem: 'sacred-crest',
    defaultCornerStyle: 'sharp',
  },
  'live-news-strap': {
    id: 'live-news-strap',
    name: 'LIVE News & Social Strap',
    category: 'broadcast',
    tagline: 'Square LIVE red/gold badge, bright top tag tab, white headline & crimson footer bar',
    defaultPaletteId: 'newsroom-red-gold',
    defaultPrimary: '#991B1B',
    defaultAccent: '#EAB308',
    defaultText: '#111827',
    defaultFont: 'montserrat-roboto',
    defaultLogoShape: 'rounded',
    defaultEmblem: 'live-signal',
    defaultCornerStyle: 'balanced',
  },
  'violet-kinetic-bars': {
    id: 'violet-kinetic-bars',
    name: 'Kinetic Violet Ribbons',
    category: 'modern',
    tagline: 'Multi-layered skewed deep violet & lavender ribbons with diagonal speed tail',
    defaultPaletteId: 'electric-violet',
    defaultPrimary: '#3B0764',
    defaultAccent: '#C084FC',
    defaultText: '#FFFFFF',
    defaultFont: 'montserrat-roboto',
    defaultLogoShape: 'rounded',
    defaultEmblem: 'modern-diamond',
    defaultCornerStyle: 'sharp',
  },
  'obsidian-gold-plate': {
    id: 'obsidian-gold-plate',
    name: 'History Gold-Leaf Plate',
    category: 'editorial',
    tagline: 'Warm gold-leaf emblem spine paired with glossy dark obsidian & silver lower rail',
    defaultPaletteId: 'parchment-obsidian',
    defaultPrimary: '#11161B',
    defaultAccent: '#F6C453',
    defaultText: '#FFFFFF',
    defaultFont: 'cormorant-jakarta',
    defaultLogoShape: 'rounded',
    defaultEmblem: 'royal-crown',
    defaultCornerStyle: 'balanced',
  },
};

export interface ColorPalettePreset {
  id: string;
  name: string;
  primaryColor: string;
  accentColor: string;
  textColor: string;
}

export const COLOR_PALETTE_PRESETS: ColorPalettePreset[] = [
  {
    id: 'royal-gold',
    name: 'Royal Gold',
    primaryColor: '#0E1B31',
    accentColor: '#D4AF37',
    textColor: '#FFFFFF',
  },
  {
    id: 'amber-jet',
    name: 'Amber & Jet',
    primaryColor: '#0E0F12',
    accentColor: '#F59E0B',
    textColor: '#FFFFFF',
  },
  {
    id: 'parchment-obsidian',
    name: 'Gold Leaf & Obsidian',
    primaryColor: '#11161B',
    accentColor: '#F6C453',
    textColor: '#FFFFFF',
  },
  {
    id: 'electric-violet',
    name: 'Kinetic Violet',
    primaryColor: '#3B0764',
    accentColor: '#C084FC',
    textColor: '#FFFFFF',
  },
  {
    id: 'newsroom-red-gold',
    name: 'Live Red & Gold',
    primaryColor: '#991B1B',
    accentColor: '#EAB308',
    textColor: '#111827',
  },
  {
    id: 'slate-amber-fold',
    name: 'Charcoal & Orange',
    primaryColor: '#1F262E',
    accentColor: '#EA8C1E',
    textColor: '#FACC15',
  },
  {
    id: 'cathedral-ivory',
    name: 'Cathedral Ivory',
    primaryColor: '#FAF7F0',
    accentColor: '#B45309',
    textColor: '#1C1917',
  },
  {
    id: 'midnight-blue',
    name: 'Midnight Blue',
    primaryColor: '#0F172A',
    accentColor: '#3B82F6',
    textColor: '#F8FAFC',
  },
  {
    id: 'deep-burgundy',
    name: 'Burgundy & Gold',
    primaryColor: '#2A0F14',
    accentColor: '#F59E0B',
    textColor: '#FFFBEB',
  },
  {
    id: 'forest-brass',
    name: 'Forest & Brass',
    primaryColor: '#0D281E',
    accentColor: '#CA8A04',
    textColor: '#F0FDF4',
  },
  {
    id: 'modern-slate',
    name: 'Frosted Slate',
    primaryColor: '#1E293B',
    accentColor: '#60A5FA',
    textColor: '#F8FAFC',
  },
  {
    id: 'indigo-crimson',
    name: 'Indigo & Crimson',
    primaryColor: '#2E1A6B',
    accentColor: '#E11D48',
    textColor: '#FFFFFF',
  },
  {
    id: 'slate-teal-gold',
    name: 'Teal & Brass',
    primaryColor: '#162836',
    accentColor: '#C59B43',
    textColor: '#FFFFFF',
  },
  {
    id: 'emerald-studio',
    name: 'Studio Emerald',
    primaryColor: '#0B131E',
    accentColor: '#10B981',
    textColor: '#F8FAFC',
  },
  {
    id: 'cyan-cobalt',
    name: 'Arctic Cyan',
    primaryColor: '#0B1120',
    accentColor: '#38BDF8',
    textColor: '#F8FAFC',
  },
  {
    id: 'crimson-news',
    name: 'Broadcast Crimson',
    primaryColor: '#111827',
    accentColor: '#DC2626',
    textColor: '#FFFFFF',
  },
  {
    id: 'obsidian-chrome',
    name: 'Obsidian Chrome',
    primaryColor: '#090D16',
    accentColor: '#E2E8F0',
    textColor: '#FFFFFF',
  },
];

export interface FontPairingSpec {
  id: LowerThirdFontPairing;
  label: string;
  headingFont: string;
  bodyFont: string;
}

export const FONT_PAIRINGS: Record<LowerThirdFontPairing, FontPairingSpec> = {
  'playfair-inter': {
    id: 'playfair-inter',
    label: 'Playfair Display + Inter',
    headingFont: '"Playfair Display", Georgia, serif',
    bodyFont: '"Inter", system-ui, sans-serif',
  },
  'cormorant-jakarta': {
    id: 'cormorant-jakarta',
    label: 'Cormorant Garamond + Jakarta',
    headingFont: '"Cormorant Garamond", Georgia, serif',
    bodyFont: '"Plus Jakarta Sans", system-ui, sans-serif',
  },
  'montserrat-roboto': {
    id: 'montserrat-roboto',
    label: 'Montserrat + Roboto',
    headingFont: '"Montserrat", system-ui, sans-serif',
    bodyFont: '"Roboto", system-ui, sans-serif',
  },
  'poppins-opensans': {
    id: 'poppins-opensans',
    label: 'Poppins + Open Sans',
    headingFont: '"Poppins", system-ui, sans-serif',
    bodyFont: '"Open Sans", system-ui, sans-serif',
  },
  'outfit-jakarta': {
    id: 'outfit-jakarta',
    label: 'Outfit + Plus Jakarta Sans',
    headingFont: '"Outfit", system-ui, sans-serif',
    bodyFont: '"Plus Jakarta Sans", system-ui, sans-serif',
  },
  'oswald-roboto': {
    id: 'oswald-roboto',
    label: 'Oswald + Roboto Condensed',
    headingFont: '"Oswald", system-ui, sans-serif',
    bodyFont: '"Roboto", system-ui, sans-serif',
  },
};

export interface EmblemPresetMeta {
  id: LowerThirdEmblemId;
  label: string;
}

export const EMBLEM_PRESETS: EmblemPresetMeta[] = [
  {id: 'sacred-crest', label: 'Sacred Crest'},
  {id: 'sanctuary-arch', label: 'Sanctuary Arch'},
  {id: 'modern-diamond', label: 'Geometric M'},
  {id: 'broadcast-shield', label: 'Broadcast Shield'},
  {id: 'royal-crown', label: 'Laurel Crown'},
  {id: 'worship-flame', label: 'Eternal Flame'},
  {id: 'podcast-mic', label: 'Studio Mic'},
  {id: 'live-signal', label: 'Broadcast Wave'},
  {id: 'global-reach', label: 'World Outreach'},
  {id: 'studio-spark', label: 'Summit Emblem'},
];

export interface PersistedStudioData {
  modularLowerThird?: Partial<ModularLowerThirdState>;
  ticker?: Partial<TickerConfig>;
  savedThemes?: ColorPalettePreset[];
}

const STUDIO_STORAGE_KEY = 'streamchat_modular_studio_v1';

export function loadPersistedStudioData(): PersistedStudioData {
  try {
    const raw = localStorage.getItem(STUDIO_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as PersistedStudioData;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function savePersistedStudioData(patch: Partial<PersistedStudioData>) {
  try {
    const current = loadPersistedStudioData();
    const merged: PersistedStudioData = {
      ...current,
      ...patch,
    };
    localStorage.setItem(STUDIO_STORAGE_KEY, JSON.stringify(merged));
  } catch {
    // ignore quota or privacy storage errors
  }
}

/**
 * Strips script tags, foreignObject, javascript: URLs, and inline event handlers
 * from uploaded SVG files and returns a safe data URL for <img> rendering.
 */
export function sanitizeSvgToDataUrl(rawSvg: string): string {
  const cleaned = rawSvg
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '')
    .trim();
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(cleaned)}`;
}

export async function readLogoFileSafely(file: File): Promise<string> {
  if (file.size > 512 * 1024) {
    throw new Error('Logo image must be 512 KB or smaller.');
  }
  const mime = (file.type || '').toLowerCase();
  const isSvg = mime === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg');
  const isRaster =
    mime === 'image/png' ||
    mime === 'image/jpeg' ||
    mime === 'image/webp' ||
    /\.(png|jpg|jpeg|webp)$/i.test(file.name);

  if (!isSvg && !isRaster) {
    throw new Error('Upload a PNG, SVG, JPG, or WebP logo file.');
  }

  if (isSvg) {
    const text = await file.text();
    if (!text.toLowerCase().includes('<svg')) {
      throw new Error('Invalid SVG file.');
    }
    return sanitizeSvgToDataUrl(text);
  }

  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Could not read logo file.'));
    };
    reader.onerror = () => reject(new Error('Could not read logo file.'));
    reader.readAsDataURL(file);
  });
}
