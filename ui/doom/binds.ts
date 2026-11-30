import type { KeptFiles } from '@games/adapter';
import type { Engine } from '../../lib/api.ts';
import { codeOf, settingOf } from './keys.ts';
import { SETTINGS } from './start.ts';

/**
 * The keys and the mouse the player plays each game with, as its settings files have them: Crispy
 * Doom keeps a bound key as a number (`key_up 72`, `keys.ts`), and a mouse button as Doom's own
 * number for it (`mouseb_fire 0`), in the game's own file or in Crispy's (`SETTINGS`). They are
 * among the player's kept files of the WAD, which the games page reads and keeps current as the
 * game writes them, and they are changed in the Keys dialog: written to the file, which the page
 * hands to the game while it runs (`engine.ts`).
 */

/** A control the keys' drawing shows: its name, and the settings that bind it, the one shown and changed first (Crispy's WASD, beside the arrows). */
export type Control = { name: string; settings: string[] };

/** The controls each game's drawing shows on its keys: those all four share, then each one's own. */
export const CONTROLS: Record<Engine, Record<string, Control>> = (() => {
  const shared: Record<string, Control> = {
    forward: { name: 'Forward', settings: ['key_alt_up', 'key_up'] },
    back: { name: 'Back', settings: ['key_alt_down', 'key_down'] },
    left: { name: 'Left', settings: ['key_alt_strafeleft', 'key_strafeleft'] },
    right: {
      name: 'Right',
      settings: ['key_alt_straferight', 'key_straferight'],
    },
    fire: { name: 'Fire', settings: ['key_fire'] },
    use: { name: 'Use', settings: ['key_use'] },
    run: { name: 'Run', settings: ['key_speed'] },
  };
  const raven = {
    ...shared,
    artifact: { name: 'Artifact', settings: ['key_useartifact'] },
    fly: { name: 'Fly up', settings: ['key_flyup'] },
  };
  return {
    doom: { ...shared, jump: { name: 'Jump', settings: ['key_jump'] } },
    heretic: raven,
    hexen: { ...raven, jump: { name: 'Jump', settings: ['key_jump'] } },
    strife: {
      ...shared,
      jump: { name: 'Jump', settings: ['key_jump'] },
      item: { name: 'Use item', settings: ['key_invUse'] },
      mission: { name: 'Mission', settings: ['key_mission'] },
    },
  };
})();

/** Whether a setting is in Crispy's file rather than the game's own: Crispy's own (`crispy_*`) and a few more keys and buttons. */
export const inCrispy = (name: string): boolean =>
  name.startsWith('crispy_') || ['key_map_toggle', 'mouseb_use', 'mouseb_backward', 'mouseb_prevweapon', 'mouseb_nextweapon'].includes(name);

/**
 * Crispy Doom's own defaults for the settings the drawing shows and the touch controls' turns and
 * look center, the same in Doom, Heretic and Hexen (`moduleDefaults` changes some, and Strife's own).
 */
const DEFAULTS: Record<string, number> = {
  key_up: 72,
  key_alt_up: 17,
  key_down: 80,
  key_alt_down: 31,
  key_left: 75,
  key_right: 77,
  key_lookcenter: 79,
  key_strafeleft: 51,
  key_alt_strafeleft: 30,
  key_straferight: 52,
  key_alt_straferight: 32,
  key_fire: 29,
  key_use: 57,
  key_speed: 54,
  key_jump: 53,
  key_flyup: 73,
  key_useartifact: 28,
  key_invUse: 28,
  key_mission: 17,
  mouseb_fire: 0,
  mouseb_strafe: 1,
  mouseb_forward: 2,
  mouseb_speed: 3,
  mouseb_use: -1,
  mouseb_jump: -1,
  mouseb_backward: -1,
  mouseb_prevweapon: 4,
  mouseb_nextweapon: 3,
};

