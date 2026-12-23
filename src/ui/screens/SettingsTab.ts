/**
 * Settings (about 75 options plus remapping), grouped like a period instruction booklet. Every row
 * says whether it's live today or waits on another stream ("Takes effect in a later update"), so nothing
 * pretends to work. Per-group "Restore defaults". Remapping: keyboard and controller per action,
 * with conflict swap and per-action reset; menu navigation is not rebindable, so a bad binding can
 * always be undone. Layout presets (Standard / Classic / Left-handed) stay as named bundles.
 */
import type { Input, ButtonAction } from '../../input/Input';
import { DEFAULT_KEYS, REBINDABLE, PAD_PRESETS } from '../../input/Input';
import { settings, DEFAULTS, type SettingsData } from '../../settings/Settings';
import type { NavItem } from '../MenuNav';
import type { Tab } from './PauseHub';
import { esc } from '../util';
import { speakerColour } from '../speakerColour';
import type { GraphicsView } from '../../shared/uiHost';

type Row =
  | { group: string; keys?: (keyof SettingsData)[] }
  | { key: keyof SettingsData; label: string; help?: string; kind: 'choice'; options: [string | number, string][] }
  | { key: keyof SettingsData; label: string; help?: string; kind: 'bool' }
  | { key: keyof SettingsData; label: string; help?: string; kind: 'range'; min: number; max: number; step: number; fmt?: (v: number) => string };

/** Keys whose consumer reads them today. Everything else says "Takes effect in a later update" (player words, not which team it waits on). */
const WIRED = new Set<keyof SettingsData>([
  'controlPreset', 'buttonPrompts', 'padLookSensitivity', 'padLookCurve', 'padDeadzone', 'padInvertY', 'padVibration', 'padVibrationStrength',
  'mouseSensitivity', 'mouseInvertY', 'touchLookSensitivity', 'fov', 'hud', 'subtitles', 'subtitleScale', 'bindings',
  'hudMinimap', 'hudObjective', 'hudCash', 'hudWeapon', 'hudClock', 'hudRadio', 'hudStamina', 'hudInjuries', 'hudLocation', 'hudDiscovery', 'hudTurns', 'hudPrompts',
  'minimapOrientation', 'minimapSize', 'subtitleMode', 'subtitleBackground', 'subtitleSpeakerNames', 'subtitleSpeakerColours',
  'textScale', 'colourMode', 'highContrast', 'reduceFlashing', 'reduceMotion', 'cutsceneLetterbox', 'filmGrain', 'units', 'clock24', 'safeZone', 'mapIconSize', 'touchButtonSize', 'touchOpacity', 'touchLeftHanded', 'skipTimers',
  'haptics', 'touchAimSensitivity', 'touchDriveLookSensitivity', 'steerMode',
]);

