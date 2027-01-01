'use client';

/**
 * Custom 3D-Style Illustrated Square Logos for All 14 BrickVerse Games + Spawn Hub
 * Ultra-lightweight inline SVG (zero 404s, crisp on Retina/mobile, 100% original).
 * Also supports an optional `imageUrl` prop if you ever want to swap in a custom PNG/WebP.
 */
export default function GameLogo({ modeId, imageUrl = null, className = 'h-16 w-16' }) {
  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt={`${modeId} logo`}
        className={`${className} shrink-0 rounded-2xl border-2 border-white/25 object-cover shadow-lg`}
        loading="lazy"
      />
    );
  }

  return (
    <div
      className={`${className} shrink-0 overflow-hidden rounded-2xl border-2 border-white/25 shadow-lg`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 120 120" className="h-full w-full" xmlns="http://www.w3.org/2000/svg">
        {renderLogoArtwork(modeId)}
      </svg>
    </div>
  );
}

function renderLogoArtwork(modeId) {
  switch (modeId) {
    /* 1. MEGA OBBY TOWER */
    case 'obby':
      return (
        <>
          <defs>
            <linearGradient id="bg_obby" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0284c7" />
              <stop offset="100%" stopColor="#1e1b4b" />
            </linearGradient>
          </defs>
          <rect width="120" height="120" fill="url(#bg_obby)" />
          <circle cx="96" cy="24" r="14" fill="#fde047" fillOpacity="0.22" />
          {/* Ascending Rainbow 3D Obby Platforms */}
          <rect x="14" y="88" width="32" height="14" rx="4" fill="#ef4444" stroke="#fecaca" strokeWidth="2" />
          <rect x="34" y="70" width="32" height="14" rx="4" fill="#f97316" stroke="#fed7aa" strokeWidth="2" />
          <rect x="54" y="52" width="32" height="14" rx="4" fill="#22c55e" stroke="#bbf7d0" strokeWidth="2" />
          <rect x="70" y="34" width="36" height="14" rx="4" fill="#38bdf8" stroke="#bae6fd" strokeWidth="2" />
          {/* Golden Victory Crown */}
          <path d="M76 30 L79 14 L88 22 L95 12 L102 22 L109 14 L106 30 Z" fill="#facc15" stroke="#fef08a" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="24" cy="28" r="3" fill="#ffffff" fillOpacity="0.8" />
          <circle cx="42" cy="20" r="2" fill="#fde047" />
        </>
      );

    /* 2. SANDBOX STUDIO */
    case 'sandbox':
      return (
        <>
          <defs>
            <linearGradient id="bg_sandbox" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#7e22ce" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
          </defs>
          <rect width="120" height="120" fill="url(#bg_sandbox)" />
          {/* Bottom Red Stud Brick */}
          <rect x="18" y="68" width="54" height="28" rx="5" fill="#ef4444" stroke="#fca5a5" strokeWidth="2" />
          <rect x="26" y="61" width="14" height="8" rx="2" fill="#f87171" />
          <rect x="48" y="61" width="14" height="8" rx="2" fill="#f87171" />
          {/* Right Green Stud Brick */}
          <rect x="54" y="54" width="48" height="26" rx="5" fill="#22c55e" stroke="#86efac" strokeWidth="2" />
          <rect x="62" y="47" width="12" height="8" rx="2" fill="#4ade80" />
          <rect x="82" y="47" width="12" height="8" rx="2" fill="#4ade80" />
          {/* Top Golden Stud Brick */}
          <rect x="34" y="28" width="48" height="26" rx="5" fill="#facc15" stroke="#fef08a" strokeWidth="2" />
          <rect x="42" y="21" width="12" height="8" rx="2" fill="#fde047" />
          <rect x="62" y="21" width="12" height="8" rx="2" fill="#fde047" />
          {/* Sparkle */}
          <path d="M98 20 L101 27 L108 30 L101 33 L98 40 L95 33 L88 30 L95 27 Z" fill="#38bdf8" />
        </>
      );

    /* 3. FLOOR IS LAVA */
    case 'lava':
      return (
        <>
          <defs>
            <linearGradient id="bg_lava" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#450a0a" />
              <stop offset="60%" stopColor="#9a3412" />
              <stop offset="100%" stopColor="#f97316" />
            </linearGradient>
          </defs>
          <rect width="120" height="120" fill="url(#bg_lava)" />
          {/* Climbing Safe Tower Tiers */}
          <rect x="34" y="54" width="52" height="12" rx="3" fill="#475569" stroke="#94a3b8" strokeWidth="2" />
          <rect x="44" y="34" width="32" height="12" rx="3" fill="#38bdf8" stroke="#bae6fd" strokeWidth="2" />
          <rect x="48" y="46" width="24" height="8" fill="#334155" />
          {/* Molten Lava Waves */}
          <path d="M0 84 Q20 72 40 84 T80 84 T120 84 L120 120 L0 120 Z" fill="#f97316" />
          <path d="M0 96 Q25 84 50 96 T100 96 T120 96 L120 120 L0 120 Z" fill="#facc15" fillOpacity="0.85" />
          {/* Rising Flame Sparks */}
          <circle cx="24" cy="54" r="5" fill="#fde047" />
          <circle cx="96" cy="48" r="4" fill="#fb923c" />
          <circle cx="88" cy="24" r="3" fill="#fef08a" />
        </>
      );

    /* 4. COIN TYCOON */
    case 'tycoon':
      return (
        <>
          <defs>
            <linearGradient id="bg_tycoon" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#065f46" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
          </defs>
          <rect width="120" height="120" fill="url(#bg_tycoon)" />
          {/* Conveyor Belt Base */}
          <rect x="14" y="84" width="92" height="18" rx="9" fill="#1e293b" stroke="#34d399" strokeWidth="2.5" />
          <circle cx="28" cy="93" r="4" fill="#34d399" />
          <circle cx="60" cy="93" r="4" fill="#34d399" />
          <circle cx="92" cy="93" r="4" fill="#34d399" />
          {/* Glowing Golden StarCoin Stack */}
          <circle cx="60" cy="50" r="26" fill="#facc15" stroke="#fef08a" strokeWidth="3.5" />
          <circle cx="60" cy="50" r="18" fill="#eab308" />
          <path d="M60 36 L64 45 L74 46 L66 53 L68 63 L60 58 L52 63 L54 53 L46 46 L56 45 Z" fill="#fef9c3" />
          {/* Upgrade Arrow */}
          <path d="M96 58 L96 26 M86 36 L96 24 L106 36" stroke="#34d399" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </>
      );

    /* 5. COLOR BLOCK SURVIVAL */
    case 'colorblock':
      return (
        <>
          <defs>
            <linearGradient id="bg_colorblock" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#831843" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
          </defs>
          <rect width="120" height="120" fill="url(#bg_colorblock)" />
          {/* 3x3 Vibrant Color Block Grid */}
          <rect x="16" y="18" width="26" height="26" rx="5" fill="#ef4444" stroke="#ffffff" strokeWidth="2" />
          <rect x="47" y="18" width="26" height="26" rx="5" fill="#3b82f6" stroke="#ffffff" strokeWidth="2" />
          <rect x="78" y="18" width="26" height="26" rx="5" fill="#22c55e" stroke="#ffffff" strokeWidth="2" />

          <rect x="16" y="49" width="26" height="26" rx="5" fill="#a855f7" stroke="#ffffff" strokeWidth="2" />
          {/* Highlighted Safe Target Tile */}
          <rect x="45" y="47" width="30" height="30" rx="6" fill="#facc15" stroke="#ffffff" strokeWidth="3.5" />
          <path d="M53 62 L58 67 L68 56" stroke="#0f172a" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <rect x="78" y="49" width="26" height="26" rx="5" fill="#f97316" stroke="#ffffff" strokeWidth="2" />

          {/* Dropping Bottom Tiles */}
          <rect x="18" y="84" width="22" height="18" rx="4" fill="#38bdf8" fillOpacity="0.65" />
          <rect x="49" y="88" width="22" height="18" rx="4" fill="#ec4899" fillOpacity="0.65" />
          <rect x="80" y="82" width="22" height="18" rx="4" fill="#4ade80" fillOpacity="0.65" />
        </>
      );

    /* 6. GLASS BRIDGE ARENA */
    case 'glassbridge':
      return (
        <>
          <defs>
            <linearGradient id="bg_glass" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0369a1" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
          </defs>
          <rect width="120" height="120" fill="url(#bg_glass)" />
          {/* Perspective Bridge Side Rails */}
          <line x1="20" y1="108" x2="42" y2="16" stroke="#38bdf8" strokeWidth="4" strokeLinecap="round" />
          <line x1="100" y1="108" x2="78" y2="16" stroke="#38bdf8" strokeWidth="4" strokeLinecap="round" />
          {/* Back Row Glass Panes */}
          <polygon points="44,24 58,24 57,42 40,42" fill="#bae6fd" fillOpacity="0.7" stroke="#e0f2fe" strokeWidth="2" />
          <polygon points="62,24 76,24 80,42 63,42" fill="#4ade80" fillOpacity="0.75" stroke="#bbf7d0" strokeWidth="2" />
          {/* Middle Row Glass Panes */}
          <polygon points="37,48 57,48 56,70 32,70" fill="#4ade80" fillOpacity="0.8" stroke="#bbf7d0" strokeWidth="2" />
          {/* Shattered Glass Effect on Right */}
          <polygon points="64,48 82,48 87,68 65,68" fill="#f43f5e" fillOpacity="0.35" stroke="#fda4af" strokeWidth="2" strokeDasharray="4 3" />
          <path d="M68 54 L76 62 M79 53 L71 64" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" />
          {/* Front Row Glass Panes */}
          <polygon points="29,76 56,76 55,102 22,102" fill="#bae6fd" fillOpacity="0.6" stroke="#e0f2fe" strokeWidth="2" />
          <polygon points="64,76 90,76 97,102 65,102" fill="#bae6fd" fillOpacity="0.6" stroke="#e0f2fe" strokeWidth="2" />
        </>
      );

    /* 7. SPEED TOWER SPRINT */
    case 'towerclimb':
      return (
        <>
          <defs>
            <linearGradient id="bg_tower" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#4c1d95" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
          </defs>
          <rect width="120" height="120" fill="url(#bg_tower)" />
          {/* Central Neon Core Spire */}
          <rect x="48" y="18" width="24" height="92" rx="4" fill="#312e81" stroke="#818cf8" strokeWidth="2.5" />
          {/* Spiral Neon Steps Wrapping Spire */}
          <rect x="20" y="88" width="44" height="10" rx="4" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="1.5" />
          <rect x="56" y="70" width="44" height="10" rx="4" fill="#c084fc" stroke="#f3e8ff" strokeWidth="1.5" />
          <rect x="22" y="52" width="44" height="10" rx="4" fill="#ec4899" stroke="#fbcfe8" strokeWidth="1.5" />
          <rect x="54" y="34" width="44" height="10" rx="4" fill="#facc15" stroke="#fef08a" strokeWidth="1.5" />
          {/* Lightning Speed Bolt */}
          <path d="M64 10 L50 28 L60 28 L55 44 L73 24 L62 24 Z" fill="#fde047" stroke="#ffffff" strokeWidth="1.5" strokeLinejoin="round" />
        </>
      );

    /* 8. SKY COIN BLITZ */
    case 'coinrush':
      return (
        <>
          <defs>
            <linearGradient id="bg_coinrush" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#b45309" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
          </defs>
          <rect width="120" height="120" fill="url(#bg_coinrush)" />
          {/* Speed Streaks */}
          <line x1="12" y1="30" x2="40" y2="30" stroke="#fde047" strokeWidth="4" strokeLinecap="round" />
          <line x1="8" y1="88" x2="36" y2="88" stroke="#38bdf8" strokeWidth="4" strokeLinecap="round" />
          {/* Giant Cyan Diamond Gem */}
          <polygon points="64,18 96,52 64,98 32,52" fill="#22d3ee" stroke="#cffafe" strokeWidth="3" strokeLinejoin="round" />
          <polygon points="64,18 80,52 64,98 48,52" fill="#67e8f9" fillOpacity="0.6" />
          {/* Orbiting Gold Coins */}
          <circle cx="28" cy="60" r="14" fill="#facc15" stroke="#fef08a" strokeWidth="2.5" />
          <circle cx="96" cy="84" r="13" fill="#facc15" stroke="#fef08a" strokeWidth="2.5" />
          <circle cx="96" cy="26" r="9" fill="#fde047" stroke="#ffffff" strokeWidth="2" />
        </>
      );

    /* 9. LASER SWEEPER ARENA */
    case 'laserarena':
      return (
        <>
          <defs>
            <linearGradient id="bg_laser" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#7f1d1d" />
              <stop offset="100%" stopColor="#090d16" />
            </linearGradient>
          </defs>
          <rect width="120" height="120" fill="url(#bg_laser)" />
          {/* Circular Cyber Arena Floor */}
          <circle cx="60" cy="60" r="46" fill="#1e293b" stroke="#ef4444" strokeWidth="3.5" />
          <circle cx="60" cy="60" r="30" fill="none" stroke="#334155" strokeWidth="2" strokeDasharray="6 5" />
          {/* Sweeping Cross Laser Beams */}
          <line x1="16" y1="36" x2="104" y2="84" stroke="#ef4444" strokeWidth="8" strokeLinecap="round" />
          <line x1="16" y1="36" x2="104" y2="84" stroke="#fecaca" strokeWidth="3" strokeLinecap="round" />
          <line x1="22" y1="92" x2="98" y2="28" stroke="#c084fc" strokeWidth="7" strokeLinecap="round" />
          <line x1="22" y1="92" x2="98" y2="28" stroke="#f3e8ff" strokeWidth="2.5" strokeLinecap="round" />
          {/* Central Laser Emitter Core */}
          <circle cx="60" cy="60" r="14" fill="#0f172a" stroke="#f43f5e" strokeWidth="3.5" />
          <circle cx="60" cy="60" r="6" fill="#fde047" />
        </>
      );

    /* 10. METEOR STORM ISLAND */
    case 'meteordodge':
      return (
        <>
          <defs>
            <linearGradient id="bg_meteor" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#7c2d12" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
          </defs>
          <rect width="120" height="120" fill="url(#bg_meteor)" />
          {/* Island Deck + Red Warning Target Ring */}
          <ellipse cx="60" cy="96" rx="46" ry="13" fill="#334155" stroke="#64748b" strokeWidth="2.5" />
          <ellipse cx="52" cy="94" rx="22" ry="6" fill="none" stroke="#ef4444" strokeWidth="3.5" />
          {/* Blazing Falling Mega Meteor */}
          <path d="M98 14 L52 66 L70 76 L108 26 Z" fill="#f97316" fillOpacity="0.7" />
          <circle cx="58" cy="66" r="18" fill="#ea580c" stroke="#fde047" strokeWidth="3" />
          <circle cx="53" cy="62" r="6" fill="#fef08a" />
          {/* Secondary Meteor */}
          <path d="M44 12 L26 36 L34 42 L50 18 Z" fill="#fb923c" fillOpacity="0.7" />
          <circle cx="28" cy="38" r="9" fill="#ef4444" stroke="#fed7aa" strokeWidth="2" />
        </>
      );

    /* 11. GLACIER ICE SLALOM */
    case 'iceslalom':
      return (
        <>
          <defs>
            <linearGradient id="bg_ice" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0284c7" />
              <stop offset="100%" stopColor="#082f49" />
            </linearGradient>
          </defs>
          <rect width="120" height="120" fill="url(#bg_ice)" />
          {/* Curved Downhill Glacier Track */}
          <path d="M44 14 Q92 48 34 78 T66 116 L102 116 Q66 86 96 54 Q112 30 78 14 Z" fill="#bae6fd" stroke="#e0f2fe" strokeWidth="3" />
          {/* Slalom Gate Poles & Banners */}
          <line x1="28" y1="44" x2="28" y2="82" stroke="#f43f5e" strokeWidth="4.5" strokeLinecap="round" />
          <polygon points="28,46 50,52 28,60" fill="#f43f5e" />
          <line x1="90" y1="54" x2="90" y2="92" stroke="#38bdf8" strokeWidth="4.5" strokeLinecap="round" />
          <polygon points="90,56 68,62 90,70" fill="#0ea5e9" />
          {/* Frost Snowflake Icon */}
          <g stroke="#ffffff" strokeWidth="3" strokeLinecap="round">
            <line x1="26" y1="16" x2="26" y2="34" />
            <line x1="17" y1="25" x2="35" y2="25" />
            <line x1="20" y1="19" x2="32" y2="31" />
            <line x1="32" y1="19" x2="20" y2="31" />
          </g>
        </>
      );

    /* 12. NEON MAZE ESCAPE */
    case 'mazeescape':
      return (
        <>
          <defs>
            <linearGradient id="bg_maze" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#064e3b" />
              <stop offset="100%" stopColor="#020617" />
            </linearGradient>
          </defs>
          <rect width="120" height="120" fill="url(#bg_maze)" />
          {/* Glowing Neon Labyrinth Walls */}
          <g fill="none" stroke="#4ade80" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 18 H102 V102 H18 V38" />
            <path d="M18 62 H46 V38 H82 V80 H46" />
            <path d="M64 18 V38" />
            <path d="M82 60 H102" />
          </g>
          {/* Golden Exit Gem Beacon */}
          <polygon points="64,49 74,60 64,71 54,60" fill="#facc15" stroke="#fef08a" strokeWidth="2.5" />
        </>
      );

    /* 13. SKY DROPPER DIVE */
    case 'skydropper':
      return (
        <>
          <defs>
            <linearGradient id="bg_drop" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#312e81" />
              <stop offset="100%" stopColor="#020617" />
            </linearGradient>
          </defs>
          <rect width="120" height="120" fill="url(#bg_drop)" />
          {/* Perspective Deep Shaft Rings */}
          <rect x="12" y="12" width="96" height="96" rx="10" fill="none" stroke="#818cf8" strokeWidth="3.5" />
          <rect x="24" y="24" width="72" height="72" rx="8" fill="none" stroke="#c084fc" strokeWidth="3" />
          <rect x="36" y="36" width="48" height="48" rx="6" fill="none" stroke="#f472b6" strokeWidth="2.5" />
          {/* Glowing Cyan Target Pool at Bottom */}
          <rect x="46" y="46" width="28" height="28" rx="6" fill="#22d3ee" stroke="#facc15" strokeWidth="3" />
          {/* Downward Plunge Arrow */}
          <path d="M60 16 L60 56 M48 44 L60 58 L72 44" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </>
      );

    /* 14. BOT PARKOUR RACE */
    case 'botrace':
      return (
        <>
          <defs>
            <linearGradient id="bg_race" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#be123c" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
          </defs>
          <rect width="120" height="120" fill="url(#bg_race)" />
          {/* Checkered Finish Banner Strip */}
          <rect x="14" y="16" width="15" height="15" fill="#ffffff" />
          <rect x="29" y="16" width="15" height="15" fill="#0f172a" />
          <rect x="44" y="16" width="15" height="15" fill="#ffffff" />
          <rect x="59" y="16" width="15" height="15" fill="#0f172a" />
          <rect x="74" y="16" width="15" height="15" fill="#ffffff" />
          <rect x="89" y="16" width="15" height="15" fill="#0f172a" />
          {/* Turbo Track Lane */}
          <path d="M10 104 L42 46 H78 L110 104 Z" fill="#1e293b" stroke="#fb7185" strokeWidth="3" />
          {/* Blocky Speeding Racer + #1 Badge */}
          <rect x="50" y="54" width="20" height="20" rx="4" fill="#facc15" stroke="#fef08a" strokeWidth="2" />
          <rect x="46" y="76" width="28" height="20" rx="4" fill="#38bdf8" stroke="#bae6fd" strokeWidth="2" />
          <line x1="16" y1="68" x2="36" y2="68" stroke="#fde047" strokeWidth="4" strokeLinecap="round" />
          <line x1="84" y1="68" x2="104" y2="68" stroke="#fde047" strokeWidth="4" strokeLinecap="round" />
        </>
      );

    /* SPAWN HUB PLAZA (Default) */
    default:
      return (
        <>
          <defs>
            <linearGradient id="bg_hub" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0284c7" />
              <stop offset="100%" stopColor="#1e293b" />
            </linearGradient>
          </defs>
          <rect width="120" height="120" fill="url(#bg_hub)" />
          {/* Floating Grass Block Island */}
          <polygon points="18,74 60,58 102,74 60,92" fill="#22c55e" stroke="#86efac" strokeWidth="2.5" />
          <polygon points="18,74 60,92 60,108 26,90" fill="#78350f" />
          <polygon points="102,74 60,92 60,108 94,90" fill="#92400e" />
          {/* Glowing 3D Hub Portal Arch */}
          <path d="M40 72 V34 Q60 16 80 34 V72" fill="#a855f7" fillOpacity="0.45" stroke="#38bdf8" strokeWidth="6" strokeLinecap="round" />
          <ellipse cx="60" cy="52" rx="12" ry="18" fill="#c084fc" fillOpacity="0.8" />
          <circle cx="26" cy="28" r="4" fill="#facc15" />
          <circle cx="94" cy="26" r="3.5" fill="#fde047" />
        </>
      );
  }
}
