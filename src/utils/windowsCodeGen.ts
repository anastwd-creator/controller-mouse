import { ControllerConfig, MouseOrSystemAction, XboxButtonId } from '../types/controller';

function mapActionToCsEnum(action: MouseOrSystemAction): string {
  switch (action) {
    case 'left_click':
      return 'PadAction.LeftClick';
    case 'right_click':
      return 'PadAction.RightClick';
    case 'middle_click':
      return 'PadAction.MiddleClick';
    case 'toggle_osk':
      return 'PadAction.ToggleOsk';
    case 'precision_hold':
      return 'PadAction.PrecisionHold';
    case 'drag_toggle':
      return 'PadAction.DragToggle';
    case 'browser_back':
      return 'PadAction.BrowserBack';
    case 'browser_forward':
      return 'PadAction.BrowserForward';
    case 'win_start':
      return 'PadAction.WinStart';
    case 'enter_key':
      return 'PadAction.EnterKey';
    case 'backspace_key':
      return 'PadAction.BackspaceKey';
    default:
      return 'PadAction.None';
  }
}

function mapActionToPyStr(action: MouseOrSystemAction): string {
  return `"${action}"`;
}

export function generatePadMouseCSharp(config: ControllerConfig): string {
  const oskWidth = config.oskScale === 'compact' ? 460 : 580;
  const oskHeight = config.oskScale === 'compact' ? 196 : 236;
  const isDark = config.oskTheme === 'dark';

  const bgHex = isDark ? '18, 22, 31' : '248, 250, 252';
  const keyHex = isDark ? '34, 41, 56' : '255, 255, 255';
  const keyAltHex = isDark ? '26, 32, 44' : '226, 232, 240';
  const fgHex = isDark ? '241, 245, 249' : '15, 23, 42';
  const borderHex = isDark ? '55, 65, 81' : '203, 213, 225';

  const b = config.bindings;

  return `// PadMouse — Native Windows Xbox Controller Mouse & Compact On-Screen Keyboard
// Generated with your custom settings. Compiles directly using Windows built-in csc.exe (no external SDKs needed).
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Runtime.InteropServices;
using System.Windows.Forms;

namespace PadMouse
{
    public enum PadAction
    {
        None,
        LeftClick,
        RightClick,
        MiddleClick,
        ToggleOsk,
        PrecisionHold,
        DragToggle,
        BrowserBack,
        BrowserForward,
        WinStart,
        EnterKey,
        BackspaceKey
    }

    internal static class NativeMethods
    {
        // XInput bitmasks
        public const ushort XINPUT_GAMEPAD_DPAD_UP = 0x0001;
        public const ushort XINPUT_GAMEPAD_DPAD_DOWN = 0x0002;
        public const ushort XINPUT_GAMEPAD_DPAD_LEFT = 0x0004;
        public const ushort XINPUT_GAMEPAD_DPAD_RIGHT = 0x0008;
        public const ushort XINPUT_GAMEPAD_START = 0x0010;
        public const ushort XINPUT_GAMEPAD_BACK = 0x0020; // Select / View button
        public const ushort XINPUT_GAMEPAD_LEFT_THUMB = 0x0040;
        public const ushort XINPUT_GAMEPAD_RIGHT_THUMB = 0x0080;
        public const ushort XINPUT_GAMEPAD_LEFT_SHOULDER = 0x0100;
        public const ushort XINPUT_GAMEPAD_RIGHT_SHOULDER = 0x0200;
        public const ushort XINPUT_GAMEPAD_A = 0x1000;
        public const ushort XINPUT_GAMEPAD_B = 0x2000;
        public const ushort XINPUT_GAMEPAD_X = 0x4000;
        public const ushort XINPUT_GAMEPAD_Y = 0x8000;

        [StructLayout(LayoutKind.Sequential)]
        public struct XINPUT_GAMEPAD
        {
            public ushort wButtons;
            public byte bLeftTrigger;
            public byte bRightTrigger;
            public short sThumbLX;
            public short sThumbLY;
            public short sThumbRX;
            public short sThumbRY;
        }

        [StructLayout(LayoutKind.Sequential)]
        public struct XINPUT_STATE
        {
            public uint dwPacketNumber;
            public XINPUT_GAMEPAD Gamepad;
        }

        [DllImport("xinput1_4.dll", EntryPoint = "XInputGetState")]
        private static extern uint XInputGetState14(uint dwUserIndex, ref XINPUT_STATE pState);

        [DllImport("xinput9_1_0.dll", EntryPoint = "XInputGetState")]
        private static extern uint XInputGetState910(uint dwUserIndex, ref XINPUT_STATE pState);

        [DllImport("xinput1_3.dll", EntryPoint = "XInputGetState")]
        private static extern uint XInputGetState13(uint dwUserIndex, ref XINPUT_STATE pState);

        private static int _xinputMode = 0;

        public static bool TryGetXInputState(uint userIndex, out XINPUT_STATE state)
        {
            state = new XINPUT_STATE();
            if (_xinputMode == 0 || _xinputMode == 1)
            {
                try { uint r = XInputGetState14(userIndex, ref state); _xinputMode = 1; return r == 0; }
                catch (DllNotFoundException) { _xinputMode = 2; }
            }
            if (_xinputMode == 2)
            {
                try { uint r = XInputGetState910(userIndex, ref state); return r == 0; }
                catch (DllNotFoundException) { _xinputMode = 3; }
            }
            if (_xinputMode == 3)
            {
                try { uint r = XInputGetState13(userIndex, ref state); return r == 0; }
                catch (DllNotFoundException) { _xinputMode = -1; }
            }
            return false;
        }

        // SendInput structures
        public const uint INPUT_MOUSE = 0;
        public const uint INPUT_KEYBOARD = 1;

        public const uint MOUSEEVENTF_MOVE = 0x0001;
        public const uint MOUSEEVENTF_LEFTDOWN = 0x0002;
        public const uint MOUSEEVENTF_LEFTUP = 0x0004;
        public const uint MOUSEEVENTF_RIGHTDOWN = 0x0008;
        public const uint MOUSEEVENTF_RIGHTUP = 0x0010;
        public const uint MOUSEEVENTF_MIDDLEDOWN = 0x0020;
        public const uint MOUSEEVENTF_MIDDLEUP = 0x0040;
        public const uint MOUSEEVENTF_WHEEL = 0x0800;
        public const uint MOUSEEVENTF_HWHEEL = 0x1000;

        public const uint KEYEVENTF_EXTENDEDKEY = 0x0001;
        public const uint KEYEVENTF_KEYUP = 0x0002;
        public const uint KEYEVENTF_UNICODE = 0x0004;

        [StructLayout(LayoutKind.Sequential)]
        public struct MOUSEINPUT
        {
            public int dx;
            public int dy;
            public uint mouseData;
            public uint dwFlags;
            public uint time;
            public IntPtr dwExtraInfo;
        }

        [StructLayout(LayoutKind.Sequential)]
        public struct KEYBDINPUT
        {
            public ushort wVk;
            public ushort wScan;
            public uint dwFlags;
            public uint time;
            public IntPtr dwExtraInfo;
        }

        [StructLayout(LayoutKind.Sequential)]
        public struct HARDWAREINPUT
        {
            public uint uMsg;
            public ushort wParamL;
            public ushort wParamH;
        }

        [StructLayout(LayoutKind.Explicit)]
        public struct InputUnion
        {
            [FieldOffset(0)] public MOUSEINPUT mi;
            [FieldOffset(0)] public KEYBDINPUT ki;
            [FieldOffset(0)] public HARDWAREINPUT hi;
        }

        [StructLayout(LayoutKind.Sequential)]
        public struct INPUT
        {
            public uint type;
            public InputUnion U;
        }

        [DllImport("user32.dll", SetLastError = true)]
        public static extern uint SendInput(uint nInputs, INPUT[] pInputs, int cbSize);

        [DllImport("user32.dll")]
        public static extern bool ReleaseCapture();

        [DllImport("user32.dll")]
        public static extern IntPtr SendMessage(IntPtr hWnd, int Msg, int wParam, int lParam);

        public static void SendMouseMove(int dx, int dy)
        {
            if (dx == 0 && dy == 0) return;
            INPUT[] inputs = new INPUT[1];
            inputs[0].type = INPUT_MOUSE;
            inputs[0].U.mi.dx = dx;
            inputs[0].U.mi.dy = dy;
            inputs[0].U.mi.dwFlags = MOUSEEVENTF_MOVE;
            SendInput(1, inputs, Marshal.SizeOf(typeof(INPUT)));
        }

        public static void SendMouseFlag(uint flag, int mouseData = 0)
        {
            INPUT[] inputs = new INPUT[1];
            inputs[0].type = INPUT_MOUSE;
            inputs[0].U.mi.dwFlags = flag;
            inputs[0].U.mi.mouseData = unchecked((uint)mouseData);
            SendInput(1, inputs, Marshal.SizeOf(typeof(INPUT)));
        }

        public static void SendVirtualKey(ushort vk)
        {
            uint ext = (vk >= 0x25 && vk <= 0x28) ? KEYEVENTF_EXTENDEDKEY : 0;
            INPUT[] inputs = new INPUT[2];
            inputs[0].type = INPUT_KEYBOARD;
            inputs[0].U.ki.wVk = vk;
            inputs[0].U.ki.dwFlags = ext;
            inputs[1].type = INPUT_KEYBOARD;
            inputs[1].U.ki.wVk = vk;
            inputs[1].U.ki.dwFlags = ext | KEYEVENTF_KEYUP;
            SendInput(2, inputs, Marshal.SizeOf(typeof(INPUT)));
        }

        public static void SendUnicodeChar(char ch)
        {
            INPUT[] inputs = new INPUT[2];
            inputs[0].type = INPUT_KEYBOARD;
            inputs[0].U.ki.wVk = 0;
            inputs[0].U.ki.wScan = ch;
            inputs[0].U.ki.dwFlags = KEYEVENTF_UNICODE;

            inputs[1].type = INPUT_KEYBOARD;
            inputs[1].U.ki.wVk = 0;
            inputs[1].U.ki.wScan = ch;
            inputs[1].U.ki.dwFlags = KEYEVENTF_UNICODE | KEYEVENTF_KEYUP;
            SendInput(2, inputs, Marshal.SizeOf(typeof(INPUT)));
        }
    }

    public sealed class OskForm : Form
    {
        private class KeyDef
        {
            public string Label;
            public string ShiftLabel;
            public string SymLabel;
            public string ActionType; // "char", "vk", "shift", "sym", "close"
            public ushort Vk;
            public float Weight;
            public Button Btn;
        }

        private readonly List<List<KeyDef>> _rows = new List<List<KeyDef>>();
        private bool _shiftActive = false;
        private bool _symActive = false;
        private int _focusRow = 1;
        private int _focusCol = 4;
        private readonly bool _autoHideOnEnter = ${config.oskAutoHideOnEnter ? 'true' : 'false'};

        private readonly Color _bgColor = Color.FromArgb(${bgHex});
        private readonly Color _keyColor = Color.FromArgb(${keyHex});
        private readonly Color _keyAltColor = Color.FromArgb(${keyAltHex});
        private readonly Color _fgColor = Color.FromArgb(${fgHex});
        private readonly Color _borderColor = Color.FromArgb(${borderHex});
        private readonly Color _accentColor = Color.FromArgb(16, 124, 16);

        public OskForm()
        {
            FormBorderStyle = FormBorderStyle.None;
            TopMost = true;
            ShowInTaskbar = false;
            StartPosition = FormStartPosition.Manual;
            Size = new Size(${oskWidth}, ${oskHeight});
            BackColor = _bgColor;
            Opacity = ${config.oskOpacity.toFixed(2)};
            DoubleBuffered = true;

            Rectangle area = Screen.PrimaryScreen.WorkingArea;
            Location = new Point(
                area.Left + (area.Width - Width) / 2,
                area.Bottom - Height - 28
            );

            BuildLayout();
            RefreshKeyLabels();
        }

        protected override bool ShowWithoutActivation
        {
            get { return true; }
        }

        protected override CreateParams CreateParams
        {
            get
            {
                CreateParams cp = base.CreateParams;
                // WS_EX_NOACTIVATE | WS_EX_TOPMOST | WS_EX_TOOLWINDOW
                cp.ExStyle |= 0x08000000 | 0x00000008 | 0x00000080;
                return cp;
            }
        }

        private void BuildLayout()
        {
            Panel header = new Panel
            {
                Dock = DockStyle.Top,
                Height = 26,
                BackColor = _keyAltColor,
                Cursor = Cursors.SizeAll
            };
            header.MouseDown += (s, e) =>
            {
                if (e.Button == MouseButtons.Left)
                {
                    NativeMethods.ReleaseCapture();
                    NativeMethods.SendMessage(Handle, 0xA1, 0x2, 0);
                }
            };

            Label title = new Label
            {
                Text = "PadMouse Keyboard  ·  Select to Hide  ·  Drag to Move",
                ForeColor = _fgColor,
                Font = new Font("Segoe UI", 8.2f, FontStyle.Regular),
                AutoSize = false,
                Dock = DockStyle.Fill,
                TextAlign = ContentAlignment.MiddleLeft,
                Padding = new Padding(8, 0, 0, 0)
            };
            title.MouseDown += (s, e) =>
            {
                if (e.Button == MouseButtons.Left)
                {
                    NativeMethods.ReleaseCapture();
                    NativeMethods.SendMessage(Handle, 0xA1, 0x2, 0);
                }
            };

            Button closeBtn = new Button
            {
                Text = "×",
                Dock = DockStyle.Right,
                Width = 30,
                FlatStyle = FlatStyle.Flat,
                ForeColor = _fgColor,
                BackColor = _keyAltColor,
                Font = new Font("Segoe UI", 10f, FontStyle.Bold),
                TabStop = false
            };
            closeBtn.FlatAppearance.BorderSize = 0;
            closeBtn.Click += (s, e) => Hide();

            header.Controls.Add(title);
            header.Controls.Add(closeBtn);
            Controls.Add(header);

            _rows.Add(new List<KeyDef>
            {
                CharKey("q", "Q", "1"), CharKey("w", "W", "2"), CharKey("e", "E", "3"),
                CharKey("r", "R", "4"), CharKey("t", "T", "5"), CharKey("y", "Y", "6"),
                CharKey("u", "U", "7"), CharKey("i", "I", "8"), CharKey("o", "O", "9"),
                CharKey("p", "P", "0"), VkKey("⌫", 0x08, 1.35f)
            });

            _rows.Add(new List<KeyDef>
            {
                CharKey("a", "A", "!"), CharKey("s", "S", "@"), CharKey("d", "D", "#"),
                CharKey("f", "F", "$"), CharKey("g", "G", "%"), CharKey("h", "H", "^"),
                CharKey("j", "J", "&"), CharKey("k", "K", "*"), CharKey("l", "L", "("),
                CharKey("'", "\\"", ")"), VkKey("Enter", 0x0D, 1.45f)
            });

            _rows.Add(new List<KeyDef>
            {
                SpecialKey("Shift", "shift", 1.35f),
                CharKey("z", "Z", "-"), CharKey("x", "X", "_"), CharKey("c", "C", "="),
                CharKey("v", "V", "+"), CharKey("b", "B", "/"), CharKey("n", "N", ":"),
                CharKey("m", "M", ";"), CharKey(",", "<", "["), CharKey(".", ">", "]"),
                CharKey("/", "?", "\\\\")
            });

            _rows.Add(new List<KeyDef>
            {
                SpecialKey("123", "sym", 1.2f),
                VkKey("Tab", 0x09, 1.0f),
                VkKey("Space", 0x20, 2.9f),
                VkKey("←", 0x25, 0.95f),
                VkKey("↑", 0x26, 0.95f),
                VkKey("↓", 0x28, 0.95f),
                VkKey("→", 0x27, 0.95f),
                VkKey("Esc", 0x1B, 1.0f),
                SpecialKey("Hide", "close", 1.1f)
            });

            int top = 30;
            int padX = 6;
            int gap = 4;
            int usableW = Width - padX * 2;
            int rowH = (Height - top - 8 - gap * (_rows.Count - 1)) / _rows.Count;

            for (int r = 0; r < _rows.Count; r++)
            {
                List<KeyDef> row = _rows[r];
                float totalWeight = 0f;
                foreach (KeyDef k in row) totalWeight += k.Weight;

                float xCursor = padX;
                int totalGap = gap * (row.Count - 1);
                float unitW = (usableW - totalGap) / totalWeight;

                for (int c = 0; c < row.Count; c++)
                {
                    KeyDef kd = row[c];
                    int btnW = (int)Math.Round(kd.Weight * unitW);
                    Button btn = new Button
                    {
                        Bounds = new Rectangle((int)Math.Round(xCursor), top + r * (rowH + gap), btnW, rowH),
                        FlatStyle = FlatStyle.Flat,
                        BackColor = kd.ActionType == "char" ? _keyColor : _keyAltColor,
                        ForeColor = _fgColor,
                        Font = new Font("Segoe UI", kd.Label.Length > 2 ? 8.5f : 10f, FontStyle.Regular),
                        TabStop = false,
                        UseMnemonic = false
                    };
                    btn.FlatAppearance.BorderColor = _borderColor;
                    btn.FlatAppearance.BorderSize = 1;

                    KeyDef captured = kd;
                    int rr = r, cc = c;
                    btn.Click += (s, e) =>
                    {
                        _focusRow = rr;
                        _focusCol = cc;
                        TriggerKey(captured);
                        RefreshKeyLabels();
                    };

                    kd.Btn = btn;
                    Controls.Add(btn);
                    xCursor += btnW + gap;
                }
            }
        }

        private static KeyDef CharKey(string lower, string upper, string sym)
        {
            return new KeyDef
            {
                Label = lower,
                ShiftLabel = upper,
                SymLabel = sym,
                ActionType = "char",
                Weight = 1.0f
            };
        }

        private static KeyDef VkKey(string label, ushort vk, float weight)
        {
            return new KeyDef
            {
                Label = label,
                ShiftLabel = label,
                SymLabel = label,
                ActionType = "vk",
                Vk = vk,
                Weight = weight
            };
        }

        private static KeyDef SpecialKey(string label, string actionType, float weight)
        {
            return new KeyDef
            {
                Label = label,
                ShiftLabel = label,
                SymLabel = label,
                ActionType = actionType,
                Weight = weight
            };
        }

        public void MoveDpadFocus(int dRow, int dCol)
        {
            _focusRow = (_focusRow + dRow + _rows.Count) % _rows.Count;
            int colCount = _rows[_focusRow].Count;
            if (_focusCol >= colCount) _focusCol = colCount - 1;
            _focusCol = (_focusCol + dCol + colCount) % colCount;
            RefreshKeyLabels();
        }

        public void ActivateFocusedKey()
        {
            if (_focusRow >= 0 && _focusRow < _rows.Count && _focusCol >= 0 && _focusCol < _rows[_focusRow].Count)
            {
                TriggerKey(_rows[_focusRow][_focusCol]);
                RefreshKeyLabels();
            }
        }

        private void TriggerKey(KeyDef kd)
        {
            if (kd.ActionType == "shift")
            {
                _shiftActive = !_shiftActive;
                return;
            }
            if (kd.ActionType == "sym")
            {
                _symActive = !_symActive;
                return;
            }
            if (kd.ActionType == "close")
            {
                Hide();
                return;
            }
            if (kd.ActionType == "vk")
            {
                NativeMethods.SendVirtualKey(kd.Vk);
                if (kd.Vk == 0x0D && _autoHideOnEnter)
                {
                    Hide();
                }
                return;
            }
            if (kd.ActionType == "char")
            {
                string txt = _symActive ? kd.SymLabel : (_shiftActive ? kd.ShiftLabel : kd.Label);
                if (!string.IsNullOrEmpty(txt))
                {
                    NativeMethods.SendUnicodeChar(txt[0]);
                }
                if (_shiftActive) _shiftActive = false;
            }
        }

        private void RefreshKeyLabels()
        {
            for (int r = 0; r < _rows.Count; r++)
            {
                for (int c = 0; c < _rows[r].Count; c++)
                {
                    KeyDef kd = _rows[r][c];
                    if (kd.ActionType == "char")
                    {
                        kd.Btn.Text = _symActive ? kd.SymLabel : (_shiftActive ? kd.ShiftLabel : kd.Label);
                    }
                    else if (kd.ActionType == "sym")
                    {
                        kd.Btn.Text = _symActive ? "ABC" : "123";
                    }
                    else
                    {
                        kd.Btn.Text = kd.Label;
                    }

                    bool isToggleOn = (kd.ActionType == "shift" && _shiftActive) || (kd.ActionType == "sym" && _symActive);
                    bool isDpadFocus = ${config.oskDpadNav ? 'true' : 'false'} && (r == _focusRow && c == _focusCol);

                    if (isToggleOn)
                    {
                        kd.Btn.BackColor = _accentColor;
                        kd.Btn.ForeColor = Color.White;
                    }
                    else
                    {
                        kd.Btn.BackColor = kd.ActionType == "char" ? _keyColor : _keyAltColor;
                        kd.Btn.ForeColor = _fgColor;
                    }

                    kd.Btn.FlatAppearance.BorderColor = isDpadFocus ? _accentColor : _borderColor;
                    kd.Btn.FlatAppearance.BorderSize = isDpadFocus ? 2 : 1;
                }
            }
        }
    }

    public sealed class PadMouseContext : ApplicationContext
    {
        private readonly NotifyIcon _trayIcon;
        private readonly Timer _pollTimer;
        private readonly OskForm _osk;

        // Configured physics
        private readonly float _sensitivity = ${config.sensitivity.toFixed(2)}f;
        private readonly float _acceleration = ${config.acceleration.toFixed(2)}f;
        private readonly float _deadzone = ${config.deadzone.toFixed(2)}f;
        private readonly float _scrollSpeed = ${config.scrollSpeed.toFixed(2)}f;
        private readonly float _precisionMult = ${config.precisionMultiplier.toFixed(2)}f;
        private readonly bool _invertScroll = ${config.invertScroll ? 'true' : 'false'};
        private readonly bool _oskDpadNav = ${config.oskDpadNav ? 'true' : 'false'};

        // Button bindings
        private readonly Dictionary<ushort, PadAction> _buttonMap = new Dictionary<ushort, PadAction>
        {
            { NativeMethods.XINPUT_GAMEPAD_A, ${mapActionToCsEnum(b.A)} },
            { NativeMethods.XINPUT_GAMEPAD_B, ${mapActionToCsEnum(b.B)} },
            { NativeMethods.XINPUT_GAMEPAD_X, ${mapActionToCsEnum(b.X)} },
            { NativeMethods.XINPUT_GAMEPAD_Y, ${mapActionToCsEnum(b.Y)} },
            { NativeMethods.XINPUT_GAMEPAD_LEFT_SHOULDER, ${mapActionToCsEnum(b.LB)} },
            { NativeMethods.XINPUT_GAMEPAD_RIGHT_SHOULDER, ${mapActionToCsEnum(b.RB)} },
            { NativeMethods.XINPUT_GAMEPAD_BACK, ${mapActionToCsEnum(b.Select)} },
            { NativeMethods.XINPUT_GAMEPAD_START, ${mapActionToCsEnum(b.Start)} },
            { NativeMethods.XINPUT_GAMEPAD_LEFT_THUMB, ${mapActionToCsEnum(b.LS)} },
            { NativeMethods.XINPUT_GAMEPAD_RIGHT_THUMB, ${mapActionToCsEnum(b.RS)} }
        };
        private readonly PadAction _ltAction = ${mapActionToCsEnum(b.LT)};
        private readonly PadAction _rtAction = ${mapActionToCsEnum(b.RT)};

        private bool _paused = false;
        private bool _dragLocked = false;
        private ushort _prevButtons = 0;
        private bool _prevLt = false;
        private bool _prevRt = false;
        private float _accumX = 0f;
        private float _accumY = 0f;
        private float _accumScrollY = 0f;

        public PadMouseContext()
        {
            _osk = new OskForm();

            ContextMenuStrip menu = new ContextMenuStrip();
            menu.Items.Add("Toggle On-Screen Keyboard", null, (s, e) => ToggleOsk());
            ToolStripMenuItem pauseItem = new ToolStripMenuItem("Pause Controller Mouse");
            pauseItem.Click += (s, e) =>
            {
                _paused = !_paused;
                pauseItem.Checked = _paused;
            };
            menu.Items.Add(pauseItem);
            menu.Items.Add(new ToolStripSeparator());
            menu.Items.Add("Exit PadMouse", null, (s, e) => ExitApp());

            _trayIcon = new NotifyIcon
            {
                Icon = SystemIcons.Application,
                Text = "PadMouse (Xbox Controller Mouse + Keyboard)",
                ContextMenuStrip = menu,
                Visible = true
            };
            _trayIcon.DoubleClick += (s, e) => ToggleOsk();

            _pollTimer = new Timer { Interval = 10 }; // ~100Hz polling
            _pollTimer.Tick += OnPollTick;
            _pollTimer.Start();
        }

        private void ToggleOsk()
        {
            if (_osk.Visible)
            {
                _osk.Hide();
            }
            else
            {
                _osk.Show();
            }
        }

        private void OnPollTick(object sender, EventArgs e)
        {
            if (_paused) return;

            NativeMethods.XINPUT_STATE state;
            if (!NativeMethods.TryGetXInputState(0, out state))
            {
                return;
            }

            ushort currButtons = state.Gamepad.wButtons;
            bool currLt = state.Gamepad.bLeftTrigger > 90;
            bool currRt = state.Gamepad.bRightTrigger > 90;

            bool precisionHeld = (_ltAction == PadAction.PrecisionHold && currLt) ||
                                 (_rtAction == PadAction.PrecisionHold && currRt);

            // 1. Left Stick -> Mouse Cursor Movement
            float lx = state.Gamepad.sThumbLX / 32768f;
            float ly = -state.Gamepad.sThumbLY / 32768f; // Invert Y for screen coords
            float mag = (float)Math.Sqrt(lx * lx + ly * ly);
            if (mag > _deadzone && mag > 0.001f)
            {
                float norm = Math.Min(1f, (mag - _deadzone) / (1f - _deadzone));
                float curved = (float)Math.Pow(norm, _acceleration);
                float speed = _sensitivity * (precisionHeld ? _precisionMult : 1f);
                float vx = (lx / mag) * curved * speed;
                float vy = (ly / mag) * curved * speed;

                _accumX += vx;
                _accumY += vy;
                int dx = (int)_accumX;
                int dy = (int)_accumY;
                _accumX -= dx;
                _accumY -= dy;
                NativeMethods.SendMouseMove(dx, dy);
            }

            // 2. Right Stick -> Smooth Scroll Wheel
            float ry = state.Gamepad.sThumbRY / 32768f;
            if (Math.Abs(ry) > _deadzone)
            {
                float normR = (Math.Abs(ry) - _deadzone) / (1f - _deadzone);
                float dir = ry > 0 ? 1f : -1f;
                if (_invertScroll) dir = -dir;
                _accumScrollY += dir * normR * _scrollSpeed * 18f;
                int wheelDelta = (int)_accumScrollY;
                if (Math.Abs(wheelDelta) >= 12)
                {
                    _accumScrollY -= wheelDelta;
                    NativeMethods.SendMouseFlag(NativeMethods.MOUSEEVENTF_WHEEL, wheelDelta);
                }
            }

            // 3. D-Pad when On-Screen Keyboard is visible
            if (_osk.Visible && _oskDpadNav)
            {
                if (JustPressed(currButtons, NativeMethods.XINPUT_GAMEPAD_DPAD_UP)) _osk.MoveDpadFocus(-1, 0);
                if (JustPressed(currButtons, NativeMethods.XINPUT_GAMEPAD_DPAD_DOWN)) _osk.MoveDpadFocus(1, 0);
                if (JustPressed(currButtons, NativeMethods.XINPUT_GAMEPAD_DPAD_LEFT)) _osk.MoveDpadFocus(0, -1);
                if (JustPressed(currButtons, NativeMethods.XINPUT_GAMEPAD_DPAD_RIGHT)) _osk.MoveDpadFocus(0, 1);
            }

            // 4. Face & Shoulder Buttons
            foreach (KeyValuePair<ushort, PadAction> kv in _buttonMap)
            {
                bool isDown = (currButtons & kv.Key) != 0;
                bool wasDown = (_prevButtons & kv.Key) != 0;

                if (isDown && !wasDown)
                {
                    if (_osk.Visible && _oskDpadNav && kv.Key == NativeMethods.XINPUT_GAMEPAD_A)
                    {
                        _osk.ActivateFocusedKey();
                    }
                    else
                    {
                        HandleActionPress(kv.Value);
                    }
                }
                else if (!isDown && wasDown)
                {
                    if (!(_osk.Visible && _oskDpadNav && kv.Key == NativeMethods.XINPUT_GAMEPAD_A))
                    {
                        HandleActionRelease(kv.Value);
                    }
                }
            }

            // 5. Triggers
            if (currLt && !_prevLt) HandleActionPress(_ltAction);
            if (!currLt && _prevLt) HandleActionRelease(_ltAction);
            if (currRt && !_prevRt) HandleActionPress(_rtAction);
            if (!currRt && _prevRt) HandleActionRelease(_rtAction);

            _prevButtons = currButtons;
            _prevLt = currLt;
            _prevRt = currRt;
        }

        private bool JustPressed(ushort curr, ushort mask)
        {
            return (curr & mask) != 0 && (_prevButtons & mask) == 0;
        }

        private void HandleActionPress(PadAction action)
        {
            switch (action)
            {
                case PadAction.LeftClick:
                    NativeMethods.SendMouseFlag(NativeMethods.MOUSEEVENTF_LEFTDOWN);
                    break;
                case PadAction.RightClick:
                    NativeMethods.SendMouseFlag(NativeMethods.MOUSEEVENTF_RIGHTDOWN);
                    break;
                case PadAction.MiddleClick:
                    NativeMethods.SendMouseFlag(NativeMethods.MOUSEEVENTF_MIDDLEDOWN);
                    break;
                case PadAction.ToggleOsk:
                    ToggleOsk();
                    break;
                case PadAction.DragToggle:
                    _dragLocked = !_dragLocked;
                    NativeMethods.SendMouseFlag(_dragLocked ? NativeMethods.MOUSEEVENTF_LEFTDOWN : NativeMethods.MOUSEEVENTF_LEFTUP);
                    break;
                case PadAction.BrowserBack:
                    NativeMethods.SendVirtualKey(0xA6);
                    break;
                case PadAction.BrowserForward:
                    NativeMethods.SendVirtualKey(0xA7);
                    break;
                case PadAction.WinStart:
                    NativeMethods.SendVirtualKey(0x5B);
                    break;
                case PadAction.EnterKey:
                    NativeMethods.SendVirtualKey(0x0D);
                    break;
                case PadAction.BackspaceKey:
                    NativeMethods.SendVirtualKey(0x08);
                    break;
            }
        }

        private void HandleActionRelease(PadAction action)
        {
            switch (action)
            {
                case PadAction.LeftClick:
                    NativeMethods.SendMouseFlag(NativeMethods.MOUSEEVENTF_LEFTUP);
                    break;
                case PadAction.RightClick:
                    NativeMethods.SendMouseFlag(NativeMethods.MOUSEEVENTF_RIGHTUP);
                    break;
                case PadAction.MiddleClick:
                    NativeMethods.SendMouseFlag(NativeMethods.MOUSEEVENTF_MIDDLEUP);
                    break;
            }
        }

        private void ExitApp()
        {
            _pollTimer.Stop();
            _trayIcon.Visible = false;
            Application.Exit();
        }
    }

    internal static class Program
    {
        [STAThread]
        private static void Main()
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new PadMouseContext());
        }
    }
}
`;
}

