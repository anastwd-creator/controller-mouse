import { RotateCcw } from 'lucide-react';
import {
  ACTION_LABELS,
  ControllerBindings,
  ControllerConfig,
  DEFAULT_CONFIG,
  MouseOrSystemAction,
  PRESET_CONFIGS,
} from '../types/controller';

interface BindingsConfiguratorProps {
  config: ControllerConfig;
  onChange: (next: ControllerConfig) => void;
}

const BINDABLE_BUTTONS: { key: keyof ControllerBindings; label: string; hardwareHint: string }[] = [
  { key: 'Select', label: 'Select / View', hardwareHint: 'Two-squares button (left of Guide)' },
  { key: 'A', label: 'A Button', hardwareHint: 'Bottom face button' },
  { key: 'B', label: 'B Button', hardwareHint: 'Right face button' },
  { key: 'X', label: 'X Button', hardwareHint: 'Left face button' },
  { key: 'Y', label: 'Y Button', hardwareHint: 'Top face button' },
  { key: 'LB', label: 'Left Bumper (LB)', hardwareHint: 'Upper left shoulder' },
  { key: 'RB', label: 'Right Bumper (RB)', hardwareHint: 'Upper right shoulder' },
  { key: 'LT', label: 'Left Trigger (LT)', hardwareHint: 'Analog left trigger' },
  { key: 'RT', label: 'Right Trigger (RT)', hardwareHint: 'Analog right trigger' },
  { key: 'Start', label: 'Start / Menu', hardwareHint: 'Three-lines button (right of Guide)' },
  { key: 'LS', label: 'Left Stick Click (L3)', hardwareHint: 'Press left thumbstick' },
  { key: 'RS', label: 'Right Stick Click (R3)', hardwareHint: 'Press right thumbstick' },
];

const ACTION_OPTIONS = Object.entries(ACTION_LABELS) as [MouseOrSystemAction, string][];

