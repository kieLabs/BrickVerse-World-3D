'use client';

import { useRef, useState } from 'react';
import { ArrowUp, Minus, Plus, Zap } from 'lucide-react';

/**
 * Large, Easy-to-Tap Responsive Touch Virtual Joystick & Action Buttons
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

  const MAX_RADIUS = 52;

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
    <div className="pointer-events-none fixed inset-x-0 bottom-20 sm:bottom-24 z-30 flex items-end justify-between px-4 sm:px-8">
      {/* LEFT: Large Smooth Virtual Joystick */}
      <div
        ref={baseRef}
        onTouchStart={handleStickStart}
        onTouchMove={handleStickMove}
        onTouchEnd={handleStickEnd}
        onTouchCancel={handleStickEnd}
        className="pointer-events-auto relative flex h-36 w-36 sm:h-40 sm:w-40 items-center justify-center rounded-full border-2 border-white/35 bg-slate-900/55 shadow-xl backdrop-blur-sm touch-none"
        aria-label="Movement Joystick"
      >
        <div className="h-14 w-14 rounded-full border border-white/20 bg-white/10" />
        <div
          className="absolute h-16 w-16 rounded-full border-[3px] border-sky-100 bg-sky-400/90 shadow-lg"
          style={{
            transform: `translate(${knob.x}px, ${knob.y}px)`,
          }}
        />
      </div>

      {/* RIGHT: Large Tactile Action Buttons */}
      <div className="pointer-events-auto flex flex-col items-end gap-3 touch-none">
        {isSandboxBuild && (
          <div className="flex items-center gap-3">
            <button
              type="button"
              onTouchStart={(e) => {
                e.stopPropagation();
                onSandboxDelete();
              }}
              onClick={onSandboxDelete}
              className="btn-3d flex h-16 w-16 flex-col items-center justify-center rounded-2xl border-2 border-rose-200/80 bg-rose-600/90 text-white shadow-game"
              aria-label="Delete Block"
            >
              <Minus className="h-7 w-7 stroke-[3]" />
              <span className="text-[10px] font-extrabold leading-none">DEL</span>
            </button>
            <button
              type="button"
              onTouchStart={(e) => {
                e.stopPropagation();
                onSandboxPlace();
              }}
              onClick={onSandboxPlace}
              className="btn-3d flex h-16 w-16 flex-col items-center justify-center rounded-2xl border-2 border-emerald-200/90 bg-emerald-500/95 text-slate-950 shadow-game"
              aria-label="Place Block"
            >
              <Plus className="h-7 w-7 stroke-[3]" />
              <span className="text-[10px] font-extrabold leading-none">ADD</span>
            </button>
          </div>
        )}

        <div className="flex items-end gap-3">
          <button
            type="button"
            onTouchStart={toggleSprint}
            onClick={toggleSprint}
            className={`btn-3d flex h-16 w-16 sm:h-20 sm:w-20 flex-col items-center justify-center gap-0.5 rounded-2xl border-2 shadow-game ${
              sprintOn
                ? 'border-yellow-100 bg-yellow-400 text-slate-950'
                : 'border-white/35 bg-slate-900/75 text-yellow-300'
            }`}
            aria-label="Toggle Sprint"
          >
            <Zap className="h-7 w-7 fill-current" />
            <span className="text-[10px] font-extrabold uppercase leading-none">
              {sprintOn ? 'FAST' : 'RUN'}
            </span>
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
            className="btn-3d flex h-24 w-24 sm:h-28 sm:w-28 flex-col items-center justify-center rounded-full border-[3px] border-sky-100 bg-sky-500/95 text-white shadow-game"
            aria-label="Jump"
          >
            <ArrowUp className="h-10 w-10 sm:h-12 sm:w-12 stroke-[3.2]" />
            <span className="text-xs font-extrabold uppercase tracking-wide leading-none">
              JUMP
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