/**
 * The settings the module plays with where the player has none of their own, over Crispy's, with
 * the keys and the mouse as the quake module plays Quake where the game has the same: mouse look,
 * since the mouse is how the page plays; frames drawn as often as the screen shows them, the game's
 * movement drawn between its 35 tics a second, at 16:9; the right button runs forward, as Quake's
 * does, the middle strafes, and the wheel only changes weapons; E uses, and Space goes up, as in
 * Quake: Doom, Hexen and Strife jump on it, Heretic, which does not jump, flies up. The games also
 * play with the Crispness the household chose: brightmaps (but in Strife, which has none),
 * translucency, smooth lighting, freelook and a dot of a crosshair in all four, and Heretic's
 * automap stats; Doom's jumping, the view's pitch, coloured blood and status bar, smooth automap,
 * flipped corpses, things over and under each other, and every sound played whole, and Strife's
 * smooth automap and whole sounds.
 */
export function moduleDefaults(engine: Engine): Record<string, number> {
  const all = {
    crispy_mouselook: 1,
    crispy_uncapped: 1,
    // RATIO_16_9 in Crispy's widescreen setting.
    crispy_widescreen: 3,
    crispy_brightmaps: 3,
    crispy_translucency: 3,
    crispy_smoothlight: 1,
    crispy_freelook: 1,
    crispy_crosshair: 1,
    mouseb_forward: 1,
    mouseb_strafe: 2,
    mouseb_speed: -1,
    key_use: 18,
  };
  if (engine === 'heretic') return { ...all, key_flyup: 57, crispy_automapstats: 1 };
  if (engine === 'hexen') return { ...all, key_jump: 57 };
  if (engine === 'strife') {
    // Strife has no brightmaps, and keys of its own (`M_BindStrifeControls`): no WASD, its mission
    // on W and its jump on A, which move here, M for the mission; its inventory's end on End, which
    // the others look ahead on, C here; and its inventory scrolled on Insert and Delete, [ and ]
    // here, as in Heretic and Hexen.
    const { crispy_brightmaps: _, ...strife } = all;
    return {
      ...strife,
      key_alt_up: 17,
      key_alt_down: 31,
      key_alt_strafeleft: 30,
      key_alt_straferight: 32,
      key_jump: 57,
      key_mission: 50,
      key_lookcenter: 46,
      key_invLeft: 26,
      key_invRight: 27,
      crispy_smoothmap: 1,
      crispy_soundfull: 1,
    };
  }
  return {
    ...all,
    key_jump: 57,
    // Doom's dot; Heretic's and Hexen's crosshair is a dot unless set otherwise.
    crispy_crosshairtype: 2,
    crispy_jump: 2,
    crispy_pitch: 1,
    crispy_coloredblood: 2,
    crispy_coloredhud: 3,
    crispy_smoothmap: 1,
    crispy_automapstats: 1,
    crispy_flipcorpses: 1,
    crispy_overunder: 1,
    crispy_soundfull: 1,
  };
}

/** What a setting is for a player who has not set it: the module's, else Crispy's. */
const defaultOf = (engine: Engine, name: string): number | undefined => moduleDefaults(engine)[name] ?? DEFAULTS[name];

/** The mouse's settings the drawing shows. */
const MOUSE = Object.keys(DEFAULTS).filter((name) => name.startsWith('mouseb_'));

/** A settings file's lines, by setting. */
export function settingsOf(text: string): Map<string, string> {
  const settings = new Map<string, string>();
  for (const line of text.split('\n')) {
    const match = /^(\S+)\s+(.*?)\s*$/.exec(line);
    if (match) settings.set(match[1], match[2]);
  }
  return settings;
}

/** `text`, a settings file, with `name` set to `value`: its line changed, or one added at the end. */
export function withSetting(text: string, name: string, value: string): string {
  const line = `${name.padEnd(30)}${value}`;
  const pattern = new RegExp(`^${name}\\s.*$`, 'm');
  if (pattern.test(text)) return text.replace(pattern, line);
  return `${text}${text && !text.endsWith('\n') ? '\n' : ''}${line}\n`;
}

