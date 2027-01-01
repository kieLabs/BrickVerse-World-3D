'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Blocks,
  BookOpen,
  Coins,
  Compass,
  Flag,
  Flame,
  Gamepad2,
  Palette,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { DEFAULT_SAVE_DATA } from '@/data/shopItems';
import { OBBY_TOTAL_STAGES } from '@/data/levelsConfig';
import { SITE_BRAND } from '@/data/seoContent';
import GameCanvas from '@/components/GameCanvas';
import HUD from '@/components/HUD';
import MobileControls from '@/components/MobileControls';
import AvatarShopModal from '@/components/AvatarShopModal';
import PauseMenu from '@/components/PauseMenu';
import InfoPagesModal from '@/components/InfoPagesModal';
import GamesModal from '@/components/GamesModal';

const STORAGE_KEY = 'brickverse_world_3d_save_v1';

function getTodayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function loadSavedData() {
  if (typeof window === 'undefined') return DEFAULT_SAVE_DATA;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SAVE_DATA;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_SAVE_DATA,
      ...parsed,
      settings: {
        ...DEFAULT_SAVE_DATA.settings,
        ...(parsed.settings || {}),
      },
      ownedOutfits: Array.isArray(parsed.ownedOutfits)
        ? parsed.ownedOutfits
        : DEFAULT_SAVE_DATA.ownedOutfits,
      ownedHats: Array.isArray(parsed.ownedHats)
        ? parsed.ownedHats
        : DEFAULT_SAVE_DATA.ownedHats,
      ownedTrails: Array.isArray(parsed.ownedTrails)
        ? parsed.ownedTrails
        : DEFAULT_SAVE_DATA.ownedTrails,
      tycoonUnlocked: Array.isArray(parsed.tycoonUnlocked)
        ? parsed.tycoonUnlocked
        : DEFAULT_SAVE_DATA.tycoonUnlocked,
      sandboxBlocks: Array.isArray(parsed.sandboxBlocks) ? parsed.sandboxBlocks : [],
    };
  } catch {
    return DEFAULT_SAVE_DATA;
  }
}

