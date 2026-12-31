/**
 * Avatar Customization Catalog, Sandbox Block Palette & Sky Themes
 * 100% Procedural — Zero External Copyright Assets
 */

export const AVATAR_OUTFITS = [
  { id: 'classic-sky', name: 'Sky Explorer', price: 0, head: '#fde047', torso: '#3b82f6', arms: '#fde047', legs: '#16a34a' },
  { id: 'crimson-hero', name: 'Crimson Runner', price: 60, head: '#fed7aa', torso: '#ef4444', arms: '#dc2626', legs: '#1e293b' },
  { id: 'cyber-neon', name: 'Cyber Pulse', price: 100, head: '#e2e8f0', torso: '#0f172a', arms: '#06b6d4', legs: '#6366f1' },
  { id: 'emerald-knight', name: 'Emerald Guard', price: 120, head: '#fef08a', torso: '#10b981', arms: '#059669', legs: '#064e3b' },
  { id: 'sunset-skater', name: 'Sunset Skater', price: 140, head: '#fdba74', torso: '#f97316', arms: '#fb7185', legs: '#3b82f6' },
  { id: 'royal-violet', name: 'Royal Amethyst', price: 180, head: '#f5d0fe', torso: '#7e22ce', arms: '#a855f7', legs: '#1e1b4b' },
  { id: 'arctic-frost', name: 'Glacier Scout', price: 200, head: '#ecfeff', torso: '#38bdf8', arms: '#bae6fd', legs: '#0369a1' },
  { id: 'golden-legend', name: 'Golden Legend', price: 320, head: '#fef08a', torso: '#eab308', arms: '#facc15', legs: '#854d0e' },
  { id: 'lava-forged', name: 'Magma Striker', price: 260, head: '#fca5a5', torso: '#991b1b', arms: '#f97316', legs: '#1c1917' },
  { id: 'mint-bot', name: 'Mint Automaton', price: 220, head: '#99f6e4', torso: '#14b8a6', arms: '#2dd4bf', legs: '#134e4a' },
  { id: 'midnight-ninja', name: 'Shadow Dash', price: 280, head: '#cbd5e1', torso: '#0f172a', arms: '#1e293b', legs: '#020617' },
  { id: 'candy-pop', name: 'Bubblegum Pop', price: 160, head: '#fbcfe8', torso: '#ec4899', arms: '#f472b6', legs: '#38bdf8' },
];

export const AVATAR_HATS = [
  { id: 'none', name: 'No Hat', price: 0, badge: 'Clean' },
  { id: 'cap', name: 'Street Cap', price: 80, badge: 'Casual' },
  { id: 'headphones', name: 'Studio Beats', price: 130, badge: 'Music' },
  { id: 'visor', name: 'Cyber Visor', price: 160, badge: 'Sci-Fi' },
  { id: 'wizard', name: 'Starlight Wizard', price: 210, badge: 'Magic' },
  { id: 'viking', name: 'Horned Helm', price: 240, badge: 'Warrior' },
  { id: 'halo', name: 'Sky Halo', price: 300, badge: 'Glowing' },
  { id: 'jetpack', name: 'Booster Pack', price: 350, badge: 'Back Gear' },
  { id: 'crown', name: 'Victory Crown', price: 450, badge: 'Legendary' },
];

export const AVATAR_TRAILS = [
  { id: 'none', name: 'No Trail', price: 0, colors: [] },
  { id: 'neon-green', name: 'Neon Spark', price: 90, colors: ['#4ade80', '#22c55e'] },
  { id: 'ice', name: 'Frost Mist', price: 140, colors: ['#bae6fd', '#38bdf8'] },
  { id: 'fire', name: 'Blaze Embers', price: 190, colors: ['#f97316', '#ef4444', '#facc15'] },
  { id: 'stardust', name: 'Galaxy Dust', price: 240, colors: ['#c084fc', '#818cf8', '#f472b6'] },
  { id: 'gold', name: 'Gold Shimmer', price: 300, colors: ['#fef08a', '#facc15', '#f59e0b'] },
  { id: 'rainbow', name: 'Prism Rainbow', price: 420, colors: ['#ef4444', '#f97316', '#facc15', '#22c55e', '#3b82f6', '#a855f7'] },
];

