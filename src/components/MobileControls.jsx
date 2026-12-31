'use client';

import { useRef, useState } from 'react';
import { ArrowUp, Minus, Plus, Zap } from 'lucide-react';

/**
 * Responsive Touch Virtual Joystick & Tactile Action Buttons
 * Multi-touch safe (tracks independent touch identifier for the joystick while
 * right-side screen drags orbit the 3D camera seamlessly).
 */
export default function MobileControls({
  visible,
  isSandboxBuild,
  onJoystickMove,
  onJumpChange,
  onSprintToggle,
  onSandboxPlace,
  onSandboxDelete,
}) {
  const baseRef = useRef(null);
  const touchIdRef = useRef(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [sprintOn, setSprintOn] = useState(false);

  if (!visible) return null;

  const MAX_RADIUS = 42;

  const updateStickFromPoint = (clientX, clientY) => {
    if (!baseRef.current) return;
    const rect = baseRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;

    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);

    if (dist > MAX_RADIUS) {
      dx = (dx / dist) * MAX_RADIUS;
      dy = (dy / dist) * MAX_RADIUS;
    }

    setKnob({ x: dx, y: dy });
    // Normalize: +x = right, +y = forward (upward on screen = negative dy)
    onJoystickMove(dx / MAX_RADIUS, -dy / MAX_RADIUS);
  };

  const handleStickStart = (e) => {
    e.stopPropagation();
    if (touchIdRef.current !== null) return;
    const touch = e.changedTouches[0];
    if (!touch) return;
    touchIdRef.current = touch.identifier;
    updateStickFromPoint(touch.clientX, touch.clientY);
  };

  const handleStickMove = (e) => {
    e.stopPropagation();
    if (touchIdRef.current === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === touchIdRef.current) {
        updateStickFromPoint(t.clientX, t.clientY);
        break;
      }
    }
  };

  const handleStickEnd = (e) => {
    e.stopPropagation();
    if (touchIdRef.current === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === touchIdRef.current) {
        touchIdRef.current = null;
        setKnob({ x: 0, y: 0 });
        onJoystickMove(0, 0);
        break;
      }
    }
  };

  const toggleSprint = (e) => {
    e.stopPropagation();
    const next = !sprintOn;
    setSprintOn(next);
    onSprintToggle(next);
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-14 sm:bottom-16 z-30 flex items-end justify-between px-4 sm:px-7">
      {/* LEFT: Floating Virtual Joystick */}
      <div
        ref={baseRef}
        onTouchStart={handleStickStart}
        onTouchMove={handleStickMove}
        onTouchEnd={handleStickEnd}
        onTouchCancel={handleStickEnd}
        className="pointer-events-auto relative flex h-28 w-28 items-center justify-center rounded-full border-2 border-white/25 bg-slate-900/45 backdrop-blur-sm touch-none"
        aria-label="Movement Joystick"
      >
        <div className="h-10 w-10 rounded-full border border-white/15 bg-white/5" />
        <div
          className="absolute h-12 w-12 rounded-full border-2 border-sky-200 bg-sky-400/80 shadow-lg"
          style={{
            transform: `translate(${knob.x}px, ${knob.y}px)`,
          }}
        />
      </div>

      {/* RIGHT: Tactile Action Cluster (Build/Delete + Sprint + Big Jump) */}
      <div className="pointer-events-auto flex flex-col items-end gap-2.5 touch-none">
        {isSandboxBuild && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onTouchStart={(e) => {
                e.stopPropagation();
                onSandboxDelete();
              }}
              onClick={onSandboxDelete}
              className="btn-3d flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-rose-300/60 bg-rose-600/85 text-white shadow-game-sm"
              aria-label="Delete Block"
            >
              <Minus className="h-6 w-6" />
            </button>
            <button
              type="button"
              onTouchStart={(e) => {
                e.stopPropagation();
                onSandboxPlace();
              }}
              onClick={onSandboxPlace}
              className="btn-3d flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-emerald-300/60 bg-emerald-500/90 text-slate-950 shadow-game-sm"
              aria-label="Place Block"
            >
              <Plus className="h-6 w-6 stroke-[3]" />
            </button>
          </div>
        )}

        <div className="flex items-end gap-2.5">
          <button
            type="button"
            onTouchStart={toggleSprint}
            onClick={toggleSprint}
            className={`btn-3d flex h-12 w-12 items-center justify-center rounded-2xl border-2 shadow-game-sm ${
              sprintOn
                ? 'border-yellow-200 bg-yellow-400 text-slate-950'
                : 'border-white/25 bg-slate-900/65 text-yellow-300'
            }`}
            aria-label="Toggle Sprint"
          >
            <Zap className="h-5 w-5 fill-current" />
          </button>

          <button
            type="button"
            onTouchStart={(e) => {
              e.stopPropagation();
              onJumpChange(true);
            }}
            onTouchEnd={(e) => {
              e.stopPropagation();
              onJumpChange(false);
            }}
            onTouchCancel={(e) => {
              e.stopPropagation();
              onJumpChange(false);
            }}
            onMouseDown={() => onJumpChange(true)}
            onMouseUp={() => onJumpChange(false)}
            className="btn-3d flex h-16 w-16 items-center justify-center rounded-full border-2 border-sky-200 bg-sky-500/90 text-white shadow-game"
            aria-label="Jump"
          >
            <ArrowUp className="h-8 w-8 stroke-[3]" />
          </button>
        </div>
      </div>
    </div>
  );
}
