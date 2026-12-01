import type { KeptFiles } from '@games/adapter';
import { keyLabel, keyName } from '@games/key-names';
import { KeyCap, MouseDrawing, PadDrawing, PickerLine, useKeyPicker } from '@games/keyboard';
import { useCallback } from 'react';
import type { Engine, Game } from '../../lib/api.ts';
import { bindKey, changed, type Control, controlKey, CONTROLS, resetKeys, settingsIn, valueOf } from './binds.ts';
import { settingOf } from './keys.ts';

/**
 * The keyboard and the mouse a game is played with, drawn with the player's keys on them: those
 * that move, fire, use and run, and Heretic's, Hexen's and Strife's own, and what the mouse's
 * buttons and wheel do. Doom has no menu to change its keys in, so the Keys dialog is where they change: a click
 * on a key and then a key gives it that key (`bindKey`), in the game running too.
 */

/** Where each control's key cap is: `x`, `y` and its width, in the drawing's 320 by 124; Space's and Use's are `capAt`'s. */
const CAPS: Record<string, { x: number; y: number; w: number }> = {
  fire: { x: 0, y: 2, w: 60 },
  forward: { x: 78, y: 2, w: 34 },
  artifact: { x: 120, y: 2, w: 44 },
  item: { x: 120, y: 2, w: 44 },
  left: { x: 40, y: 42, w: 34 },
  back: { x: 78, y: 42, w: 34 },
  right: { x: 116, y: 42, w: 34 },
  fly: { x: 158, y: 42, w: 44 },
  mission: { x: 158, y: 42, w: 44 },
  run: { x: 0, y: 82, w: 60 },
};

/** Each game's control on Space, the wide cap: what goes up, as Quake's Space does. Use is then a key of its own. */
const SPACE: Record<Engine, string> = { doom: 'jump', heretic: 'fly', hexen: 'jump', strife: 'jump' };

/** Where a control's cap is in `engine`'s drawing. */
function capAt(engine: Engine, id: string): { x: number; y: number; w: number } {
  if (id === SPACE[engine]) return { x: 66, y: 82, w: 118 };
  if (id === 'use') return { x: 168, y: 2, w: 34 };
  return CAPS[id];
}

/** What each of the game's mouse settings does, as the drawing names it. */
const MOUSE_ACTIONS: Record<string, string> = {
  // The wheel's weapons first: Crispy also binds Run to the wheel turning up, which a turn holds for no time.
  mouseb_nextweapon: 'Next weapon',
  mouseb_prevweapon: 'Prev weapon',
  mouseb_fire: 'Fire',
  mouseb_strafe: 'Strafe',
  mouseb_forward: 'Forward',
  mouseb_backward: 'Back',
  mouseb_speed: 'Run',
  mouseb_use: 'Use',
  mouseb_jump: 'Jump',
};

/** The keys that are never a control's: Escape, which lets go of a change, F8, a screenshot, and F11, fullscreen. */
const RESERVED = new Set(['Escape', 'F8', 'F11']);

/** Whether a key can be a control's: one the game takes, and not one of `RESERVED`. */
const takes = (code: string): boolean => !RESERVED.has(code) && settingOf(code) !== undefined;

/** What the mouse's button `button`, in Doom's numbering (0 the left, 1 the right, 2 the middle, 3 and 4 the wheel up and down), does: the first setting bound to it. */
function mouseAction(settings: Map<string, string> | undefined, button: number, engine: Engine): string {
  for (const [setting, action] of Object.entries(MOUSE_ACTIONS)) {
    if (valueOf(settings, setting, engine) === button) return action;
  }
  return '';
}

/** A control's key cap: its key, the control's name under it, dim when no key plays it; lit while it waits for its new key. Without `onPick` it only shows its key. */
function Cap({ id, engine, control, code, waiting, onPick }: { id: string; engine: Engine; control: Control; code: string | undefined; waiting: boolean; onPick?(): void }) {
  const { x, y, w } = capAt(engine, id);
  const title = code ? `${control.name}: ${keyName(code)}` : `${control.name}: no key`;
  return (
    <KeyCap
      id={id}
      x={x}
      y={y}
      w={w}
      label={code && keyLabel(code)}
      name={control.name}
      title={title}
      dim={!code}
      waiting={waiting}
      {...onPick ? { onPick } : {}}
    />
  );
}

/** The mouse at `x`,`y`: what its buttons do on them, its wheel's two ways and its click under them, and that moving it looks around. */
function Mouse({ x, y, settings, engine }: { x: number; y: number; settings: Map<string, string> | undefined; engine: Engine }) {
  const [left, right, middle, up, down] = [0, 1, 2, 3, 4].map((button) => mouseAction(settings, button, engine));
  const look = valueOf(settings, 'crispy_mouselook', engine) !== 0;
  return (
    <MouseDrawing
      x={x}
      y={y}
      left={left}
      right={right}
      wheel={{ up, down }}
      middle={middle}
      foot={look ? 'Look' : 'Turn'}
      title={`Left button: ${left || 'nothing'}. Right button: ${right || 'nothing'}. Wheel up: ${up || 'nothing'}, down: ${down || 'nothing'}. Moving it ${
        look ? 'looks around' : 'turns'
      }.`}
    />
  );
}

/**
 * The keys and the mouse `game` is played with, the player's keys on them. An `editable` one, in the
 * Keys dialog, has under it what a click does: the line says which control a waiting key is for,
 * and Reset goes back to Crispy Doom's keys once any differ. While a key waits the next key pressed
 * is its own, kept from the game and the page; Escape lets go.
 */
export function DoomPad({ game, editable, kept }: { game: Game; editable: boolean; kept: KeptFiles }) {
  const engine: Engine = game.state === 'installed' ? game.engine : 'doom';
  const settings = settingsIn(kept, engine);
  const controls = CONTROLS[engine];
  const onKey = useCallback((id: string, code: string) => bindKey(kept, engine, controls[id], code), [kept, engine, controls]);
  const [waiting, setWaiting] = useKeyPicker(onKey, takes);
  const current = waiting && controlKey(settings, controls[waiting], engine);
  const below = editable && (
    <PickerLine
      {...waiting ? { waiting: { name: controls[waiting].name, keeps: current ? keyName(current.code) : 'none' } } : {}}
      idle='Click a key to change it'
      {...changed(settings, engine) ? { onReset: () => resetKeys(kept, engine) } : {}}
    />
  );
  return (
    <PadDrawing below={below}>
      {Object.entries(controls).map(([id, control]) => (
        <Cap
          key={id}
          id={id}
          engine={engine}
          control={control}
          code={controlKey(settings, control, engine)?.code}
          waiting={waiting === id}
          {...editable ? { onPick: () => setWaiting(id) } : {}}
        />
      ))}
      <Mouse x={222} y={4} settings={settings} engine={engine} />
    </PadDrawing>
  );
}