export function generateBuildBatch(): string {
  return `@echo off
setlocal
title PadMouse Windows Native Builder
echo Building PadMouse.exe using built-in Windows .NET compiler...

set CSC=%SystemRoot%\\Microsoft.NET\\Framework64\\v4.0.30319\\csc.exe
if not exist "%CSC%" (
  set CSC=%SystemRoot%\\Microsoft.NET\\Framework\\v4.0.30319\\csc.exe
)

if not exist "%CSC%" (
  echo [ERROR] Could not find .NET Framework csc.exe on this PC.
  echo You can run padmouse_win.pyw with Python 3 instead.
  pause
  exit /b 1
)

"%CSC%" /nologo /target:winexe /out:PadMouse.exe /optimize+ PadMouse.cs
if errorlevel 1 (
  echo [ERROR] Compilation failed.
  pause
  exit /b 1
)

echo Build succeeded: PadMouse.exe
echo Launching PadMouse.exe in system tray...
start "" PadMouse.exe
`;
}

export function generatePythonScript(config: ControllerConfig): string {
  const b = config.bindings;
  const oskW = config.oskScale === 'compact' ? 460 : 580;
  const oskH = config.oskScale === 'compact' ? 198 : 238;
  const isDark = config.oskTheme === 'dark';

  return `"""
PadMouse (Python Windows Edition)
Controls Windows mouse with Xbox controller + toggles a compact non-activating On-Screen Keyboard on Select/View.
Requirements: Python 3.8+ on Windows (uses built-in ctypes + tkinter only, zero pip packages required).
"""
import ctypes
from ctypes import wintypes
import math
import tkinter as tk

# --- User Configuration ---
SENSITIVITY = ${config.sensitivity.toFixed(2)}
ACCELERATION = ${config.acceleration.toFixed(2)}
DEADZONE = ${config.deadzone.toFixed(2)}
SCROLL_SPEED = ${config.scrollSpeed.toFixed(2)}
PRECISION_MULT = ${config.precisionMultiplier.toFixed(2)}
INVERT_SCROLL = ${config.invertScroll ? 'True' : 'False'}
OSK_WIDTH = ${oskW}
OSK_HEIGHT = ${oskH}
OSK_OPACITY = ${config.oskOpacity.toFixed(2)}
OSK_AUTO_HIDE_ENTER = ${config.oskAutoHideOnEnter ? 'True' : 'False'}

BINDINGS = {
    "A": ${mapActionToPyStr(b.A)},
    "B": ${mapActionToPyStr(b.B)},
    "X": ${mapActionToPyStr(b.X)},
    "Y": ${mapActionToPyStr(b.Y)},
    "LB": ${mapActionToPyStr(b.LB)},
    "RB": ${mapActionToPyStr(b.RB)},
    "LT": ${mapActionToPyStr(b.LT)},
    "RT": ${mapActionToPyStr(b.RT)},
    "Select": ${mapActionToPyStr(b.Select)},
    "Start": ${mapActionToPyStr(b.Start)},
    "LS": ${mapActionToPyStr(b.LS)},
    "RS": ${mapActionToPyStr(b.RS)},
}

# --- XInput Setup ---
def load_xinput():
    for dll in ("xinput1_4.dll", "xinput9_1_0.dll", "xinput1_3.dll"):
        try:
            return ctypes.WinDLL(dll)
        except OSError:
            continue
    raise RuntimeError("No XInput DLL found on Windows.")

xinput = load_xinput()

class XINPUT_GAMEPAD(ctypes.Structure):
    _fields_ = [
        ("wButtons", wintypes.WORD),
        ("bLeftTrigger", wintypes.BYTE),
        ("bRightTrigger", wintypes.BYTE),
        ("sThumbLX", ctypes.c_short),
        ("sThumbLY", ctypes.c_short),
        ("sThumbRX", ctypes.c_short),
        ("sThumbRY", ctypes.c_short),
    ]

class XINPUT_STATE(ctypes.Structure):
    _fields_ = [
        ("dwPacketNumber", wintypes.DWORD),
        ("Gamepad", XINPUT_GAMEPAD),
    ]

# --- Win32 SendInput Setup ---
user32 = ctypes.windll.user32
INPUT_MOUSE = 0
INPUT_KEYBOARD = 1
MOUSEEVENTF_MOVE = 0x0001
MOUSEEVENTF_LEFTDOWN = 0x0002
MOUSEEVENTF_LEFTUP = 0x0004
MOUSEEVENTF_RIGHTDOWN = 0x0008
MOUSEEVENTF_RIGHTUP = 0x0010
MOUSEEVENTF_MIDDLEDOWN = 0x0020
MOUSEEVENTF_MIDDLEUP = 0x0040
MOUSEEVENTF_WHEEL = 0x0800
KEYEVENTF_EXTENDEDKEY = 0x0001
KEYEVENTF_KEYUP = 0x0002
KEYEVENTF_UNICODE = 0x0004

ULONG_PTR = ctypes.c_uint64 if ctypes.sizeof(ctypes.c_void_p) == 8 else ctypes.c_uint32

class MOUSEINPUT(ctypes.Structure):
    _fields_ = [
        ("dx", wintypes.LONG), ("dy", wintypes.LONG),
        ("mouseData", wintypes.DWORD), ("dwFlags", wintypes.DWORD),
        ("time", wintypes.DWORD), ("dwExtraInfo", ULONG_PTR),
    ]

class KEYBDINPUT(ctypes.Structure):
    _fields_ = [
        ("wVk", wintypes.WORD), ("wScan", wintypes.WORD),
        ("dwFlags", wintypes.DWORD), ("time", wintypes.DWORD),
        ("dwExtraInfo", ULONG_PTR),
    ]

class HARDWAREINPUT(ctypes.Structure):
    _fields_ = [("uMsg", wintypes.DWORD), ("wParamL", wintypes.WORD), ("wParamH", wintypes.WORD)]

class INPUT_UNION(ctypes.Union):
    _fields_ = [("mi", MOUSEINPUT), ("ki", KEYBDINPUT), ("hi", HARDWAREINPUT)]

class INPUT(ctypes.Structure):
    _fields_ = [("type", wintypes.DWORD), ("union", INPUT_UNION)]

def send_mouse_move(dx, dy):
    if dx == 0 and dy == 0:
        return
    inp = INPUT(type=INPUT_MOUSE, union=INPUT_UNION(mi=MOUSEINPUT(dx=dx, dy=dy, dwFlags=MOUSEEVENTF_MOVE)))
    user32.SendInput(1, ctypes.byref(inp), ctypes.sizeof(INPUT))

def send_mouse_flag(flag, data=0):
    inp = INPUT(type=INPUT_MOUSE, union=INPUT_UNION(mi=MOUSEINPUT(mouseData=data, dwFlags=flag)))
    user32.SendInput(1, ctypes.byref(inp), ctypes.sizeof(INPUT))

def send_vk(vk):
    ext = KEYEVENTF_EXTENDEDKEY if 0x25 <= vk <= 0x28 else 0
    arr = (INPUT * 2)(
        INPUT(type=INPUT_KEYBOARD, union=INPUT_UNION(ki=KEYBDINPUT(wVk=vk, dwFlags=ext))),
        INPUT(type=INPUT_KEYBOARD, union=INPUT_UNION(ki=KEYBDINPUT(wVk=vk, dwFlags=ext | KEYEVENTF_KEYUP))),
    )
    user32.SendInput(2, arr, ctypes.sizeof(INPUT))

def send_unicode(ch):
    code = ord(ch)
    arr = (INPUT * 2)(
        INPUT(type=INPUT_KEYBOARD, union=INPUT_UNION(ki=KEYBDINPUT(wVk=0, wScan=code, dwFlags=KEYEVENTF_UNICODE))),
        INPUT(type=INPUT_KEYBOARD, union=INPUT_UNION(ki=KEYBDINPUT(wVk=0, wScan=code, dwFlags=KEYEVENTF_UNICODE | KEYEVENTF_KEYUP))),
    )
    user32.SendInput(2, arr, ctypes.sizeof(INPUT))

# --- Compact Non-Activating On-Screen Keyboard ---
class CompactOsk:
    def __init__(self, root):
        self.win = tk.Toplevel(root)
        self.win.overrideredirect(True)
        self.win.attributes("-topmost", True)
        self.win.attributes("-alpha", OSK_OPACITY)
        bg = "${isDark ? '#12161f' : '#f8fafc'}"
        self.key_bg = "${isDark ? '#222938' : '#ffffff'}"
        self.alt_bg = "${isDark ? '#1a202c' : '#e2e8f0'}"
        self.fg = "${isDark ? '#f1f5f9' : '#0f172a'}"
        self.win.configure(bg=bg)

        sw = self.win.winfo_screenwidth()
        sh = self.win.winfo_screenheight()
        x = (sw - OSK_WIDTH) // 2
        y = sh - OSK_HEIGHT - 64
        self.win.geometry(f"{OSK_WIDTH}x{OSK_HEIGHT}+{x}+{y}")

        # Make window WS_EX_NOACTIVATE so clicking keys never steals focus
        self.win.update_idletasks()
        hwnd = ctypes.windll.user32.GetParent(self.win.winfo_id())
        GWL_EXSTYLE = -20
        WS_EX_NOACTIVATE = 0x08000000
        WS_EX_TOPMOST = 0x00000008
        style = user32.GetWindowLongW(hwnd, GWL_EXSTYLE)
        user32.SetWindowLongW(hwnd, GWL_EXSTYLE, style | WS_EX_NOACTIVATE | WS_EX_TOPMOST)

        self.shift = False
        self.sym = False
        self.visible = False
        self.win.withdraw()
        self._build_keys(bg)

    def _build_keys(self, bg):
        top = tk.Frame(self.win, bg=self.alt_bg, height=24)
        top.pack(fill="x")
        lbl = tk.Label(top, text="PadMouse Keyboard · Select to Hide", bg=self.alt_bg, fg=self.fg, font=("Segoe UI", 8))
        lbl.pack(side="left", padx=8)
        tk.Button(top, text="×", bg=self.alt_bg, fg=self.fg, bd=0, command=self.hide).pack(side="right", padx=6)

        rows = [
            ["q","w","e","r","t","y","u","i","o","p","BKSP"],
            ["a","s","d","f","g","h","j","k","l","'","ENTER"],
            ["SHIFT","z","x","c","v","b","n","m",",",".","/"],
            ["123","TAB","SPACE","←","↑","↓","→","ESC","HIDE"],
        ]
        self.btns = []
        body = tk.Frame(self.win, bg=bg)
        body.pack(fill="both", expand=True, padx=6, pady=6)
        for r in rows:
            rf = tk.Frame(body, bg=bg)
            rf.pack(fill="both", expand=True, pady=2)
            for k in r:
                b = tk.Button(rf, text=k, bg=self.key_bg, fg=self.fg, bd=0, relief="flat",
                              command=lambda key=k: self.press(key))
                b.pack(side="left", fill="both", expand=True, padx=2)
                self.btns.append((b, k))

    def press(self, key):
        if key == "SHIFT":
            self.shift = not self.shift
        elif key == "123":
            self.sym = not self.sym
        elif key == "HIDE":
            self.hide()
        elif key == "BKSP":
            send_vk(0x08)
        elif key == "ENTER":
            send_vk(0x0D)
            if OSK_AUTO_HIDE_ENTER:
                self.hide()
        elif key == "TAB":
            send_vk(0x09)
        elif key == "ESC":
            send_vk(0x1B)
        elif key == "SPACE":
            send_vk(0x20)
        elif key == "←":
            send_vk(0x25)
        elif key == "↑":
            send_vk(0x26)
        elif key == "↓":
            send_vk(0x28)
        elif key == "→":
            send_vk(0x27)
        else:
            ch = key.upper() if self.shift else key
            send_unicode(ch)
            self.shift = False

    def toggle(self):
        if self.visible:
            self.hide()
        else:
            self.win.deiconify()
            self.visible = True

    def hide(self):
        self.win.withdraw()
        self.visible = False

def main():
    root = tk.Tk()
    root.withdraw()
    osk = CompactOsk(root)

    MASK_MAP = {
        0x1000: "A", 0x2000: "B", 0x4000: "X", 0x8000: "Y",
        0x0100: "LB", 0x0200: "RB", 0x0020: "Select", 0x0010: "Start",
        0x0040: "LS", 0x0080: "RS",
    }

    state = XINPUT_STATE()
    prev_buttons = 0
    accum_x = 0.0
    accum_y = 0.0
    drag_locked = False

    def handle_action(act, pressed):
        nonlocal drag_locked
        if pressed:
            if act == "left_click": send_mouse_flag(MOUSEEVENTF_LEFTDOWN)
            elif act == "right_click": send_mouse_flag(MOUSEEVENTF_RIGHTDOWN)
            elif act == "middle_click": send_mouse_flag(MOUSEEVENTF_MIDDLEDOWN)
            elif act == "toggle_osk": osk.toggle()
            elif act == "drag_toggle":
                drag_locked = not drag_locked
                send_mouse_flag(MOUSEEVENTF_LEFTDOWN if drag_locked else MOUSEEVENTF_LEFTUP)
            elif act == "browser_back": send_vk(0xA6)
            elif act == "browser_forward": send_vk(0xA7)
            elif act == "win_start": send_vk(0x5B)
            elif act == "enter_key": send_vk(0x0D)
            elif act == "backspace_key": send_vk(0x08)
        else:
            if act == "left_click": send_mouse_flag(MOUSEEVENTF_LEFTUP)
            elif act == "right_click": send_mouse_flag(MOUSEEVENTF_RIGHTUP)
            elif act == "middle_click": send_mouse_flag(MOUSEEVENTF_MIDDLEUP)

    def poll():
        nonlocal prev_buttons, accum_x, accum_y
        if xinput.XInputGetState(0, ctypes.byref(state)) == 0:
            gp = state.Gamepad
            prec = (BINDINGS["LT"] == "precision_hold" and gp.bLeftTrigger > 90)
            lx = gp.sThumbLX / 32768.0
            ly = -gp.sThumbLY / 32768.0
            mag = math.hypot(lx, ly)
            if mag > DEADZONE and mag > 0.001:
                norm = min(1.0, (mag - DEADZONE) / (1.0 - DEADZONE))
                curved = norm ** ACCELERATION
                spd = SENSITIVITY * (PRECISION_MULT if prec else 1.0)
                accum_x += (lx / mag) * curved * spd
                accum_y += (ly / mag) * curved * spd
                dx, dy = int(accum_x), int(accum_y)
                accum_x -= dx
                accum_y -= dy
                send_mouse_move(dx, dy)

            ry = gp.sThumbRY / 32768.0
            if abs(ry) > DEADZONE:
                d = (-1 if INVERT_SCROLL else 1) * (1 if ry > 0 else -1)
                send_mouse_flag(MOUSEEVENTF_WHEEL, int(d * SCROLL_SPEED * 12))

            curr = gp.wButtons
            for mask, name in MASK_MAP.items():
                is_down = bool(curr & mask)
                was_down = bool(prev_buttons & mask)
                if is_down != was_down:
                    handle_action(BINDINGS[name], is_down)
            prev_buttons = curr
        root.after(10, poll)

    root.after(10, poll)
    root.mainloop()

if __name__ == "__main__":
    main()
`;
}

