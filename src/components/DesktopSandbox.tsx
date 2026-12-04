import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FileText, Globe, RotateCcw, Search, Keyboard as KeyboardIcon } from 'lucide-react';
import {
  ControllerConfig,
  GamepadSnapshot,
  MouseOrSystemAction,
  XboxButtonId,
} from '../types/controller';
import {
  applyStickResponseCurve,
  useXboxController,
  VirtualGamepadInput,
} from '../hooks/useXboxController';
import { CompactOsk, OSK_ROWS, OskKeyDef } from './CompactOsk';
import { XboxControllerPad } from './XboxControllerPad';
import { CaretDirection, computeMovedCaret } from '../utils/caretHelper';

interface DesktopSandboxProps {
  config: ControllerConfig;
}

interface ClickRipple {
  id: number;
  x: number;
  y: number;
  kind: 'left' | 'right';
}

export function DesktopSandbox({ config }: DesktopSandboxProps) {
  const desktopRef = useRef<HTMLDivElement>(null);
  const cursorElRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const noteTextareaRef = useRef<HTMLTextAreaElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  const [activeTarget, setActiveTarget] = useState<'search' | 'note'>('note');
  const [searchQuery, setSearchQuery] = useState('xbox controller windows mouse');
  const [submittedSearch, setSubmittedSearch] = useState<string | null>(null);
  const [noteText, setNoteText] = useState(
    'Click any text box with Left Stick + A, then press Select (View) to open the small keyboard and type here.'
  );

  const [oskVisible, setOskVisible] = useState<boolean>(false);
  const [oskPos, setOskPos] = useState<{ x: number; y: number }>({ x: 140, y: 310 });
  const [focusCell, setFocusCell] = useState<{ row: number; col: number }>({ row: 1, col: 4 });
  const [shiftActive, setShiftActive] = useState<boolean>(false);
  const [symActive, setSymActive] = useState<boolean>(false);
  const [hoveredKeyId, setHoveredKeyId] = useState<string | null>(null);

  const [dragLocked, setDragLocked] = useState<boolean>(false);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);
  const [ripples, setRipples] = useState<ClickRipple[]>([]);

  // Live cursor position inside desktopRef (kept in ref for 60fps smooth updates without re-renders)
  const cursorPosRef = useRef<{ x: number; y: number }>({ x: 260, y: 210 });
  const [cursorDisplay, setCursorDisplay] = useState<{ x: number; y: number }>({ x: 260, y: 210 });
  const lastDisplaySyncRef = useRef<number>(0);

  const [virtualInput, setVirtualInput] = useState<VirtualGamepadInput>({
    lx: 0,
    ly: 0,
    rx: 0,
    ry: 0,
    buttons: {},
  });

  // Refs to access latest state inside 60fps controller tick without tearing down RAF
  const configRef = useRef(config);
  configRef.current = config;
  const oskVisibleRef = useRef(oskVisible);
  oskVisibleRef.current = oskVisible;
  const focusCellRef = useRef(focusCell);
  focusCellRef.current = focusCell;
  const activeTargetRef = useRef(activeTarget);
  activeTargetRef.current = activeTarget;

  const insertIntoTarget = useCallback(
    (updater: (prev: string, start: number, end: number) => { next: string; caret: number }) => {
      const el =
        activeTargetRef.current === 'search' ? searchInputRef.current : noteTextareaRef.current;

      if (activeTargetRef.current === 'search') {
        setSearchQuery((prev) => {
          const start = el?.selectionStart ?? prev.length;
          const end = el?.selectionEnd ?? prev.length;
          const { next, caret } = updater(prev, start, end);
          requestAnimationFrame(() => {
            if (el) {
              el.focus();
              el.setSelectionRange(caret, caret);
            }
          });
          return next;
        });
      } else {
        setNoteText((prev) => {
          const start = el?.selectionStart ?? prev.length;
          const end = el?.selectionEnd ?? prev.length;
          const { next, caret } = updater(prev, start, end);
          requestAnimationFrame(() => {
            if (el) {
              el.focus();
              el.setSelectionRange(caret, caret);
            }
          });
          return next;
        });
      }
    },
    []
  );

  const handleOskKeyTrigger = useCallback(
    (kd: OskKeyDef) => {
      if (kd.type === 'shift') {
        setShiftActive((s) => !s);
        return;
      }
      if (kd.type === 'sym') {
        setSymActive((s) => !s);
        return;
      }
      if (kd.type === 'close' || kd.type === 'esc') {
        setOskVisible(false);
        return;
      }
      if (kd.type === 'backspace') {
        insertIntoTarget((prev, start, end) => {
          if (start !== end) {
            return {
              next: prev.slice(0, start) + prev.slice(end),
              caret: start,
            };
          }
          if (start === 0) return { next: prev, caret: 0 };
          return {
            next: prev.slice(0, start - 1) + prev.slice(end),
            caret: start - 1,
          };
        });
        return;
      }
      if (kd.type === 'enter') {
        if (activeTargetRef.current === 'search') {
          setSubmittedSearch(searchQuery);
        } else {
          insertIntoTarget((prev, start, end) => ({
            next: prev.slice(0, start) + '\n' + prev.slice(end),
            caret: start + 1,
          }));
        }
        if (configRef.current.oskAutoHideOnEnter) {
          setOskVisible(false);
        }
        return;
      }
      if (kd.type === 'tab') {
        insertIntoTarget((prev, start, end) => ({
          next: prev.slice(0, start) + '  ' + prev.slice(end),
          caret: start + 2,
        }));
        return;
      }
      if (kd.type === 'space') {
        insertIntoTarget((prev, start, end) => ({
          next: prev.slice(0, start) + ' ' + prev.slice(end),
          caret: start + 1,
        }));
        return;
      }
      if (
        kd.type === 'left' ||
        kd.type === 'right' ||
        kd.type === 'up' ||
        kd.type === 'down'
      ) {
        const direction: CaretDirection = kd.type;
        const isSingleLine = activeTargetRef.current === 'search';
        const el = isSingleLine ? searchInputRef.current : noteTextareaRef.current;
        if (el) {
          const text = el.value;
          const start = el.selectionStart ?? text.length;
          const end = el.selectionEnd ?? text.length;
          const nextCaret = computeMovedCaret(text, start, end, direction, isSingleLine);
          el.focus();
          el.setSelectionRange(nextCaret, nextCaret);
        }
        return;
      }
      if (kd.type === 'char') {
        const ch = symActive
          ? kd.symLabel ?? kd.label
          : shiftActive
          ? kd.shiftLabel ?? kd.label.toUpperCase()
          : kd.label;
        insertIntoTarget((prev, start, end) => ({
          next: prev.slice(0, start) + ch + prev.slice(end),
          caret: start + ch.length,
        }));
        if (shiftActive) setShiftActive(false);
      }
    },
    [insertIntoTarget, searchQuery, shiftActive, symActive]
  );

  const handleOskKeyTriggerRef = useRef(handleOskKeyTrigger);
  handleOskKeyTriggerRef.current = handleOskKeyTrigger;

  const spawnRipple = useCallback((x: number, y: number, kind: 'left' | 'right') => {
    const id = Date.now() + Math.random();
    setRipples((prev) => [...prev.slice(-4), { id, x, y, kind }]);
    setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== id));
    }, 360);
  }, []);

  const performVirtualClick = useCallback(
    (kind: 'left' | 'right') => {
      const container = desktopRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const clientX = rect.left + cursorPosRef.current.x;
      const clientY = rect.top + cursorPosRef.current.y;

      spawnRipple(cursorPosRef.current.x, cursorPosRef.current.y, kind);

      if (kind === 'right') {
        setContextMenu({
          x: Math.min(cursorPosRef.current.x, Math.max(12, rect.width - 175)),
          y: Math.min(cursorPosRef.current.y, Math.max(12, rect.height - 150)),
        });
        return;
      }

      setContextMenu(null);

      // Temporarily ignore cursor element when hit-testing
      const target = document.elementFromPoint(clientX, clientY) as HTMLElement | null;
      if (!target) return;

      const oskBtn = target.closest('[data-osk-key]') as HTMLElement | null;
      if (oskBtn) {
        oskBtn.click();
        return;
      }

      const clickable = target.closest('button, input, textarea') as HTMLElement | null;
      if (clickable) {
        if (clickable === searchInputRef.current) {
          setActiveTarget('search');
        } else if (clickable === noteTextareaRef.current) {
          setActiveTarget('note');
        }
        clickable.focus();
        clickable.click();
        return;
      }

      // If OSK is visible with D-Pad nav and click didn't hit a specific desktop UI control
      if (oskVisibleRef.current && configRef.current.oskDpadNav) {
        const fc = focusCellRef.current;
        const kd = OSK_ROWS[fc.row]?.[fc.col];
        if (kd) handleOskKeyTriggerRef.current(kd);
      }
    },
    [spawnRipple]
  );

  const performAction = useCallback(
    (action: MouseOrSystemAction) => {
      switch (action) {
        case 'left_click':
          performVirtualClick('left');
          break;
        case 'right_click':
          performVirtualClick('right');
          break;
        case 'toggle_osk':
          setOskVisible((v) => !v);
          break;
        case 'drag_toggle':
          setDragLocked((d) => !d);
          break;
        case 'enter_key':
          handleOskKeyTriggerRef.current({
            id: 'enter',
            label: 'Enter',
            type: 'enter',
            weight: 1,
          });
          break;
        case 'backspace_key':
          handleOskKeyTriggerRef.current({
            id: 'bksp',
            label: 'Bksp',
            type: 'backspace',
            weight: 1,
          });
          break;
        case 'browser_back':
          setSubmittedSearch(null);
          break;
        default:
          break;
      }
    },
    [performVirtualClick]
  );

  const handleControllerTick = useCallback(
    (
      snap: GamepadSnapshot,
      justPressed: Partial<Record<XboxButtonId, boolean>>,
      _justReleased: Partial<Record<XboxButtonId, boolean>>,
      dtMs: number
    ) => {
      const cfg = configRef.current;
      const container = desktopRef.current;
      const frameScale = dtMs / 16.67;

      // Precision hold check
      const precisionHeld =
        (cfg.bindings.LT === 'precision_hold' && (snap.lt > 0.35 || snap.buttons.LT)) ||
        (cfg.bindings.RT === 'precision_hold' && (snap.rt > 0.35 || snap.buttons.RT));

      // 1. Move virtual cursor via Left Stick
      const curve = applyStickResponseCurve(snap.lx, snap.ly, cfg.deadzone, cfg.acceleration);
      if (container && (curve.x !== 0 || curve.y !== 0)) {
        const rect = container.getBoundingClientRect();
        const speed = cfg.sensitivity * (precisionHeld ? cfg.precisionMultiplier : 1) * frameScale;
        const nextX = Math.max(8, Math.min(rect.width - 12, cursorPosRef.current.x + curve.x * speed));
        const nextY = Math.max(8, Math.min(rect.height - 12, cursorPosRef.current.y + curve.y * speed));
        cursorPosRef.current = { x: nextX, y: nextY };

        if (cursorElRef.current) {
          cursorElRef.current.style.transform = `translate3d(${nextX}px, ${nextY}px, 0)`;
        }

        // Hit-test OSK key hover highlight when moving with stick
        if (oskVisibleRef.current) {
          const hit = document.elementFromPoint(rect.left + nextX, rect.top + nextY) as HTMLElement | null;
          const keyEl = hit?.closest('[data-osk-key]') as HTMLElement | null;
          setHoveredKeyId(keyEl?.getAttribute('data-osk-key') ?? null);
        }

        const now = performance.now();
        if (now - lastDisplaySyncRef.current > 45) {
          lastDisplaySyncRef.current = now;
          setCursorDisplay({ x: Math.round(nextX), y: Math.round(nextY) });
        }
      }

      // 2. Scroll via Right Stick
      if (Math.abs(snap.ry) > cfg.deadzone && scrollAreaRef.current) {
        const normR = (Math.abs(snap.ry) - cfg.deadzone) / (1 - cfg.deadzone);
        const dir = (snap.ry > 0 ? 1 : -1) * (cfg.invertScroll ? -1 : 1);
        scrollAreaRef.current.scrollTop += dir * normR * cfg.scrollSpeed * 2.2 * frameScale;
      }

      // 3. D-Pad navigation when On-Screen Keyboard is visible
      if (oskVisibleRef.current && cfg.oskDpadNav) {
        if (justPressed.DPadUp) {
          setFocusCell((prev) => {
            const r = (prev.row - 1 + OSK_ROWS.length) % OSK_ROWS.length;
            return { row: r, col: Math.min(prev.col, OSK_ROWS[r].length - 1) };
          });
        }
        if (justPressed.DPadDown) {
          setFocusCell((prev) => {
            const r = (prev.row + 1) % OSK_ROWS.length;
            return { row: r, col: Math.min(prev.col, OSK_ROWS[r].length - 1) };
          });
        }
        if (justPressed.DPadLeft) {
          setFocusCell((prev) => {
            const len = OSK_ROWS[prev.row].length;
            return { row: prev.row, col: (prev.col - 1 + len) % len };
          });
        }
        if (justPressed.DPadRight) {
          setFocusCell((prev) => {
            const len = OSK_ROWS[prev.row].length;
            return { row: prev.row, col: (prev.col + 1) % len };
          });
        }
      }

      // 4. Button Actions
      const mappedButtons: (keyof typeof cfg.bindings)[] = [
        'A',
        'B',
        'X',
        'Y',
        'LB',
        'RB',
        'LT',
        'RT',
        'Select',
        'Start',
        'LS',
        'RS',
      ];
      for (const btn of mappedButtons) {
        if (justPressed[btn]) {
          performAction(cfg.bindings[btn]);
        }
      }
    },
    [performAction]
  );

  const snapshot = useXboxController(virtualInput, handleControllerTick);

  // Position OSK nicely centered near bottom of desktop sandbox on mount
  useEffect(() => {
    if (desktopRef.current) {
      const w = desktopRef.current.clientWidth;
      const h = desktopRef.current.clientHeight;
      const oskW = config.oskScale === 'compact' ? 430 : 530;
      setOskPos({
        x: Math.max(12, Math.round((w - oskW) / 2)),
        y: Math.max(24, h - 225),
      });
    }
  }, [config.oskScale]);

  // F9 keyboard shortcut to also toggle OSK
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F9') {
        e.preventDefault();
        setOskVisible((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleVirtualStick = useCallback((stick: 'left' | 'right', x: number, y: number) => {
    setVirtualInput((prev) =>
      stick === 'left' ? { ...prev, lx: x, ly: y } : { ...prev, rx: x, ry: y }
    );
  }, []);

  const handleVirtualButton = useCallback((btn: XboxButtonId, pressed: boolean) => {
    setVirtualInput((prev) => ({
      ...prev,
      buttons: { ...prev.buttons, [btn]: pressed },
    }));
  }, []);

  return (
    <section aria-label="Live Xbox controller mouse and on-screen keyboard sandbox" className="mx-auto max-w-[1440px] px-6 py-6">
      {/* Compact Workspace Intro Strip */}
      <div className="mb-5 flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 text-balance">
            Xbox Controller Mouse &amp; On-Screen Keyboard Studio
          </h1>
          <p className="mt-1 text-sm text-slate-600 max-w-2xl">
            Move the cursor with the Left Stick, click with A, and press <span className="font-semibold text-slate-900">Select (View)</span> to pop open the compact typing keyboard.
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs text-slate-500">
          <span className="tabular-nums">
            Cursor: <strong className="font-mono font-medium text-slate-900">{cursorDisplay.x}, {cursorDisplay.y}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Keyboard: <strong className="font-medium text-slate-900">{oskVisible ? 'Visible' : 'Hidden'}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Drag Lock: <strong className="font-medium text-slate-900">{dragLocked ? 'On' : 'Off'}</strong>
          </span>
        </div>
      </div>

      {/* Main 2-column Studio Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
        {/* Left: Simulated Windows 11 Desktop Canvas */}
        <div className="lg:col-span-8 flex flex-col">
          <div
            ref={desktopRef}
            onClick={() => setContextMenu(null)}
            className="relative flex-1 min-h-[560px] overflow-hidden rounded-xl border border-slate-300 bg-gradient-to-br from-[#0F172A] via-[#131D31] to-[#1E293B] shadow-sm select-none"
          >
            {/* Subtle Windows desktop grid pattern */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-[0.06]"
              style={{
                backgroundImage:
                  'radial-gradient(circle at 1px 1px, #cbd5e1 1px, transparent 0)',
                backgroundSize: '28px 28px',
              }}
            />

            {/* Simulated Browser & Notepad Windows */}
            <div className="relative z-10 flex h-full flex-col justify-between p-5 pb-14">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
                {/* Browser Search Window */}
                <div className="md:col-span-12 rounded-lg border border-slate-700/80 bg-[#1A2233]/95 p-3.5 shadow-md">
                  <div className="mb-2.5 flex items-center justify-between text-xs text-slate-300">
                    <div className="flex items-center gap-2 font-medium">
                      <Globe className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      <span>Windows Browser Address Bar</span>
                    </div>
                    <span className="text-[11px] text-slate-400">
                      {activeTarget === 'search' ? 'Focused for typing' : 'Click bar to focus'}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                      <input
                        ref={searchInputRef}
                        type="text"
                        value={searchQuery}
                        onFocus={() => setActiveTarget('search')}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search or enter URL using On-Screen Keyboard..."
                        className={`w-full rounded-md border bg-[#0F172A] py-2 pl-9 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none ${
                          activeTarget === 'search'
                            ? 'border-[#16A34A] ring-1 ring-[#16A34A]'
                            : 'border-slate-700'
                        }`}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setSubmittedSearch(searchQuery)}
                      className="rounded-md bg-[#107C10] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0D660D] whitespace-nowrap shrink-0"
                    >
                      Go
                    </button>
                    <button
                      type="button"
                      onClick={() => setOskVisible((v) => !v)}
                      title="Toggle On-Screen Keyboard (same as Select button)"
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-600 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700 whitespace-nowrap shrink-0"
                    >
                      <KeyboardIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{oskVisible ? 'Hide Keys' : 'Keys'}</span>
                    </button>
                  </div>
                  {submittedSearch !== null && (
                    <div className="mt-2.5 flex items-center justify-between rounded bg-slate-900/80 px-3 py-1.5 text-xs text-slate-300">
                      <span>
                        Navigated to query: <strong className="text-white">{submittedSearch || '(empty)'}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => setSubmittedSearch(null)}
                        className="text-slate-400 hover:text-white"
                      >
                        Dismiss
                      </button>
                    </div>
                  )}
                </div>

                {/* Notepad Text Window + Scroll Test Area */}
                <div className="md:col-span-12 rounded-lg border border-slate-700/80 bg-[#1A2233]/95 p-3.5 shadow-md">
                  <div className="mb-2.5 flex items-center justify-between text-xs text-slate-300">
                    <div className="flex items-center gap-2 font-medium">
                      <FileText className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      <span>Notepad — Desktop Typing &amp; Scroll Target</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-slate-400">
                        {activeTarget === 'note' ? 'Focused for typing' : 'Click to focus'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setNoteText('');
                          setActiveTarget('note');
                          noteTextareaRef.current?.focus();
                        }}
                        className="inline-flex items-center gap-1 rounded border border-slate-600 px-2 py-0.5 text-[11px] text-slate-300 hover:bg-slate-700"
                      >
                        <RotateCcw className="h-3 w-3" aria-hidden="true" />
                        Clear
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                    <div className="md:col-span-8">
                      <textarea
                        ref={noteTextareaRef}
                        rows={6}
                        value={noteText}
                        onFocus={() => setActiveTarget('note')}
                        onChange={(e) => setNoteText(e.target.value)}
                        className={`w-full resize-none rounded-md border bg-[#0F172A] p-3 font-mono text-xs leading-relaxed text-slate-100 focus:outline-none ${
                          activeTarget === 'note'
                            ? 'border-[#16A34A] ring-1 ring-[#16A34A]'
                            : 'border-slate-700'
                        }`}
                      />
                    </div>
                    <div
                      ref={scrollAreaRef}
                      className="md:col-span-4 h-[146px] overflow-y-auto rounded-md border border-slate-700 bg-[#0F172A] p-3 text-xs text-slate-300"
                    >
                      <div className="mb-2 font-semibold text-slate-100">
                        Right-Stick Scroll Test
                      </div>
                      <ul className="space-y-1.5 text-[11px] text-slate-400">
                        <li>01. Move Left Stick to aim cursor</li>
                        <li>02. Press A for Left Click</li>
                        <li>03. Press B for Right Click menu</li>
                        <li>04. Tilt Right Stick to scroll list</li>
                        <li>05. Hold LT for Precision Slow-Down</li>
                        <li>06. Press Select for Mini Keyboard</li>
                        <li>07. Use D-Pad or Cursor on keys</li>
                        <li>08. Press X for Middle Click</li>
                        <li>09. Press Y for Enter Key</li>
                        <li>10. Press LB / RB for Back / Forward</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Simulated Windows Taskbar at bottom of canvas */}
            <div className="absolute inset-x-0 bottom-0 z-10 flex h-10 items-center justify-between border-t border-slate-700/80 bg-[#0B1120]/95 px-4 text-xs text-slate-300">
              <div className="flex items-center gap-3">
                <span className="font-semibold text-slate-100">Windows Desktop Preview</span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span className="text-[11px] text-slate-400">
                  Press Select (or F9) to toggle keyboard
                </span>
              </div>
              <button
                type="button"
                onClick={() => setOskVisible((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  oskVisible
                    ? 'bg-[#107C10] text-white'
                    : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                }`}
              >
                <KeyboardIcon className="h-3 w-3" aria-hidden="true" />
                <span>{oskVisible ? 'Keyboard On' : 'Keyboard Off'}</span>
              </button>
            </div>

            {/* Right-click simulated context menu */}
            {contextMenu && (
              <div
                style={{ left: `${contextMenu.x}px`, top: `${contextMenu.y}px` }}
                onClick={(e) => e.stopPropagation()}
                className="absolute z-30 w-44 rounded-lg border border-slate-700 bg-[#1E293B] py-1 text-xs text-slate-200 shadow-xl"
              >
                <button
                  type="button"
                  onClick={() => {
                    setOskVisible((v) => !v);
                    setContextMenu(null);
                  }}
                  className="flex w-full items-center justify-between px-3 py-1.5 text-left hover:bg-slate-700"
                >
                  <span>{oskVisible ? 'Hide Keyboard' : 'Show Keyboard'}</span>
                  <span className="text-[10px] text-slate-400">Select</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNoteText('');
                    setContextMenu(null);
                  }}
                  className="flex w-full items-center justify-between px-3 py-1.5 text-left hover:bg-slate-700"
                >
                  <span>Clear Notepad</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setContextMenu(null);
                  }}
                  className="flex w-full items-center justify-between px-3 py-1.5 text-left hover:bg-slate-700"
                >
                  <span>Clear Search Bar</span>
                </button>
              </div>
            )}

            {/* Compact On-Screen Keyboard Floating Overlay */}
            {oskVisible && (
              <CompactOsk
                config={config}
                position={oskPos}
                onPositionChange={setOskPos}
                focusCell={focusCell}
                shiftActive={shiftActive}
                symActive={symActive}
                onKeyTrigger={handleOskKeyTrigger}
                onClose={() => setOskVisible(false)}
                hoveredKeyId={hoveredKeyId}
              />
            )}

            {/* Click Ripples */}
            {ripples.map((r) => (
              <span
                key={r.id}
                style={{ left: `${r.x}px`, top: `${r.y}px` }}
                className={`pointer-events-none absolute z-30 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 animate-ping ${
                  r.kind === 'left' ? 'border-[#22C55E]' : 'border-amber-400'
                }`}
              />
            ))}

            {/* Xbox-Controlled Virtual Windows Mouse Cursor */}
            <div
              ref={cursorElRef}
              style={{
                transform: `translate3d(${cursorPosRef.current.x}px, ${cursorPosRef.current.y}px, 0)`,
              }}
              className="pointer-events-none absolute left-0 top-0 z-40"
            >
              <svg width="22" height="24" viewBox="0 0 22 24" fill="none">
                <path
                  d="M2 2L18 11.5L10.2 13.4L6.8 20.5L2 2Z"
                  fill="#FFFFFF"
                  stroke="#0F172A"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </div>
        </div>

        {/* Right: Xbox Controller Inspector & Virtual Pad */}
        <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between">
          <XboxControllerPad
            snapshot={snapshot}
            onVirtualStick={handleVirtualStick}
            onVirtualButton={handleVirtualButton}
            onQuickToggleOsk={() => setOskVisible((v) => !v)}
          />

          <div className="mt-4 border-t border-slate-200 pt-3">
            <h3 className="text-xs font-semibold text-slate-900">Quick Controls Summary</h3>
            <dl className="mt-2 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <dt className="text-slate-500">Left Stick</dt>
                <dd className="font-medium text-slate-800">Move Mouse Cursor</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Select (View)</dt>
                <dd className="font-medium text-[#107C10]">Show / Hide Small Keyboard</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">A / B Buttons</dt>
                <dd className="font-medium text-slate-800">Left Click / Right Click</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">D-Pad (Keyboard Open)</dt>
                <dd className="font-medium text-slate-800">Navigate Keys + A to Type</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}
