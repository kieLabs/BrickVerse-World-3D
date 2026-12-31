'use client';

import { useState } from 'react';
import { Check, Coins, Crown, Lock, Shirt, Sparkles, X } from 'lucide-react';
import { AVATAR_HATS, AVATAR_OUTFITS, AVATAR_TRAILS } from '@/data/shopItems';

const TABS = [
  { id: 'outfits', label: 'Outfits', icon: Shirt },
  { id: 'hats', label: 'Hats & Gear', icon: Crown },
  { id: 'trails', label: 'Glowing Trails', icon: Sparkles },
];

/**
 * Avatar Customization & Cosmetic StarCoins Shop Modal
 * 100% Virtual In-Game Rewards — Zero Real-Money Purchases
 */
export default function AvatarShopModal({
  open,
  saveData,
  onClose,
  onBuyOrEquip,
  onUpdatePlayerName,
}) {
  const [activeTab, setActiveTab] = useState('outfits');
  const [nameInput, setNameInput] = useState(saveData?.playerName || 'PlayerOne');

  if (!open) return null;

  const starCoins = saveData?.starCoins ?? 0;

  const handleNameSave = (e) => {
    e.preventDefault();
    const cleaned = nameInput.trim().slice(0, 16) || 'PlayerOne';
    setNameInput(cleaned);
    onUpdatePlayerName(cleaned);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-sm">
      <div className="hud-glass animate-pop-in flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/15 bg-slate-900/75 px-5 py-3.5">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-white">
              Avatar Wardrobe
            </h2>
            <p className="text-xs text-slate-300">
              Unlock blocky styles, 3D hats, and glowing trails with StarCoins
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1.5 rounded-xl bg-amber-500/20 border border-yellow-400/40 px-3 py-1.5 text-sm font-extrabold text-yellow-300">
              <Coins className="h-4 w-4 text-yellow-400" />
              <span>{starCoins}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-slate-200 hover:bg-white/20"
              aria-label="Close Wardrobe"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Explorer Nickname Bar */}
        <form
          onSubmit={handleNameSave}
          className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-slate-900/40 px-5 py-2.5"
        >
          <label className="text-xs font-bold text-slate-300">Explorer Name:</label>
          <div className="flex flex-1 max-w-xs items-center gap-2">
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              maxLength={16}
              className="w-full rounded-xl border border-white/15 bg-slate-950/80 px-3 py-1.5 text-xs font-bold text-white outline-none focus:border-sky-400"
              placeholder="Enter nickname"
            />
            <button
              type="submit"
              className="btn-3d rounded-xl bg-sky-500 px-3 py-1.5 text-xs font-extrabold text-slate-950 hover:bg-sky-400"
            >
              Save
            </button>
          </div>
        </form>

        {/* Tabs */}
        <div className="flex gap-2 px-5 pt-3">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs sm:text-sm font-extrabold transition ${
                  active
                    ? 'bg-sky-500 text-slate-950 shadow'
                    : 'bg-white/10 text-slate-200 hover:bg-white/15'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Items Grid */}
        <div className="modal-scroll flex-1 overflow-y-auto p-5">
          {activeTab === 'outfits' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {AVATAR_OUTFITS.map((item) => {
                const owned = saveData?.ownedOutfits?.includes(item.id);
                const equipped = saveData?.equippedOutfit === item.id;
                const canAfford = starCoins >= item.price;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onBuyOrEquip('outfit', item)}
                    className={`flex flex-col items-center rounded-2xl border p-3 text-center transition ${
                      equipped
                        ? 'border-emerald-400 bg-emerald-500/20'
                        : 'border-white/10 bg-slate-900/60 hover:border-sky-400/60'
                    }`}
                  >
                    {/* Mini Blocky Swatch Preview */}
                    <div className="mb-2 flex flex-col items-center">
                      <span
                        className="h-5 w-5 rounded-md border border-black/25"
                        style={{ backgroundColor: item.head }}
                      />
                      <div className="mt-0.5 flex items-start gap-0.5">
                        <span
                          className="h-6 w-2 rounded-sm"
                          style={{ backgroundColor: item.arms }}
                        />
                        <span
                          className="h-6 w-6 rounded-sm border border-black/20"
                          style={{ backgroundColor: item.torso }}
                        />
                        <span
                          className="h-6 w-2 rounded-sm"
                          style={{ backgroundColor: item.arms }}
                        />
                      </div>
                      <div className="mt-0.5 flex gap-0.5">
                        <span
                          className="h-5 w-2.5 rounded-sm"
                          style={{ backgroundColor: item.legs }}
                        />
                        <span
                          className="h-5 w-2.5 rounded-sm"
                          style={{ backgroundColor: item.legs }}
                        />
                      </div>
                    </div>

                    <span className="text-xs font-extrabold text-white">{item.name}</span>

                    <div className="mt-2 w-full">
                      {equipped ? (
                        <span className="flex items-center justify-center gap-1 rounded-lg bg-emerald-500 py-1 text-[11px] font-extrabold text-slate-950">
                          <Check className="h-3.5 w-3.5" /> Equipped
                        </span>
                      ) : owned ? (
                        <span className="block rounded-lg bg-sky-500/25 py-1 text-[11px] font-extrabold text-sky-200">
                          Equip
                        </span>
                      ) : (
                        <span
                          className={`flex items-center justify-center gap-1 rounded-lg py-1 text-[11px] font-extrabold ${
                            canAfford
                              ? 'bg-yellow-400 text-slate-950'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {!canAfford && <Lock className="h-3 w-3" />}
                          {item.price} SC
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {activeTab === 'hats' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {AVATAR_HATS.map((item) => {
                const owned = saveData?.ownedHats?.includes(item.id);
                const equipped = saveData?.equippedHat === item.id;
                const canAfford = starCoins >= item.price;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onBuyOrEquip('hat', item)}
                    className={`flex flex-col items-center justify-between rounded-2xl border p-3.5 text-center transition ${
                      equipped
                        ? 'border-emerald-400 bg-emerald-500/20'
                        : 'border-white/10 bg-slate-900/60 hover:border-sky-400/60'
                    }`}
                  >
                    <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-sky-300">
                      {item.badge}
                    </span>
                    <div className="my-2.5 flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-800 text-yellow-300">
                      <Crown className="h-6 w-6" />
                    </div>
                    <span className="text-xs font-extrabold text-white">{item.name}</span>

                    <div className="mt-2.5 w-full">
                      {equipped ? (
                        <span className="flex items-center justify-center gap-1 rounded-lg bg-emerald-500 py-1 text-[11px] font-extrabold text-slate-950">
                          <Check className="h-3.5 w-3.5" /> Equipped
                        </span>
                      ) : owned ? (
                        <span className="block rounded-lg bg-sky-500/25 py-1 text-[11px] font-extrabold text-sky-200">
                          Equip
                        </span>
                      ) : (
                        <span
                          className={`flex items-center justify-center gap-1 rounded-lg py-1 text-[11px] font-extrabold ${
                            canAfford
                              ? 'bg-yellow-400 text-slate-950'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {!canAfford && <Lock className="h-3 w-3" />}
                          {item.price} SC
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {activeTab === 'trails' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {AVATAR_TRAILS.map((item) => {
                const owned = saveData?.ownedTrails?.includes(item.id);
                const equipped = saveData?.equippedTrail === item.id;
                const canAfford = starCoins >= item.price;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onBuyOrEquip('trail', item)}
                    className={`flex flex-col items-center justify-between rounded-2xl border p-3.5 text-center transition ${
                      equipped
                        ? 'border-emerald-400 bg-emerald-500/20'
                        : 'border-white/10 bg-slate-900/60 hover:border-sky-400/60'
                    }`}
                  >
                    <div className="my-2 flex items-center justify-center gap-1">
                      {item.colors.length > 0 ? (
                        item.colors.slice(0, 5).map((col, idx) => (
                          <span
                            key={`${item.id}_${idx}`}
                            className="h-5 w-5 rounded-full border border-white/40 shadow"
                            style={{ backgroundColor: col }}
                          />
                        ))
                      ) : (
                        <span className="text-xs font-bold text-slate-400">Default</span>
                      )}
                    </div>
                    <span className="text-xs font-extrabold text-white">{item.name}</span>

                    <div className="mt-2.5 w-full">
                      {equipped ? (
                        <span className="flex items-center justify-center gap-1 rounded-lg bg-emerald-500 py-1 text-[11px] font-extrabold text-slate-950">
                          <Check className="h-3.5 w-3.5" /> Equipped
                        </span>
                      ) : owned ? (
                        <span className="block rounded-lg bg-sky-500/25 py-1 text-[11px] font-extrabold text-sky-200">
                          Equip
                        </span>
                      ) : (
                        <span
                          className={`flex items-center justify-center gap-1 rounded-lg py-1 text-[11px] font-extrabold ${
                            canAfford
                              ? 'bg-yellow-400 text-slate-950'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {!canAfford && <Lock className="h-3 w-3" />}
                          {item.price} SC
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