export function generateReadme(config: ControllerConfig): string {
  const b = config.bindings;
  const formatBind = (btn: keyof typeof b) => `${btn.padEnd(7)} -> ${b[btn]}`;
  return `PadMouse — Windows Xbox Controller Mouse & Compact On-Screen Keyboard
=====================================================================

QUICK START (No Visual Studio or Python Required)
-------------------------------------------------
1. Extract all files from PadMouse-Windows.zip into a folder.
2. Double-click "Build_and_Run.bat".
   - This compiles PadMouse.cs into a standalone native PadMouse.exe
     using the .NET compiler already built into Windows 10 / 11.
3. Look for the PadMouse icon in your Windows System Tray (bottom-right).
4. Connect your Xbox controller (USB or Bluetooth).

DEFAULT CONTROLS (Your Exported Profile)
----------------------------------------
Left Stick   -> Move Windows mouse cursor (Sensitivity: ${config.sensitivity}, Deadzone: ${Math.round(config.deadzone * 100)}%)
Right Stick  -> Scroll up / down
Select/View  -> Show or hide the compact On-Screen Keyboard
D-Pad        -> Navigate keyboard keys when On-Screen Keyboard is open
${formatBind('A')}
${formatBind('B')}
${formatBind('X')}
${formatBind('Y')}
${formatBind('LB')}
${formatBind('RB')}
${formatBind('LT')}
${formatBind('RT')}
${formatBind('Start')}

ALTERNATIVE PYTHON VERSION
--------------------------
If you prefer running via Python 3 on Windows:
  pythonw padmouse_win.pyw
`;
}

export function getExportBundleFiles(config: ControllerConfig): { filename: string; content: string; label: string; description: string }[] {
  return [
    {
      filename: 'Build_and_Run.bat',
      content: generateBuildBatch(),
      label: 'Build_and_Run.bat',
      description: 'One-click Windows batch script that compiles PadMouse.cs into PadMouse.exe and launches it.',
    },
    {
      filename: 'PadMouse.cs',
      content: generatePadMouseCSharp(config),
      label: 'PadMouse.cs',
      description: 'Zero-dependency C# (.NET WinForms + XInput + Win32 SendInput) native Windows desktop app.',
    },
    {
      filename: 'padmouse_win.pyw',
      content: generatePythonScript(config),
      label: 'padmouse_win.pyw',
      description: 'Python 3 ctypes + tkinter alternative for Windows with WS_EX_NOACTIVATE floating keyboard.',
    },
    {
      filename: 'README.txt',
      content: generateReadme(config),
      label: 'README.txt',
      description: 'Setup instructions and your exported controller-to-mouse bindings.',
    },
  ];
}
