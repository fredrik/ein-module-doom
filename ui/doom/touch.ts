import type { GameTouch, KeptFiles, TouchControl } from '@games/adapter';
import type { Engine, Game } from '../../lib/api.ts';
import { type Control, controlKey, CONTROLS, settingsIn, valueOf } from './binds.ts';
import { WHEEL_DOWN, WHEEL_UP } from './keys.ts';

/**
 * The games on a touch screen, beside the game: on the left a d-pad that walks forward and back on
 * the arrows, which also move through the game's menus, and turns, slowly near its middle and faster
 * further out, a tap in its middle using, with Menu, OK and Map over it; by the game's edge a slider
 * that looks up and down, slid aside to jump or fire;
 * on the right Fire, Use, Jump (Heretic's Fly, up on its wings), Run while held, and Weapon, the
 * next one. Each presses the player's key of its control (`binds.ts`); Weapon turns the wheel the way
 * the player's next weapon is on. A finger dragged over the game turns and looks as the mouse does.
 */

const RED = '#c8342e';

/**
 * How fast the d-pad turns with the thumb at its rim, in the mouse's counts a second: about 240° a
 * second, as the keyboard's arrows turn. At 2900 a second a tic of Crispy's 35 gets 83 counts,
 * which its acceleration makes 2 × 83 − 10 = 156, of 8 angle units each: 1248 units a tic, 43680
 * a second of the 65536 of a whole turn. Near the middle the counts stay under the acceleration's
 * threshold, a few degrees a second.
 */
const TURN = 2900;

/**
 * How fast the slider looks up or down with the thumb at an end, in the mouse's counts a second:
 * the view's whole pitch, 1600 counts where mouse look is on, in a second.
 */
const AIM = 1600;

/** The key of `control` the player plays `engine` with, else `fallback`. */
function keyOf(settings: Map<string, string> | undefined, engine: Engine, control: Control, fallback: string): string {
  return controlKey(settings, control, engine)?.code ?? fallback;
}

/** The wheel's way the player's settings give the next weapon on: Doom's mouse button 3 is the wheel up, 4 down. */
const nextWeapon = (settings: Map<string, string> | undefined, engine: Engine): string => valueOf(settings, 'mouseb_nextweapon', engine) === 4 ? WHEEL_DOWN : WHEEL_UP;

/** The controls of `game`'s engine with the player's keys of it among `kept`. */
function controls(game: Game, kept: KeptFiles): { left: TouchControl[]; right: TouchControl[] } {
  const engine: Engine = game.state === 'installed' ? game.engine : 'doom';
  const settings = settingsIn(kept, engine);
  const ours = CONTROLS[engine];
  const key = (control: Control, fallback: string) => keyOf(settings, engine, control, fallback);
  const pill = (id: string, x: number, y: number, size: number, key: string, label: string): TouchControl => ({ kind: 'button', id, x, y, size, key, label, shape: 'pill' });
  const round = (id: string, x: number, y: number, size: number, key: string, label: string, color?: string): TouchControl => ({
    kind: 'button',
    id,
    x,
    y,
    size,
    key,
    label,
    ...(color ? { color } : {}),
  });
  // Forward and back on the arrows first, Crispy's own, which its menus move on too.
  const forward = { name: 'Forward', settings: ['key_up', 'key_alt_up'] };
  const back = { name: 'Back', settings: ['key_down', 'key_alt_down'] };
  const turnLeft = { name: 'Turn left', settings: ['key_left'] };
  const turnRight = { name: 'Turn right', settings: ['key_right'] };
  const up = ours.jump ?? ours.fly;
  const left: TouchControl[] = [
    pill('menu', 25, 30, 36, 'Escape', 'Menu'),
    pill('map', 75, 30, 36, 'Tab', 'Map'),
    // Enter chooses in the menus, and in Heretic and Hexen uses the artifact.
    pill('ok', 50, 66, 40, 'Enter', 'OK'),
    {
      kind: 'dpad',
      id: 'dpad',
      x: 50,
      y: 136,
      size: 88,
      keys: {
        up: key(forward, 'ArrowUp'),
        down: key(back, 'ArrowDown'),
        left: key(turnLeft, 'ArrowLeft'),
        right: key(turnRight, 'ArrowRight'),
      },
      turn: TURN,
      center: { key: key(ours.use, 'KeyE'), label: 'Use' },
    },
  ];
  const jump = key(up, 'Space');
  const right: TouchControl[] = [
    {
      kind: 'slider',
      id: 'aim',
      x: -22,
      y: 110,
      size: 130,
      look: AIM,
      keys: { left: jump, right: key(ours.fire, 'ControlLeft') },
      labels: { left: engine === 'heretic' ? 'Fly' : 'Jump', right: 'Fire' },
    },
    round('fire', 60, 150, 50, key(ours.fire, 'ControlLeft'), 'Fire', RED),
    round('use', 18, 128, 30, key(ours.use, 'KeyE'), 'Use'),
    round('jump', 72, 96, 32, jump, engine === 'heretic' ? 'Fly' : 'Jump'),
    round('run', 28, 88, 30, key(ours.run, 'ShiftRight'), 'Run'),
    round('weapon', 56, 52, 28, nextWeapon(settings, engine), 'Weapon'),
  ];
  return { left, right };
}

/**
 * The touch controls for the games page (`GameAdapter.touch`), each by an id of its own, and the
 * mouse's counts for each pixel a finger moves over the game. A finger across the game's frame,
 * some 480 pixels on a phone, turns about half round at Crispy's default sensitivity: a count
 * turns 8 of the 65536 angle units of a whole turn, and twice that, less 10 counts a tic, once
 * the mouse moves more than 10 counts a tic (its acceleration), as a finger sweeping does; so half a
 * turn is some 2100 counts. A finger moving slower than about 80 pixels a second aims at half that
 * rate. A drag up or down the frame's height, some 360 pixels, spans the view's whole pitch, 1600
 * counts, where mouse look is on.
 */
export const touch: GameTouch<Game> = { controls, look: 4.5 };
