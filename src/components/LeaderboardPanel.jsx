'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp, Crown, Users } from 'lucide-react';

/**
 * Collapsible Roblox-style Live Player & AI Bot Leaderboard
 */
export default function LeaderboardPanel({ entries = [], compactDefault = false }) {
  const [open, setOpen] = useState(!compactDefault);

  return (
    <div className="pointer-events-auto flex flex-col items-end">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="hud-glass btn-3d flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-bold text-white shadow-game-sm hover:bg-slate-800/80"
        aria-expanded={open}
        aria-label="Toggle Leaderboard"
      >
        <Users className="h-3.5 w-3.5 text-sky-400" />
        <span className="hidden sm:inline">Players</span>
        <span className="rounded-md bg-sky-500/20 px-1.5 py-0.5 text-[10px] text-sky-300">
          {entries.length || 1}
        </span>
        {open ? (
          <ChevronUp className="h-3.5 w-3.5 text-slate-300" />
        ) : (
          <ChevronDown className="h-3.5 w-3.5 text-slate-300" />
        )}
      </button>

      {open && (
        <div className="hud-glass animate-pop-in mt-1.5 w-52 sm:w-56 overflow-hidden rounded-2xl shadow-xl">
          <div className="flex items-center justify-between border-b border-white/10 bg-slate-900/60 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-300">
            <span>Explorer</span>
            <span>Stage</span>
          </div>
          <div className="max-h-44 sm:max-h-56 overflow-y-auto modal-scroll divide-y divide-white/5">
            {entries.map((entry, idx) => (
              <div
                key={`${entry.name}_${idx}`}
                className={`flex items-center justify-between px-3 py-1.5 text-xs ${
                  entry.isPlayer
                    ? 'bg-sky-500/25 font-extrabold text-yellow-200'
                    : 'text-slate-100'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  {idx === 0 ? (
                    <Crown className="h-3.5 w-3.5 shrink-0 text-yellow-400" />
                  ) : (
                    <span className="w-3.5 shrink-0 text-center text-[10px] font-bold text-slate-400">
                      {idx + 1}
                    </span>
                  )}
                  <span className="truncate">{entry.name}</span>
                </div>
                <span className="ml-2 shrink-0 rounded-md bg-slate-950/60 px-1.5 py-0.5 text-[11px] font-bold text-emerald-300">
                  S{entry.stage}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