/** The player's settings of `engine` in their kept files, both files' merged; undefined while they are read. */
export function settingsIn(kept: KeptFiles, engine: Engine): Map<string, string> | undefined {
  if (!kept.read) return undefined;
  return new Map([...settingsOf(kept.text(SETTINGS[engine].main) ?? ''), ...settingsOf(kept.text(SETTINGS[engine].crispy) ?? '')]);
}

/** A setting's number in `engine`: the player's, else its default. A key from before Crispy (above 127), which the game is started without (`engine.ts`), is the default. */
export function valueOf(settings: Map<string, string> | undefined, name: string, engine: Engine): number | undefined {
  const own = settings?.get(name);
  const value = own !== undefined && /^-?\d+$/.test(own) ? Number(own) : defaultOf(engine, name);
  return name.startsWith('key_') && value !== undefined && value > 127 ? defaultOf(engine, name) : value;
}

/** The physical key a control of `engine` is played with: the first of its settings bound to one. */
export function controlKey(settings: Map<string, string> | undefined, control: Control, engine: Engine): { setting: string; code: string } | undefined {
  for (const setting of control.settings) {
    const value = valueOf(settings, setting, engine);
    const code = value ? codeOf(value) : undefined;
    if (code) return { setting, code };
  }
  return undefined;
}

/**
 * Give `control` of `engine` the physical key `code`, one the game takes (`settingOf`): the setting
 * it shows (or its first) takes the key's number. Another control of the drawing's that had the key
 * takes the one it had, so no key plays two. The changes are written to the player's settings files
 * among `kept`.
 */
export function bindKey(kept: KeptFiles, engine: Engine, control: Control, code: string): void {
  const number = settingOf(code);
  if (number === undefined) return;
  const settings = settingsIn(kept, engine);
  const setting = controlKey(settings, control, engine)?.setting ?? control.settings[0];
  const old = valueOf(settings, setting, engine) ?? 0;
  const changes: [string, number][] = [[setting, number]];
  for (const other of Object.values(CONTROLS[engine])) {
    if (other === control) continue;
    for (const each of other.settings) {
      if (valueOf(settings, each, engine) === number) changes.push([each, old]);
    }
  }
  change(kept, engine, changes);
}

/** The settings the drawing of `engine`'s keys shows, its controls' and the mouse's, which Reset sets back. */
const shown = (engine: Engine): string[] => [...Object.values(CONTROLS[engine]).flatMap((control) => control.settings), ...MOUSE];

/** Back to the default keys and mouse buttons for what `engine`'s drawing shows. */
export function resetKeys(kept: KeptFiles, engine: Engine): void {
  change(kept, engine, shown(engine).map((setting) => [setting, defaultOf(engine, setting) ?? -1]));
}

/** Whether anything `engine`'s drawing shows is set other than by default. */
export function changed(settings: Map<string, string> | undefined, engine: Engine): boolean {
  return shown(engine).some((setting) => valueOf(settings, setting, engine) !== defaultOf(engine, setting));
}

/** Set each setting of `changes` in the player's settings files among `kept`, each file written once when it changed; nothing while they are read. */
function change(kept: KeptFiles, engine: Engine, changes: [string, number][]): void {
  if (!kept.read) return;
  const { main, crispy } = SETTINGS[engine];
  const texts = new Map([main, crispy].map((name) => [name, kept.text(name) ?? '']));
  for (const [name, value] of changes) {
    const file = inCrispy(name) ? crispy : main;
    texts.set(file, withSetting(texts.get(file)!, name, String(value)));
  }
  for (const [name, text] of texts) if (text !== (kept.text(name) ?? '')) kept.write(name, text);
}