export const AVATAR_EMOTES = [
  { id: 'wave', name: 'Friendly Wave', icon: 'Hand', duration: 2.0 },
  { id: 'dance', name: 'Blocky Groove', icon: 'Music', duration: 3.5 },
  { id: 'cheer', name: 'Victory Cheer', icon: 'Sparkles', duration: 2.4 },
  { id: 'flip', name: '360 Spin Flip', icon: 'RefreshCw', duration: 1.4 },
];

export const SANDBOX_BLOCKS = [
  { id: 'grass', name: 'Grass Brick', color: '#22c55e', texture: 'stud', kind: 'solid' },
  { id: 'wood', name: 'Timber Crate', color: '#b45309', texture: 'wood', kind: 'solid' },
  { id: 'blue', name: 'Azure Plastic', color: '#3b82f6', texture: 'stud', kind: 'solid' },
  { id: 'red', name: 'Ruby Plastic', color: '#ef4444', texture: 'stud', kind: 'solid' },
  { id: 'yellow', name: 'Solar Plastic', color: '#facc15', texture: 'stud', kind: 'solid' },
  { id: 'purple', name: 'Violet Plastic', color: '#a855f7', texture: 'stud', kind: 'solid' },
  { id: 'white', name: 'Cloud Brick', color: '#f8fafc', texture: 'stud', kind: 'solid' },
  { id: 'slate', name: 'Dark Stone', color: '#334155', texture: 'stud', kind: 'solid' },
  { id: 'neon', name: 'Neon Glow', color: '#22d3ee', texture: 'neon', kind: 'solid' },
  { id: 'glass', name: 'Crystal Glass', color: '#bae6fd', texture: 'glass', kind: 'solid' },
  { id: 'jumppad', name: 'Jump Pad', color: '#d946ef', texture: 'neon', kind: 'jumppad' },
  { id: 'speedpad', name: 'Speed Pad', color: '#10b981', texture: 'neon', kind: 'speedpad' },
  { id: 'lava', name: 'Lava Hazard', color: '#f97316', texture: 'lava', kind: 'lava' },
  { id: 'checkpoint', name: 'Checkpoint', color: '#4ade80', texture: 'checker', kind: 'checkpoint' },
];

export const SKY_THEMES = {
  day: {
    id: 'day',
    name: 'Sunny Day',
    skyTop: '#2563eb',
    skyBottom: '#bae6fd',
    fogColor: '#93c5fd',
    ambientColor: '#ffffff',
    ambientIntensity: 0.72,
    sunColor: '#fffbeb',
    sunIntensity: 1.15,
  },
  sunset: {
    id: 'sunset',
    name: 'Sunset Neon',
    skyTop: '#312e81',
    skyBottom: '#fb7185',
    fogColor: '#f472b6',
    ambientColor: '#fde68a',
    ambientIntensity: 0.65,
    sunColor: '#fdba74',
    sunIntensity: 1.05,
  },
  night: {
    id: 'night',
    name: 'Starry Night',
    skyTop: '#020617',
    skyBottom: '#1e293b',
    fogColor: '#0f172a',
    ambientColor: '#94a3b8',
    ambientIntensity: 0.58,
    sunColor: '#38bdf8',
    sunIntensity: 0.9,
  },
};

export const DEFAULT_SAVE_DATA = {
  playerName: 'PlayerOne',
  starCoins: 100,
  obbyStage: 1,
  bestObbyTime: null,
  lavaWins: 0,
  tycoonUnlocked: ['pad_base'],
  ownedOutfits: ['classic-sky'],
  ownedHats: ['none'],
  ownedTrails: ['none'],
  equippedOutfit: 'classic-sky',
  equippedHat: 'none',
  equippedTrail: 'none',
  lastDailyClaim: null,
  settings: {
    soundEnabled: true,
    musicEnabled: false,
    graphics: 'medium',
    skyTheme: 'day',
    showMobileControls: 'auto',
  },
  sandboxBlocks: [],
};
