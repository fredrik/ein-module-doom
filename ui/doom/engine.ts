import { fileUrl } from '@ein/ui/lib';
import type { RunningGame, StartOptions, Written } from '@games/adapter';
import { startWorkerGame } from '@games/worker';
import type { Wad } from '../../lib/api.ts';
import { inCrispy, moduleDefaults, settingsOf, withSetting } from './binds.ts';
import { scancode, WHEEL_DOWN, WHEEL_UP } from './keys.ts';
import { type DoomInput, type DoomStart, enginePath, SAVES, SETTINGS } from './start.ts';

/** Where the module's built engines sit in EiN's tree: `doom`, `heretic`, `hexen` and `strife`, each a glue and its wasm. */
const ASSETS = '/usr/modules/doom/assets';

/**
 * A settings file as the game is started with it: a key from before Crispy Doom, which kept keys
 * above 127 that Crispy reads as none, is left out, so the game binds its default; the module's
 * defaults (`moduleDefaults`) the player has not set are added; and the sample rate is this
 * browser's (`ein_start`), not that of the one they were written in.
 */
function startingSettings(data: Uint8Array | undefined, defaults: [string, number][]): Uint8Array<ArrayBuffer> | undefined {
  let text = (data ? new TextDecoder().decode(data) : '')
    .split('\n')
    .filter((line) => !/^snd_samplerate\s/.test(line) && !(Number(/^key_\w+\s+(\d+)/.exec(line)?.[1]) > 127))
    .join('\n');
  const own = settingsOf(text);
  for (const [setting, value] of defaults) if (!own.has(setting)) text = withSetting(text, setting, String(value));
  return text ? new TextEncoder().encode(text) : undefined;
}

/**
 * Start `game`'s WAD, and the IWAD under it when it is a PWAD, read from the IWAD's own game, on its
 * engine, Crispy Doom's Doom, Heretic, Hexen or Strife, in the module's engine worker
 * (`engine-worker.ts`, `mod.json` `ui.workers`). The game's file system has the WADs under their files' own names, which
 * is what the games tell themselves apart by, read from EiN as they ask for them, Strife's voices
 * beside its IWAD, where it looks for them; and the player's `kept` files where the
 * game reads them, its saves in `SAVES` listed by Load Game, its settings read as it starts.
 * `sound` plays what the engine mixes; without it the game is silent. `onKeep` hears each game
 * saved, and the settings as the game writes them, on Quit and as its menu closes.
 *
 * With `servers`, the network every server of the game is on, the game's menu has Join Game, which
 * finds them; with `online` the game joins that one as it starts, playing a game already under way
 * through to where the others are first (`engine/ein_net.c`). With others the player plays under
 * `name`, their account's.
 *
 * The keys go to the engine as SDL scancodes (`keys.ts`), but for the touch controls' turns of the
 * wheel (`WHEEL_UP`, `WHEEL_DOWN`); the mouse, once the page has handed it over, as its movement,
 * its buttons in SDL's numbering (the browser's plus one) and its wheel. A
 * settings file the Keys dialog writes (`changed`) goes to the engine as the settings in it that
 * differ from those it plays with.
 */
export async function startDoom(
  { game, sound, log, kept, onKeep, name, online, servers }: StartOptions<Wad>,
): Promise<RunningGame> {
  if (game.kind === 'PWAD' && !game.iwad) {
    throw new Error(
      `${game.title} adds to a game, and there is no IWAD here for it: drop the game's IWAD on the Games page`,
    );
  }
  const engine = game.engine;
  const { iwad, voices } = game;
  const wads = iwad ? ['-iwad', `/${iwad.file}`, '-file', `/${game.file}`] : ['-iwad', `/${game.file}`];
  const { main, crispy } = SETTINGS[engine];
  const defaults = Object.entries(moduleDefaults(engine));
  const settings = [main, crispy].flatMap((name) => {
    const data = startingSettings(
      kept.find((file) => file.name === name)?.data,
      defaults.filter(([setting]) => inCrispy(setting) === (name === crispy)),
    );
    return data ? [{ path: enginePath(name), data }] : [];
  });
  const saves = kept.filter((file) => !Object.values(SETTINGS).some((each) => each.main === file.name || each.crispy === file.name));
  // The player's settings files as they were last kept, the game's writes and the Keys dialog's: a
  // file the dialog writes differs from them only in what it changed.
  const playing = new Map([main, crispy].map((name) => [name, settingsOf(new TextDecoder().decode(kept.find((file) => file.name === name)?.data ?? new Uint8Array()))]));
  let post: ((input: DoomInput) => void) | undefined;
  const running = await startWorkerGame<DoomStart>('doom', 'engine', {
    payload: {
      engine,
      glue: fileUrl(`${ASSETS}/${engine}.js`),
      wasm: fileUrl(`${ASSETS}/${engine}.wasm`),
      args: [engine, ...wads, '-savedir', SAVES],
      ...(name ? { name } : {}),
      ...(online ? { join: online.address } : {}),
    },
    lazy: [
      { path: `/${game.file}`, url: fileUrl(`${game.path}/${game.file}`), size: game.size },
      ...(iwad ? [{ path: `/${iwad.file}`, url: fileUrl(`${iwad.path}/${iwad.file}`) }] : []),
      ...(voices ? [{ path: `/${voices}`, url: fileUrl(`${game.path}/${voices}`) }] : []),
    ],
    files: [
      ...settings,
      ...saves.map(({ name, data }) => ({ path: enginePath(name), data })),
    ],
    controls(send) {
      post = (input) => send({ type: 'input', data: input });
      const press = (pressed: boolean, key: number | undefined): boolean => {
        if (key === undefined) return false;
        send({ type: 'key', pressed, key });
        return true;
      };
      return {
        key(pressed, code) {
          if (code !== WHEEL_UP && code !== WHEEL_DOWN) return press(pressed, scancode(code));
          if (pressed) post?.({ wheel: code === WHEEL_UP ? 1 : -1 });
          return true;
        },
        button(pressed, button) {
          send({ type: 'button', pressed, button: button + 1 });
          return true;
        },
        wheel: (up) => post?.({ wheel: up ? 1 : -1 }),
      };
    },
  }, {
    sound,
    log,
    onKeep: (written: Written) => {
      for (const file of written.files) if (file.name === main || file.name === crispy) playing.set(file.name, settingsOf(new TextDecoder().decode(file.data)));
      onKeep?.(written);
    },
    online,
    servers,
  });
  return {
    ...running,
    changed({ name, data }) {
      if (name !== main && name !== crispy) return;
      const now = settingsOf(new TextDecoder().decode(data));
      const was = playing.get(name);
      for (const [setting, value] of now) if (was?.get(setting) !== value) post?.({ set: { name: setting, value } });
      playing.set(name, now);
    },
  };
}
