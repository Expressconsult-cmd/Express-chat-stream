import {FONT_PAIRINGS} from '../lib/lowerThirdPresets';
import type {
  LowerThirdDesignVariant,
  ModularLowerThirdState,
} from '../types/stream';
import {LowerThirdEmblemSvg} from './LowerThirdEmblem';

function hexToRgba(hex: string, alpha: number): string {
  const clean = (hex || '').replace('#', '');
  if (clean.length !== 6) return `rgba(14, 27, 49, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) {
    return `rgba(14, 27, 49, ${alpha})`;
  }
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function getCornerRadiusPx(
  cornerStyle: ModularLowerThirdState['cornerStyle'],
  fallbackPx: number,
): number {
  if (cornerStyle === 'sharp') return 2;
  if (cornerStyle === 'pill') return 26;
  return fallbackPx;
}

export function ModularLowerThirdContent({
  config,
  scale = 1,
  animate = true,
}: {
  config: ModularLowerThirdState;
  scale?: number;
  animate?: boolean;
}) {
  const fonts =
    FONT_PAIRINGS[config.fontPairing] || FONT_PAIRINGS['playfair-inter'];

  const isAnimated = animate && config.animatedEffect !== false;

  const transitionClass = isAnimated
    ? config.transition === 'wipe-reveal'
      ? 'animate-l3-wipe-reveal'
      : config.transition === 'fade-up'
        ? 'animate-l3-fade-up'
        : 'animate-l3-slide-left'
    : '';

  const sheenClass = isAnimated ? 'l3-animated-sheen overflow-hidden' : '';
  const emblemAnimClass = isAnimated ? 'l3-animated-emblem' : '';
  const subAnimClass = isAnimated ? 'l3-animated-sub' : '';
  const glideAnimClass = isAnimated ? 'l3-animated-accent-glide' : '';

  const isAnnouncementOnly = config.modeLayout === 'announcement';
  const emblemId = config.emblemIcon || 'sacred-crest';
  const hasUploadedLogo = Boolean(config.logoDataUrl);
  const useCustomLogo =
    config.logoSourceMode === 'custom'
      ? hasUploadedLogo
      : config.logoSourceMode === 'emblem'
        ? false
        : hasUploadedLogo;
  const showLogo = config.showLogo;

  const showBadge =
    config.showBadge &&
    !isAnnouncementOnly &&
    Boolean(config.roleBadge.trim());
  const showSecondary =
    config.showSecondary && Boolean(config.secondaryBar.trim());
  const showSubtitle =
    config.showSubtitle &&
    !isAnnouncementOnly &&
    Boolean(config.subtitle.trim());

  const opacity =
    typeof config.cardOpacity === 'number'
      ? Math.max(0.55, Math.min(1, config.cardOpacity))
      : 0.96;

  const primary = config.primaryColor || '#0E1B31';
  const accent = config.accentColor || '#D4AF37';
  const textCol = config.textColor || '#FFFFFF';
  const variant: LowerThirdDesignVariant = config.designVariant || 'sacred-gold';

  const logoSize = Math.round(92 * scale);

  const renderGraphicInsideBadge = (iconPad = 10) => {
    if (useCustomLogo && config.logoDataUrl) {
      return (
        <img
          src={config.logoDataUrl}
          alt="Organization Logo"
          className="w-full h-full object-contain"
          style={{padding: Math.round(iconPad * 0.6 * scale)}}
        />
      );
    }
    return (
      <div
        className="w-full h-full flex items-center justify-center"
        style={{padding: Math.round(iconPad * scale)}}
      >
        <LowerThirdEmblemSvg
          emblem={emblemId}
          accentColor={accent}
          textColor={textCol}
        />
      </div>
    );
  };

  // =========================================================================
  // 1. CLASSIC SACRED / ROYAL GOLD (Overlapping circular medallion + chamfered gold bars)
  // =========================================================================
  if (variant === 'sacred-gold') {
    return (
      <div
        className={`${transitionClass} relative flex items-center`}
        style={{fontFamily: fonts.bodyFont}}
      >
        {showLogo && (
          <div
            className={`${emblemAnimClass} relative z-20 shrink-0 flex items-center justify-center shadow-2xl`}
            style={{
              width: logoSize,
              height: logoSize,
              marginRight: Math.round(-22 * scale),
              borderRadius:
                config.logoShape === 'none'
                  ? 0
                  : config.logoShape === 'rounded'
                    ? Math.round(18 * scale)
                    : 9999,
              padding: Math.round(4 * scale),
              background: `linear-gradient(145deg, #FEF08A 0%, ${accent} 48%, #92400E 100%)`,
              boxShadow: `0 12px 32px rgba(0,0,0,0.6), 0 0 18px ${hexToRgba(accent, 0.35)}`,
            }}
          >
            <div
              className="w-full h-full overflow-hidden flex items-center justify-center border"
              style={{
                borderRadius:
                  config.logoShape === 'none'
                    ? 0
                    : config.logoShape === 'rounded'
                      ? Math.round(14 * scale)
                      : 9999,
                borderColor: hexToRgba('#FEF08A', 0.45),
                background: config.logoTransparentBg
                  ? `radial-gradient(circle at 35% 30%, ${hexToRgba(primary, 0.96)} 0%, #050912 100%)`
                  : '#FFFFFF',
              }}
            >
              {renderGraphicInsideBadge(12)}
            </div>
          </div>
        )}

        <div className="flex flex-col items-start min-w-0">
          {/* Upper Gold-Trimmed Chamfered Main Bar */}
          <div
            className="relative shadow-2xl"
            style={{
              padding: Math.max(1.5, Math.round(2 * scale)),
              background: `linear-gradient(90deg, ${accent} 0%, #FEF08A 50%, ${accent} 100%)`,
              clipPath: `polygon(0 0, 100% 0, calc(100% - ${Math.round(22 * scale)}px) 100%, 0 100%)`,
            }}
          >
            <div
              className={`${sheenClass} relative flex items-center gap-4`}
              style={{
                paddingLeft: showLogo
                  ? Math.round(34 * scale)
                  : Math.round(22 * scale),
                paddingRight: Math.round(38 * scale),
                paddingTop: Math.round(10 * scale),
                paddingBottom: Math.round(10 * scale),
                background: `linear-gradient(90deg, ${hexToRgba(primary, opacity)} 0%, ${hexToRgba(primary, Math.max(0.75, opacity - 0.08))} 100%)`,
                clipPath: `polygon(0 0, 100% 0, calc(100% - ${Math.round(20 * scale)}px) 100%, 0 100%)`,
              }}
            >
              <h2
                className="font-bold uppercase tracking-wide leading-none whitespace-nowrap"
                style={{
                  fontFamily: fonts.headingFont,
                  color: textCol,
                  fontSize: Math.round(27 * scale),
                  textShadow: '0 2px 6px rgba(0,0,0,0.45)',
                }}
              >
                {config.primaryTitle || 'Speaker Name'}
              </h2>

              {showBadge && (
                <div
                  className="shrink-0 font-extrabold uppercase tracking-wider leading-none shadow-md"
                  style={{
                    background: `linear-gradient(135deg, #FEF08A 0%, ${accent} 55%, #B45309 100%)`,
                    color: '#0B0F17',
                    fontSize: Math.round(12.5 * scale),
                    padding: `${Math.round(6 * scale)}px ${Math.round(16 * scale)}px`,
                    clipPath: `polygon(${Math.round(7 * scale)}px 0, 100% 0, calc(100% - ${Math.round(7 * scale)}px) 100%, 0 100%)`,
                  }}
                >
                  {config.roleBadge}
                </div>
              )}
            </div>
          </div>

          {/* Lower Indented Gold-Trimmed Secondary Bar */}
          {(showSecondary || showSubtitle) && (
            <div
              className="relative shadow-xl"
              style={{
                marginTop: Math.round(-1 * scale),
                marginLeft: showLogo ? Math.round(12 * scale) : 0,
                padding: Math.max(1, Math.round(1.5 * scale)),
                paddingTop: 0,
                background: `linear-gradient(90deg, ${accent}, ${hexToRgba(accent, 0.75)})`,
                clipPath: `polygon(0 0, 100% 0, calc(100% - ${Math.round(16 * scale)}px) 100%, 0 100%)`,
              }}
            >
              <div
                className="flex items-center gap-3"
                style={{
                  paddingLeft: showLogo
                    ? Math.round(24 * scale)
                    : Math.round(20 * scale),
                  paddingRight: Math.round(30 * scale),
                  paddingTop: Math.round(6 * scale),
                  paddingBottom: Math.round(6 * scale),
                  backgroundColor: hexToRgba('#060B14', Math.min(0.96, opacity)),
                  clipPath: `polygon(0 0, 100% 0, calc(100% - ${Math.round(15 * scale)}px) 100%, 0 100%)`,
                }}
              >
                {showSecondary && (
                  <span
                    className="font-semibold tracking-wide uppercase"
                    style={{
                      color: hexToRgba(textCol, 0.92),
                      fontSize: Math.round(13.5 * scale),
                    }}
                  >
                    {config.secondaryBar}
                  </span>
                )}
                {showSecondary && showSubtitle && (
                  <span style={{color: accent, fontSize: Math.round(13 * scale)}}>
                    //
                  </span>
                )}
                {showSubtitle && (
                  <span
                    className="font-semibold tracking-wider uppercase"
                    style={{
                      color: accent,
                      fontSize: Math.round(12 * scale),
                    }}
                  >
                    {config.subtitle}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // 2. MODERN MINIMALIST / GLASSMORPHISM (Frosted glass overlapping cube + dual chamfered glass plates)
  // =========================================================================
  if (variant === 'modern-glass') {
    const glassRadius = getCornerRadiusPx(config.cornerStyle, Math.round(16 * scale));
    return (
      <div
        className={`${transitionClass} relative flex items-center`}
        style={{fontFamily: fonts.bodyFont}}
      >
        {showLogo && (
          <div
            className="relative z-20 shrink-0 backdrop-blur-xl border flex items-center justify-center shadow-2xl overflow-hidden"
            style={{
              width: Math.round(86 * scale),
              height: Math.round(86 * scale),
              marginRight: Math.round(-16 * scale),
              borderRadius:
                config.logoShape === 'circle'
                  ? 9999
                  : config.logoShape === 'none'
                    ? 0
                    : glassRadius,
              borderColor: 'rgba(255,255,255,0.34)',
              background: config.logoTransparentBg
                ? `linear-gradient(145deg, ${hexToRgba(primary, 0.85)} 0%, rgba(15, 23, 42, 0.68) 100%)`
                : 'rgba(255,255,255,0.94)',
              boxShadow: `0 16px 36px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.4)`,
            }}
          >
            {renderGraphicInsideBadge(12)}
          </div>
        )}

        <div className="flex flex-col items-start min-w-0">
          {/* Upper Frosted Glass Bar */}
          <div
            className="relative backdrop-blur-xl border shadow-2xl flex items-center gap-4 overflow-hidden"
            style={{
              paddingLeft: showLogo
                ? Math.round(28 * scale)
                : Math.round(20 * scale),
              paddingRight: Math.round(34 * scale),
              paddingTop: Math.round(10 * scale),
              paddingBottom: Math.round(10 * scale),
              background: `linear-gradient(115deg, ${hexToRgba(primary, opacity * 0.78)} 0%, ${hexToRgba('#94A3B8', opacity * 0.34)} 100%)`,
              borderColor: 'rgba(255,255,255,0.28)',
              borderRadius: `${Math.round(8 * scale)}px ${Math.round(14 * scale)}px ${Math.round(6 * scale)}px 0`,
              boxShadow: `0 12px 32px rgba(0,0,0,0.36), inset 0 1px 1px rgba(255,255,255,0.35)`,
            }}
          >
            {/* Subtle specular streak along top */}
            <div
              className="pointer-events-none absolute top-0 left-6 right-12 h-[2px]"
              style={{
                background: `linear-gradient(90deg, transparent, rgba(255,255,255,0.75), ${hexToRgba(accent, 0.7)}, transparent)`,
              }}
            />

            <h2
              className="font-bold uppercase tracking-tight leading-none whitespace-nowrap"
              style={{
                fontFamily: fonts.headingFont,
                color: textCol,
                fontSize: Math.round(27 * scale),
                textShadow: '0 1px 4px rgba(0,0,0,0.35)',
              }}
            >
              {config.primaryTitle || 'Speaker Name'}
            </h2>

            {showBadge && (
              <div
                className="shrink-0 font-bold uppercase tracking-wider leading-none border"
                style={{
                  background: `linear-gradient(135deg, ${hexToRgba(accent, 0.45)}, ${hexToRgba(accent, 0.25)})`,
                  borderColor: hexToRgba('#FFFFFF', 0.35),
                  color: '#FFFFFF',
                  fontSize: Math.round(12 * scale),
                  padding: `${Math.round(6 * scale)}px ${Math.round(15 * scale)}px`,
                  clipPath: `polygon(${Math.round(7 * scale)}px 0, 100% 0, calc(100% - ${Math.round(7 * scale)}px) 100%, 0 100%)`,
                }}
              >
                {config.roleBadge}
              </div>
            )}
          </div>

          {/* Lower Secondary Glass Tray */}
          {(showSecondary || showSubtitle) && (
            <div
              className="backdrop-blur-lg border-x border-b shadow-lg flex items-center gap-2.5"
              style={{
                marginLeft: showLogo ? Math.round(14 * scale) : 0,
                paddingLeft: showLogo
                  ? Math.round(20 * scale)
                  : Math.round(18 * scale),
                paddingRight: Math.round(28 * scale),
                paddingTop: Math.round(5.5 * scale),
                paddingBottom: Math.round(5.5 * scale),
                backgroundColor: hexToRgba('#0F172A', opacity * 0.64),
                borderColor: 'rgba(255,255,255,0.2)',
                borderBottomLeftRadius: Math.round(8 * scale),
                borderBottomRightRadius: Math.round(14 * scale),
              }}
            >
              {showSecondary && (
                <span
                  className="font-medium tracking-wide uppercase"
                  style={{
                    color: hexToRgba(textCol, 0.9),
                    fontSize: Math.round(13.5 * scale),
                  }}
                >
                  {config.secondaryBar}
                </span>
              )}
              {showSecondary && showSubtitle && (
                <span
                  className="opacity-55"
                  style={{color: textCol, fontSize: Math.round(12 * scale)}}
                >
                  //
                </span>
              )}
              {showSubtitle && (
                <span
                  className="font-semibold tracking-wide uppercase"
                  style={{
                    color: accent,
                    fontSize: Math.round(12.5 * scale),
                  }}
                >
                  {config.subtitle}
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // 3. VIBRANT CONTEMPORARY / GRADIENT (Glowing rim square badge + indigo-to-crimson ribbon)
  // =========================================================================
  if (variant === 'vibrant-contemporary') {
    const badgeRadius =
      config.logoShape === 'circle'
        ? 9999
        : config.logoShape === 'none'
          ? 0
          : Math.round(16 * scale);
    return (
      <div
        className={`${transitionClass} relative flex items-center`}
        style={{fontFamily: fonts.bodyFont}}
      >
        {showLogo && (
          <div
            className="relative z-20 shrink-0 p-[2.5px] shadow-2xl"
            style={{
              width: Math.round(90 * scale),
              height: Math.round(90 * scale),
              marginRight: Math.round(-16 * scale),
              borderRadius: badgeRadius,
              background: `linear-gradient(135deg, #FDE047 0%, ${accent} 52%, #7C3AED 100%)`,
              boxShadow: `0 12px 34px ${hexToRgba(accent, 0.45)}`,
            }}
          >
            <div
              className="w-full h-full overflow-hidden flex items-center justify-center"
              style={{
                borderRadius: Math.max(0, badgeRadius - 2),
                background: config.logoTransparentBg
                  ? `linear-gradient(145deg, ${primary} 0%, #1E1B4B 100%)`
                  : '#FFFFFF',
              }}
            >
              {renderGraphicInsideBadge(12)}
            </div>
          </div>
        )}

        <div className="flex flex-col items-start min-w-0">
          {/* Upper Radiant Gradient Ribbon */}
          <div
            className="relative shadow-2xl flex items-center gap-4"
            style={{
              paddingLeft: showLogo
                ? Math.round(30 * scale)
                : Math.round(22 * scale),
              paddingRight: Math.round(36 * scale),
              paddingTop: Math.round(10 * scale),
              paddingBottom: Math.round(10 * scale),
              background: `linear-gradient(90deg, ${hexToRgba(primary, opacity)} 0%, ${hexToRgba('#6D28D9', opacity)} 55%, ${hexToRgba(accent, opacity)} 100%)`,
              clipPath: `polygon(0 0, 100% 0, calc(100% - ${Math.round(22 * scale)}px) 100%, 0 100%)`,
              boxShadow: `0 14px 36px ${hexToRgba(primary, 0.55)}`,
            }}
          >
            {/* Top specular glow line */}
            <div
              className="pointer-events-none absolute top-0 left-0 right-6 h-[2px]"
              style={{
                background: `linear-gradient(90deg, rgba(255,255,255,0.6), #FDE047, transparent)`,
              }}
            />
            <h2
              className="font-extrabold uppercase tracking-tight leading-none whitespace-nowrap"
              style={{
                fontFamily: fonts.headingFont,
                color: textCol,
                fontSize: Math.round(27 * scale),
                textShadow: '0 2px 8px rgba(0,0,0,0.4)',
              }}
            >
              {config.primaryTitle || 'Speaker Name'}
            </h2>

            {showBadge && (
              <span
                className="shrink-0 px-3 py-1 rounded-full font-bold uppercase tracking-wider leading-none shadow"
                style={{
                  backgroundColor: 'rgba(255,255,255,0.18)',
                  border: '1px solid rgba(255,255,255,0.35)',
                  color: '#FFFFFF',
                  fontSize: Math.round(11.5 * scale),
                }}
              >
                {config.roleBadge}
              </span>
            )}
          </div>

          {/* Lower Dark Angled Sub-bar */}
          {(showSecondary || showSubtitle) && (
            <div
              className="shadow-xl border-b"
              style={{
                marginLeft: showLogo ? Math.round(12 * scale) : 0,
                paddingLeft: showLogo
                  ? Math.round(22 * scale)
                  : Math.round(20 * scale),
                paddingRight: Math.round(30 * scale),
                paddingTop: Math.round(6 * scale),
                paddingBottom: Math.round(6 * scale),
                background: `linear-gradient(90deg, ${hexToRgba('#140F2D', opacity)} 0%, ${hexToRgba('#3B0764', opacity)} 100%)`,
                borderColor: hexToRgba(accent, 0.7),
                clipPath: `polygon(0 0, 100% 0, calc(100% - ${Math.round(16 * scale)}px) 100%, 0 100%)`,
              }}
            >
              <div className="flex items-center gap-2.5">
                {showSecondary && (
                  <span
                    className="font-semibold uppercase tracking-wide"
                    style={{
                      color: hexToRgba(textCol, 0.94),
                      fontSize: Math.round(13.5 * scale),
                    }}
                  >
                    {config.secondaryBar}
                  </span>
                )}
                {showSecondary && showSubtitle && (
                  <span style={{color: '#FDE047'}}>·</span>
                )}
                {showSubtitle && (
                  <span
                    className="font-medium uppercase tracking-wider"
                    style={{
                      color: '#FDE047',
                      fontSize: Math.round(12 * scale),
                    }}
                  >
                    {config.subtitle}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // 4. CORPORATE / GENERAL BROADCAST (Steel shield tile + slate-teal plate + chamfered brass badge)
  // =========================================================================
  if (variant === 'corporate-editorial') {
    const shieldRadius =
      config.logoShape === 'circle'
        ? 9999
        : config.logoShape === 'none'
          ? 0
          : Math.round(16 * scale);
    return (
      <div
        className={`${transitionClass} relative flex items-center`}
        style={{fontFamily: fonts.bodyFont}}
      >
        {showLogo && (
          <div
            className="relative z-20 shrink-0 border-2 flex items-center justify-center shadow-2xl overflow-hidden"
            style={{
              width: Math.round(86 * scale),
              height: Math.round(86 * scale),
              marginRight: Math.round(-16 * scale),
              borderRadius: shieldRadius,
              borderColor: 'rgba(148,163,184,0.55)',
              background: config.logoTransparentBg
                ? `linear-gradient(145deg, #273747 0%, #0F172A 100%)`
                : '#FFFFFF',
              boxShadow: '0 14px 32px rgba(0,0,0,0.55)',
            }}
          >
            {renderGraphicInsideBadge(12)}
          </div>
        )}

        <div className="flex flex-col items-start min-w-0">
          {/* Upper Slate-Teal Plate */}
          <div
            className="relative border-t border-r flex items-center gap-4 shadow-2xl"
            style={{
              paddingLeft: showLogo
                ? Math.round(28 * scale)
                : Math.round(20 * scale),
              paddingRight: Math.round(34 * scale),
              paddingTop: Math.round(10 * scale),
              paddingBottom: Math.round(10 * scale),
              borderColor: 'rgba(255,255,255,0.22)',
              background: `linear-gradient(90deg, ${hexToRgba(primary, opacity)} 0%, ${hexToRgba('#25495E', opacity)} 100%)`,
              clipPath: `polygon(0 0, 100% 0, calc(100% - ${Math.round(20 * scale)}px) 100%, 0 100%)`,
            }}
          >
            <h2
              className="font-bold uppercase tracking-tight leading-none whitespace-nowrap"
              style={{
                fontFamily: fonts.headingFont,
                color: textCol,
                fontSize: Math.round(27 * scale),
              }}
            >
              {config.primaryTitle || 'Speaker Name'}
            </h2>

            {showBadge && (
              <div
                className="shrink-0 font-bold uppercase tracking-wider leading-none shadow"
                style={{
                  background: `linear-gradient(135deg, ${accent} 0%, #8A6B29 100%)`,
                  color: '#FFFFFF',
                  fontSize: Math.round(12 * scale),
                  padding: `${Math.round(6 * scale)}px ${Math.round(15 * scale)}px`,
                  clipPath: `polygon(${Math.round(7 * scale)}px 0, 100% 0, calc(100% - ${Math.round(7 * scale)}px) 100%, 0 100%)`,
                }}
              >
                {config.roleBadge}
              </div>
            )}
          </div>

          {/* Lower Steel Sub-Plate */}
          {(showSecondary || showSubtitle) && (
            <div
              className="border-b border-r shadow-lg"
              style={{
                marginLeft: showLogo ? Math.round(14 * scale) : 0,
                paddingLeft: showLogo
                  ? Math.round(20 * scale)
                  : Math.round(18 * scale),
                paddingRight: Math.round(28 * scale),
                paddingTop: Math.round(5.5 * scale),
                paddingBottom: Math.round(5.5 * scale),
                borderColor: 'rgba(255,255,255,0.16)',
                backgroundColor: hexToRgba('#293645', opacity * 0.94),
                clipPath: `polygon(0 0, 100% 0, calc(100% - ${Math.round(14 * scale)}px) 100%, 0 100%)`,
              }}
            >
              <div className="flex items-center gap-2.5">
                {showSecondary && (
                  <span
                    className="font-semibold uppercase tracking-wide"
                    style={{
                      color: hexToRgba(textCol, 0.92),
                      fontSize: Math.round(13.5 * scale),
                    }}
                  >
                    {config.secondaryBar}
                  </span>
                )}
                {showSecondary && showSubtitle && (
                  <span style={{color: accent}}>|</span>
                )}
                {showSubtitle && (
                  <span
                    className="font-medium uppercase tracking-wider opacity-85"
                    style={{color: textCol, fontSize: Math.round(12 * scale)}}
                  >
                    {config.subtitle}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // 5. CATHEDRAL IVORY & BRASS (Stone luxury surface + brass rules + classical serif)
  // =========================================================================
  if (variant === 'cathedral-brass') {
    const r = getCornerRadiusPx(config.cornerStyle, Math.round(6 * scale));
    return (
      <div
        className={`${transitionClass} relative flex items-center gap-4 border-2 shadow-2xl`}
        style={{
          fontFamily: fonts.bodyFont,
          backgroundColor: hexToRgba(primary, opacity),
          borderColor: accent,
          color: textCol,
          borderRadius: r,
          padding: `${Math.round(12 * scale)}px ${Math.round(24 * scale)}px`,
          boxShadow: `0 18px 40px rgba(0,0,0,0.4), inset 0 0 0 1px ${hexToRgba(accent, 0.35)}`,
        }}
      >
        {showLogo && (
          <div
            className="shrink-0 border-2 flex items-center justify-center overflow-hidden"
            style={{
              width: Math.round(68 * scale),
              height: Math.round(68 * scale),
              borderRadius: config.logoShape === 'circle' ? 9999 : r,
              borderColor: accent,
              backgroundColor: config.logoTransparentBg
                ? hexToRgba(accent, 0.1)
                : '#FFFFFF',
            }}
          >
            {renderGraphicInsideBadge(10)}
          </div>
        )}
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-3 flex-wrap">
            <h2
              className="font-bold tracking-tight leading-none"
              style={{
                fontFamily: fonts.headingFont,
                fontSize: Math.round(29 * scale),
              }}
            >
              {config.primaryTitle || 'Speaker Name'}
            </h2>
            {showBadge && (
              <span
                className="px-2.5 py-0.5 font-bold uppercase tracking-widest border"
                style={{
                  borderColor: accent,
                  color: accent,
                  fontSize: Math.round(11.5 * scale),
                  borderRadius: Math.round(3 * scale),
                }}
              >
                {config.roleBadge}
              </span>
            )}
          </div>
          {(showSecondary || showSubtitle) && (
            <div
              className="pt-1 border-t flex items-center gap-2.5"
              style={{
                borderColor: hexToRgba(accent, 0.35),
                fontSize: Math.round(14.5 * scale),
              }}
            >
              {showSecondary && (
                <span className="font-semibold">{config.secondaryBar}</span>
              )}
              {showSecondary && showSubtitle && (
                <span style={{color: accent}}>·</span>
              )}
              {showSubtitle && (
                <span className="opacity-75">{config.subtitle}</span>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // 6. ANGLED BROADCAST RIBBON (Slanted -12deg dynamic television straps)
  // =========================================================================
  if (variant === 'angled-ribbon') {
    return (
      <div
        className={`${transitionClass} relative flex items-center`}
        style={{fontFamily: fonts.bodyFont}}
      >
        {/* Dynamic Slanted Left Accent Slash */}
        <div
          className="shrink-0 shadow-2xl flex items-center justify-center"
          style={{
            width: showLogo ? Math.round(78 * scale) : Math.round(16 * scale),
            height: Math.round(76 * scale),
            backgroundColor: accent,
            transform: 'skewX(-14deg)',
            marginRight: Math.round(8 * scale),
            boxShadow: `0 12px 28px ${hexToRgba(accent, 0.45)}`,
          }}
        >
          {showLogo && (
            <div
              className="w-full h-full flex items-center justify-center"
              style={{transform: 'skewX(14deg)'}}
            >
              {renderGraphicInsideBadge(12)}
            </div>
          )}
        </div>

        <div className="flex flex-col items-start gap-1">
          <div
            className="shadow-2xl flex items-center gap-3"
            style={{
              backgroundColor: hexToRgba(primary, opacity),
              transform: 'skewX(-14deg)',
              padding: `${Math.round(9 * scale)}px ${Math.round(26 * scale)}px`,
              borderRight: `${Math.round(5 * scale)}px solid ${accent}`,
            }}
          >
            <div
              className="flex items-center gap-3"
              style={{transform: 'skewX(14deg)'}}
            >
              <h2
                className="font-bold uppercase tracking-wide leading-none whitespace-nowrap"
                style={{
                  fontFamily: fonts.headingFont,
                  color: textCol,
                  fontSize: Math.round(28 * scale),
                }}
              >
                {config.primaryTitle || 'Speaker Name'}
              </h2>
              {showBadge && (
                <span
                  className="px-2.5 py-0.5 font-extrabold uppercase tracking-wider"
                  style={{
                    backgroundColor: accent,
                    color: '#FFFFFF',
                    fontSize: Math.round(12 * scale),
                  }}
                >
                  {config.roleBadge}
                </span>
              )}
            </div>
          </div>

          {(showSecondary || showSubtitle) && (
            <div
              className="shadow-lg"
              style={{
                marginLeft: Math.round(-6 * scale),
                backgroundColor: hexToRgba('#060912', Math.min(0.95, opacity)),
                transform: 'skewX(-14deg)',
                padding: `${Math.round(5 * scale)}px ${Math.round(22 * scale)}px`,
              }}
            >
              <div
                className="flex items-center gap-2"
                style={{transform: 'skewX(14deg)'}}
              >
                {showSecondary && (
                  <span
                    className="font-semibold uppercase tracking-wide"
                    style={{color: textCol, fontSize: Math.round(13.5 * scale)}}
                  >
                    {config.secondaryBar}
                  </span>
                )}
                {showSecondary && showSubtitle && (
                  <span style={{color: accent}}>/</span>
                )}
                {showSubtitle && (
                  <span
                    className="font-medium uppercase tracking-wider"
                    style={{color: accent, fontSize: Math.round(12 * scale)}}
                  >
                    {config.subtitle}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // 7. STUDIO PODCAST CAPSULE (Sleek floating pill rail + glowing rim + EQ accent)
  // =========================================================================
  if (variant === 'podcast-neon') {
    const capsuleR =
      config.cornerStyle === 'sharp' ? Math.round(10 * scale) : 9999;
    return (
      <div
        className={`${transitionClass} flex items-center gap-4 border backdrop-blur-xl shadow-2xl`}
        style={{
          fontFamily: fonts.bodyFont,
          backgroundColor: hexToRgba(primary, opacity),
          borderColor: hexToRgba(accent, 0.7),
          color: textCol,
          borderRadius: capsuleR,
          padding: `${Math.round(10 * scale)}px ${Math.round(26 * scale)}px ${Math.round(10 * scale)}px ${Math.round(12 * scale)}px`,
          boxShadow: `0 16px 38px rgba(0,0,0,0.55), 0 0 22px ${hexToRgba(accent, 0.25)}`,
        }}
      >
        {showLogo && (
          <div
            className="shrink-0 flex items-center justify-center border-2 overflow-hidden"
            style={{
              width: Math.round(62 * scale),
              height: Math.round(62 * scale),
              borderRadius: config.logoShape === 'none' ? 0 : 9999,
              borderColor: accent,
              backgroundColor: config.logoTransparentBg
                ? hexToRgba(accent, 0.14)
                : '#FFFFFF',
            }}
          >
            {renderGraphicInsideBadge(10)}
          </div>
        )}

        <div className="min-w-0 space-y-0.5">
          <div className="flex items-center gap-2.5 flex-wrap">
            {showBadge && (
              <span
                className="font-bold uppercase tracking-widest"
                style={{color: accent, fontSize: Math.round(11.5 * scale)}}
              >
                {config.roleBadge}
              </span>
            )}
            {showBadge && showSubtitle && (
              <span className="opacity-40" style={{fontSize: Math.round(11 * scale)}}>
                ·
              </span>
            )}
            {showSubtitle && (
              <span
                className="opacity-75 font-medium"
                style={{fontSize: Math.round(11.5 * scale)}}
              >
                {config.subtitle}
              </span>
            )}
          </div>

          <h2
            className="font-bold tracking-tight leading-none whitespace-nowrap"
            style={{
              fontFamily: fonts.headingFont,
              fontSize: Math.round(26 * scale),
            }}
          >
            {config.primaryTitle || 'Speaker Name'}
          </h2>

          {showSecondary && (
            <div
              className="opacity-85 font-medium truncate"
              style={{fontSize: Math.round(14 * scale)}}
            >
              {config.secondaryBar}
            </div>
          )}
        </div>

        {/* Decorative mini EQ bars */}
        <div className="flex items-end gap-[3px] pl-2 shrink-0" aria-hidden="true">
          {[14, 24, 18, 28, 12].map((h, i) => (
            <span
              key={i}
              style={{
                width: Math.max(2.5, Math.round(3 * scale)),
                height: Math.round(h * scale),
                backgroundColor: i % 2 === 0 ? accent : hexToRgba(textCol, 0.55),
                borderRadius: 99,
              }}
            />
          ))}
        </div>
      </div>
    );
  }

  // =========================================================================
  // 8. MINIMALIST FLOATING LINE (Pure floating typographic plate with luminous rule)
  // =========================================================================
  if (variant === 'minimal-split') {
    return (
      <div
        className={`${transitionClass} flex items-center gap-4 px-2 py-1`}
        style={{
          fontFamily: fonts.bodyFont,
          color: textCol,
          textShadow: '0 2px 12px rgba(0,0,0,0.85)',
        }}
      >
        {showLogo && (
          <div
            className="shrink-0 flex items-center justify-center overflow-hidden"
            style={{
              width: Math.round(64 * scale),
              height: Math.round(64 * scale),
              borderRadius:
                config.logoShape === 'circle'
                  ? 9999
                  : config.logoShape === 'rounded'
                    ? Math.round(12 * scale)
                    : 0,
              backgroundColor: config.logoTransparentBg
                ? 'rgba(0,0,0,0.35)'
                : '#FFFFFF',
            }}
          >
            {renderGraphicInsideBadge(8)}
          </div>
        )}

        <div className="min-w-0">
          <div className="flex items-baseline gap-3 flex-wrap">
            <h2
              className="font-extrabold tracking-tight leading-none"
              style={{
                fontFamily: fonts.headingFont,
                fontSize: Math.round(32 * scale),
              }}
            >
              {config.primaryTitle || 'Speaker Name'}
            </h2>
            {showBadge && (
              <span
                className="font-semibold uppercase tracking-[0.16em]"
                style={{color: accent, fontSize: Math.round(13 * scale)}}
              >
                {config.roleBadge}
              </span>
            )}
          </div>

          <div
            className="my-2 h-[2.5px] w-full rounded-full"
            style={{
              background: `linear-gradient(90deg, ${accent} 0%, ${hexToRgba(accent, 0.25)} 100%)`,
              boxShadow: `0 2px 10px rgba(0,0,0,0.6)`,
            }}
          />

          {(showSecondary || showSubtitle) && (
            <div
              className="flex items-center gap-2.5 font-medium"
              style={{fontSize: Math.round(15.5 * scale)}}
            >
              {showSecondary && <span>{config.secondaryBar}</span>}
              {showSecondary && showSubtitle && (
                <span style={{color: accent}}>·</span>
              )}
              {showSubtitle && (
                <span className="opacity-85">{config.subtitle}</span>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // 9. CINEMA DOCUMENTARY PLATE (Corner bracket hairlines + editorial tracking)
  // =========================================================================
  if (variant === 'cinema-l3') {
    return (
      <div
        className={`${transitionClass} relative backdrop-blur-md shadow-2xl flex items-center gap-5`}
        style={{
          fontFamily: fonts.bodyFont,
          backgroundColor: hexToRgba(primary, opacity * 0.88),
          color: textCol,
          padding: `${Math.round(16 * scale)}px ${Math.round(28 * scale)}px`,
        }}
      >
        {/* Architectural Corner Brackets */}
        <span
          className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2"
          style={{borderColor: accent}}
        />
        <span
          className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2"
          style={{borderColor: accent}}
        />
        <span
          className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2"
          style={{borderColor: accent}}
        />
        <span
          className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2"
          style={{borderColor: accent}}
        />

        {showLogo && (
          <div
            className="shrink-0 flex items-center justify-center overflow-hidden border"
            style={{
              width: Math.round(62 * scale),
              height: Math.round(62 * scale),
              borderColor: hexToRgba(accent, 0.5),
              borderRadius: config.logoShape === 'circle' ? 9999 : 2,
              backgroundColor: config.logoTransparentBg
                ? 'transparent'
                : '#FFFFFF',
            }}
          >
            {renderGraphicInsideBadge(8)}
          </div>
        )}

        <div className="min-w-0 space-y-1">
          {showBadge && (
            <div
              className="uppercase tracking-[0.22em] font-semibold"
              style={{color: accent, fontSize: Math.round(11 * scale)}}
            >
              {config.roleBadge}
            </div>
          )}
          <h2
            className="font-bold tracking-wide leading-none"
            style={{
              fontFamily: fonts.headingFont,
              fontSize: Math.round(29 * scale),
            }}
          >
            {config.primaryTitle || 'Speaker Name'}
          </h2>
          {(showSecondary || showSubtitle) && (
            <div
              className="opacity-85 flex items-center gap-2.5"
              style={{fontSize: Math.round(14.5 * scale)}}
            >
              {showSecondary && <span>{config.secondaryBar}</span>}
              {showSecondary && showSubtitle && (
                <span style={{color: accent}}>—</span>
              )}
              {showSubtitle && (
                <span className="opacity-75">{config.subtitle}</span>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // 10. SUMMIT / TECH KEYNOTE (Chamfered cut-corner card + glowing bottom accent rail)
  // =========================================================================
  if (variant === 'tech-keynote') {
    const cut = Math.round(18 * scale);
    return (
      <div
        className={`${transitionClass} relative shadow-2xl overflow-hidden flex items-center gap-4 border`}
        style={{
          fontFamily: fonts.bodyFont,
          backgroundColor: hexToRgba(primary, opacity),
          borderColor: hexToRgba(accent, 0.45),
          color: textCol,
          padding: `${Math.round(14 * scale)}px ${Math.round(28 * scale)}px ${Math.round(17 * scale)}px ${Math.round(20 * scale)}px`,
          clipPath: `polygon(0 0, calc(100% - ${cut}px) 0, 100% ${cut}px, 100% 100%, 0 100%)`,
        }}
      >
        {showLogo && (
          <div
            className="shrink-0 flex items-center justify-center border overflow-hidden"
            style={{
              width: Math.round(64 * scale),
              height: Math.round(64 * scale),
              borderColor: hexToRgba(accent, 0.5),
              borderRadius:
                config.logoShape === 'circle'
                  ? 9999
                  : config.logoShape === 'none'
                    ? 0
                    : Math.round(10 * scale),
              backgroundColor: config.logoTransparentBg
                ? hexToRgba(accent, 0.12)
                : '#FFFFFF',
            }}
          >
            {renderGraphicInsideBadge(10)}
          </div>
        )}

        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2
              className="font-bold tracking-tight leading-none"
              style={{
                fontFamily: fonts.headingFont,
                fontSize: Math.round(27 * scale),
              }}
            >
              {config.primaryTitle || 'Speaker Name'}
            </h2>
            {showBadge && (
              <span
                className="px-2.5 py-0.5 rounded font-mono font-bold uppercase tracking-wider"
                style={{
                  backgroundColor: hexToRgba(accent, 0.2),
                  border: `1px solid ${hexToRgba(accent, 0.6)}`,
                  color: accent,
                  fontSize: Math.round(11.5 * scale),
                }}
              >
                {config.roleBadge}
              </span>
            )}
          </div>

          {(showSecondary || showSubtitle) && (
            <div
              className="flex items-center gap-2 opacity-90"
              style={{fontSize: Math.round(14.5 * scale)}}
            >
              {showSecondary && <span>{config.secondaryBar}</span>}
              {showSecondary && showSubtitle && (
                <span style={{color: accent}}>/</span>
              )}
              {showSubtitle && (
                <span className="opacity-75">{config.subtitle}</span>
              )}
            </div>
          )}
        </div>

        {/* Bottom luminous keynote accent rail */}
        <div
          className="absolute left-0 right-0 bottom-0 h-[4px]"
          style={{
            background: `linear-gradient(90deg, ${accent} 0%, #FFFFFF 50%, ${accent} 100%)`,
          }}
        />
      </div>
    );
  }

  // =========================================================================
  // 11. SANCTUARY WARM ESPRESSO / AMBER (Warm gradient crest + arched bar)
  // =========================================================================
  if (variant === 'warm-amber') {
    const r = getCornerRadiusPx(config.cornerStyle, Math.round(14 * scale));
    return (
      <div
        className={`${transitionClass} flex items-center gap-4 border shadow-2xl`}
        style={{
          fontFamily: fonts.bodyFont,
          background: `linear-gradient(120deg, ${hexToRgba(primary, opacity)} 0%, ${hexToRgba('#451A03', opacity)} 100%)`,
          borderColor: hexToRgba(accent, 0.6),
          color: textCol,
          borderRadius: r,
          padding: `${Math.round(13 * scale)}px ${Math.round(24 * scale)}px`,
          boxShadow: `0 18px 42px rgba(0,0,0,0.55), inset 0 1px 0 ${hexToRgba(accent, 0.35)}`,
        }}
      >
        {showLogo && (
          <div
            className="shrink-0 flex items-center justify-center border-2 shadow-lg overflow-hidden"
            style={{
              width: Math.round(70 * scale),
              height: Math.round(70 * scale),
              borderRadius: config.logoShape === 'none' ? 0 : 9999,
              borderColor: accent,
              backgroundColor: config.logoTransparentBg
                ? hexToRgba('#000000', 0.35)
                : '#FFFFFF',
            }}
          >
            {renderGraphicInsideBadge(10)}
          </div>
        )}

        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2
              className="font-bold leading-none"
              style={{
                fontFamily: fonts.headingFont,
                fontSize: Math.round(28 * scale),
              }}
            >
              {config.primaryTitle || 'Speaker Name'}
            </h2>
            {showBadge && (
              <span
                className="px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider"
                style={{
                  backgroundColor: accent,
                  color: '#1C1917',
                  fontSize: Math.round(11.5 * scale),
                }}
              >
                {config.roleBadge}
              </span>
            )}
          </div>

          {showSecondary && (
            <div
              className="font-medium opacity-95"
              style={{fontSize: Math.round(15.5 * scale)}}
            >
              {config.secondaryBar}
            </div>
          )}

          {showSubtitle && (
            <div
              className="uppercase tracking-[0.14em] font-semibold"
              style={{color: accent, fontSize: Math.round(11.5 * scale)}}
            >
              {config.subtitle}
            </div>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // 12. LIVE BROADCAST / HEADLINE STRAP (Two-tier high-contrast news plate)
  // =========================================================================
  if (variant === 'broadcast-breaking') {
    return (
      <div
        className={`${transitionClass} flex items-stretch shadow-2xl overflow-hidden border`}
        style={{
          fontFamily: fonts.bodyFont,
          backgroundColor: hexToRgba(primary, opacity),
          borderColor: 'rgba(255,255,255,0.2)',
          color: textCol,
          borderRadius: getCornerRadiusPx(config.cornerStyle, 4),
        }}
      >
        {showLogo && (
          <div
            className={`${emblemAnimClass} flex items-center justify-center shrink-0`}
            style={{
              width: Math.round(80 * scale),
              backgroundColor: accent,
              padding: Math.round(12 * scale),
            }}
          >
            {renderGraphicInsideBadge(4)}
          </div>
        )}

        <div className="min-w-0 flex flex-col justify-center">
          <div
            className={`${sheenClass} relative flex items-center gap-3`}
            style={{
              padding: `${Math.round(9 * scale)}px ${Math.round(22 * scale)}px`,
            }}
          >
            {showBadge && (
              <span
                className="px-2 py-0.5 font-extrabold uppercase tracking-wider shrink-0"
                style={{
                  backgroundColor: accent,
                  color: '#FFFFFF',
                  fontSize: Math.round(12 * scale),
                }}
              >
                {config.roleBadge}
              </span>
            )}
            <h2
              className="font-bold uppercase tracking-tight leading-none whitespace-nowrap"
              style={{
                fontFamily: fonts.headingFont,
                fontSize: Math.round(27 * scale),
              }}
            >
              {config.primaryTitle || 'Speaker Name'}
            </h2>
          </div>

          {(showSecondary || showSubtitle) && (
            <div
              className={`${subAnimClass} flex items-center gap-2.5 border-t`}
              style={{
                backgroundColor: 'rgba(255,255,255,0.96)',
                color: '#0F172A',
                borderColor: hexToRgba(accent, 0.3),
                padding: `${Math.round(5.5 * scale)}px ${Math.round(22 * scale)}px`,
                fontSize: Math.round(14 * scale),
              }}
            >
              {showSecondary && (
                <span className="font-bold uppercase tracking-wide">
                  {config.secondaryBar}
                </span>
              )}
              {showSecondary && showSubtitle && (
                <span style={{color: accent}}>·</span>
              )}
              {showSubtitle && (
                <span className="font-semibold text-slate-600">
                  {config.subtitle}
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // 13. AMBER ORB SLANTED STRAP (Circular amber medallion + skewed obsidian bars)
  // =========================================================================
  if (variant === 'amber-circle-split') {
    const orbSize = Math.round(92 * scale);
    return (
      <div
        className={`${transitionClass} relative flex items-center`}
        style={{fontFamily: fonts.bodyFont}}
      >
        {showLogo && (
          <div
            className={`${emblemAnimClass} relative z-30 shrink-0 flex items-center justify-center rounded-full shadow-2xl`}
            style={{
              width: orbSize,
              height: orbSize,
              marginRight: Math.round(-20 * scale),
              background: `linear-gradient(180deg, #FDE047 0%, ${accent} 58%, #EA580C 100%)`,
              border: `${Math.max(3, Math.round(4 * scale))}px solid ${primary}`,
              boxShadow: `0 14px 32px rgba(0,0,0,0.58), 0 0 18px ${hexToRgba(accent, 0.4)}`,
            }}
          >
            <div
              className="w-full h-full rounded-full overflow-hidden flex items-center justify-center"
              style={{
                background: config.logoTransparentBg
                  ? 'transparent'
                  : '#FFFFFF',
              }}
            >
              {renderGraphicInsideBadge(12)}
            </div>
          </div>
        )}

        <div className="flex flex-col items-start min-w-0">
          {showBadge && (
            <div
              className={`${subAnimClass} shadow-lg flex items-center`}
              style={{
                marginLeft: showLogo ? Math.round(8 * scale) : 0,
                background: `linear-gradient(90deg, #FACC15 0%, ${accent} 100%)`,
                transform: 'skewX(-18deg)',
                padding: `${Math.round(4 * scale)}px ${Math.round(24 * scale)}px ${Math.round(4 * scale)}px ${showLogo ? Math.round(28 * scale) : Math.round(18 * scale)}px`,
              }}
            >
              <span
                className="font-extrabold uppercase tracking-wider leading-none"
                style={{
                  transform: 'skewX(18deg)',
                  color: '#090A0D',
                  fontSize: Math.round(12.5 * scale),
                }}
              >
                {config.roleBadge}
              </span>
            </div>
          )}

          <div
            className={`${sheenClass} relative shadow-2xl flex items-center`}
            style={{
              background: `linear-gradient(180deg, ${hexToRgba('#1E2229', opacity)} 0%, ${hexToRgba(primary, opacity)} 100%)`,
              transform: 'skewX(-18deg)',
              padding: `${Math.round(10 * scale)}px ${Math.round(34 * scale)}px ${Math.round(10 * scale)}px ${showLogo ? Math.round(32 * scale) : Math.round(24 * scale)}px`,
              boxShadow: '0 14px 30px rgba(0,0,0,0.55)',
            }}
          >
            <h2
              className="font-extrabold uppercase tracking-wide leading-none whitespace-nowrap"
              style={{
                transform: 'skewX(18deg)',
                fontFamily: fonts.headingFont,
                color: textCol,
                fontSize: Math.round(27 * scale),
              }}
            >
              {config.primaryTitle || 'Speaker Name'}
            </h2>
          </div>

          <div className="flex items-center gap-3 mt-1" style={{marginLeft: Math.round(-6 * scale)}}>
            {(showSecondary || showSubtitle) && (
              <div
                className={`${subAnimClass} shadow-md`}
                style={{
                  backgroundColor: hexToRgba(primary, 0.96),
                  transform: 'skewX(-18deg)',
                  padding: `${Math.round(4 * scale)}px ${Math.round(22 * scale)}px`,
                  borderBottom: `${Math.max(2, Math.round(2.5 * scale))}px solid ${accent}`,
                }}
              >
                <span
                  className="block font-bold uppercase tracking-wider"
                  style={{
                    transform: 'skewX(18deg)',
                    color: accent,
                    fontSize: Math.round(12.5 * scale),
                  }}
                >
                  {[config.secondaryBar, config.subtitle]
                    .filter((v, idx) => (idx === 0 ? showSecondary : showSubtitle))
                    .join(' · ')}
                </span>
              </div>
            )}

            <div
              className={glideAnimClass}
              style={{
                width: Math.round(72 * scale),
                height: Math.round(8 * scale),
                background: `linear-gradient(90deg, #FACC15, ${accent})`,
                transform: 'skewX(-18deg)',
              }}
            />
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 14. AMBER ORB RIGHT-LOCK (Right-side circular emblem + slanted twin bars)
  // =========================================================================
  if (variant === 'amber-circle-right') {
    const orbSize = Math.round(92 * scale);
    return (
      <div
        className={`${transitionClass} relative flex items-center`}
        style={{fontFamily: fonts.bodyFont}}
      >
        <div className="flex flex-col items-end min-w-0">
          <div
            className={glideAnimClass}
            style={{
              width: Math.round(130 * scale),
              height: Math.round(5 * scale),
              marginBottom: Math.round(4 * scale),
              marginRight: showLogo ? Math.round(26 * scale) : Math.round(8 * scale),
              background: `linear-gradient(90deg, transparent, ${accent})`,
              transform: 'skewX(-18deg)',
            }}
          />

          <div
            className={`${sheenClass} relative shadow-2xl flex items-center gap-3`}
            style={{
              background: `linear-gradient(180deg, ${hexToRgba('#23262F', opacity)} 0%, ${hexToRgba(primary, opacity)} 100%)`,
              transform: 'skewX(-18deg)',
              padding: `${Math.round(11 * scale)}px ${showLogo ? Math.round(34 * scale) : Math.round(24 * scale)}px ${Math.round(11 * scale)}px ${Math.round(26 * scale)}px`,
            }}
          >
            <div
              className="flex items-center gap-3"
              style={{transform: 'skewX(18deg)'}}
            >
              {showBadge && (
                <span
                  className="px-2 py-0.5 font-extrabold uppercase tracking-wider shrink-0"
                  style={{
                    backgroundColor: accent,
                    color: '#090A0D',
                    fontSize: Math.round(11.5 * scale),
                  }}
                >
                  {config.roleBadge}
                </span>
              )}
              <h2
                className="font-extrabold uppercase tracking-wide leading-none whitespace-nowrap"
                style={{
                  fontFamily: fonts.headingFont,
                  color: textCol,
                  fontSize: Math.round(27 * scale),
                }}
              >
                {config.primaryTitle || 'Speaker Name'}
              </h2>
            </div>
          </div>

          {(showSecondary || showSubtitle) && (
            <div
              className={`${subAnimClass} shadow-lg`}
              style={{
                marginRight: showLogo ? Math.round(14 * scale) : 0,
                background: `linear-gradient(90deg, #FACC15 0%, ${accent} 100%)`,
                transform: 'skewX(-18deg)',
                padding: `${Math.round(5 * scale)}px ${showLogo ? Math.round(30 * scale) : Math.round(22 * scale)}px ${Math.round(5 * scale)}px ${Math.round(20 * scale)}px`,
              }}
            >
              <span
                className="block font-extrabold uppercase tracking-wide"
                style={{
                  transform: 'skewX(18deg)',
                  color: '#090A0D',
                  fontSize: Math.round(12.5 * scale),
                }}
              >
                {[config.secondaryBar, config.subtitle]
                  .filter((v, idx) => (idx === 0 ? showSecondary : showSubtitle))
                  .join(' · ')}
              </span>
            </div>
          )}
        </div>

        {showLogo && (
          <div
            className={`${emblemAnimClass} relative z-30 shrink-0 flex items-center justify-center rounded-full shadow-2xl`}
            style={{
              width: orbSize,
              height: orbSize,
              marginLeft: Math.round(-20 * scale),
              background: `linear-gradient(180deg, #FDE047 0%, ${accent} 58%, #EA580C 100%)`,
              border: `${Math.max(3, Math.round(4 * scale))}px solid ${primary}`,
              boxShadow: `0 14px 32px rgba(0,0,0,0.58)`,
            }}
          >
            <div
              className="w-full h-full rounded-full overflow-hidden flex items-center justify-center"
              style={{
                background: config.logoTransparentBg
                  ? 'transparent'
                  : '#FFFFFF',
              }}
            >
              {renderGraphicInsideBadge(12)}
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // 15. ORBITAL FOLDED RIBBON (3D ring badge + orange folded corner + twin rails)
  // =========================================================================
  if (variant === 'orbital-ring-fold') {
    const orbSize = Math.round(92 * scale);
    return (
      <div
        className={`${transitionClass} relative flex items-center`}
        style={{fontFamily: fonts.bodyFont}}
      >
        {showLogo && (
          <div
            className="relative z-30 shrink-0 flex items-center"
            style={{marginRight: Math.round(-26 * scale)}}
          >
            <div
              className={`${emblemAnimClass} relative z-20 rounded-full flex items-center justify-center shadow-2xl`}
              style={{
                width: orbSize,
                height: orbSize,
                background: `radial-gradient(circle at 32% 28%, #E7C289 0%, #7C5832 62%, #1D1815 100%)`,
                border: `${Math.max(4, Math.round(5 * scale))}px solid #15191F`,
                boxShadow: '0 14px 30px rgba(0,0,0,0.65)',
              }}
            >
              <div
                className="w-full h-full rounded-full overflow-hidden flex items-center justify-center"
                style={{
                  background: config.logoTransparentBg
                    ? 'transparent'
                    : '#FFFFFF',
                }}
              >
                {renderGraphicInsideBadge(12)}
              </div>
            </div>
            {/* Orange Diagonal Fold Behind Right Rim */}
            <div
              className="z-10"
              style={{
                width: Math.round(56 * scale),
                height: Math.round(80 * scale),
                marginLeft: Math.round(-36 * scale),
                background: `linear-gradient(135deg, ${accent} 0%, #F59E0B 100%)`,
                clipPath: 'polygon(0 0, 100% 0, 48% 100%, 0 100%)',
              }}
            />
          </div>
        )}

        <div className="flex flex-col items-start min-w-0">
          {/* Upper Slanted Dark Charcoal Bar */}
          <div
            className={`${sheenClass} relative flex items-center gap-3 shadow-2xl`}
            style={{
              paddingLeft: showLogo
                ? Math.round(42 * scale)
                : Math.round(24 * scale),
              paddingRight: Math.round(46 * scale),
              paddingTop: Math.round(10 * scale),
              paddingBottom: Math.round(10 * scale),
              backgroundColor: hexToRgba(primary, opacity),
              borderBottom: `${Math.max(2, Math.round(2.5 * scale))}px solid ${accent}`,
              clipPath: `polygon(0 0, 100% 0, calc(100% - ${Math.round(26 * scale)}px) 100%, 0 100%)`,
            }}
          >
            <h2
              className="font-bold italic tracking-wide leading-none whitespace-nowrap"
              style={{
                fontFamily: fonts.headingFont,
                color: textCol,
                fontSize: Math.round(26 * scale),
              }}
            >
              {config.primaryTitle || 'Speaker Name'}
            </h2>
            {showBadge && (
              <span
                className="px-2.5 py-0.5 font-bold uppercase tracking-wider shrink-0"
                style={{
                  backgroundColor: hexToRgba(accent, 0.22),
                  border: `1px solid ${accent}`,
                  color: accent,
                  fontSize: Math.round(11 * scale),
                }}
              >
                {config.roleBadge}
              </span>
            )}
          </div>

          {/* Lower Tapered Bar */}
          {(showSecondary || showSubtitle) && (
            <div
              className={`${subAnimClass} shadow-xl`}
              style={{
                paddingLeft: showLogo
                  ? Math.round(42 * scale)
                  : Math.round(24 * scale),
                paddingRight: Math.round(58 * scale),
                paddingTop: Math.round(7 * scale),
                paddingBottom: Math.round(7 * scale),
                backgroundColor: hexToRgba('#232A33', opacity),
                borderBottom: `${Math.max(2.5, Math.round(3 * scale))}px solid ${accent}`,
                clipPath: `polygon(0 0, calc(100% - ${Math.round(22 * scale)}px) 0, calc(100% - ${Math.round(46 * scale)}px) 100%, 0 100%)`,
              }}
            >
              <span
                className="block font-semibold italic tracking-wide"
                style={{
                  color: textCol,
                  fontSize: Math.round(16 * scale),
                }}
              >
                {[config.secondaryBar, config.subtitle]
                  .filter((v, idx) => (idx === 0 ? showSecondary : showSubtitle))
                  .join(' · ')}
              </span>
            </div>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // 16. LIVE NEWS & SOCIAL STRAP (Square LIVE badge + gold top tag + white plate + crimson bottom)
  // =========================================================================
  if (variant === 'live-news-strap') {
    const tileSize = Math.round(96 * scale);
    const radius = getCornerRadiusPx(config.cornerStyle, Math.round(10 * scale));
    return (
      <div
        className={`${transitionClass} flex items-end gap-2.5`}
        style={{fontFamily: fonts.bodyFont}}
      >
        {showLogo && (
          <div
            className={`${emblemAnimClass} shrink-0 overflow-hidden shadow-2xl flex flex-col border border-black/20`}
            style={{
              width: tileSize,
              height: tileSize,
              borderRadius: config.logoShape === 'circle' ? 9999 : radius,
              background: `linear-gradient(180deg, #DC2626 0%, ${primary} 100%)`,
            }}
          >
            <div
              className="w-full text-center font-black uppercase tracking-wider shrink-0"
              style={{
                background: `linear-gradient(180deg, #FEF08A 0%, ${accent} 100%)`,
                color: '#0F172A',
                fontSize: Math.round(14 * scale),
                paddingTop: Math.round(3 * scale),
                paddingBottom: Math.round(3 * scale),
              }}
            >
              LIVE
            </div>
            <div className="flex-1 w-full flex items-center justify-center overflow-hidden p-1.5">
              {renderGraphicInsideBadge(4)}
            </div>
          </div>
        )}

        <div className="flex flex-col items-start min-w-0">
          {showBadge && (
            <div
              className="font-extrabold tracking-tight shadow-md"
              style={{
                background: `linear-gradient(180deg, #FEF08A 0%, ${accent} 100%)`,
                color: '#0F172A',
                borderTopLeftRadius: Math.round(6 * scale),
                borderTopRightRadius: Math.round(6 * scale),
                padding: `${Math.round(3.5 * scale)}px ${Math.round(16 * scale)}px`,
                fontSize: Math.round(13.5 * scale),
              }}
            >
              {config.roleBadge}
            </div>
          )}

          <div
            className="shadow-2xl overflow-hidden border border-black/15"
            style={{
              borderTopRightRadius: radius,
              borderBottomRightRadius: radius,
              borderBottomLeftRadius: Math.round(4 * scale),
              borderTopLeftRadius: showBadge ? 0 : radius,
            }}
          >
            <div
              className={`${sheenClass} relative`}
              style={{
                backgroundColor: `rgba(255, 255, 255, ${opacity})`,
                padding: `${Math.round(8 * scale)}px ${Math.round(28 * scale)}px`,
                color: textCol === '#FFFFFF' ? '#0F172A' : textCol,
              }}
            >
              <h2
                className="font-black uppercase tracking-tight leading-tight whitespace-nowrap"
                style={{
                  fontFamily: fonts.headingFont,
                  fontSize: Math.round(25 * scale),
                }}
              >
                {config.primaryTitle || 'YOUR TITLE GOES HERE'}
              </h2>
              {showSecondary && (
                <div
                  className="font-extrabold uppercase tracking-wide mt-0.5"
                  style={{fontSize: Math.round(14 * scale), color: '#1E293B'}}
                >
                  {config.secondaryBar}
                </div>
              )}
            </div>

            {(showSubtitle || config.organizationName) && (
              <div
                className={`${subAnimClass} flex items-center gap-4 text-white font-semibold`}
                style={{
                  background: `linear-gradient(90deg, ${primary} 0%, #DC2626 50%, ${primary} 100%)`,
                  padding: `${Math.round(4.5 * scale)}px ${Math.round(24 * scale)}px`,
                  fontSize: Math.round(12 * scale),
                }}
              >
                {showSubtitle && <span>{config.subtitle}</span>}
                {showSubtitle && config.organizationName && (
                  <span className="opacity-70">·</span>
                )}
                {config.organizationName && (
                  <span>{config.organizationName}</span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 17. KINETIC VIOLET RIBBONS (Skewed purple/lavender speed blocks & diagonal tail)
  // =========================================================================
  if (variant === 'violet-kinetic-bars') {
    return (
      <div
        className={`${transitionClass} relative flex items-center`}
        style={{fontFamily: fonts.bodyFont}}
      >
        {/* Left Skewed Emblem Block */}
        {showLogo && (
          <div
            className={`${emblemAnimClass} relative z-20 shrink-0 shadow-2xl flex items-center justify-center`}
            style={{
              width: Math.round(86 * scale),
              height: Math.round(74 * scale),
              marginRight: Math.round(-12 * scale),
              background: `linear-gradient(135deg, ${hexToRgba(primary, opacity)} 0%, #5B21B6 100%)`,
              transform: 'skewX(-22deg)',
              borderLeft: `${Math.round(4 * scale)}px solid ${accent}`,
              boxShadow: '0 14px 32px rgba(0,0,0,0.5)',
            }}
          >
            <div
              className="w-full h-full flex items-center justify-center"
              style={{transform: 'skewX(22deg)'}}
            >
              {renderGraphicInsideBadge(12)}
            </div>
          </div>
        )}

        <div className="flex flex-col items-start min-w-0">
          {/* Top Lavender Wing */}
          {showBadge && (
            <div
              className={`${subAnimClass} shadow-md`}
              style={{
                marginLeft: Math.round(18 * scale),
                backgroundColor: accent,
                transform: 'skewX(-22deg)',
                padding: `${Math.round(3.5 * scale)}px ${Math.round(24 * scale)}px`,
              }}
            >
              <span
                className="block font-extrabold uppercase tracking-wider leading-none"
                style={{
                  transform: 'skewX(22deg)',
                  color: '#1E0938',
                  fontSize: Math.round(12 * scale),
                }}
              >
                {config.roleBadge}
              </span>
            </div>
          )}

          {/* Main Skewed Violet Strap */}
          <div className="flex items-stretch">
            <div
              className={`${sheenClass} relative shadow-2xl flex items-center`}
              style={{
                background: `linear-gradient(90deg, ${hexToRgba(primary, opacity)} 0%, #6D28D9 100%)`,
                transform: 'skewX(-22deg)',
                padding: `${Math.round(10 * scale)}px ${Math.round(32 * scale)}px ${Math.round(10 * scale)}px ${showLogo ? Math.round(28 * scale) : Math.round(24 * scale)}px`,
              }}
            >
              <h2
                className="font-extrabold uppercase tracking-wide leading-none whitespace-nowrap"
                style={{
                  transform: 'skewX(22deg)',
                  fontFamily: fonts.headingFont,
                  color: textCol,
                  fontSize: Math.round(26 * scale),
                }}
              >
                {config.primaryTitle || 'Speaker Name'}
              </h2>
            </div>

            {/* Diagonal Ribbon Accent Tail */}
            <div
              className={glideAnimClass}
              style={{
                width: Math.round(26 * scale),
                marginLeft: Math.round(6 * scale),
                backgroundColor: accent,
                transform: 'skewX(-22deg)',
              }}
            />
            <div
              style={{
                width: Math.round(14 * scale),
                marginLeft: Math.round(5 * scale),
                backgroundColor: hexToRgba(primary, 0.92),
                transform: 'skewX(-22deg)',
              }}
            />
          </div>

          {/* Lower Lavender Tray */}
          {(showSecondary || showSubtitle) && (
            <div
              className={`${subAnimClass} shadow-lg`}
              style={{
                marginLeft: Math.round(-6 * scale),
                backgroundColor: hexToRgba(accent, 0.92),
                transform: 'skewX(-22deg)',
                padding: `${Math.round(4 * scale)}px ${Math.round(24 * scale)}px`,
              }}
            >
              <span
                className="block font-bold uppercase tracking-wide"
                style={{
                  transform: 'skewX(22deg)',
                  color: '#1E0938',
                  fontSize: Math.round(12.5 * scale),
                }}
              >
                {[config.secondaryBar, config.subtitle]
                  .filter((v, idx) => (idx === 0 ? showSecondary : showSubtitle))
                  .join(' · ')}
              </span>
            </div>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // 18. HISTORY GOLD-LEAF & GLOSSY OBSIDIAN PLATE (Parchment gold left spine + dark gloss + silver rail)
  // =========================================================================
  return (
    <div
      className={`${transitionClass} relative flex items-stretch shadow-2xl overflow-hidden`}
      style={{
        fontFamily: fonts.bodyFont,
        borderRadius: getCornerRadiusPx(config.cornerStyle, Math.round(8 * scale)),
        borderTop: `2px solid ${accent}`,
        borderRight: `4px solid ${accent}`,
        background: `linear-gradient(180deg, ${hexToRgba('#1E242B', opacity)} 0%, ${hexToRgba(primary, opacity)} 100%)`,
        boxShadow: '0 18px 42px rgba(0,0,0,0.62)',
      }}
    >
      {/* Warm Gold-Leaf Left Spine Block */}
      <div
        className={`${emblemAnimClass} shrink-0 flex items-center justify-center relative`}
        style={{
          minWidth: Math.round(118 * scale),
          padding: `${Math.round(10 * scale)}px ${Math.round(18 * scale)}px`,
          background: `linear-gradient(135deg, #FDE68A 0%, ${accent} 52%, #B45309 100%)`,
          borderRight: `${Math.max(4, Math.round(5 * scale))}px solid #78350F`,
          color: '#1C1917',
        }}
      >
        {showLogo && !showBadge ? (
          <div style={{width: Math.round(56 * scale), height: Math.round(56 * scale)}}>
            {renderGraphicInsideBadge(4)}
          </div>
        ) : (
          <div className="flex items-center gap-2">
            {showLogo && (
              <div
                className="shrink-0"
                style={{width: Math.round(38 * scale), height: Math.round(38 * scale)}}
              >
                {renderGraphicInsideBadge(2)}
              </div>
            )}
            <div className="text-center leading-tight">
              <div
                className="font-bold tracking-tight"
                style={{
                  fontFamily: fonts.headingFont,
                  fontSize: Math.round(19 * scale),
                }}
              >
                {config.roleBadge || 'Featured'}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Glossy Dark Obsidian Main Block + Brushed Silver Bottom Rail */}
      <div className="min-w-0 flex flex-col justify-between flex-1">
        <div
          className={`${sheenClass} relative text-center px-6 py-2 flex flex-col items-center justify-center`}
          style={{
            background: `linear-gradient(180deg, rgba(255,255,255,0.08) 0%, transparent 48%, rgba(0,0,0,0.28) 100%)`,
            paddingLeft: Math.round(28 * scale),
            paddingRight: Math.round(34 * scale),
            paddingTop: Math.round(9 * scale),
            paddingBottom: Math.round(7 * scale),
          }}
        >
          <h2
            className="font-extrabold uppercase tracking-wide leading-tight whitespace-nowrap"
            style={{
              fontFamily: fonts.headingFont,
              color: textCol,
              fontSize: Math.round(24 * scale),
            }}
          >
            {config.primaryTitle || 'ADD YOUR INFORMATION HERE'}
          </h2>
          <div
            className="my-1 h-[1.5px] w-4/5"
            style={{
              background: `linear-gradient(90deg, transparent, ${accent}, transparent)`,
            }}
          />
          {showSecondary && (
            <div
              className="font-bold tracking-wide"
              style={{
                color: hexToRgba(textCol, 0.94),
                fontSize: Math.round(14 * scale),
              }}
            >
              {config.secondaryBar}
            </div>
          )}
        </div>

        {showSubtitle && (
          <div
            className={`${subAnimClass} text-center font-semibold tracking-wide`}
            style={{
              background:
                'linear-gradient(90deg, #11161B 0%, #E2E8F0 18%, #FFFFFF 50%, #E2E8F0 82%, #11161B 100%)',
              color: '#0F172A',
              padding: `${Math.round(3.5 * scale)}px ${Math.round(24 * scale)}px`,
              fontSize: Math.round(13 * scale),
            }}
          >
            {config.subtitle}
          </div>
        )}
      </div>
    </div>
  );
}

export function ModularLowerThirdCard({
  config,
  scale = 1,
  bottomOffsetPx,
  edgePadPx = 36,
}: {
  config: ModularLowerThirdState;
  scale?: number;
  bottomOffsetPx: number;
  edgePadPx?: number;
}) {
  if (!config.visible) return null;

  const fonts =
    FONT_PAIRINGS[config.fontPairing] || FONT_PAIRINGS['playfair-inter'];
  const userScale =
    typeof config.customScale === 'number' && config.customScale > 0
      ? config.customScale
      : 1;
  const effectiveScale = scale * userScale;
  const placement = config.placement || 'bottom-left';
  const isAnimated = config.animatedEffect !== false;

  const positionStyle: React.CSSProperties = {
    bottom: bottomOffsetPx,
    maxWidth: Math.round(1180 * Math.min(effectiveScale, 1.35)),
    ...(placement === 'bottom-center'
      ? {left: '50%', transform: 'translateX(-50%)'}
      : placement === 'bottom-right'
        ? {right: edgePadPx}
        : {left: edgePadPx}),
  };

  return (
    <>
      {/* Optional Organization Name Corner Tag above the ticker */}
      {config.showOrgTag && config.organizationName.trim() && (
        <div
          className={`absolute z-20 ${isAnimated ? 'animate-l3-fade-up' : ''}`}
          style={{
            ...(placement === 'bottom-right'
              ? {left: edgePadPx}
              : {right: edgePadPx}),
            bottom: bottomOffsetPx,
            fontFamily: fonts.bodyFont,
          }}
        >
          <div
            className="px-3.5 py-1.5 rounded-md font-semibold uppercase tracking-[0.14em] border shadow-md backdrop-blur-md"
            style={{
              backgroundColor: hexToRgba(config.primaryColor, 0.88),
              borderColor: hexToRgba(config.accentColor, 0.45),
              color: config.textColor,
              fontSize: Math.round(13 * effectiveScale),
            }}
          >
            {config.organizationName}
          </div>
        </div>
      )}

      {/* Main Modular Lower Third Card */}
      <div
        key={`${config.shownAt}-${config.modeLayout}-${config.designVariant}-${isAnimated ? 'anim' : 'static'}`}
        className="absolute z-20"
        style={positionStyle}
      >
        <ModularLowerThirdContent
          config={config}
          scale={effectiveScale}
          animate={isAnimated}
        />
      </div>
    </>
  );
}
