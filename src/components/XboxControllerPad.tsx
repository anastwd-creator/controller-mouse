import React, { useRef, useState } from 'react';
import { GamepadSnapshot, XboxButtonId } from '../types/controller';

interface XboxControllerPadProps {
  snapshot: GamepadSnapshot;
  onVirtualStick: (stick: 'left' | 'right', x: number, y: number) => void;
  onVirtualButton: (btn: XboxButtonId, pressed: boolean) => void;
  onQuickToggleOsk: () => void;
}

export function XboxControllerPad({
  snapshot,
  onVirtualStick,
  onVirtualButton,
  onQuickToggleOsk,
}: XboxControllerPadProps) {
  const [draggingStick, setDraggingStick] = useState<'left' | 'right' | null>(null);
  const stickCenterRef = useRef<{ cx: number; cy: number; maxR: number }>({
    cx: 0,
    cy: 0,
    maxR: 26,
  });

  const startStickDrag = (stick: 'left' | 'right', e: React.PointerEvent<SVGGElement>) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    stickCenterRef.current = {
      cx: rect.left + rect.width / 2,
      cy: rect.top + rect.height / 2,
      maxR: 22,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    setDraggingStick(stick);
    updateStickFromPointer(stick, e.clientX, e.clientY);
  };

  const updateStickFromPointer = (stick: 'left' | 'right', clientX: number, clientY: number) => {
    const { cx, cy, maxR } = stickCenterRef.current;
    let dx = (clientX - cx) / maxR;
    let dy = (clientY - cy) / maxR;
    const dist = Math.hypot(dx, dy);
    if (dist > 1) {
      dx /= dist;
      dy /= dist;
    }
    onVirtualStick(stick, dx, dy);
  };

  const moveStickDrag = (stick: 'left' | 'right', e: React.PointerEvent<SVGGElement>) => {
    if (draggingStick !== stick) return;
    updateStickFromPointer(stick, e.clientX, e.clientY);
  };

  const endStickDrag = (stick: 'left' | 'right', e: React.PointerEvent<SVGGElement>) => {
    if (draggingStick !== stick) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    setDraggingStick(null);
    onVirtualStick(stick, 0, 0);
  };

  const holdBtnProps = (btn: XboxButtonId) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      onVirtualButton(btn, true);
    },
    onPointerUp: () => onVirtualButton(btn, false),
    onPointerLeave: () => onVirtualButton(btn, false),
    onPointerCancel: () => onVirtualButton(btn, false),
    className: 'cursor-pointer',
  });

  const lxPx = snapshot.lx * 11;
  const lyPx = snapshot.ly * 11;
  const rxPx = snapshot.rx * 11;
  const ryPx = snapshot.ry * 11;

  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between border-b border-slate-200 pb-3">
        <div>
          <h2 className="font-display text-sm font-semibold text-slate-900">
            Xbox Controller Input
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            {snapshot.connected
              ? `Connected · ${snapshot.controllerName.slice(0, 34)}`
              : 'Interactive virtual pad · Plug in Xbox controller anytime'}
          </p>
        </div>
        <span
          className={`text-xs font-medium tabular-nums ${
            snapshot.connected ? 'text-[#16A34A]' : 'text-slate-500'
          }`}
        >
          {snapshot.connected ? 'Hardware Live' : 'Virtual Mode'}
        </span>
      </div>

      {/* Tactile Xbox Controller SVG */}
      <div className="my-3 flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50/70 p-3">
        <svg
          viewBox="0 0 360 245"
          className="w-full max-w-[330px] select-none"
          role="img"
          aria-label="Interactive Xbox controller schematic"
        >
          {/* Bumpers LB / RB */}
          <path
            d="M 55 44 Q 95 28 134 38 L 130 50 Q 92 44 58 55 Z"
            fill={snapshot.buttons.LB ? '#107C10' : '#CBD5E1'}
            stroke="#475569"
            strokeWidth="1.5"
            {...holdBtnProps('LB')}
          />
          <text x="93" y="45" textAnchor="middle" fontSize="9" fontWeight="600" fill={snapshot.buttons.LB ? '#FFFFFF' : '#334155'} pointerEvents="none">
            LB
          </text>

          <path
            d="M 305 44 Q 265 28 226 38 L 230 50 Q 268 44 302 55 Z"
            fill={snapshot.buttons.RB ? '#107C10' : '#CBD5E1'}
            stroke="#475569"
            strokeWidth="1.5"
            {...holdBtnProps('RB')}
          />
          <text x="267" y="45" textAnchor="middle" fontSize="9" fontWeight="600" fill={snapshot.buttons.RB ? '#FFFFFF' : '#334155'} pointerEvents="none">
            RB
          </text>

          {/* Triggers LT / RT */}
          <rect
            x="64"
            y="14"
            width="44"
            height="16"
            rx="5"
            fill={snapshot.lt > 0.25 ? '#107C10' : '#E2E8F0'}
            stroke="#64748B"
            strokeWidth="1.2"
            {...holdBtnProps('LT')}
          />
          <text x="86" y="25" textAnchor="middle" fontSize="9" fontWeight="600" fill={snapshot.lt > 0.25 ? '#FFFFFF' : '#334155'} pointerEvents="none">
            LT
          </text>

          <rect
            x="252"
            y="14"
            width="44"
            height="16"
            rx="5"
            fill={snapshot.rt > 0.25 ? '#107C10' : '#E2E8F0'}
            stroke="#64748B"
            strokeWidth="1.2"
            {...holdBtnProps('RT')}
          />
          <text x="274" y="25" textAnchor="middle" fontSize="9" fontWeight="600" fill={snapshot.rt > 0.25 ? '#FFFFFF' : '#334155'} pointerEvents="none">
            RT
          </text>

          {/* Controller Chassis */}
          <path
            d="M 88 48 C 130 42, 230 42, 272 48 C 304 53, 326 88, 336 144 C 344 190, 326 226, 294 226 C 272 226, 256 186, 234 178 C 204 170, 156 170, 126 178 C 104 186, 88 226, 66 226 C 34 226, 16 190, 24 144 C 34 88, 56 53, 88 48 Z"
            fill="#1E293B"
            stroke="#0F172A"
            strokeWidth="2.5"
          />

          {/* Xbox Guide Emblem */}
          <circle cx="180" cy="76" r="13" fill="#0F172A" stroke="#475569" strokeWidth="1.5" />
          <path d="M 173 70 Q 180 76 187 82 M 187 70 Q 180 76 173 82" stroke="#E2E8F0" strokeWidth="2" strokeLinecap="round" fill="none" />

          {/* Select / View Button (Highlighted with ring so user clearly spots the Keyboard trigger) */}
          <g {...holdBtnProps('Select')}>
            <circle
              cx="150"
              cy="103"
              r="11"
              fill={snapshot.buttons.Select ? '#16A34A' : '#334155'}
              stroke={snapshot.buttons.Select ? '#86EFAC' : '#22C55E'}
              strokeWidth="1.8"
            />
            <rect x="145" y="99" width="6" height="5" fill="none" stroke="#FFFFFF" strokeWidth="1.1" />
            <rect x="148" y="102" width="6" height="5" fill="none" stroke="#FFFFFF" strokeWidth="1.1" />
          </g>
          <text x="150" y="123" textAnchor="middle" fontSize="8" fontWeight="600" fill="#86EFAC" pointerEvents="none">
            SELECT
          </text>

          {/* Start / Menu Button */}
          <g {...holdBtnProps('Start')}>
            <circle
              cx="210"
              cy="103"
              r="10"
              fill={snapshot.buttons.Start ? '#16A34A' : '#334155'}
              stroke="#64748B"
              strokeWidth="1.5"
            />
            <line x1="205" y1="100" x2="215" y2="100" stroke="#E2E8F0" strokeWidth="1.3" />
            <line x1="205" y1="103" x2="215" y2="103" stroke="#E2E8F0" strokeWidth="1.3" />
            <line x1="205" y1="106" x2="215" y2="106" stroke="#E2E8F0" strokeWidth="1.3" />
          </g>

          {/* Left Stick (Mouse Cursor) */}
          <g
            onPointerDown={(e) => startStickDrag('left', e)}
            onPointerMove={(e) => moveStickDrag('left', e)}
            onPointerUp={(e) => endStickDrag('left', e)}
            onPointerCancel={(e) => endStickDrag('left', e)}
            className="cursor-grab active:cursor-grabbing"
          >
            <circle cx="96" cy="104" r="24" fill="#0F172A" stroke="#475569" strokeWidth="1.5" />
            <circle
              cx={96 + lxPx}
              cy={104 + lyPx}
              r="16"
              fill="#334155"
              stroke={Math.hypot(snapshot.lx, snapshot.ly) > 0.14 ? '#22C55E' : '#64748B'}
              strokeWidth="2"
            />
            <circle cx={96 + lxPx} cy={104 + lyPx} r="7" fill="#1E293B" />
          </g>
          <text x="96" y="138" textAnchor="middle" fontSize="8" fill="#94A3B8" pointerEvents="none">
            MOVE
          </text>

          {/* D-Pad */}
          <g>
            <circle cx="134" cy="148" r="22" fill="#0F172A" stroke="#334155" strokeWidth="1.2" />
            <rect
              x="128"
              y="129"
              width="12"
              height="14"
              rx="2"
              fill={snapshot.buttons.DPadUp ? '#16A34A' : '#334155'}
              {...holdBtnProps('DPadUp')}
            />
            <rect
              x="128"
              y="153"
              width="12"
              height="14"
              rx="2"
              fill={snapshot.buttons.DPadDown ? '#16A34A' : '#334155'}
              {...holdBtnProps('DPadDown')}
            />
            <rect
              x="115"
              y="142"
              width="14"
              height="12"
              rx="2"
              fill={snapshot.buttons.DPadLeft ? '#16A34A' : '#334155'}
              {...holdBtnProps('DPadLeft')}
            />
            <rect
              x="139"
              y="142"
              width="14"
              height="12"
              rx="2"
              fill={snapshot.buttons.DPadRight ? '#16A34A' : '#334155'}
              {...holdBtnProps('DPadRight')}
            />
            <circle cx="134" cy="148" r="5" fill="#1E293B" pointerEvents="none" />
          </g>

          {/* Right Stick (Scroll) */}
          <g
            onPointerDown={(e) => startStickDrag('right', e)}
            onPointerMove={(e) => moveStickDrag('right', e)}
            onPointerUp={(e) => endStickDrag('right', e)}
            onPointerCancel={(e) => endStickDrag('right', e)}
            className="cursor-grab active:cursor-grabbing"
          >
            <circle cx="222" cy="148" r="22" fill="#0F172A" stroke="#475569" strokeWidth="1.5" />
            <circle
              cx={222 + rxPx}
              cy={148 + ryPx}
              r="15"
              fill="#334155"
              stroke={Math.hypot(snapshot.rx, snapshot.ry) > 0.14 ? '#22C55E' : '#64748B'}
              strokeWidth="2"
            />
            <circle cx={222 + rxPx} cy={148 + ryPx} r="6" fill="#1E293B" />
          </g>
          <text x="222" y="180" textAnchor="middle" fontSize="8" fill="#94A3B8" pointerEvents="none">
            SCROLL
          </text>

          {/* Face Buttons A, B, X, Y */}
          {/* Y */}
          <g {...holdBtnProps('Y')}>
            <circle cx="264" cy="84" r="11" fill={snapshot.buttons.Y ? '#EAB308' : '#1E293B'} stroke="#EAB308" strokeWidth="2" />
            <text x="264" y="88" textAnchor="middle" fontSize="11" fontWeight="700" fill={snapshot.buttons.Y ? '#0F172A' : '#FACC15'} pointerEvents="none">Y</text>
          </g>
          {/* X */}
          <g {...holdBtnProps('X')}>
            <circle cx="242" cy="105" r="11" fill={snapshot.buttons.X ? '#3B82F6' : '#1E293B'} stroke="#3B82F6" strokeWidth="2" />
            <text x="242" y="109" textAnchor="middle" fontSize="11" fontWeight="700" fill={snapshot.buttons.X ? '#FFFFFF' : '#60A5FA'} pointerEvents="none">X</text>
          </g>
          {/* B */}
          <g {...holdBtnProps('B')}>
            <circle cx="286" cy="105" r="11" fill={snapshot.buttons.B ? '#EF4444' : '#1E293B'} stroke="#EF4444" strokeWidth="2" />
            <text x="286" y="109" textAnchor="middle" fontSize="11" fontWeight="700" fill={snapshot.buttons.B ? '#FFFFFF' : '#F87171'} pointerEvents="none">B</text>
          </g>
          {/* A */}
          <g {...holdBtnProps('A')}>
            <circle cx="264" cy="126" r="11" fill={snapshot.buttons.A ? '#16A34A' : '#1E293B'} stroke="#22C55E" strokeWidth="2" />
            <text x="264" y="130" textAnchor="middle" fontSize="11" fontWeight="700" fill={snapshot.buttons.A ? '#FFFFFF' : '#4ADE80'} pointerEvents="none">A</text>
          </g>
        </svg>
      </div>

      {/* Quick Select / Keyboard Action + Live Stick Vectors */}
      <button
        type="button"
        onClick={onQuickToggleOsk}
        className="w-full rounded-lg border border-[#107C10]/30 bg-[#107C10]/5 px-4 py-2.5 text-xs font-semibold text-[#107C10] transition-colors hover:bg-[#107C10]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#107C10]"
      >
        Press Select (View) to Toggle On-Screen Keyboard
      </button>

      <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-slate-200 pt-3 text-xs">
        <div className="flex items-center justify-between">
          <span className="text-slate-500">Left Stick</span>
          <span className="font-mono tabular-nums text-slate-900">
            {snapshot.lx.toFixed(2)}, {snapshot.ly.toFixed(2)}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-500">Right Stick</span>
          <span className="font-mono tabular-nums text-slate-900">
            {snapshot.rx.toFixed(2)}, {snapshot.ry.toFixed(2)}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-500">Triggers LT / RT</span>
          <span className="font-mono tabular-nums text-slate-900">
            {Math.round(snapshot.lt * 100)}% / {Math.round(snapshot.rt * 100)}%
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-slate-500">Keyboard Shortcut</span>
          <span className="font-mono text-slate-900">Select / F9</span>
        </div>
      </div>
    </div>
  );
}
