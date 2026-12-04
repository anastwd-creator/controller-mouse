import { useEffect, useRef, useState } from 'react';
import { GamepadSnapshot, XboxButtonId } from '../types/controller';

const EMPTY_BUTTONS: Record<XboxButtonId, boolean> = {
  A: false,
  B: false,
  X: false,
  Y: false,
  LB: false,
  RB: false,
  LT: false,
  RT: false,
  Select: false,
  Start: false,
  LS: false,
  RS: false,
  DPadUp: false,
  DPadDown: false,
  DPadLeft: false,
  DPadRight: false,
};

// Standard W3C Gamepad API mapping for Xbox controllers
const BUTTON_INDEX_MAP: [number, XboxButtonId][] = [
  [0, 'A'],
  [1, 'B'],
  [2, 'X'],
  [3, 'Y'],
  [4, 'LB'],
  [5, 'RB'],
  [6, 'LT'],
  [7, 'RT'],
  [8, 'Select'],
  [9, 'Start'],
  [10, 'LS'],
  [11, 'RS'],
  [12, 'DPadUp'],
  [13, 'DPadDown'],
  [14, 'DPadLeft'],
  [15, 'DPadRight'],
];

export function applyStickResponseCurve(
  rawX: number,
  rawY: number,
  deadzone: number,
  acceleration: number
): { x: number; y: number; magnitude: number } {
  const mag = Math.hypot(rawX, rawY);
  if (mag <= deadzone || mag === 0) {
    return { x: 0, y: 0, magnitude: 0 };
  }
  const normalized = Math.min(1, (mag - deadzone) / (1 - deadzone));
  const curved = Math.pow(normalized, acceleration);
  const scale = curved / mag;
  return {
    x: rawX * scale,
    y: rawY * scale,
    magnitude: curved,
  };
}

export interface VirtualGamepadInput {
  lx: number;
  ly: number;
  rx: number;
  ry: number;
  buttons: Partial<Record<XboxButtonId, boolean>>;
}

export function useXboxController(
  virtualInput: VirtualGamepadInput,
  onTick: (
    snapshot: GamepadSnapshot,
    justPressed: Partial<Record<XboxButtonId, boolean>>,
    justReleased: Partial<Record<XboxButtonId, boolean>>,
    dtMs: number
  ) => void
) {
  const [snapshot, setSnapshot] = useState<GamepadSnapshot>({
    connected: false,
    controllerName: 'No physical controller detected',
    lx: 0,
    ly: 0,
    rx: 0,
    ry: 0,
    lt: 0,
    rt: 0,
    buttons: { ...EMPTY_BUTTONS },
  });

  const virtualRef = useRef(virtualInput);
  virtualRef.current = virtualInput;

  const onTickRef = useRef(onTick);
  onTickRef.current = onTick;

  const prevButtonsRef = useRef<Record<XboxButtonId, boolean>>({ ...EMPTY_BUTTONS });
  const lastUiSyncRef = useRef<number>(0);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const handleGamepadEvent = () => {
      // Force immediate detection on connect/disconnect
      lastUiSyncRef.current = 0;
    };

    window.addEventListener('gamepadconnected', handleGamepadEvent);
    window.addEventListener('gamepaddisconnected', handleGamepadEvent);

    const loop = (now: number) => {
      const dtMs = Math.min(48, Math.max(4, now - lastTime));
      lastTime = now;

      let gamepads: (Gamepad | null)[] = [];
      try {
        gamepads = navigator.getGamepads ? Array.from(navigator.getGamepads()) : [];
      } catch {
        gamepads = [];
      }
      let activePad: Gamepad | null = null;
      for (let i = 0; i < gamepads.length; i++) {
        const gp = gamepads[i];
        if (gp && gp.connected) {
          activePad = gp;
          break;
        }
      }

      const v = virtualRef.current;
      const mergedButtons: Record<XboxButtonId, boolean> = { ...EMPTY_BUTTONS };

      let lx = v.lx;
      let ly = v.ly;
      let rx = v.rx;
      let ry = v.ry;
      let lt = v.buttons.LT ? 1 : 0;
      let rt = v.buttons.RT ? 1 : 0;

      if (activePad) {
        const rawLx = activePad.axes[0] ?? 0;
        const rawLy = activePad.axes[1] ?? 0;
        const rawRx = activePad.axes[2] ?? 0;
        const rawRy = activePad.axes[3] ?? 0;

        if (Math.abs(rawLx) > Math.abs(lx)) lx = rawLx;
        if (Math.abs(rawLy) > Math.abs(ly)) ly = rawLy;
        if (Math.abs(rawRx) > Math.abs(rx)) rx = rawRx;
        if (Math.abs(rawRy) > Math.abs(ry)) ry = rawRy;

        for (const [idx, btnId] of BUTTON_INDEX_MAP) {
          const b = activePad.buttons[idx];
          if (b && (b.pressed || b.value > 0.35)) {
            mergedButtons[btnId] = true;
          }
        }
        if (activePad.buttons[6]) {
          lt = Math.max(lt, activePad.buttons[6].value);
        }
        if (activePad.buttons[7]) {
          rt = Math.max(rt, activePad.buttons[7].value);
        }
      }

      // Merge virtual controller buttons
      (Object.keys(v.buttons) as XboxButtonId[]).forEach((key) => {
        if (v.buttons[key]) {
          mergedButtons[key] = true;
        }
      });

      const justPressed: Partial<Record<XboxButtonId, boolean>> = {};
      const justReleased: Partial<Record<XboxButtonId, boolean>> = {};
      let buttonChanged = false;

      (Object.keys(mergedButtons) as XboxButtonId[]).forEach((btn) => {
        const prev = prevButtonsRef.current[btn];
        const curr = mergedButtons[btn];
        if (curr && !prev) {
          justPressed[btn] = true;
          buttonChanged = true;
        } else if (!curr && prev) {
          justReleased[btn] = true;
          buttonChanged = true;
        }
        prevButtonsRef.current[btn] = curr;
      });

      const nextSnapshot: GamepadSnapshot = {
        connected: Boolean(activePad),
        controllerName: activePad ? activePad.id : 'No physical controller detected',
        lx,
        ly,
        rx,
        ry,
        lt,
        rt,
        buttons: mergedButtons,
      };

      onTickRef.current(nextSnapshot, justPressed, justReleased, dtMs);

      // Throttle React state updates for telemetry display to ~30fps unless button state changed
      if (buttonChanged || now - lastUiSyncRef.current > 33) {
        lastUiSyncRef.current = now;
        setSnapshot(nextSnapshot);
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('gamepadconnected', handleGamepadEvent);
      window.removeEventListener('gamepaddisconnected', handleGamepadEvent);
    };
  }, []);

  return snapshot;
}