export function BindingsConfigurator({ config, onChange }: BindingsConfiguratorProps) {
  const updateField = <K extends keyof ControllerConfig>(key: K, value: ControllerConfig[K]) => {
    onChange({ ...config, [key]: value });
  };

  const updateBinding = (btn: keyof ControllerBindings, action: MouseOrSystemAction) => {
    onChange({
      ...config,
      bindings: {
        ...config.bindings,
        [btn]: action,
      },
    });
  };

  // Build SVG response curve path
  const curvePoints: string[] = [];
  const W = 280;
  const H = 130;
  for (let i = 0; i <= 40; i++) {
    const raw = i / 40;
    let out = 0;
    if (raw > config.deadzone) {
      const norm = (raw - config.deadzone) / (1 - config.deadzone);
      out = Math.pow(norm, config.acceleration);
    }
    const px = 12 + raw * (W - 24);
    const py = H - 12 - out * (H - 24);
    curvePoints.push(`${i === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${py.toFixed(1)}`);
  }
  const deadzoneX = 12 + config.deadzone * (W - 24);

  return (
    <section aria-label="Mouse physics and button bindings" className="mx-auto max-w-[1440px] px-6 py-6">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Mouse Physics &amp; Controller Bindings
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Tune thumbstick sensitivity, radial deadzone, and button actions. Changes apply live in the Sandbox and exported Windows executable.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onChange(DEFAULT_CONFIG)}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset Defaults
        </button>
      </div>

      {/* Presets Strip */}
      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        {PRESET_CONFIGS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => onChange({ ...config, ...preset.apply })}
            className="rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors hover:border-[#107C10] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#107C10]"
          >
            <div className="text-sm font-semibold text-slate-900">{preset.name}</div>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">{preset.description}</p>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Stick Curve & Sliders */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Stick Response &amp; Deadzone
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Deadzone eliminates stick drift; acceleration curve gives fine micro-aim near center and fast traversal at full tilt.
          </p>

          {/* Response Curve Chart */}
          <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3">
            <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-32" role="img" aria-label="Stick sensitivity response curve">
              <line x1="12" y1={H - 12} x2={W - 12} y2={H - 12} stroke="#CBD5E1" strokeWidth="1" />
              <line x1="12" y1="12" x2="12" y2={H - 12} stroke="#CBD5E1" strokeWidth="1" />
              {/* Deadzone shaded region */}
              <rect
                x="12"
                y="12"
                width={Math.max(0, deadzoneX - 12)}
                height={H - 24}
                fill="#94A3B8"
                fillOpacity="0.16"
              />
              <line
                x1={deadzoneX}
                y1="12"
                x2={deadzoneX}
                y2={H - 12}
                stroke="#64748B"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
              <path d={curvePoints.join(' ')} fill="none" stroke="#107C10" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
            <div className="mt-1 flex justify-between text-[11px] text-slate-500 font-mono tabular-nums">
              <span>Deadzone: {Math.round(config.deadzone * 100)}%</span>
              <span>Exponent: {config.acceleration.toFixed(2)}</span>
              <span>Max: {config.sensitivity} px/tick</span>
            </div>
          </div>

          <div className="mt-5 space-y-4">
            <div>
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <label htmlFor="slider-sens">Cursor Speed</label>
                <span className="font-mono tabular-nums text-slate-900">{config.sensitivity} px</span>
              </div>
              <input
                id="slider-sens"
                type="range"
                min={4}
                max={28}
                step={1}
                value={config.sensitivity}
                onChange={(e) => updateField('sensitivity', Number(e.target.value))}
                className="mt-1.5 w-full accent-[#107C10]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <label htmlFor="slider-deadzone">Left Stick Deadzone</label>
                <span className="font-mono tabular-nums text-slate-900">
                  {Math.round(config.deadzone * 100)}%
                </span>
              </div>
              <input
                id="slider-deadzone"
                type="range"
                min={0.05}
                max={0.35}
                step={0.01}
                value={config.deadzone}
                onChange={(e) => updateField('deadzone', Number(e.target.value))}
                className="mt-1.5 w-full accent-[#107C10]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <label htmlFor="slider-accel">Acceleration Curve</label>
                <span className="font-mono tabular-nums text-slate-900">
                  {config.acceleration.toFixed(2)}×
                </span>
              </div>
              <input
                id="slider-accel"
                type="range"
                min={1.0}
                max={2.8}
                step={0.05}
                value={config.acceleration}
                onChange={(e) => updateField('acceleration', Number(e.target.value))}
                className="mt-1.5 w-full accent-[#107C10]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <label htmlFor="slider-prec">Precision Slow-Down (LT Hold)</label>
                <span className="font-mono tabular-nums text-slate-900">
                  {Math.round(config.precisionMultiplier * 100)}%
                </span>
              </div>
              <input
                id="slider-prec"
                type="range"
                min={0.15}
                max={0.65}
                step={0.05}
                value={config.precisionMultiplier}
                onChange={(e) => updateField('precisionMultiplier', Number(e.target.value))}
                className="mt-1.5 w-full accent-[#107C10]"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <label htmlFor="slider-scroll">Right Stick Scroll Speed</label>
                <span className="font-mono tabular-nums text-slate-900">{config.scrollSpeed}</span>
              </div>
              <input
                id="slider-scroll"
                type="range"
                min={1}
                max={12}
                step={1}
                value={config.scrollSpeed}
                onChange={(e) => updateField('scrollSpeed', Number(e.target.value))}
                className="mt-1.5 w-full accent-[#107C10]"
              />
            </div>

            <label className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs font-medium text-slate-700 cursor-pointer">
              <span>Invert Right Stick Scroll Direction</span>
              <input
                type="checkbox"
                checked={config.invertScroll}
                onChange={(e) => updateField('invertScroll', e.target.checked)}
                className="h-4 w-4 rounded accent-[#107C10]"
              />
            </label>
          </div>
        </div>

        {/* Right: Button Mappings Table */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Controller Button Actions
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Assign any Xbox controller input to mouse clicks, keyboard shortcuts, or toggling the On-Screen Keyboard.
          </p>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-2.5 pr-4">Xbox Input</th>
                  <th className="py-2.5 pr-4">Location</th>
                  <th className="py-2.5 text-right">Windows Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {BINDABLE_BUTTONS.map(({ key, label, hardwareHint }) => (
                  <tr key={key} className="hover:bg-slate-50/70">
                    <td className="py-2.5 pr-4 font-medium text-slate-900 whitespace-nowrap">
                      {label}
                    </td>
                    <td className="py-2.5 pr-4 text-xs text-slate-500">
                      {hardwareHint}
                    </td>
                    <td className="py-2.5 text-right">
                      <select
                        aria-label={`Action for ${label}`}
                        value={config.bindings[key]}
                        onChange={(e) =>
                          updateBinding(key, e.target.value as MouseOrSystemAction)
                        }
                        className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-[#107C10] focus:outline-none focus:ring-1 focus:ring-[#107C10]"
                      >
                        {ACTION_OPTIONS.map(([val, text]) => (
                          <option key={val} value={val}>
                            {text}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