const pct = (v: number) => `${Math.round(v * 100)}%`;
const M3: [string, string][] = [['on', 'On'], ['dynamic', 'Dynamic'], ['off', 'Off']];
export const ROWS: Row[] = [
  { group: 'Controls', keys: ['controlPreset', 'buttonPrompts', 'sprintMode', 'aimMode', 'holdDelay', 'tapAssist'] },
  { key: 'controlPreset', label: 'Controller layout', help: 'Standard: sprint L3, jump A/✕. Classic: sprint A/✕, jump X/□. Left-handed swaps the sticks.', kind: 'choice', options: [['standard', 'Standard'], ['classic', 'Classic'], ['lefthanded', 'Left-handed']] },
  { key: 'buttonPrompts', label: 'Button prompts', kind: 'choice', options: [['auto', 'Automatic'], ['xbox', 'Xbox style'], ['playstation', 'PlayStation style'], ['keyboard', 'Keyboard']] },
  { key: 'sprintMode', label: 'Sprint', kind: 'choice', options: [['hold', 'Hold'], ['toggle', 'Toggle']] },
  { key: 'aimMode', label: 'Aim', kind: 'choice', options: [['hold', 'Hold'], ['toggle', 'Toggle']] },
  { key: 'holdDelay', label: 'Hold delay', help: 'How long a "hold" takes', kind: 'range', min: 0, max: 2.5, step: 0.25, fmt: pct },
  { key: 'tapAssist', label: 'Tap assist', help: 'Any "tap repeatedly" can be held instead', kind: 'bool' },
  { group: 'Controller', keys: ['padLookSensitivity', 'padLookCurve', 'padDeadzone', 'padInvertY', 'padVibration', 'padVibrationStrength'] },
  { key: 'padLookSensitivity', label: 'Look sensitivity', kind: 'range', min: 0.2, max: 3, step: 0.1, fmt: pct },
  { key: 'padLookCurve', label: 'Look response curve', help: 'Higher = finer control near the center', kind: 'range', min: 1, max: 3, step: 0.1, fmt: (v) => v.toFixed(1) },
  { key: 'padDeadzone', label: 'Stick dead zone', kind: 'range', min: 0.05, max: 0.35, step: 0.01, fmt: pct },
  { key: 'padInvertY', label: 'Invert look', kind: 'bool' },
  { key: 'padVibration', label: 'Vibration', kind: 'bool' },
  { key: 'padVibrationStrength', label: 'Vibration strength', kind: 'range', min: 0, max: 1, step: 0.1, fmt: pct },
  { group: 'Mouse and touch', keys: ['mouseSensitivity', 'mouseInvertY', 'touchLookSensitivity', 'touchButtonSize', 'touchOpacity', 'touchLeftHanded'] },
  { key: 'mouseSensitivity', label: 'Mouse sensitivity', kind: 'range', min: 0.2, max: 3, step: 0.1, fmt: pct },
  { key: 'mouseInvertY', label: 'Invert look (mouse)', kind: 'bool' },
  { key: 'touchLookSensitivity', label: 'Touch look sensitivity', kind: 'range', min: 0.2, max: 3, step: 0.1, fmt: pct },
  { key: 'touchButtonSize', label: 'Touch button size', kind: 'range', min: 0.8, max: 1.5, step: 0.1, fmt: pct },
  { key: 'touchOpacity', label: 'Touch button opacity', kind: 'range', min: 0.3, max: 1, step: 0.1, fmt: pct },
  { key: 'touchLeftHanded', label: 'Left-handed touch layout', help: 'Buttons on the left, stick on the right', kind: 'bool' },
  { group: 'Touch controls', keys: ['fireMode', 'aimAssist', 'gyroAim', 'touchAimSensitivity', 'steerMode', 'steerAssist', 'steerAssistStrength', 'autoAccelerate', 'touchDriveLookSensitivity', 'haptics'] },
  { key: 'fireMode', label: 'Firing', help: 'Automatic fires when your sights are on a locked target', kind: 'choice', options: [['auto', 'Automatic'], ['tap', 'Tap anywhere'], ['button', 'Fire button']] },
  { key: 'gyroAim', label: 'Gyro aim', help: 'Tilt the phone to fine-tune aim. Turns aim assist off.', kind: 'choice', options: [['off', 'Off'], ['aim', 'While aiming'], ['always', 'Always']] },
  { key: 'touchAimSensitivity', label: 'Aim sensitivity', kind: 'range', min: 0.2, max: 3, step: 0.1, fmt: pct },
  { key: 'steerMode', label: 'Steering', help: 'Stick: slide left and right. Arrows: two buttons. Tilt: turn the phone.', kind: 'choice', options: [['stick', 'Stick'], ['arrows', 'Arrows'], ['tilt', 'Tilt']] },
  { key: 'steerAssist', label: 'Steering assist', help: 'Smooths steering and helps catch slides', kind: 'bool' },
  { key: 'steerAssistStrength', label: 'Steering assist strength', kind: 'range', min: 0, max: 1, step: 0.1, fmt: pct },
  { key: 'autoAccelerate', label: 'Auto-accelerate', help: 'The car drives itself forward; the brake slows, stops and reverses', kind: 'bool' },
  { key: 'touchDriveLookSensitivity', label: 'Look while driving', kind: 'range', min: 0.2, max: 3, step: 0.1, fmt: pct },
  { key: 'haptics', label: 'Haptics', help: 'Light taps on lock-on, reload and impacts (where the phone supports it)', kind: 'bool' },
  { group: 'Camera and comfort', keys: ['fov', 'cameraShake', 'headBob', 'onFootFollow', 'vehicleFollow', 'cutsceneLetterbox'] },
  { key: 'fov', label: 'Field of view', kind: 'range', min: 50, max: 90, step: 1, fmt: (v) => `${v}°` },
  { key: 'cameraShake', label: 'Camera shake', kind: 'range', min: 0, max: 1, step: 0.1, fmt: pct },
  { key: 'headBob', label: 'Camera bob', kind: 'range', min: 0, max: 1, step: 0.1, fmt: pct },
  { key: 'onFootFollow', label: 'On-foot follow speed', kind: 'range', min: 0.1, max: 1, step: 0.1, fmt: pct },
  { key: 'vehicleFollow', label: 'Driving follow speed', kind: 'range', min: 0.1, max: 1, step: 0.1, fmt: pct },
  { key: 'cutsceneLetterbox', label: 'Letterbox in cutscenes', kind: 'bool' },
  // the Graphics page (oversight 9.3): the tier with Auto first and what it chose, then the scale, blur and grain, and a benchmark
  { group: 'Graphics', keys: ['qualityPreset', 'resolutionScale', 'motionBlur', 'filmGrain', 'fpsCap', 'brightness', 'safeZone'] },
  { key: 'qualityPreset', label: 'Picture quality', help: 'Auto picks a level for this device and steps down when the city gets heavy, so the frame rate holds.', kind: 'choice', options: [['auto', 'Auto'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High'], ['ultra', 'Ultra']] },
  { key: 'resolutionScale', label: 'Resolution scale', help: 'How sharp the picture is drawn, against your screen. Lower runs faster.', kind: 'range', min: 0.5, max: 1, step: 0.05, fmt: pct },
  { key: 'motionBlur', label: 'Motion blur', help: 'Blur on fast turns and in cars.', kind: 'bool' },
  { key: 'filmGrain', label: 'Film grain', help: 'The 35 mm grain. Never drawn over text.', kind: 'choice', options: [[1, 'On'], [0, 'Off']] },
  { key: 'fpsCap', label: 'Frame-rate cap', kind: 'choice', options: [[30, '30'], [60, '60'], [0, 'Unlimited']] },
  { key: 'brightness', label: 'Brightness', kind: 'range', min: 0.7, max: 1.3, step: 0.05, fmt: pct },
  { key: 'safeZone', label: 'Screen edge margin', help: 'Pull the HUD in from the edges (TVs that crop)', kind: 'range', min: 0.9, max: 1, step: 0.01, fmt: pct },
  { group: 'HUD', keys: ['hud', 'hudMinimap', 'hudObjective', 'hudCash', 'hudWeapon', 'hudClock', 'hudRadio', 'hudStamina', 'hudInjuries', 'hudLocation', 'hudDiscovery', 'hudTurns', 'hudPrompts'] },
  { key: 'hud', label: 'HUD', help: 'Master switch', kind: 'bool' },
  { key: 'hudMinimap', label: 'Minimap', help: 'Dynamic: fades unless you have a route, are hunted, drive or are hurt (hold the HUD key to show it). On: always there', kind: 'choice', options: M3 },
  { key: 'hudObjective', label: 'Objective line', kind: 'choice', options: M3 },
  { key: 'hudCash', label: 'Cash on hand', help: 'Dynamic: when it changes, or hold the HUD key', kind: 'choice', options: M3 },
  { key: 'hudWeapon', label: 'Weapon and concealment', help: 'Always shown when your gun is printing or in sight', kind: 'choice', options: M3 },
  { key: 'hudClock', label: 'Clock and date', kind: 'choice', options: M3 },
  { key: 'hudRadio', label: 'Police radio lines', help: 'The heat, as dispatch chatter (also voiced)', kind: 'choice', options: M3 },
  { key: 'hudStamina', label: 'Breath (stamina)', kind: 'choice', options: M3 },
  { key: 'hudInjuries', label: 'Injury tags', kind: 'choice', options: M3 },
  { key: 'hudLocation', label: 'Neighborhood names', kind: 'choice', options: M3 },
  { key: 'hudDiscovery', label: '"Added to map" notes', help: 'Only for places worth coming back to; everything else appears on the map quietly', kind: 'choice', options: M3 },
  { key: 'hudTurns', label: 'Route call-outs', kind: 'choice', options: M3 },
  { key: 'hudPrompts', label: 'Button prompts', kind: 'choice', options: M3 },
  { group: 'Map', keys: ['minimapOrientation', 'minimapSize', 'mapIconSize', 'units', 'clock24'] },
  { key: 'minimapOrientation', label: 'Minimap turns with you', kind: 'choice', options: [['heading', 'Yes'], ['north', 'North up']] },
  { key: 'minimapSize', label: 'Minimap size', kind: 'choice', options: [['small', 'Small'], ['medium', 'Medium'], ['large', 'Large']] },
  { key: 'mapIconSize', label: 'Map symbols', kind: 'choice', options: [['normal', 'Normal'], ['large', 'Large']] },
  { key: 'units', label: 'Distances', kind: 'choice', options: [['imperial', 'Feet and miles'], ['metric', 'Metres']] },
  { key: 'clock24', label: '24-hour clock', kind: 'bool' },
  { group: 'Subtitles', keys: ['subtitles', 'subtitleMode', 'subtitleScale', 'subtitleBackground', 'subtitleSpeakerNames', 'subtitleSpeakerColours', 'captions'] },
  { key: 'subtitles', label: 'Subtitles', kind: 'bool' },
  { key: 'subtitleMode', label: 'Show', kind: 'choice', options: [['all', 'Everything, overheard too'], ['scene', 'Conversations only'], ['off', 'Nothing']] },
  { key: 'subtitleScale', label: 'Size', kind: 'range', min: 0.8, max: 1.8, step: 0.1, fmt: pct },
  { key: 'subtitleBackground', label: 'Background', kind: 'choice', options: [['shadow', 'Shadow'], ['solid', 'Solid'], ['none', 'None']] },
  { key: 'subtitleSpeakerNames', label: 'Speaker names', kind: 'bool' },
  { key: 'subtitleSpeakerColours', label: 'Speaker colors', kind: 'bool' },
  { key: 'captions', label: 'Sound captions', help: '[siren, two blocks east]', kind: 'bool' },
  { group: 'Accessibility', keys: ['textScale', 'colourMode', 'highContrast', 'reduceFlashing', 'reduceMotion', 'menuNarration', 'unlimitedSprint', 'aimAssist', 'skipTimers'] },
  { key: 'textScale', label: 'Text size', kind: 'choice', options: [[0.9, 'Small'], [1, 'Normal'], [1.15, 'Large'], [1.3, 'Extra large']] },
  { key: 'colourMode', label: 'Color-blind palette', help: 'Hidden/printing/visible and police markings switch to safe colors and shapes', kind: 'choice', options: [['off', 'Off'], ['protan', 'Protanopia'], ['deutan', 'Deuteranopia'], ['tritan', 'Tritanopia']] },
  { key: 'highContrast', label: 'High-contrast UI', kind: 'bool' },
  { key: 'reduceFlashing', label: 'Reduce flashing', help: 'No pulsing vignettes, muzzle-flash and siren strobes damped', kind: 'bool' },
  { key: 'reduceMotion', label: 'Reduce UI motion', kind: 'bool' },
  { key: 'menuNarration', label: 'Read menus aloud', help: 'Uses the browser\'s voice', kind: 'bool' },
  { key: 'unlimitedSprint', label: 'Unlimited sprint', kind: 'bool' },
  { key: 'aimAssist', label: 'Aim assist', kind: 'choice', options: [['strong', 'Strong'], ['standard', 'Standard'], ['low', 'Low'], ['off', 'Off']] },
  { key: 'skipTimers', label: 'Relax timers', help: 'Timed sections wait for you; dialogue choices never time out', kind: 'bool' },
  { group: 'Sound', keys: ['volMaster', 'volEffects', 'volMusic', 'volDialogue', 'volRadio', 'volUi', 'monoAudio', 'radioOnEntry'] },
  { key: 'volMaster', label: 'Master volume', kind: 'range', min: 0, max: 1, step: 0.05, fmt: pct },
  { key: 'volEffects', label: 'Effects', kind: 'range', min: 0, max: 1, step: 0.05, fmt: pct },
  { key: 'volMusic', label: 'Score', kind: 'range', min: 0, max: 1, step: 0.05, fmt: pct },
  { key: 'volDialogue', label: 'Dialogue', kind: 'range', min: 0, max: 1, step: 0.05, fmt: pct },
  { key: 'volRadio', label: 'Car radio and TV', kind: 'range', min: 0, max: 1, step: 0.05, fmt: pct },
  { key: 'volUi', label: 'Menus', kind: 'range', min: 0, max: 1, step: 0.05, fmt: pct },
  { key: 'monoAudio', label: 'Mono', kind: 'bool' },
  { key: 'radioOnEntry', label: 'Car radio when you get in', kind: 'choice', options: [['last', 'Last station'], ['on', 'Always on'], ['off', 'Off']] },
  { group: 'Game', keys: ['dayLengthMinutes'] },
  { key: 'dayLengthMinutes', label: 'Length of a day', help: 'Real minutes per day in the city', kind: 'range', min: 24, max: 96, step: 6, fmt: (v) => `${v} min` },
];
export const SETTING_COUNT = ROWS.filter((r) => 'key' in r).length;

const PAD_NAMES = ['A / ✕', 'B / ○', 'X / □', 'Y / △', 'LB / L1', 'RB / R1', 'LT / L2', 'RT / R2', 'View / Create', 'Menu / Options', 'L3', 'R3', 'D-pad up', 'D-pad down', 'D-pad left', 'D-pad right', 'Home'];
// keyed by string so the engine's combat actions (aim, fire, reload, melee, cover, lock) are named before and after its Input lands here
const ACTION_NAMES: Partial<Record<ButtonAction | 'aim' | 'fire' | 'reload' | 'melee' | 'cover' | 'lock', string>> & Record<string, string | undefined> = {
  aim: 'Aim', fire: 'Fire', reload: 'Reload', melee: 'Melee', cover: 'Cover', lock: 'Lock on', crouch: 'Crouch · stand',
  sprint: 'Sprint', jump: 'Jump · climb', use: 'Use · enter · talk', photo: 'Free camera · photo', map: 'Map', pause: 'Pause', inventory: 'Pockets', weaponSelect: 'Weapon selector',
  waypoint: 'Set a waypoint (map)', skip: 'Skip cutscene (hold)', rise: 'Free camera up', sink: 'Free camera down', hud: 'Developer overlay',
};
const MOUSE: Record<string, string> = { Mouse0: 'Left mouse', Mouse1: 'Middle mouse', Mouse2: 'Right mouse', Mouse3: 'Mouse 4', Mouse4: 'Mouse 5' };
const keyName = (c: string) => MOUSE[c] ?? c.replace(/^Key/, '').replace(/^Digit/, '').replace('Left', ' (left)').replace('Right', ' (right)').replace('Backquote', '`').replace('BracketLeft', '[').replace('BracketRight', ']');

export class SettingsTab implements Tab {
  id = 'settings'; label = 'SETTINGS';
  el = document.createElement('div');
  private view: 'options' | 'remap' = 'options';
  private section = 'Controls';
  private listening: { action: ButtonAction; device: 'keys' | 'pad' } | null = null;
  private setNav: (i: NavItem[], keep?: boolean, focus?: number) => void = () => {};
  private wantMain = false;
  onToast?: (t: string) => void;
  extraButtons: [string, () => void][] = [];
  /** The Graphics page's live header and the keys the engine honors (host.graphics); the benchmark opener. */
  graphics?: () => GraphicsView | null;
  onBenchmark?: () => void;
  /** The live preview line under the rows (GTA's description box): what the focused option does, and for the ones you
   *  can see (captions, text size, brightness, touch buttons) a sample drawn with the value as it stands. */
  private pv: HTMLElement | null = null;
  private preview(r: Extract<Row, { key: keyof SettingsData }>, row?: HTMLElement) {
    const pv = this.pv; if (!pv) return;
    // phone: the pane is short, so the line opens right under the row it describes instead of covering the list
    if (row && innerHeight <= 480 && pv.previousElementSibling !== row) row.after(pv);
    const g = <K extends keyof SettingsData>(k: K) => settings.get(k);
    const live = this.live(r.key);
    let sample = '';
    if (/^subtitle|^textScale$/.test(r.key)) {
      const mode = g('subtitleMode'), on = g('subtitles') && mode !== 'off';
      const scale = (r.key === 'textScale' ? g('textScale') : g('subtitleScale')) as number;
      const who = g('subtitleSpeakerNames') ? `<span class="who"${g('subtitleSpeakerColours') ? ` style="color:${speakerColour('Mayhew')}"` : ''}>Mayhew:</span> ` : '';
      sample = on ? `<div class="st-pv-scene"><span class="st-pv-sub" data-bg="${esc(String(g('subtitleBackground')))}" style="--s:${scale}">${who}Five hundred a week to sit behind glass.</span></div>`
        : '<div class="st-pv-scene"><span class="st-pv-off">No captions</span></div>';
    } else if (r.key === 'brightness') {
      sample = `<div class="st-pv-steps" style="filter:brightness(${g('brightness')})">${[0.02, 0.06, 0.12, 0.3, 0.6, 0.95].map((l) => `<i style="background:rgb(${l * 255 | 0},${l * 250 | 0},${l * 240 | 0})"></i>`).join('')}</div><span class="st-pv-note">The second square should be just visible.</span>`;
    } else if (r.key === 'touchButtonSize' || r.key === 'touchOpacity') {
      sample = `<div class="st-pv-touch"><i style="transform:scale(${g('touchButtonSize')});opacity:${g('touchOpacity')}">Jump</i><i style="transform:scale(${g('touchButtonSize')});opacity:${g('touchOpacity')}">Use</i></div>`;
    }
    pv.innerHTML = `<div class="st-pv-text"><b>${esc(r.label)}</b><span>${esc(r.help ?? '')}${live ? '' : `${r.help ? ' ' : ''}<em>Takes effect in a later update.</em>`}</span></div>${sample}`;
    pv.classList.toggle('has-sample', !!sample);
    if (row && innerHeight <= 480) requestAnimationFrame(() => pv.scrollIntoView({ block: 'nearest' }));
  }

  constructor(private input: Input) {
    this.el.className = 'u-scroll u-settings st-a';
    window.addEventListener('keydown', (e) => {
      if (!this.listening || this.listening.device !== 'keys') return;
      e.preventDefault(); e.stopPropagation();
      if (e.code !== 'Escape') this.bind(this.listening.action, 'keys', e.code); else { this.listening = null; this.render(); }
    }, true);
    // mouse buttons bind as the engine's codes (Mouse0 fire, Mouse2 aim); listening starts on a click, so the next press is the binding
    window.addEventListener('mousedown', (e) => {
      if (!this.listening || this.listening.device !== 'keys') return;
      e.preventDefault(); e.stopPropagation();
      this.bind(this.listening.action, 'keys', `Mouse${e.button}`);
    }, true);
    window.addEventListener('contextmenu', (e) => { if (this.listening?.device === 'keys') e.preventDefault(); }, true);
  }
  private live(k: keyof SettingsData) { return WIRED.has(k) || !!this.graphics?.()?.applies.includes(k); }
  open(setNav: (items: NavItem[], keep?: boolean, focus?: number) => void) { this.setNav = setNav; this.render(); }
  update() {
    if (this.listening?.device === 'pad') {
      for (let b = 0; b < 17; b++) if (this.input.pad.pressed(b as never) && b !== 9) { this.bind(this.listening.action, 'pad', b); return; }
    }
  }

  private bind(action: ButtonAction, device: 'keys' | 'pad', code: string | number) {
    const all = structuredClone(settings.get('bindings'));
    const cur = (a: ButtonAction) => all[a] ?? { keys: [...(DEFAULT_KEYS[a] ?? [])], pad: [] };
    // conflict: another rebindable action already uses it -> swap
    for (const other of REBINDABLE) {
      if (other === action) continue;
      const o = cur(other);
      if (device === 'keys' && o.keys.includes(code as string)) { o.keys = o.keys.filter((k) => k !== code).concat(cur(action).keys.slice(0, 1)); all[other] = o; this.onToast?.(`Swapped with ${ACTION_NAMES[other]}`); }
    }
    const me = cur(action);
    if (device === 'keys') me.keys = [code as string]; else me.pad = [code as number];
    all[action] = me;
    settings.set('bindings', all);
    this.listening = null; this.render();
  }

  private render() {
    const items: NavItem[] = [];
    // DESIGN_A: a section rail (views, then the groups with their counts) beside one group's rows at a time
    const groups = ROWS.filter((r): r is Extract<Row, { group: string }> => 'group' in r);
    const cur = groups.find((g) => g.group === this.section) ?? groups[0];
    this.el.innerHTML = `<aside class="st-nav"><div class="np-pages st-views"><button data-v="options" class="${this.view === 'options' ? 'on' : ''}">Options</button><button data-v="remap" class="${this.view === 'remap' ? 'on' : ''}">Buttons &amp; keys</button></div>
      ${this.view === 'options' ? `<nav class="st-groups">${groups.map((g) => `<button data-g="${esc(g.group)}" class="${g === cur ? 'on' : ''}"><span>${esc(g.group)}</span><i>${g.keys?.length ?? 0}</i></button>`).join('')}</nav>` : ''}
      <div class="st-extra"></div></aside><section class="st-main"></section>`;
    this.el.querySelectorAll<HTMLElement>('.st-views button').forEach((b) => items.push({ el: b, activate: () => { this.view = b.dataset.v as 'options' | 'remap'; this.render(); } }));
    // choosing a group (confirm, or right on the rail) opens it and moves focus into its rows, like a console settings menu
    const enter = (g: string) => { this.section = g; this.wantMain = true; this.render(); };
    this.el.querySelectorAll<HTMLElement>('.st-groups button').forEach((b) => items.push({ el: b, activate: () => enter(b.dataset.g!), inc: () => enter(b.dataset.g!) }));
    const mainStart = items.length;
    const main = this.el.querySelector('.st-main') as HTMLElement;
    const wrap = document.createElement('div'); wrap.className = 't74-rows st-rows';
    if (this.view === 'options') {
      const head = document.createElement('header'); head.className = 'st-head';
      head.innerHTML = `<span class="a-label">Options · ${cur.keys?.length ?? 0} of ${SETTING_COUNT}</span><h3 class="a-voice">${esc(cur.group)}</h3>`;
      if (cur.keys) { const b = document.createElement('button'); b.className = 'st-reset'; b.textContent = 'Restore defaults'; head.appendChild(b); items.push({ el: b, activate: () => { settings.reset(cur.keys); this.onToast?.(`${cur.group}: defaults restored`); this.render(); } }); }
      const pv = document.createElement('div'); pv.className = 'st-preview'; this.pv = pv;
      main.append(head, wrap, pv);
      if (cur.group === 'Graphics') this.gfxHead(wrap);
      this.options(wrap, items, cur.group);
      if (cur.group === 'Graphics') {
        const b = document.createElement('div'); b.className = 't74-row btn st-bench';
        b.innerHTML = `<div class="k">Run benchmark<small>About a minute at a fixed view. Copy the results and paste them back to us.</small></div><div class="v">›</div>`;
        wrap.appendChild(b); items.push({ el: b, activate: () => this.onBenchmark?.() });
      }
    } else {
      const head = document.createElement('header'); head.className = 'st-head';
      head.innerHTML = `<span class="a-label">${REBINDABLE.length} actions</span><h3 class="a-voice">Buttons and keys</h3>`;
      main.append(head, wrap);
      this.pv = null; this.remap(wrap, items);
    }
    const extra = this.el.querySelector('.st-extra')!;
    for (const [l, fn] of this.extraButtons) { const b = document.createElement('div'); b.className = 't74-row btn'; b.innerHTML = `<div class="k">${esc(l)}</div><div class="v">›</div>`; extra.appendChild(b); items.push({ el: b, activate: fn }); }
    // after choosing a group, land on its first row (past the Restore defaults button)
    // Graphics: the plate saying what's running stays in view above the tier row (the phone pane is short)
    if (this.view === 'options' && cur.group === 'Graphics') requestAnimationFrame(() => requestAnimationFrame(() => this.el.querySelector('.st-gfx')?.scrollIntoView({ block: 'start' })));
    if (this.wantMain) { this.wantMain = false; let i = mainStart; if (items[i]?.el.classList.contains('st-reset') && items.length > i + 1) i++; this.setNav(items, true, i); }
    else this.setNav(items, true);
  }

  /** What's running now, in one plate: the tier (and Auto's choice and where its ladder stands), the render size, the backend. */
  private gfxHead(wrap: HTMLElement) {
    const g = this.graphics?.(); if (!g) return;
    const T = (t: string) => t[0].toUpperCase() + t.slice(1);
    const old = wrap.querySelector('.st-gfx'); const el = document.createElement('div'); el.className = 'st-gfx';
    // the engine can be pinned for the session (a ?quality= link) while the saved choice is Auto: say so, so the header
    // and the lit plate don't contradict each other
    const pinned = !g.auto && settings.get('qualityPreset') === 'auto';
    const step = g.auto && g.autoStep && g.autoStep.level > 0 ? `Stepped down ${g.autoStep.level} of ${g.autoStep.of}: ${esc(g.autoStep.name)}` : g.auto ? 'Holding the full level' : pinned ? 'Fixed for this session' : 'Set by you';
    el.innerHTML = `<div class="sg-tier"><span class="a-label">${g.auto ? 'Auto chose' : 'Running'}</span><b class="a-voice">${esc(T(g.tier))}</b><small>${step}</small></div>
      <div class="sg-res"><span class="a-label">Drawn at</span><b class="a-num">${g.width} × ${g.height}</b><small>${Math.round(g.scale * 100)}% of the screen · ${g.backend === 'webgpu' ? 'WebGPU' : 'WebGL'}${g.adapter ? ` · ${esc(g.adapter)}` : ''}</small></div>
      ${g.restartToApply ? '<p class="sg-note">Restart the game to apply the new level.</p>' : ''}`;
    if (old) old.replaceWith(el); else wrap.prepend(el);
  }

  private options(wrap: HTMLElement, items: NavItem[], only: string) {
    let inGroup = false;
    for (const r of ROWS) {
      if ('group' in r) { inGroup = r.group === only; continue; }
      if (!inGroup) continue;
      const el = document.createElement('div'); el.className = 't74-row';
      const live = this.live(r.key);
      el.innerHTML = `<div class="k">${esc(r.label)}${r.help ? `<small>${esc(r.help)}</small>` : ''}${live ? '' : `<small class="wait">Takes effect in a later update</small>`}</div><div class="v"></div>`;
      const v = el.querySelector('.v') as HTMLElement;
      const key = r.key;
      const paint = () => {
        const val = settings.get(key) as unknown;
        if (r.kind === 'bool') v.textContent = val ? 'On' : 'Off';
        else if (key === 'qualityPreset' && r.kind === 'choice') {
          // the five plates in a row, the chosen one lit; Auto says what it picked
          const g = this.graphics?.();
          v.innerHTML = `<span class="st-tiers">${r.options.map(([o, l]) => `<i class="${o === val ? 'on' : ''}">${esc(l)}${o === 'auto' && val === 'auto' && g ? `<small>${esc(g.tier[0].toUpperCase() + g.tier.slice(1))}</small>` : ''}</i>`).join('')}</span>`;
        }
        else if (r.kind === 'choice') v.textContent = r.options.find(([o]) => o === val)?.[1] ?? (key === 'filmGrain' ? ((val as number) > 0 ? 'On' : 'Off') : String(val));
        else { const t = r.fmt ? r.fmt(val as number) : String(val), f = Math.max(0, Math.min(1, ((val as number) - r.min) / (r.max - r.min)));
          v.innerHTML = `<i class="st-bar"><b style="width:${(f * 100).toFixed(1)}%"></b></i><span>${esc(t)}</span>`; }
      };
      const step = (d: number) => {
        const cur = settings.get(key) as unknown;
        if (r.kind === 'bool') settings.set(key, !cur as never);
        else if (r.kind === 'choice') {
          const i = r.options.findIndex(([o]) => o === cur), next = r.options[(i + d + r.options.length) % r.options.length][0];
          settings.set(key, next as never);
          // iOS asks before giving a page the motion sensors, and only from a tap: ask now, while the player is choosing it
          if ((key === 'steerMode' && next === 'tilt') || (key === 'gyroAim' && next !== 'off')) {
            const DOE = (globalThis as { DeviceOrientationEvent?: { requestPermission?: () => Promise<string> } }).DeviceOrientationEvent;
            if (DOE?.requestPermission) void DOE.requestPermission().then((r2) => {
              if (r2 !== 'granted') { if (key === 'steerMode') settings.set('steerMode', 'stick'); else settings.set('gyroAim', 'off'); this.onToast?.('Motion access was refused: back to the stick. Allow it in Settings → Safari → Motion & Orientation.'); this.render(); }
            }).catch(() => {});
          }
        }
        else { const n = Math.min(r.max, Math.max(r.min, Math.round(((cur as number) + d * r.step) / r.step) * r.step)); settings.set(key, +n.toFixed(3) as never); }
        paint(); this.preview(r, el);
        if (key === 'qualityPreset' || key === 'resolutionScale') setTimeout(() => this.gfxHead(wrap), 80);
      };
      // touch: tap left half to decrease, right half to increase on ranges/choices
      el.addEventListener('pointerup', (e) => { if (r.kind === 'bool') return; const rc = el.getBoundingClientRect(); if (e.pointerType === 'touch') { e.stopPropagation(); step(e.clientX < rc.left + rc.width * 0.55 ? -1 : 1); } });
      // the tier plates: a tap (or click) picks that plate directly
      if (key === 'qualityPreset' && r.kind === 'choice') v.addEventListener('pointerup', (e) => {
        const i = [...v.querySelectorAll('.st-tiers i')].indexOf((e.target as HTMLElement).closest('.st-tiers i') as HTMLElement); if (i < 0) return;
        e.stopPropagation(); settings.set(key, r.options[i][0] as never); paint(); this.preview(r, el); setTimeout(() => this.gfxHead(wrap), 80);
      });
      paint(); wrap.appendChild(el);
      items.push({ el, activate: () => { if (r.kind === 'bool' || this.input.activeDevice !== 'touch') step(1); }, dec: () => step(-1), inc: () => step(1), focus: () => this.preview(r, el) });
      if (!this.pv?.childElementCount) this.preview(r, el);
    }
    void DEFAULTS;
  }

  private remap(wrap: HTMLElement, items: NavItem[]) {
    const b = settings.get('bindings');
    const preset = PAD_PRESETS[settings.get('controlPreset')];
    wrap.insertAdjacentHTML('beforeend', '<p class="st-note">Choose a key or button, then press the new one (mouse buttons too). Esc cancels. Menu navigation (arrows, Enter, A/B) stays fixed so you can always get back here.</p>');
    const head = document.createElement('div'); head.className = 'st-remap head'; head.innerHTML = '<span>Action</span><span>Keyboard</span><span>Controller</span><span></span>'; wrap.appendChild(head);
    for (const a of REBINDABLE) {
      const keys = b[a]?.keys.length ? b[a].keys : DEFAULT_KEYS[a] ?? [];
      const pads = b[a]?.pad.length ? b[a].pad : preset.filter(([, x]) => x === a).map(([btn]) => btn as number);
      const row = document.createElement('div'); row.className = 'st-remap';
      const lk = this.listening?.action === a && this.listening.device === 'keys', lp = this.listening?.action === a && this.listening.device === 'pad';
      row.innerHTML = `<span>${esc(ACTION_NAMES[a] ?? a)}${b[a] ? ' <i>changed</i>' : ''}</span>`;
      const kb = document.createElement('button'); kb.className = `st-bind${lk ? ' listen' : ''}`; kb.innerHTML = lk ? 'Press a key…' : keys.map((k) => `<span class="t74-key">${esc(keyName(k))}</span>`).join(' ') || '—';
      const pb = document.createElement('button'); pb.className = `st-bind${lp ? ' listen' : ''}`; pb.innerHTML = lp ? 'Press a button…' : pads.map((p) => `<span class="t74-key pad">${esc(PAD_NAMES[p])}</span>`).join(' ') || '—';
      const rs = document.createElement('button'); rs.className = 'st-reset'; rs.textContent = 'Default';
      row.append(kb, pb, rs); wrap.appendChild(row);
      items.push({ el: kb, activate: () => { this.listening = { action: a, device: 'keys' }; this.render(); } });
      items.push({ el: pb, activate: () => { this.listening = { action: a, device: 'pad' }; this.render(); } });
      items.push({ el: rs, activate: () => { const all = structuredClone(settings.get('bindings')); delete all[a]; settings.set('bindings', all); this.render(); } });
    }
    const all = document.createElement('div'); all.className = 't74-row btn'; all.innerHTML = '<div class="k">Restore every binding</div><div class="v">↺</div>'; wrap.appendChild(all);
    items.push({ el: all, activate: () => { settings.set('bindings', {}); this.onToast?.('Bindings restored'); this.render(); } });
  }
}
