export type XboxButtonId =
  | 'A'
  | 'B'
  | 'X'
  | 'Y'
  | 'LB'
  | 'RB'
  | 'LT'
  | 'RT'
  | 'Select'
  | 'Start'
  | 'LS'
  | 'RS'
  | 'DPadUp'
  | 'DPadDown'
  | 'DPadLeft'
  | 'DPadRight';

export type MouseOrSystemAction =
  | 'left_click'
  | 'right_click'
  | 'middle_click'
  | 'toggle_osk'
  | 'precision_hold'
  | 'drag_toggle'
  | 'browser_back'
  | 'browser_forward'
  | 'win_start'
  | 'enter_key'
  | 'backspace_key'
  | 'none';

export interface ControllerBindings {
  A: MouseOrSystemAction;
  B: MouseOrSystemAction;
  X: MouseOrSystemAction;
  Y: MouseOrSystemAction;
  LB: MouseOrSystemAction;
  RB: MouseOrSystemAction;
  LT: MouseOrSystemAction;
  RT: MouseOrSystemAction;
  Select: MouseOrSystemAction;
  Start: MouseOrSystemAction;
  LS: MouseOrSystemAction;
  RS: MouseOrSystemAction;
}

export interface ControllerConfig {
  sensitivity: number; // Max px per 16ms tick (4 - 28)
  acceleration: number; // Curve exponent (1.0 - 2.8)
  deadzone: number; // Radial deadzone (0.05 - 0.35)
  scrollSpeed: number; // Right stick scroll multiplier (1 - 12)
  precisionMultiplier: number; // Speed factor when LT precision is held (0.15 - 0.65)
  invertScroll: boolean;
  oskScale: 'compact' | 'standard';
  oskTheme: 'dark' | 'light';
  oskOpacity: number; // 0.75 - 1.0
  oskDpadNav: boolean; // Allow D-Pad + A/X/Y when keyboard is visible
  oskAutoHideOnEnter: boolean;
  bindings: ControllerBindings;
}

export interface GamepadSnapshot {
  connected: boolean;
  controllerName: string;
  lx: number;
  ly: number;
  rx: number;
  ry: number;
  lt: number;
  rt: number;
  buttons: Record<XboxButtonId, boolean>;
}

export const ACTION_LABELS: Record<MouseOrSystemAction, string> = {
  left_click: 'Left Click',
  right_click: 'Right Click',
  middle_click: 'Middle Click',
  toggle_osk: 'Toggle On-Screen Keyboard',
  precision_hold: 'Precision Slow-Down (Hold)',
  drag_toggle: 'Hold / Release Drag',
  browser_back: 'Browser Back',
  browser_forward: 'Browser Forward',
  win_start: 'Windows Start Menu',
  enter_key: 'Enter Key',
  backspace_key: 'Backspace Key',
  none: 'Unassigned',
};

export const DEFAULT_CONFIG: ControllerConfig = {
  sensitivity: 14,
  acceleration: 1.75,
  deadzone: 0.14,
  scrollSpeed: 5,
  precisionMultiplier: 0.35,
  invertScroll: false,
  oskScale: 'compact',
  oskTheme: 'dark',
  oskOpacity: 0.94,
  oskDpadNav: true,
  oskAutoHideOnEnter: false,
  bindings: {
    A: 'left_click',
    B: 'right_click',
    X: 'middle_click',
    Y: 'enter_key',
    LB: 'browser_back',
    RB: 'browser_forward',
    LT: 'precision_hold',
    RT: 'drag_toggle',
    Select: 'toggle_osk',
    Start: 'win_start',
    LS: 'none',
    RS: 'backspace_key',
  },
};

export const PRESET_CONFIGS: {
  id: string;
  name: string;
  description: string;
  apply: Partial<ControllerConfig>;
}[] = [
  {
    id: 'couch',
    name: 'Couch Desktop',
    description: 'Balanced cursor speed with responsive curve and Select-triggered mini keyboard.',
    apply: {
      sensitivity: 14,
      acceleration: 1.75,
      deadzone: 0.14,
      scrollSpeed: 5,
      precisionMultiplier: 0.35,
      oskScale: 'compact',
    },
  },
  {
    id: 'precision',
    name: 'Precision Editing',
    description: 'Lower peak speed and steeper curve for fine UI targets and small buttons.',
    apply: {
      sensitivity: 10,
      acceleration: 2.2,
      deadzone: 0.12,
      scrollSpeed: 4,
      precisionMultiplier: 0.25,
      oskScale: 'compact',
    },
  },
  {
    id: 'fast',
    name: 'Multi-Monitor Sweep',
    description: 'Fast cursor travel across wide 4K or dual-screen Windows setups.',
    apply: {
      sensitivity: 22,
      acceleration: 1.6,
      deadzone: 0.15,
      scrollSpeed: 8,
      precisionMultiplier: 0.3,
      oskScale: 'standard',
    },
  },
];
