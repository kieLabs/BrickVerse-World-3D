/**
 * 100% Original, Human-Readable English Info, Guide, FAQ & Legal Content
 * Designed for clean UX and Google AdSense compliance.
 */

export const SITE_BRAND = {
  gameTitle: 'BrickVerse World 3D',
  publisher: 'Gamerkie Present',
  supportEmail: 'support@gamerkie.com',
  version: '1.0.0',
  lastUpdated: 'January 2027',
};

export const GAME_MODES_INFO = [
  {
    id: 'hub',
    title: 'Central Spawn Hub Plaza',
    summary:
      'Start every session on a sunlit floating island surrounded by glowing world portals, bounce pads, an avatar wardrobe booth, and friendly AI explorers walking and emoting across the plaza.',
  },
  {
    id: 'obby',
    title: 'Mega Obby Tower (25 Stages)',
    summary:
      'Climb through 25 distinct handcrafted sky stages featuring moving bridges, spinning sweeper bars, disappearing tiles, trampoline jump pads, ladders, glass memory paths, glacier ice slides, and a grand Crown Victory Sanctuary.',
  },
  {
    id: 'sandbox',
    title: 'Block Builder Sandbox Studio',
    summary:
      'Switch effortlessly between Build Mode and Play Test Mode. Snap colorful plastic stud bricks, neon blocks, glass panes, jump pads, speed pads, lava hazards, and checkpoints onto a 3D grid, then save your custom obstacle course directly in your browser.',
  },
  {
    id: 'lava',
    title: 'Floor Is Lava Survival Arena',
    summary:
      'Race upward against rising molten lava and falling sky hazards inside a multi-tier 3D tower alongside active AI competitors. Survive the countdown timer to earn bonus StarCoins and extend your win streak.',
  },
  {
    id: 'tycoon',
    title: 'Mini Coin Tycoon Island',
    summary:
      'Step onto glowing collector pads and upgrade pads to transform an empty floating island into a bustling base complete with a coin dropper machine, neon walkways, fountain plaza, watchtower, and golden sky monument.',
  },
];

export const CONTROLS_GUIDE = [
  { input: 'W / A / S / D or Arrow Keys', action: 'Move your 3D avatar in any camera-relative direction' },
  { input: 'Spacebar', action: 'Jump (includes coyote time and jump buffering for crisp landings)' },
  { input: 'Shift', action: 'Sprint faster across long gaps and moving walkways' },
  { input: 'Mouse Drag / Touch Drag', action: 'Rotate the 360-degree orbit camera smoothly' },
  { input: 'Mouse Scroll / Pinch', action: 'Zoom camera closer or wider' },
  { input: 'V Key or Camera Button', action: 'Toggle between Third-Person Orbit and First-Person View' },
  { input: 'R Key or Respawn Button', action: 'Instantly respawn at your latest saved checkpoint' },
  { input: 'Left Click / Build Button', action: 'Place selected block in Sandbox Builder mode' },
  { input: 'Right Click / Delete Button', action: 'Remove targeted block in Sandbox Builder mode' },
  { input: 'Esc or P Key', action: 'Open Pause, Graphics Quality, Sky Theme, and Audio Settings' },
];

export const PRO_TIPS = [
  'Rotate your camera slightly downward before narrow balance beams so you can judge exact foot placement.',
  'On crumbling yellow tiles, keep sprinting nonstop — standing still for more than half a second drops the tile beneath you.',
  'In the Glass Memory Bridge stage, remember the safe left-or-right pattern; broken fake glass stays clear for a moment so your next run is even faster.',
  'Equip your favorite hats, outfits, and glowing trails in the Wardrobe using StarCoins earned from checkpoints, daily rewards, and Lava Arena wins.',
  'If you play on a battery-powered phone, open Settings and switch Graphics Quality to Low for rock-solid 60 FPS performance.',
];

export const FAQ_ITEMS = [
  {
    q: 'Is BrickVerse World 3D completely free to play?',
    a: 'Yes. BrickVerse World 3D is 100% free to play directly inside any modern desktop or mobile browser with no downloads, plugins, or paid subscriptions required.',
  },
  {
    q: 'How are StarCoins earned and used?',
    a: 'StarCoins are strictly virtual in-game reward points earned by reaching Obby checkpoints, collecting floating coins, surviving Floor Is Lava rounds, claiming Daily Rewards, and running your Coin Tycoon dropper. They unlock cosmetic outfits, hats, and glowing trails only — there is no real-money wagering or paid loot system.',
  },
  {
    q: 'Does my progress save automatically?',
    a: 'Yes. Your Obby checkpoint stage, StarCoins balance, unlocked cosmetics, Tycoon base upgrades, and custom Sandbox builds are saved automatically inside your browser local storage.',
  },
  {
    q: 'Can I play BrickVerse World 3D on mobile phones and tablets?',
    a: 'Yes. Touch devices automatically display a responsive left-hand virtual joystick, smooth right-side camera touch-drag, dedicated Jump, Sprint, Emote, and Sandbox Build/Delete buttons.',
  },
  {
    q: 'How do I report a bug or suggest a new feature?',
    a: 'You can reach the Gamerkie Present team anytime by sending an email to support@gamerkie.com with your device type and browser details.',
  },
];

export const LEGAL_SECTIONS = {
  about:
    'BrickVerse World 3D is an original browser-based 3D multi-world adventure created and published by Gamerkie Present. Every 3D mesh, stud texture, particle effect, and synthesized sound in this game is generated procedurally in real time for instant loading and smooth play across desktop and mobile browsers.',
  privacy:
    'We respect player privacy. BrickVerse World 3D stores your game progress (such as Obby checkpoints, virtual StarCoins, equipped cosmetics, and saved Sandbox layouts) locally in your own browser using localStorage. We do not collect passwords, home addresses, or payment card data. When embedded on partner web portals, third-party advertising services such as Google AdSense may use cookies in accordance with their privacy policies to serve relevant, non-intrusive ads. You may clear local storage or manage cookie preferences through your browser settings at any time.',
  terms:
    'BrickVerse World 3D is provided free of charge for personal, non-commercial entertainment. All virtual items and StarCoins hold zero monetary value and cannot be exchanged for real currency. By accessing this web application, you agree not to reverse-engineer, redistribute under false ownership, or misuse the platform. Gamerkie Present reserves the right to update game stages, mechanics, and features at any time to improve player experience.',
  contact:
    'Have feedback, partnership inquiries, or technical questions? Contact Gamerkie Present directly at support@gamerkie.com. We review every message and work continuously to keep BrickVerse World 3D fast, safe, and enjoyable for players of all ages.',
};
