'use client';

import { useState } from 'react';
import {
  Blocks,
  Coins,
  Compass,
  Eye,
  Flame,
  Gift,
  Hammer,
  Hand,
  HelpCircle,
  Home,
  LayoutGrid,
  Maximize2,
  Menu,
  Minimize2,
  Music,
  Play,
  RefreshCw,
  RotateCcw,
  Shirt,
  Smile,
  Sparkles,
  Timer,
  Trash2,
  Trophy,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AVATAR_EMOTES, SANDBOX_BLOCKS } from '@/data/shopItems';
import LeaderboardPanel from './LeaderboardPanel';

const MODES = [
  { id: 'hub', label: 'Hub', icon: Compass, color: 'text-sky-300' },
  { id: 'obby', label: 'Obby', icon: Trophy, color: 'text-yellow-300' },
  { id: 'sandbox', label: 'Sandbox', icon: Blocks, color: 'text-purple-300' },
  { id: 'lava', label: 'Lava', icon: Flame, color: 'text-orange-400' },
  { id: 'tycoon', label: 'Tycoon', icon: Coins, color: 'text-emerald-300' },
];

const EMOTE_ICONS = {
  Hand,
  Music,
  Sparkles,
  RefreshCw,
};

function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem < 10 ? '0' : ''}${rem}`;
}

/**
 * Main Responsive Game HUD Overlay
 * Adapts cleanly to Hub, Mega Obby, Sandbox Studio, Floor Is Lava, and Coin Tycoon.
 */
export default function HUD({
  hudState,
  starCoins,
  leaderboard,
  soundEnabled,
  isFullscreen,
  canClaimDaily,
  toast,
  isMobileLayout,
  onSwitchMode,
  onTogglePause,
  onOpenShop,
  onOpenInfo,
  onClaimDaily,
  onToggleSound,
  onToggleFullscreen,
  onToggleCamera,
  onRespawn,
  onEmote,
  onSandboxSelectBlock,
  onSandboxToggleBuild,
  onSandboxUndo,
  onSandboxClear,
  onSandboxTemplate,
}) {
  const [emoteMenuOpen, setEmoteMenuOpen] = useState(false);
  const [modeMenuOpen, setModeMenuOpen] = useState(false);

  const mode = hudState?.mode || 'hub';
  const obbyPct = Math.min(
    100,
    Math.round(((hudState?.obbyStage || 1) / (hudState?.obbyTotalStages || 25)) * 100)
  );
  const isSandboxBuild = mode === 'sandbox' && hudState?.sandbox?.buildMode !== false;

  const toastColors = {
    sky: 'border-sky-400/50 bg-slate-900/90 text-sky-100',
    emerald: 'border-emerald-400/60 bg-emerald-950/90 text-emerald-100',
    gold: 'border-yellow-400/70 bg-amber-950/90 text-yellow-100',
    coral: 'border-rose-400/60 bg-rose-950/90 text-rose-100',
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2 sm:p-3.5">
      {/* Subtle Center Aim Crosshair in Sandbox Build Mode */}
      {isSandboxBuild && (
        <div className="pointer-events-none fixed left-1/2 top-[53%] -translate-x-1/2 -translate-y-1/2">
          <div className="h-2.5 w-2.5 rounded-full border-2 border-white bg-purple-500/80 shadow" />
        </div>
      )}

      {/* TOP BAR */}
      <div className="flex items-start justify-between gap-2">
        {/* TOP-LEFT: Menu, Home & Mode Switcher */}
        <div className="pointer-events-auto flex flex-col gap-1.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onTogglePause}
              className="hud-glass btn-3d flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl text-white shadow-game-sm hover:bg-slate-800/85"
              title="Pause & Settings (Esc)"
              aria-label="Open Pause Menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            {mode !== 'hub' && (
              <button
                type="button"
                onClick={() => onSwitchMode('hub')}
                className="hud-glass btn-3d flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-xs font-bold text-sky-200 shadow-game-sm hover:bg-slate-800/85 sm:h-10 sm:px-3"
                title="Return to Spawn Hub"
              >
                <Home className="h-4 w-4 text-sky-400" />
                <span className="hidden md:inline">Hub</span>
              </button>
            )}

            {/* Desktop Inline Mode Pills */}
            <div className="hidden lg:flex items-center gap-1 hud-glass rounded-xl p-1">
              {MODES.map((m) => {
                const Icon = m.icon;
                const active = mode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onSwitchMode(m.id)}
                    className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-extrabold transition ${
                      active
                        ? 'bg-sky-500 text-slate-950 shadow-sm'
                        : 'text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    <Icon className={`h-3.5 w-3.5 ${active ? 'text-slate-950' : m.color}`} />
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Compact Mode Switcher Button for Mobile/Tablet */}
            <div className="relative lg:hidden">
              <button
                type="button"
                onClick={() => setModeMenuOpen((v) => !v)}
                className="hud-glass btn-3d flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-xs font-extrabold text-white shadow-game-sm"
              >
                <LayoutGrid className="h-4 w-4 text-sky-400" />
                <span className="capitalize">{mode}</span>
              </button>

              {modeMenuOpen && (
                <div className="hud-glass animate-pop-in absolute left-0 top-11 z-40 w-44 rounded-2xl p-1.5 shadow-2xl">
                  {MODES.map((m) => {
                    const Icon = m.icon;
                    const active = mode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setModeMenuOpen(false);
                          onSwitchMode(m.id);
                        }}
                        className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-extrabold transition ${
                          active ? 'bg-sky-500 text-slate-950' : 'text-slate-100 hover:bg-white/10'
                        }`}
                      >
                        <Icon className={`h-4 w-4 ${active ? 'text-slate-950' : m.color}`} />
                        <span>{m.label} World</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Sandbox Secondary Quick Actions Row */}
          {mode === 'sandbox' && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => onSandboxToggleBuild()}
                className={`btn-3d flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold shadow-game-sm ${
                  isSandboxBuild
                    ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                    : 'bg-purple-500 text-white hover:bg-purple-400'
                }`}
              >
                {isSandboxBuild ? (
                  <>
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span>Play Test</span>
                  </>
                ) : (
                  <>
                    <Hammer className="h-3.5 w-3.5" />
                    <span>Build Mode</span>
                  </>
                )}
              </button>

              {isSandboxBuild && (
                <>
                  <button
                    type="button"
                    onClick={onSandboxUndo}
                    className="hud-glass btn-3d flex h-8 items-center gap-1 rounded-xl px-2.5 text-xs font-bold text-white"
                    title="Undo Last Block"
                  >
                    <Undo2 className="h-3.5 w-3.5 text-sky-300" />
                    <span className="hidden sm:inline">Undo</span>
                  </button>
                  <button
                    type="button"
                    onClick={onSandboxTemplate}
                    className="hud-glass btn-3d flex h-8 items-center gap-1 rounded-xl px-2.5 text-xs font-bold text-white"
                    title="Load Starter Mini-Obby"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-yellow-300" />
                    <span className="hidden sm:inline">Starter</span>
                  </button>
                  <button
                    type="button"
                    onClick={onSandboxClear}
                    className="hud-glass btn-3d flex h-8 items-center gap-1 rounded-xl px-2.5 text-xs font-bold text-rose-300"
                    title="Clear Baseplate"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Clear</span>
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {/* TOP-CENTER: Dynamic Mode Progress & Live Telemetry Pill */}
        <div className="flex flex-col items-center gap-1.5">
          {mode === 'obby' && (
            <div className="hud-glass flex flex-col items-center rounded-2xl px-3.5 py-1.5 sm:px-5 sm:py-2 min-w-[165px] sm:min-w-[240px]">
              <div className="flex w-full items-center justify-between gap-3 text-xs sm:text-sm font-extrabold">
                <span className="flex items-center gap-1.5 text-yellow-300">
                  <Trophy className="h-4 w-4" />
                  Stage {hudState?.obbyStage || 1} / {hudState?.obbyTotalStages || 25}
                </span>
                <span className="flex items-center gap-1 font-mono text-xs text-sky-200">
                  <Timer className="h-3.5 w-3.5 text-sky-400" />
                  {formatTime(hudState?.obbyElapsed)}
                </span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-400 via-emerald-400 to-yellow-400 transition-all duration-300"
                  style={{ width: `${obbyPct}%` }}
                />
              </div>
              {hudState?.obbyStageName && (
                <p className="mt-0.5 hidden sm:block text-[11px] font-bold text-slate-300">
                  {hudState.obbyStageName}
                </p>
              )}
            </div>
          )}

          {mode === 'lava' && hudState?.lava && (
            <div className="hud-glass flex items-center gap-3 rounded-2xl px-4 py-2 text-xs sm:text-sm font-extrabold">
              <span className="flex items-center gap-1.5 text-orange-400">
                <Flame className="h-4 w-4" />
                {hudState.lava.phase === 'countdown'
                  ? `Climb! ${hudState.lava.timeLeft}s`
                  : hudState.lava.phase === 'rising'
                  ? `Survive: ${hudState.lava.timeLeft}s`
                  : `Next Round: ${hudState.lava.timeLeft}s`}
              </span>
              <span className="h-4 w-px bg-white/15" />
              <span className="text-emerald-300">Streak: {hudState.lava.winStreak}</span>
              <span className="hidden sm:inline text-slate-300">
                Bots Alive: {hudState.lava.aliveBots}
              </span>
            </div>
          )}

          {mode === 'tycoon' && hudState?.tycoon && (
            <div className="hud-glass flex items-center gap-3 rounded-2xl px-4 py-2 text-xs sm:text-sm font-extrabold">
              <span className="text-yellow-300">
                Vault: {hudState.tycoon.vaultCoins} SC
              </span>
              <span className="h-4 w-px bg-white/15" />
              <span className="text-emerald-300">
                +{hudState.tycoon.incomePerTick}/drop
              </span>
              <span className="hidden sm:inline text-sky-300">
                Base {hudState.tycoon.unlockedCount}/{hudState.tycoon.totalUpgrades}
              </span>
            </div>
          )}

          {mode === 'sandbox' && (
            <div className="hud-glass hidden sm:flex items-center gap-2.5 rounded-2xl px-4 py-1.5 text-xs font-extrabold text-purple-200">
              <Blocks className="h-4 w-4 text-purple-400" />
              <span>{isSandboxBuild ? 'Build Mode (L-Click Place • R-Click Delete)' : 'Play Test Active'}</span>
              <span className="rounded-md bg-purple-500/25 px-2 py-0.5 text-[11px] text-purple-100">
                {hudState?.sandbox?.blockCount || 0} / 450
              </span>
            </div>
          )}

          {mode === 'hub' && (
            <div className="hud-glass hidden md:flex items-center gap-2 rounded-2xl px-4 py-1.5 text-xs font-extrabold text-sky-100">
              <Compass className="h-4 w-4 text-sky-400" />
              <span>Walk into any glowing 3D Portal or choose a World above</span>
            </div>
          )}

          {/* Live Toast Notification */}
          {toast && (
            <div
              className={`animate-pop-in rounded-xl border px-3.5 py-1.5 text-center text-xs sm:text-sm font-extrabold shadow-xl ${
                toastColors[toast.tone] || toastColors.sky
              }`}
            >
              {toast.message}
            </div>
          )}
        </div>

        {/* TOP-RIGHT: StarCoins, Utility Icons & Collapsible Leaderboard */}
        <div className="flex flex-col items-end gap-1.5">
          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenShop}
              className="hud-glass btn-3d flex h-9 sm:h-10 items-center gap-1.5 rounded-xl px-2.5 sm:px-3 text-xs sm:text-sm font-extrabold text-yellow-300 shadow-game-sm hover:bg-slate-800/85"
              title="StarCoins Balance — Open Wardrobe Shop"
            >
              <Coins className="h-4 w-4 text-yellow-400" />
              <span>{starCoins}</span>
            </button>

            <button
              type="button"
              onClick={onToggleSound}
              className="hud-glass btn-3d flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl text-white shadow-game-sm"
              title={soundEnabled ? 'Mute Audio' : 'Unmute Audio'}
              aria-label="Toggle Sound"
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4 text-emerald-400" />
              ) : (
                <VolumeX className="h-4 w-4 text-rose-400" />
              )}
            </button>

            <button
              type="button"
              onClick={onToggleFullscreen}
              className="hud-glass btn-3d hidden sm:flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-game-sm"
              title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
              aria-label="Toggle Fullscreen"
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={onOpenInfo}
              className="hud-glass btn-3d flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl text-sky-300 shadow-game-sm"
              title="Game Guide, Controls & FAQ"
              aria-label="Help and Game Info"
            >
              <HelpCircle className="h-4 w-4" />
            </button>
          </div>

          <LeaderboardPanel entries={leaderboard} compactDefault={isMobileLayout} />
        </div>
      </div>

      {/* BOTTOM BAR: Sandbox Palette + Action Dock */}
      <div className="flex flex-col items-center gap-2">
        {/* Sandbox Block Palette Hotbar (Build Mode Only) */}
        {isSandboxBuild && (
          <div className="pointer-events-auto hud-glass max-w-full overflow-x-auto rounded-2xl p-1.5 shadow-xl">
            <div className="flex items-center gap-1.5">
              {SANDBOX_BLOCKS.map((blk, idx) => {
                const selected = hudState?.sandbox?.selectedBlock === blk.id;
                return (
                  <button
                    key={blk.id}
                    type="button"
                    onClick={() => onSandboxSelectBlock(blk.id)}
                    className={`flex shrink-0 flex-col items-center rounded-xl px-2 py-1 transition ${
                      selected
                        ? 'bg-white/20 ring-2 ring-sky-400'
                        : 'hover:bg-white/10'
                    }`}
                    title={`${blk.name}${idx < 9 ? ` (Key ${idx + 1})` : ''}`}
                  >
                    <span
                      className="h-6 w-6 rounded-md border border-white/40 shadow-inner"
                      style={{ backgroundColor: blk.color }}
                    />
                    <span className="mt-0.5 max-w-[54px] truncate text-[9px] font-bold text-slate-100">
                      {blk.name.split(' ')[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Bottom Floating Utility Dock (Centered on Desktop, Compact Top-Offset Friendly on Mobile) */}
        <div
          className={`pointer-events-auto flex items-center gap-1.5 sm:gap-2 ${
            isMobileLayout ? 'mb-1' : 'mb-0.5'
          }`}
        >
          <button
            type="button"
            onClick={onOpenShop}
            className="hud-glass btn-3d flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold text-pink-200 shadow-game-sm hover:bg-slate-800/85"
            title="Avatar Wardrobe & Trails"
          >
            <Shirt className="h-4 w-4 text-pink-400" />
            <span className="hidden sm:inline">Wardrobe</span>
          </button>

          {/* Emote Wheel Popup */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setEmoteMenuOpen((v) => !v)}
              className="hud-glass btn-3d flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold text-yellow-200 shadow-game-sm hover:bg-slate-800/85"
              title="Avatar Emotes"
            >
              <Smile className="h-4 w-4 text-yellow-400" />
              <span className="hidden sm:inline">Emote</span>
            </button>

            {emoteMenuOpen && (
              <div className="hud-glass animate-pop-in absolute bottom-12 left-1/2 z-40 grid w-48 -translate-x-1/2 grid-cols-2 gap-1.5 rounded-2xl p-2 shadow-2xl">
                {AVATAR_EMOTES.map((em) => {
                  const Icon = EMOTE_ICONS[em.icon] || Smile;
                  return (
                    <button
                      key={em.id}
                      type="button"
                      onClick={() => {
                        setEmoteMenuOpen(false);
                        onEmote(em.id);
                      }}
                      className="flex flex-col items-center gap-1 rounded-xl bg-white/10 px-2 py-2 text-[11px] font-extrabold text-white hover:bg-sky-500/40"
                    >
                      <Icon className="h-4 w-4 text-yellow-300" />
                      <span>{em.name.split(' ')[1] || em.name}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onClaimDaily}
            className="hud-glass btn-3d relative flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold text-emerald-200 shadow-game-sm hover:bg-slate-800/85"
            title="Claim Daily StarCoins Bonus"
          >
            <Gift className="h-4 w-4 text-emerald-400" />
            <span className="hidden sm:inline">Daily</span>
            {canClaimDaily && (
              <span className="absolute -right-1 -top-1 flex h-3 w-3">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-yellow-400 opacity-75" />
                <span className="relative inline-flex h-3 w-3 rounded-full bg-yellow-400" />
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleCamera}
            className="hud-glass btn-3d flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold text-sky-200 shadow-game-sm hover:bg-slate-800/85"
            title="Switch 3rd / 1st Person View (V)"
          >
            <Eye className="h-4 w-4 text-sky-400" />
            <span className="hidden sm:inline">
              {hudState?.firstPerson ? '1st View' : '3rd View'}
            </span>
          </button>

          <button
            type="button"
            onClick={onRespawn}
            className="hud-glass btn-3d flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold text-slate-100 shadow-game-sm hover:bg-slate-800/85"
            title="Respawn at Checkpoint (R)"
          >
            <RotateCcw className="h-4 w-4 text-rose-400" />
            <span className="hidden sm:inline">Respawn</span>
          </button>
        </div>
      </div>
    </div>
  );
}
