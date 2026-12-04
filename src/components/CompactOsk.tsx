import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CornerDownLeft,
  Delete,
  Move,
  X,
} from 'lucide-react';
import { ControllerConfig } from '../types/controller';

export interface OskKeyDef {
  id: string;
  label: string;
  shiftLabel?: string;
  symLabel?: string;
  type:
    | 'char'
    | 'backspace'
    | 'enter'
    | 'shift'
    | 'sym'
    | 'space'
    | 'tab'
    | 'esc'
    | 'close'
    | 'left'
    | 'up'
    | 'down'
    | 'right';
  weight: number;
}

export const OSK_ROWS: OskKeyDef[][] = [
  [
    { id: 'q', label: 'q', shiftLabel: 'Q', symLabel: '1', type: 'char', weight: 1 },
    { id: 'w', label: 'w', shiftLabel: 'W', symLabel: '2', type: 'char', weight: 1 },
    { id: 'e', label: 'e', shiftLabel: 'E', symLabel: '3', type: 'char', weight: 1 },
    { id: 'r', label: 'r', shiftLabel: 'R', symLabel: '4', type: 'char', weight: 1 },
    { id: 't', label: 't', shiftLabel: 'T', symLabel: '5', type: 'char', weight: 1 },
    { id: 'y', label: 'y', shiftLabel: 'Y', symLabel: '6', type: 'char', weight: 1 },
    { id: 'u', label: 'u', shiftLabel: 'U', symLabel: '7', type: 'char', weight: 1 },
    { id: 'i', label: 'i', shiftLabel: 'I', symLabel: '8', type: 'char', weight: 1 },
    { id: 'o', label: 'o', shiftLabel: 'O', symLabel: '9', type: 'char', weight: 1 },
    { id: 'p', label: 'p', shiftLabel: 'P', symLabel: '0', type: 'char', weight: 1 },
    { id: 'bksp', label: 'Bksp', type: 'backspace', weight: 1.4 },
  ],
  [
    { id: 'a', label: 'a', shiftLabel: 'A', symLabel: '!', type: 'char', weight: 1 },
    { id: 's', label: 's', shiftLabel: 'S', symLabel: '@', type: 'char', weight: 1 },
    { id: 'd', label: 'd', shiftLabel: 'D', symLabel: '#', type: 'char', weight: 1 },
    { id: 'f', label: 'f', shiftLabel: 'F', symLabel: '$', type: 'char', weight: 1 },
    { id: 'g', label: 'g', shiftLabel: 'G', symLabel: '%', type: 'char', weight: 1 },
    { id: 'h', label: 'h', shiftLabel: 'H', symLabel: '^', type: 'char', weight: 1 },
    { id: 'j', label: 'j', shiftLabel: 'J', symLabel: '&', type: 'char', weight: 1 },
    { id: 'k', label: 'k', shiftLabel: 'K', symLabel: '*', type: 'char', weight: 1 },
    { id: 'l', label: 'l', shiftLabel: 'L', symLabel: '(', type: 'char', weight: 1 },
    { id: 'apos', label: "'", shiftLabel: '"', symLabel: ')', type: 'char', weight: 1 },
    { id: 'enter', label: 'Enter', type: 'enter', weight: 1.45 },
  ],
  [
    { id: 'shift', label: 'Shift', type: 'shift', weight: 1.4 },
    { id: 'z', label: 'z', shiftLabel: 'Z', symLabel: '-', type: 'char', weight: 1 },
    { id: 'x', label: 'x', shiftLabel: 'X', symLabel: '_', type: 'char', weight: 1 },
    { id: 'c', label: 'c', shiftLabel: 'C', symLabel: '=', type: 'char', weight: 1 },
    { id: 'v', label: 'v', shiftLabel: 'V', symLabel: '+', type: 'char', weight: 1 },
    { id: 'b', label: 'b', shiftLabel: 'B', symLabel: '/', type: 'char', weight: 1 },
    { id: 'n', label: 'n', shiftLabel: 'N', symLabel: ':', type: 'char', weight: 1 },
    { id: 'm', label: 'm', shiftLabel: 'M', symLabel: ';', type: 'char', weight: 1 },
    { id: 'comma', label: ',', shiftLabel: '<', symLabel: '[', type: 'char', weight: 1 },
    { id: 'dot', label: '.', shiftLabel: '>', symLabel: ']', type: 'char', weight: 1 },
    { id: 'slash', label: '/', shiftLabel: '?', symLabel: '\\', type: 'char', weight: 1 },
  ],
  [
    { id: 'sym', label: '123', type: 'sym', weight: 1.2 },
    { id: 'tab', label: 'Tab', type: 'tab', weight: 1.0 },
    { id: 'space', label: 'Space', type: 'space', weight: 2.9 },
    { id: 'left', label: 'Left', type: 'left', weight: 0.95 },
    { id: 'up', label: 'Up', type: 'up', weight: 0.95 },
    { id: 'down', label: 'Down', type: 'down', weight: 0.95 },
    { id: 'right', label: 'Right', type: 'right', weight: 0.95 },
    { id: 'esc', label: 'Esc', type: 'esc', weight: 1.0 },
    { id: 'close', label: 'Hide', type: 'close', weight: 1.1 },
  ],
];