export default function BrickVersePage() {
  const engineRef = useRef(null);
  const toastTimerRef = useRef(null);

  const [hydrated, setHydrated] = useState(false);
  const [saveData, setSaveData] = useState(DEFAULT_SAVE_DATA);

  const [started, setStarted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [gamesOpen, setGamesOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [infoInitialTab, setInfoInitialTab] = useState('guide');
  const [victoryInfo, setVictoryInfo] = useState(null);

  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [toast, setToast] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);

  const [hudState, setHudState] = useState({
    mode: 'hub',
    modeLabel: 'Spawn Hub',
    firstPerson: false,
    obbyStage: 1,
    obbyTotalStages: OBBY_TOTAL_STAGES,
    obbyStageName: '',
    obbyElapsed: 0,
    sandbox: { buildMode: true, selectedBlock: 'grass', blockCount: 0 },
    lava: null,
    tycoon: null,
    miniGame: null,
  });

  useEffect(() => {
    const loaded = loadSavedData();
    setSaveData(loaded);
    setHydrated(true);

    const detectTouch = () => {
      const hasTouch =
        'ontouchstart' in window ||
        (navigator.maxTouchPoints && navigator.maxTouchPoints > 0) ||
        window.innerWidth <= 860;
      setIsTouchDevice(Boolean(hasTouch));
    };

    detectTouch();
    window.addEventListener('resize', detectTouch);

    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);

    return () => {
      window.removeEventListener('resize', detectTouch);
      document.removeEventListener('fullscreenchange', onFsChange);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const updateSaveData = useCallback((updater) => {
    setSaveData((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : { ...prev, ...updater };
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors in restricted iframe/private modes
      }
      engineRef.current?.syncSaveSnapshot?.(next);
      return next;
    });
  }, []);

  const showToast = useCallback((message, tone = 'sky') => {
    setToast({ message, tone, id: Date.now() });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2800);
  }, []);

  useEffect(() => {
    const shouldPause = paused || shopOpen || gamesOpen || infoOpen || Boolean(victoryInfo);
    engineRef.current?.setPaused?.(shouldPause);
  }, [paused, shopOpen, gamesOpen, infoOpen, victoryInfo]);

  const canClaimDaily = useMemo(() => {
    if (!hydrated) return false;
    return saveData.lastDailyClaim !== getTodayKey();
  }, [hydrated, saveData.lastDailyClaim]);

  const showMobileControls = useMemo(() => {
    const pref = saveData.settings?.showMobileControls || 'auto';
    if (pref === 'on') return true;
    if (pref === 'off') return false;
    return isTouchDevice;
  }, [saveData.settings?.showMobileControls, isTouchDevice]);

  const engineCallbacks = useMemo(
    () => ({
      onHudUpdate: (data) => setHudState(data),
      onLeaderboardUpdate: (list) => setLeaderboard(list),
      onModeChange: () => {
        setVictoryInfo(null);
      },
      onCoinsEarned: (amount) => {
        updateSaveData((prev) => ({
          ...prev,
          starCoins: (prev.starCoins || 0) + amount,
        }));
      },
      onStageChange: (stage) => {
        updateSaveData((prev) => ({
          ...prev,
          obbyStage: stage,
        }));
      },
      onObbyVictory: ({ timeSeconds, reward }) => {
        updateSaveData((prev) => ({
          ...prev,
          obbyStage: OBBY_TOTAL_STAGES,
          bestObbyTime:
            prev.bestObbyTime === null || timeSeconds < prev.bestObbyTime
              ? timeSeconds
              : prev.bestObbyTime,
        }));
        setVictoryInfo({ timeSeconds, reward });
      },
      onLavaWin: () => {
        updateSaveData((prev) => ({
          ...prev,
          lavaWins: (prev.lavaWins || 0) + 1,
        }));
      },
      onTycoonUnlock: ({ cost, unlockedList }) => {
        updateSaveData((prev) => ({
          ...prev,
          starCoins: Math.max(0, (prev.starCoins || 0) - cost),
          tycoonUnlocked: unlockedList,
        }));
      },
      onSandboxSave: (blocks) => {
        updateSaveData((prev) => ({
          ...prev,
          sandboxBlocks: blocks,
        }));
      },
      onOpenShop: () => {
        setShopOpen(true);
      },
      onPauseToggle: () => {
        setShopOpen(false);
        setGamesOpen(false);
        setInfoOpen(false);
        setPaused((prev) => !prev);
      },
      onToast: (msg, tone) => showToast(msg, tone),
    }),
    [updateSaveData, showToast]
  );

  const handleLaunchGame = (initialMode = 'hub') => {
    setStarted(true);
    setPaused(false);
    setGamesOpen(false);
    engineRef.current?.startGame?.();
    if (initialMode !== 'hub') {
      engineRef.current?.switchMode?.(initialMode);
    }
  };

  const handleClaimDaily = () => {
    const today = getTodayKey();
    if (saveData.lastDailyClaim === today) {
      showToast('Daily bonus already claimed! Come back tomorrow.', 'sky');
      return;
    }
    engineRef.current?.audio?.playCheckpoint?.();
    updateSaveData((prev) => ({
      ...prev,
      starCoins: (prev.starCoins || 0) + 75,
      lastDailyClaim: today,
    }));
    showToast('Daily Reward Claimed: +75 StarCoins!', 'gold');
  };

  const handleBuyOrEquip = (category, item) => {
    const ownedKey =
      category === 'outfit' ? 'ownedOutfits' : category === 'hat' ? 'ownedHats' : 'ownedTrails';
    const equippedKey =
      category === 'outfit'
        ? 'equippedOutfit'
        : category === 'hat'
        ? 'equippedHat'
        : 'equippedTrail';

    const ownedList = saveData[ownedKey] || [];
    const alreadyOwned = ownedList.includes(item.id);

    if (alreadyOwned) {
      engineRef.current?.audio?.playClick?.();
      updateSaveData((prev) => ({
        ...prev,
        [equippedKey]: item.id,
      }));
      showToast(`Equipped ${item.name}!`, 'emerald');
      return;
    }

    if ((saveData.starCoins || 0) < item.price) {
      engineRef.current?.audio?.playFail?.();
      showToast(`Need ${item.price - (saveData.starCoins || 0)} more StarCoins!`, 'coral');
      return;
    }

    engineRef.current?.audio?.playCoin?.();
    updateSaveData((prev) => ({
      ...prev,
      starCoins: Math.max(0, (prev.starCoins || 0) - item.price),
      [ownedKey]: [...(prev[ownedKey] || []), item.id],
      [equippedKey]: item.id,
    }));
    showToast(`Unlocked & Equipped ${item.name}!`, 'gold');
  };

  const handleUpdateSetting = (key, value) => {
    updateSaveData((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        [key]: value,
      },
    }));

    if (key === 'soundEnabled') engineRef.current?.setSoundEnabled?.(value);
    if (key === 'musicEnabled') engineRef.current?.setMusicEnabled?.(value);
    if (key === 'graphics') engineRef.current?.setGraphicsQuality?.(value);
    if (key === 'skyTheme') engineRef.current?.setSkyTheme?.(value);
  };

  const handleToggleFullscreen = () => {
    if (typeof document === 'undefined') return;
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const openInfoTab = (tabName) => {
    setInfoInitialTab(tabName);
    setInfoOpen(true);
  };

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-slate-950">
      {hydrated ? (
        <GameCanvas
          engineRef={engineRef}
          initialSaveData={saveData}
          callbacks={engineCallbacks}
        />
      ) : (
        <div className="fixed inset-0 flex flex-col items-center justify-center bg-gradient-to-b from-slate-900 to-slate-950 text-center">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-sky-400 border-t-transparent" />
          <p className="mt-4 font-display text-lg font-bold text-white">
            Loading {SITE_BRAND.gameTitle}...
          </p>
          <p className="mt-1 text-xs font-semibold text-sky-300">{SITE_BRAND.publisher}</p>
        </div>
      )}

      {/* TITLE SPLASH OVERLAY */}
      {hydrated && !started && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-[3px]">
          <div className="hud-glass animate-pop-in flex max-h-[94vh] w-full max-w-2xl flex-col items-center overflow-y-auto modal-scroll rounded-3xl p-5 sm:p-7 text-center shadow-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-yellow-400/40 bg-yellow-400/15 px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-yellow-300">
              <Sparkles className="h-3.5 w-3.5" />
              {SITE_BRAND.publisher} • 14 Playable 3D Games
            </span>

            <h1 className="mt-3 font-display text-3xl sm:text-5xl font-bold tracking-tight text-white drop-shadow">
              BrickVerse <span className="text-sky-400">World 3D</span>
            </h1>

            <p className="mt-2 max-w-lg text-xs sm:text-sm font-semibold text-slate-200">
              Explore the 3D Hub, conquer 25 Obby Stages, build in Sandbox Studio, or jump into
              10 brand-new 3D Arcade Worlds including Color Drop, Glass Bridge, Sky Dropper &amp; Bot Race!
            </p>

            {/* Primary Big Buttons */}
            <div className="mt-5 flex w-full max-w-md flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={() => handleLaunchGame('hub')}
                className="btn-3d flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-400 via-sky-400 to-blue-500 py-4 text-base font-extrabold text-slate-950 shadow-game hover:brightness-110"
              >
                <Play className="h-5 w-5 fill-current" />
                <span>ENTER HUB</span>
              </button>

              <button
                type="button"
                onClick={() => setGamesOpen(true)}
                className="btn-3d flex flex-1 items-center justify-center gap-2 rounded-2xl border border-purple-300/50 bg-gradient-to-r from-purple-500 to-pink-500 py-4 text-base font-extrabold text-white shadow-game hover:brightness-110"
              >
                <Gamepad2 className="h-5 w-5" />
                <span>ALL 14 GAMES</span>
              </button>
            </div>

            {/* Featured Quick-Launch Cards */}
            <div className="mt-4 grid w-full grid-cols-2 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => handleLaunchGame('obby')}
                className="btn-3d flex items-center gap-2.5 rounded-2xl border border-sky-400/30 bg-slate-900/75 p-3 text-left hover:bg-slate-800/90"
              >
                <Trophy className="h-6 w-6 shrink-0 text-yellow-400" />
                <div>
                  <div className="text-xs font-extrabold text-white">Mega Obby</div>
                  <div className="text-[10px] font-bold text-sky-300">25 Stages</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleLaunchGame('colorblock')}
                className="btn-3d flex items-center gap-2.5 rounded-2xl border border-pink-400/35 bg-slate-900/75 p-3 text-left hover:bg-slate-800/90"
              >
                <Palette className="h-6 w-6 shrink-0 text-pink-400" />
                <div>
                  <div className="text-xs font-extrabold text-white">Color Drop</div>
                  <div className="text-[10px] font-bold text-pink-300">New • Reflex</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleLaunchGame('botrace')}
                className="btn-3d flex items-center gap-2.5 rounded-2xl border border-rose-400/35 bg-slate-900/75 p-3 text-left hover:bg-slate-800/90"
              >
                <Flag className="h-6 w-6 shrink-0 text-rose-400" />
                <div>
                  <div className="text-xs font-extrabold text-white">Bot Race</div>
                  <div className="text-[10px] font-bold text-rose-300">New • VS 6 AI</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleLaunchGame('sandbox')}
                className="btn-3d flex items-center gap-2.5 rounded-2xl border border-purple-400/30 bg-slate-900/75 p-3 text-left hover:bg-slate-800/90"
              >
                <Blocks className="h-6 w-6 shrink-0 text-purple-400" />
                <div>
                  <div className="text-xs font-extrabold text-white">Sandbox</div>
                  <div className="text-[10px] font-bold text-purple-300">3D Builder</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleLaunchGame('lava')}
                className="btn-3d flex items-center gap-2.5 rounded-2xl border border-orange-400/30 bg-slate-900/75 p-3 text-left hover:bg-slate-800/90"
              >
                <Flame className="h-6 w-6 shrink-0 text-orange-400" />
                <div>
                  <div className="text-xs font-extrabold text-white">Lava Arena</div>
                  <div className="text-[10px] font-bold text-orange-300">Survival</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleLaunchGame('tycoon')}
                className="btn-3d flex items-center gap-2.5 rounded-2xl border border-emerald-400/30 bg-slate-900/75 p-3 text-left hover:bg-slate-800/90"
              >
                <Coins className="h-6 w-6 shrink-0 text-emerald-400" />
                <div>
                  <div className="text-xs font-extrabold text-white">Coin Tycoon</div>
                  <div className="text-[10px] font-bold text-emerald-300">Upgrade Base</div>
                </div>
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-xs font-bold text-slate-300">
              <button
                type="button"
                onClick={() => openInfoTab('guide')}
                className="flex items-center gap-1 hover:text-sky-300"
              >
                <BookOpen className="h-4 w-4" />
                <span>How to Play</span>
              </button>
              <button
                type="button"
                onClick={() => openInfoTab('faq')}
                className="hover:text-sky-300"
              >
                FAQ
              </button>
              <button
                type="button"
                onClick={() => openInfoTab('legal')}
                className="flex items-center gap-1 hover:text-sky-300"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>Privacy &amp; Contact</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ACTIVE GAME HUD */}
      {hydrated && started && (
        <HUD
          hudState={hudState}
          starCoins={saveData.starCoins || 0}
          leaderboard={leaderboard}
          soundEnabled={saveData.settings?.soundEnabled !== false}
          isFullscreen={isFullscreen}
          canClaimDaily={canClaimDaily}
          toast={toast}
          isMobileLayout={showMobileControls}
          onSwitchMode={(m) => engineRef.current?.switchMode?.(m)}
          onOpenGames={() => setGamesOpen(true)}
          onTogglePause={() => setPaused((p) => !p)}
          onOpenShop={() => setShopOpen(true)}
          onOpenInfo={() => openInfoTab('guide')}
          onClaimDaily={handleClaimDaily}
          onToggleSound={() =>
            handleUpdateSetting('soundEnabled', !(saveData.settings?.soundEnabled !== false))
          }
          onToggleFullscreen={handleToggleFullscreen}
          onToggleCamera={() => engineRef.current?.toggleCameraView?.()}
          onRespawn={() => engineRef.current?.respawnPlayer?.()}
          onEmote={(id) => engineRef.current?.triggerEmote?.(id)}
          onSandboxSelectBlock={(id) => engineRef.current?.selectSandboxBlock?.(id)}
          onSandboxToggleBuild={() => engineRef.current?.toggleSandboxBuildMode?.()}
          onSandboxUndo={() => engineRef.current?.sandboxUndo?.()}
          onSandboxClear={() => engineRef.current?.sandboxClear?.()}
          onSandboxTemplate={() => engineRef.current?.sandboxLoadTemplate?.()}
        />
      )}

      {/* BIG MOBILE VIRTUAL JOYSTICK & ACTION BUTTONS */}
      {hydrated && started && !paused && !shopOpen && !gamesOpen && !infoOpen && !victoryInfo && (
        <MobileControls
          visible={showMobileControls}
          isSandboxBuild={hudState.mode === 'sandbox' && hudState.sandbox?.buildMode !== false}
          onJoystickMove={(x, y) => engineRef.current?.setMobileJoystick?.(x, y)}
          onJumpChange={(held) => engineRef.current?.setMobileJumpHeld?.(held)}
          onSprintToggle={(active) => engineRef.current?.setMobileSprint?.(active)}
          onSandboxPlace={() => engineRef.current?.performSandboxAction?.('place')}
          onSandboxDelete={() => engineRef.current?.performSandboxAction?.('delete')}
        />
      )}

      {/* STAGE 25 GRAND VICTORY CELEBRATION MODAL */}
      {victoryInfo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
          <div className="hud-glass animate-pop-in flex w-full max-w-md flex-col items-center rounded-3xl p-6 text-center shadow-2xl">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-yellow-400/20 border border-yellow-400/50 text-yellow-300">
              <Trophy className="h-9 w-9" />
            </div>
            <h2 className="mt-3 font-display text-2xl sm:text-3xl font-bold text-yellow-300">
              MEGA OBBY CONQUERED!
            </h2>
            <p className="mt-1.5 text-xs sm:text-sm font-semibold text-slate-200">
              You conquered all {OBBY_TOTAL_STAGES} sky stages and claimed the Grand Victory Crown!
            </p>

            <div className="mt-4 grid w-full grid-cols-2 gap-2.5">
              <div className="rounded-2xl bg-slate-900/70 p-3">
                <p className="text-[11px] font-bold uppercase text-slate-400">Clear Time</p>
                <p className="mt-0.5 text-lg font-extrabold text-sky-300">
                  {Math.floor(victoryInfo.timeSeconds / 60)}m {victoryInfo.timeSeconds % 60}s
                </p>
              </div>
              <div className="rounded-2xl bg-slate-900/70 p-3">
                <p className="text-[11px] font-bold uppercase text-slate-400">Crown Bonus</p>
                <p className="mt-0.5 text-lg font-extrabold text-yellow-300">
                  +{victoryInfo.reward} SC
                </p>
              </div>
            </div>

            <div className="mt-5 flex w-full flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  setVictoryInfo(null);
                  engineRef.current?.resetObbyRun?.();
                }}
                className="btn-3d flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 py-3.5 text-sm font-extrabold text-slate-950 shadow-game-sm hover:bg-emerald-400"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Play Again — Beat Your Time</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setVictoryInfo(null);
                    engineRef.current?.switchMode?.('hub');
                  }}
                  className="btn-3d flex items-center justify-center gap-1.5 rounded-xl bg-white/10 py-3 text-xs font-extrabold text-white hover:bg-white/20"
                >
                  <Compass className="h-4 w-4 text-sky-400" />
                  <span>Return to Hub</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setVictoryInfo(null);
                    setGamesOpen(true);
                  }}
                  className="btn-3d flex items-center justify-center gap-1.5 rounded-xl bg-sky-500/25 py-3 text-xs font-extrabold text-sky-200 hover:bg-sky-500/40"
                >
                  <Gamepad2 className="h-4 w-4" />
                  <span>All 14 Games</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ALL MODALS */}
      <GamesModal
        open={gamesOpen}
        currentMode={hudState.mode}
        onSelectMode={(m) => handleLaunchGame(m)}
        onClose={() => setGamesOpen(false)}
      />

      <AvatarShopModal
        open={shopOpen}
        saveData={saveData}
        onClose={() => setShopOpen(false)}
        onBuyOrEquip={handleBuyOrEquip}
        onUpdatePlayerName={(name) => {
          updateSaveData((prev) => ({ ...prev, playerName: name }));
          showToast(`Explorer name saved: ${name}`, 'sky');
        }}
      />

      <PauseMenu
        open={paused}
        mode={hudState.mode}
        settings={saveData.settings || DEFAULT_SAVE_DATA.settings}
        onResume={() => setPaused(false)}
        onReturnHub={() => engineRef.current?.switchMode?.('hub')}
        onResetObby={() => engineRef.current?.resetObbyRun?.()}
        onOpenInfo={() => {
          setPaused(false);
          openInfoTab('guide');
        }}
        onUpdateSetting={handleUpdateSetting}
      />

      <InfoPagesModal
        open={infoOpen}
        initialTab={infoInitialTab}
        onClose={() => setInfoOpen(false)}
      />
    </main>
  );
}
