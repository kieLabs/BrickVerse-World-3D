'use client';

import { useEffect, useRef } from 'react';
import { ThreeSceneManager } from '@/game/engine/ThreeSceneManager';

/**
 * Dedicated Client-Side 3D WebGL Viewport
 * Handles lifecycle mount/unmount, audio unlock on first pointer gesture,
 * and smooth touch-drag camera rotation on mobile screens.
 */
export default function GameCanvas({
  engineRef,
  initialSaveData,
  callbacks,
}) {
  const containerRef = useRef(null);
  const callbacksRef = useRef(callbacks);
  const touchCamRef = useRef({ id: null, x: 0, y: 0 });

  useEffect(() => {
    callbacksRef.current = callbacks;
  }, [callbacks]);

  useEffect(() => {
    if (!containerRef.current) return;

    // Proxy callbacks through ref so ThreeSceneManager stays mounted cleanly without restarts
    const proxyCallbacks = {
      onHudUpdate: (data) => callbacksRef.current?.onHudUpdate?.(data),
      onLeaderboardUpdate: (list) => callbacksRef.current?.onLeaderboardUpdate?.(list),
      onModeChange: (mode) => callbacksRef.current?.onModeChange?.(mode),
      onCoinsEarned: (amt) => callbacksRef.current?.onCoinsEarned?.(amt),
      onStageChange: (stage, reward) => callbacksRef.current?.onStageChange?.(stage, reward),
      onObbyVictory: (info) => callbacksRef.current?.onObbyVictory?.(info),
      onLavaWin: (reward) => callbacksRef.current?.onLavaWin?.(reward),
      onTycoonUnlock: (info) => callbacksRef.current?.onTycoonUnlock?.(info),
      onSandboxSave: (blocks) => callbacksRef.current?.onSandboxSave?.(blocks),
      onOpenShop: () => callbacksRef.current?.onOpenShop?.(),
      onPauseToggle: () => callbacksRef.current?.onPauseToggle?.(),
      onToast: (msg, tone) => callbacksRef.current?.onToast?.(msg, tone),
    };

    const manager = new ThreeSceneManager(containerRef.current, initialSaveData, proxyCallbacks);
    if (engineRef) {
      engineRef.current = manager;
    }

    return () => {
      if (engineRef && engineRef.current === manager) {
        engineRef.current = null;
      }
      manager.dispose();
    };
    // Mount 3D engine exactly once per page session
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Touch-drag camera orbit directly on the 3D canvas (works alongside MobileControls joystick)
  const handleTouchStart = (e) => {
    engineRef?.current?.audio?.unlock?.();
    if (touchCamRef.current.id !== null) return;
    const touch = e.changedTouches[0];
    if (!touch) return;
    touchCamRef.current = { id: touch.identifier, x: touch.clientX, y: touch.clientY };
  };

  const handleTouchMove = (e) => {
    if (touchCamRef.current.id === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === touchCamRef.current.id) {
        const dx = t.clientX - touchCamRef.current.x;
        const dy = t.clientY - touchCamRef.current.y;
        touchCamRef.current.x = t.clientX;
        touchCamRef.current.y = t.clientY;
        engineRef?.current?.rotateCameraBy(dx * 0.007, dy * 0.006);
        break;
      }
    }
  };

  const handleTouchEnd = (e) => {
    if (touchCamRef.current.id === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === touchCamRef.current.id) {
        touchCamRef.current.id = null;
        break;
      }
    }
  };

  const handlePointerDown = () => {
    engineRef?.current?.audio?.unlock?.();
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      className="game-viewport fixed inset-0 w-full h-full overflow-hidden bg-slate-950"
      aria-label="BrickVerse World 3D Viewport"
    />
  );
}
