'use client';

import {
  ArrowDown,
  Blocks,
  Coins,
  Compass,
  Flag,
  Flame,
  Gamepad2,
  Layers,
  Palette,
  Play,
  Snowflake,
  Sparkles,
  Target,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import { ALL_GAME_MODES } from '@/data/extraGamesConfig';

const MODE_ICONS = {
  hub: Compass,
  obby: Trophy,
  sandbox: Blocks,
  lava: Flame,
  tycoon: Coins,
  colorblock: Palette,
  glassbridge: Layers,
  towerclimb: Zap,
  coinrush: Coins,
  laserarena: Target,
  meteordodge: Flame,
  iceslalom: Snowflake,
  mazeescape: Compass,
  skydropper: ArrowDown,
  botrace: Flag,
};

/**
 * Big-Button 3D Worlds & Arcade Games Browser Modal (All 14 Games + Hub)
 */
export default function GamesModal({ open, currentMode, onSelectMode, onClose }) {
  if (!open) return null;

  const coreModes = ALL_GAME_MODES.filter((m) => m.category === 'hub' || m.category === 'core');
  const newGames = ALL_GAME_MODES.filter((m) => m.category === 'new');

  const handlePick = (modeId) => {
    onSelectMode(modeId);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm">
      <div className="hud-glass animate-pop-in flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/15 bg-slate-900/80 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sky-500/20 text-sky-400">
              <Gamepad2 className="h-6 w-6" />
            </div>
            <div>
              <h2 className="font-display text-lg sm:text-2xl font-bold text-white">
                BrickVerse Worlds & Arcade (14 Games)
              </h2>
              <p className="text-xs font-semibold text-slate-300">
                Tap any 3D world to jump in instantly — zero loading screens
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 text-slate-200 hover:bg-white/20"
            aria-label="Close Games Browser"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Scrollable Big-Card Grid */}
        <div className="modal-scroll flex-1 space-y-6 overflow-y-auto p-4 sm:p-5">
          {/* 10 New Arcade Games Section */}
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-yellow-400" />
              <h3 className="font-display text-base sm:text-lg font-bold text-yellow-300">
                10 New 3D Arcade Games
              </h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {newGames.map((game) => {
                const Icon = MODE_ICONS[game.id] || Gamepad2;
                const active = currentMode === game.id;
                return (
                  <button
                    key={game.id}
                    type="button"
                    onClick={() => handlePick(game.id)}
                    className={`btn-3d flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
                      active
                        ? 'border-emerald-400 bg-emerald-500/20 shadow-lg'
                        : 'border-white/15 bg-slate-900/75 hover:border-sky-400/70 hover:bg-slate-800/85'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div
                          className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/20 shadow"
                          style={{ backgroundColor: `${game.color}28`, color: game.color }}
                        >
                          <Icon className="h-6 w-6" />
                        </div>
                        <span
                          className="rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide"
                          style={{ backgroundColor: `${game.color}26`, color: game.color }}
                        >
                          {game.tag}
                        </span>
                      </div>
                      <h4 className="mt-3 font-display text-base font-bold text-white">
                        {game.label}
                      </h4>
                      <p className="mt-1 text-xs leading-relaxed text-slate-300">
                        {game.description}
                      </p>
                    </div>

                    <div className="mt-3.5 flex items-center justify-between">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold ${
                          active
                            ? 'bg-emerald-500 text-slate-950'
                            : 'bg-sky-500 text-slate-950'
                        }`}
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                        <span>{active ? 'Playing Now' : 'Play Game'}</span>
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Core Worlds Section */}
          <section className="space-y-3">
            <h3 className="font-display text-base sm:text-lg font-bold text-sky-300">
              Main 3D Worlds & Hub
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {coreModes.map((game) => {
                const Icon = MODE_ICONS[game.id] || Compass;
                const active = currentMode === game.id;
                return (
                  <button
                    key={game.id}
                    type="button"
                    onClick={() => handlePick(game.id)}
                    className={`btn-3d flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
                      active
                        ? 'border-emerald-400 bg-emerald-500/20 shadow-lg'
                        : 'border-white/15 bg-slate-900/75 hover:border-sky-400/70 hover:bg-slate-800/85'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div
                          className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/20"
                          style={{ backgroundColor: `${game.color}28`, color: game.color }}
                        >
                          <Icon className="h-6 w-6" />
                        </div>
                        <span className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-slate-200">
                          {game.tag}
                        </span>
                      </div>
                      <h4 className="mt-3 font-display text-base font-bold text-white">
                        {game.label}
                      </h4>
                      <p className="mt-1 text-xs leading-relaxed text-slate-300">
                        {game.description}
                      </p>
                    </div>

                    <div className="mt-3.5">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold ${
                          active
                            ? 'bg-emerald-500 text-slate-950'
                            : 'bg-white/15 text-white'
                        }`}
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                        <span>{active ? 'Current World' : 'Enter World'}</span>
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
