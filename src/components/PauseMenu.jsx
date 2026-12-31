'use client';

import {
  HelpCircle,
  Home,
  Moon,
  Music,
  Play,
  RotateCcw,
  Settings,
  Sun,
  Sunset,
  Volume2,
  X,
} from 'lucide-react';
import { SKY_THEMES } from '@/data/shopItems';

const SKY_ICONS = {
  day: Sun,
  sunset: Sunset,
  night: Moon,
};

/**
 * Pause, Graphics Quality, Sky Theme, Audio & Touch Control Settings Modal
 */
export default function PauseMenu({
  open,
  mode,
  settings,
  onResume,
  onReturnHub,
  onResetObby,
  onOpenInfo,
  onUpdateSetting,
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-sm">
      <div className="hud-glass animate-pop-in flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-3xl shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/15 bg-slate-900/75 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Settings className="h-5 w-5 text-sky-400" />
            <h2 className="font-display text-lg font-bold text-white">Game Menu & Settings</h2>
          </div>
          <button
            type="button"
            onClick={onResume}
            className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/10 text-slate-200 hover:bg-white/20"
            aria-label="Resume Game"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="modal-scroll space-y-4 overflow-y-auto p-5">
          {/* Primary Resume & Quick Nav Buttons */}
          <div className="grid grid-cols-1 gap-2">
            <button
              type="button"
              onClick={onResume}
              className="btn-3d flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 py-3 text-sm font-extrabold text-slate-950 shadow-game-sm hover:bg-emerald-400"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Resume Playing</span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  onReturnHub();
                  onResume();
                }}
                className="btn-3d flex items-center justify-center gap-1.5 rounded-xl bg-white/10 py-2.5 text-xs font-extrabold text-white hover:bg-white/15"
              >
                <Home className="h-4 w-4 text-sky-400" />
                <span>Spawn Hub</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onOpenInfo();
                }}
                className="btn-3d flex items-center justify-center gap-1.5 rounded-xl bg-white/10 py-2.5 text-xs font-extrabold text-white hover:bg-white/15"
              >
                <HelpCircle className="h-4 w-4 text-yellow-300" />
                <span>Controls & Guide</span>
              </button>
            </div>

            {mode === 'obby' && (
              <button
                type="button"
                onClick={() => {
                  onResetObby();
                  onResume();
                }}
                className="btn-3d flex items-center justify-center gap-1.5 rounded-xl border border-rose-400/35 bg-rose-500/15 py-2 text-xs font-extrabold text-rose-200 hover:bg-rose-500/25"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Restart Obby from Stage 1 (Speedrun)</span>
              </button>
            )}
          </div>

          {/* Audio Controls */}
          <div className="rounded-2xl border border-white/10 bg-slate-900/55 p-3.5 space-y-2.5">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
              Audio
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onUpdateSetting('soundEnabled', !settings.soundEnabled)}
                className={`flex items-center justify-center gap-2 rounded-xl py-2 text-xs font-extrabold transition ${
                  settings.soundEnabled
                    ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40'
                    : 'bg-slate-800 text-slate-400 border border-white/5'
                }`}
              >
                <Volume2 className="h-4 w-4" />
                <span>SFX: {settings.soundEnabled ? 'ON' : 'OFF'}</span>
              </button>

              <button
                type="button"
                onClick={() => onUpdateSetting('musicEnabled', !settings.musicEnabled)}
                className={`flex items-center justify-center gap-2 rounded-xl py-2 text-xs font-extrabold transition ${
                  settings.musicEnabled
                    ? 'bg-sky-500/25 text-sky-200 border border-sky-400/40'
                    : 'bg-slate-800 text-slate-400 border border-white/5'
                }`}
              >
                <Music className="h-4 w-4" />
                <span>Music: {settings.musicEnabled ? 'ON' : 'OFF'}</span>
              </button>
            </div>
          </div>

          {/* Graphics Quality */}
          <div className="rounded-2xl border border-white/10 bg-slate-900/55 p-3.5 space-y-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
              Graphics Quality
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {['low', 'medium', 'high'].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => onUpdateSetting('graphics', q)}
                  className={`rounded-xl py-2 text-xs font-extrabold capitalize transition ${
                    settings.graphics === q
                      ? 'bg-sky-500 text-slate-950 shadow'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* Sky Theme Switcher */}
          <div className="rounded-2xl border border-white/10 bg-slate-900/55 p-3.5 space-y-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
              Sky Theme
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {Object.values(SKY_THEMES).map((theme) => {
                const Icon = SKY_ICONS[theme.id] || Sun;
                const active = settings.skyTheme === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => onUpdateSetting('skyTheme', theme.id)}
                    className={`flex flex-col items-center gap-1 rounded-xl py-2 text-[11px] font-extrabold transition ${
                      active
                        ? 'bg-yellow-400 text-slate-950 shadow'
                        : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{theme.name.split(' ')[0]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Touch Controls Visibility Override */}
          <div className="rounded-2xl border border-white/10 bg-slate-900/55 p-3.5 space-y-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
              On-Screen Touch Controls
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'auto', label: 'Auto' },
                { id: 'on', label: 'Always On' },
                { id: 'off', label: 'Off' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdateSetting('showMobileControls', opt.id)}
                  className={`rounded-xl py-1.5 text-xs font-extrabold transition ${
                    (settings.showMobileControls || 'auto') === opt.id
                      ? 'bg-purple-500 text-white shadow'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Brand Footer */}
        <div className="border-t border-white/10 bg-slate-950/60 px-5 py-2.5 text-center text-[11px] font-semibold text-slate-400">
          BrickVerse World 3D • Gamerkie Present • support@gamerkie.com
        </div>
      </div>
    </div>
  );
}
