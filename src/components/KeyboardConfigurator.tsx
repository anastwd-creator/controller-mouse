import { useRef, useState } from 'react';
import { ControllerConfig } from '../types/controller';
import { CompactOsk, OskKeyDef } from './CompactOsk';
import { computeMovedCaret } from '../utils/caretHelper';

interface KeyboardConfiguratorProps {
  config: ControllerConfig;
  onChange: (next: ControllerConfig) => void;
}

export function KeyboardConfigurator({ config, onChange }: KeyboardConfiguratorProps) {
  const previewRef = useRef<HTMLTextAreaElement>(null);
  const [previewText, setPreviewText] = useState('hello windows');
  const [shiftActive, setShiftActive] = useState(false);
  const [symActive, setSymActive] = useState(false);

  const editAtCaret = (
    updater: (prev: string, start: number, end: number) => { next: string; caret: number }
  ) => {
    const el = previewRef.current;
    setPreviewText((prev) => {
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
  };

  const handleKeyTrigger = (kd: OskKeyDef) => {
    if (kd.type === 'shift') {
      setShiftActive((s) => !s);
    } else if (kd.type === 'sym') {
      setSymActive((s) => !s);
    } else if (kd.type === 'left' || kd.type === 'right' || kd.type === 'up' || kd.type === 'down') {
      const el = previewRef.current;
      if (el) {
        const start = el.selectionStart ?? el.value.length;
        const end = el.selectionEnd ?? el.value.length;
        const nextCaret = computeMovedCaret(el.value, start, end, kd.type, false);
        el.focus();
        el.setSelectionRange(nextCaret, nextCaret);
      }
    } else if (kd.type === 'backspace') {
      editAtCaret((prev, start, end) => {
        if (start !== end) {
          return { next: prev.slice(0, start) + prev.slice(end), caret: start };
        }
        if (start === 0) return { next: prev, caret: 0 };
        return { next: prev.slice(0, start - 1) + prev.slice(end), caret: start - 1 };
      });
    } else if (kd.type === 'space') {
      editAtCaret((prev, start, end) => ({
        next: prev.slice(0, start) + ' ' + prev.slice(end),
        caret: start + 1,
      }));
    } else if (kd.type === 'enter') {
      editAtCaret((prev, start, end) => ({
        next: prev.slice(0, start) + '\n' + prev.slice(end),
        caret: start + 1,
      }));
    } else if (kd.type === 'tab') {
      editAtCaret((prev, start, end) => ({
        next: prev.slice(0, start) + '  ' + prev.slice(end),
        caret: start + 2,
      }));
    } else if (kd.type === 'char') {
      const ch = symActive
        ? kd.symLabel ?? kd.label
        : shiftActive
        ? kd.shiftLabel ?? kd.label.toUpperCase()
        : kd.label;
      editAtCaret((prev, start, end) => ({
        next: prev.slice(0, start) + ch + prev.slice(end),
        caret: start + ch.length,
      }));
      if (shiftActive) setShiftActive(false);
    }
  };

  return (
    <section aria-label="On-screen keyboard layout and behavior" className="mx-auto max-w-[1440px] px-6 py-6">
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
          Compact On-Screen Keyboard Configuration
        </h1>
        <p className="mt-1 text-sm text-slate-600 max-w-2xl">
          Designed to stay compact and non-activating on Windows (WS_EX_NOACTIVATE) so pressing Select opens the keyboard without stealing focus from your browser, search bar, or game.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Controls */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 space-y-5">
          <div>
            <span className="block text-xs font-semibold text-slate-800 mb-2">
              Keyboard Footprint
            </span>
            <div className="grid grid-cols-2 gap-2 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => onChange({ ...config, oskScale: 'compact' })}
                className={`rounded-md px-3 py-2 text-xs font-medium transition-colors ${
                  config.oskScale === 'compact'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Compact (460 × 196)
              </button>
              <button
                type="button"
                onClick={() => onChange({ ...config, oskScale: 'standard' })}
                className={`rounded-md px-3 py-2 text-xs font-medium transition-colors ${
                  config.oskScale === 'standard'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Standard (580 × 236)
              </button>
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-800 mb-2">
              Appearance Theme
            </span>
            <div className="grid grid-cols-2 gap-2 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => onChange({ ...config, oskTheme: 'dark' })}
                className={`rounded-md px-3 py-2 text-xs font-medium transition-colors ${
                  config.oskTheme === 'dark'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Dark Slate
              </button>
              <button
                type="button"
                onClick={() => onChange({ ...config, oskTheme: 'light' })}
                className={`rounded-md px-3 py-2 text-xs font-medium transition-colors ${
                  config.oskTheme === 'light'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Light Frosted
              </button>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold text-slate-800">
              <label htmlFor="osk-opacity">Window Opacity</label>
              <span className="font-mono tabular-nums text-slate-900">
                {Math.round(config.oskOpacity * 100)}%
              </span>
            </div>
            <input
              id="osk-opacity"
              type="range"
              min={0.75}
              max={1.0}
              step={0.01}
              value={config.oskOpacity}
              onChange={(e) => onChange({ ...config, oskOpacity: Number(e.target.value) })}
              className="mt-1.5 w-full accent-[#107C10]"
            />
          </div>

          <div className="space-y-3 border-t border-slate-100 pt-4">
            <label className="flex items-start justify-between gap-4 cursor-pointer">
              <div>
                <div className="text-xs font-semibold text-slate-800">
                  D-Pad Key Navigation
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  Move between keys with D-Pad and press A to type while keyboard is visible.
                </div>
              </div>
              <input
                type="checkbox"
                checked={config.oskDpadNav}
                onChange={(e) => onChange({ ...config, oskDpadNav: e.target.checked })}
                className="mt-0.5 h-4 w-4 rounded accent-[#107C10]"
              />
            </label>

            <label className="flex items-start justify-between gap-4 cursor-pointer">
              <div>
                <div className="text-xs font-semibold text-slate-800">
                  Auto-Hide After Enter
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  Automatically close the small keyboard immediately after pressing Enter.
                </div>
              </div>
              <input
                type="checkbox"
                checked={config.oskAutoHideOnEnter}
                onChange={(e) => onChange({ ...config, oskAutoHideOnEnter: e.target.checked })}
                className="mt-0.5 h-4 w-4 rounded accent-[#107C10]"
              />
            </label>
          </div>
        </div>

        {/* Right: Interactive Preview */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-slate-900 p-6 flex flex-col justify-between gap-5">
          <div>
            <div className="mb-2 flex items-center justify-between text-xs text-slate-400">
              <span>Live Typing Output Preview</span>
              <button
                type="button"
                onClick={() => setPreviewText('')}
                className="text-slate-300 hover:text-white"
              >
                Clear
              </button>
            </div>
            <textarea
              ref={previewRef}
              rows={3}
              value={previewText}
              onChange={(e) => setPreviewText(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 font-mono text-sm text-slate-100 focus:border-[#16A34A] focus:outline-none"
            />
          </div>

          <div className="flex justify-center py-2">
            <CompactOsk
              config={config}
              position={{ x: 0, y: 0 }}
              focusCell={{ row: 1, col: 4 }}
              shiftActive={shiftActive}
              symActive={symActive}
              onKeyTrigger={handleKeyTrigger}
              onClose={() => {}}
              draggable={false}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