interface CompactOskProps {
  config: ControllerConfig;
  position: { x: number; y: number };
  onPositionChange?: (pos: { x: number; y: number }) => void;
  focusCell: { row: number; col: number };
  shiftActive: boolean;
  symActive: boolean;
  onKeyTrigger: (key: OskKeyDef) => void;
  onClose: () => void;
  hoveredKeyId?: string | null;
  draggable?: boolean;
}

export function CompactOsk({
  config,
  position,
  onPositionChange,
  focusCell,
  shiftActive,
  symActive,
  onKeyTrigger,
  onClose,
  hoveredKeyId,
  draggable = true,
}: CompactOskProps) {
  const dragStartRef = useRef<{ mx: number; my: number; sx: number; sy: number } | null>(null);
  const [pressedKeyId, setPressedKeyId] = useState<string | null>(null);

  const isDark = config.oskTheme === 'dark';
  const isCompact = config.oskScale === 'compact';

  const handlePointerDownHeader = (e: React.PointerEvent) => {
    if (!draggable || !onPositionChange) return;
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragStartRef.current = {
      mx: e.clientX,
      my: e.clientY,
      sx: position.x,
      sy: position.y,
    };
  };

  const handlePointerMoveHeader = (e: React.PointerEvent) => {
    if (!dragStartRef.current || !onPositionChange) return;
    const dx = e.clientX - dragStartRef.current.mx;
    const dy = e.clientY - dragStartRef.current.my;
    onPositionChange({
      x: Math.max(8, dragStartRef.current.sx + dx),
      y: Math.max(8, dragStartRef.current.sy + dy),
    });
  };

  const handlePointerUpHeader = (e: React.PointerEvent) => {
    if (dragStartRef.current) {
      try {
        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if not captured
      }
      dragStartRef.current = null;
    }
  };

  const widthClass = isCompact ? 'w-[430px]' : 'w-[530px]';
  const keyHeight = isCompact ? 'h-8' : 'h-10';
  const textSize = isCompact ? 'text-xs' : 'text-sm';

  return (
    <div
      data-osk-root="true"
      style={{
        left: draggable ? `${position.x}px` : undefined,
        top: draggable ? `${position.y}px` : undefined,
        opacity: config.oskOpacity,
      }}
      className={`${draggable ? 'absolute' : 'relative'} z-20 ${widthClass} max-w-[calc(100%-16px)] select-none rounded-xl border shadow-xl transition-opacity duration-150 ${
        isDark
          ? 'border-slate-700/90 bg-[#12161F] text-slate-100'
          : 'border-slate-300 bg-[#F8FAFC] text-slate-900'
      }`}
    >
      {/* Top grab handle */}
      <div
        onPointerDown={handlePointerDownHeader}
        onPointerMove={handlePointerMoveHeader}
        onPointerUp={handlePointerUpHeader}
        className={`flex items-center justify-between rounded-t-xl border-b px-3 py-1.5 ${
          draggable ? 'cursor-move' : ''
        } ${
          isDark
            ? 'border-slate-800 bg-[#1A202C] text-slate-300'
            : 'border-slate-200 bg-slate-200/80 text-slate-700'
        }`}
      >
        <div className="flex items-center gap-2 text-[11px] font-medium">
          <Move className="h-3 w-3 opacity-70" aria-hidden="true" />
          <span>PadMouse Keyboard</span>
          <span aria-hidden="true" className="opacity-40">·</span>
          <span className="opacity-70">Select to Hide</span>
        </div>
        <button
          type="button"
          data-osk-key="close"
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
          aria-label="Hide on-screen keyboard"
          className={`flex h-5 w-5 items-center justify-center rounded transition-colors ${
            isDark ? 'hover:bg-slate-700 text-slate-300' : 'hover:bg-slate-300 text-slate-700'
          }`}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Key rows */}
      <div className="space-y-1.5 p-2">
        {OSK_ROWS.map((row, rIdx) => (
          <div key={rIdx} className="flex gap-1">
            {row.map((kd, cIdx) => {
              const isDpadFocused =
                config.oskDpadNav && focusCell.row === rIdx && focusCell.col === cIdx;
              const isHoveredByPadCursor = hoveredKeyId === kd.id;
              const isToggled =
                (kd.type === 'shift' && shiftActive) || (kd.type === 'sym' && symActive);
              const isPressed = pressedKeyId === kd.id;

              let displayLabel = kd.label;
              if (kd.type === 'char') {
                displayLabel = symActive
                  ? kd.symLabel ?? kd.label
                  : shiftActive
                  ? kd.shiftLabel ?? kd.label.toUpperCase()
                  : kd.label;
              } else if (kd.type === 'sym') {
                displayLabel = symActive ? 'ABC' : '123';
              }

              const baseSurface = isToggled
                ? 'bg-[#107C10] text-white border-[#107C10]'
                : kd.type === 'char'
                ? isDark
                  ? 'bg-[#222938] text-slate-100 border-slate-700 hover:bg-[#2C3548]'
                  : 'bg-white text-slate-900 border-slate-300 hover:bg-slate-100'
                : isDark
                ? 'bg-[#1A202C] text-slate-300 border-slate-700 hover:bg-[#252D3D]'
                : 'bg-slate-200/80 text-slate-800 border-slate-300 hover:bg-slate-300/80';

              return (
                <button
                  key={kd.id}
                  type="button"
                  data-osk-key={kd.id}
                  style={{ flex: kd.weight }}
                  onMouseDown={(e) => {
                    e.preventDefault(); // Keep focus inside active target input!
                    setPressedKeyId(kd.id);
                  }}
                  onMouseUp={() => setPressedKeyId(null)}
                  onMouseLeave={() => setPressedKeyId(null)}
                  onClick={(e) => {
                    e.preventDefault();
                    onKeyTrigger(kd);
                  }}
                  className={`flex ${keyHeight} items-center justify-center rounded-md border font-mono font-medium transition-transform duration-75 ${textSize} ${baseSurface} ${
                    isPressed ? 'scale-95' : ''
                  } ${
                    isDpadFocused
                      ? 'ring-2 ring-[#16A34A] ring-offset-1 ring-offset-transparent'
                      : isHoveredByPadCursor
                      ? isDark
                        ? 'ring-1 ring-slate-400'
                        : 'ring-1 ring-slate-500'
                      : ''
                  }`}
                >
                  {kd.type === 'backspace' ? (
                    <Delete className="h-3.5 w-3.5" aria-label="Backspace" />
                  ) : kd.type === 'enter' ? (
                    <span className="inline-flex items-center gap-1">
                      <CornerDownLeft className="h-3 w-3" aria-hidden="true" />
                      <span>Enter</span>
                    </span>
                  ) : kd.type === 'left' ? (
                    <ArrowLeft className="h-3.5 w-3.5" aria-label="Move cursor left" />
                  ) : kd.type === 'up' ? (
                    <ArrowUp className="h-3.5 w-3.5" aria-label="Move cursor up" />
                  ) : kd.type === 'down' ? (
                    <ArrowDown className="h-3.5 w-3.5" aria-label="Move cursor down" />
                  ) : kd.type === 'right' ? (
                    <ArrowRight className="h-3.5 w-3.5" aria-label="Move cursor right" />
                  ) : (
                    <span>{displayLabel}</span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
