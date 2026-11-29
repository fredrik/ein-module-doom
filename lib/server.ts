/**
 * The engine the doom-server service runs hosted games with (`GameServers`): each game is Crispy
 * Doom's server (`engine/ein_server.c`), which the games module runs in a worker of its own
 * (`startWasmServer`), so a slow moment never holds up EiN. The server runs no game; it passes each
 * player's ticcmds to the others, so it needs none of the game's WADs, only how the game is played:
 * its map, its mode, how many may play, and whose it is.
 */
import type { Command } from '@ein/client';
import type { ServerInfo } from '@games/api';
import type { ServerEngine } from '@games/host';
import { startWasmServer } from '@games/wasm-server';

/** Where the module is in EiN's tree: the server's build in `assets/`. */
const MODULE = '/usr/modules/doom';

/** The modes a game is hosted in, as the server takes them: deathmatch, or cooperative without it. */
const MODES = ['deathmatch', 'coop'];

/** How hard a hosted game is: Hurt Me Plenty, Doom's own middle, on the games' scale of 1 to 5. */
const SKILL = 3;

/** The episode and the map a map's name is: `E2M4` is 2 and 4, `MAP07` 1 and 7; undefined for any other name. */
function warpOf(map: string): [number, number] | undefined {
  const episode = /^E(\d)M(\d+)$/i.exec(map);
  if (episode) return [Number(episode[1]), Number(episode[2])];
  const level = /^MAP(\d+)$/i.exec(map);
  return level ? [1, Number(level[1])] : undefined;
}

/**
 * The server's command line for the game `info` asks for (`engine/ein_server.c`): its mode, map,
 * skill and how many may play, the minutes a deathmatch's level lasts when it has a time limit, and
 * the account that started it, one word, which the games' own search for games lists it as. A deathmatch is played without the map's monsters, as players play
 * one: they would stand at the players' starts and kill whoever comes in.
 */
function serverArgs(info: ServerInfo): string[] {
  const warp = warpOf(info.map);
  if (!warp) {
    throw new Error(`${info.map} is not a map of Doom's, Heretic's or Hexen's`);
  }
  if (!MODES.includes(info.mode)) {
    throw new Error(
      `${info.title} is hosted in ${MODES.join(' or ')}, not ${info.mode}`,
    );
  }
  return [
    'doom-server',
    ...(info.mode === 'deathmatch' ? ['-deathmatch', '-nomonsters'] : []),
    '-warp',
    String(warp[0]),
    String(warp[1]),
    '-skill',
    String(SKILL),
    '-players',
    String(info.maxPlayers),
    '-servername',
    info.startedBy,
    ...(info.limits?.minutes ? ['-timer', String(info.limits.minutes)] : []),
  ];
}

/** The engine that runs `cmd`'s hosted games, each Crispy Doom's server in a worker of its own. */
export function serverEngine(cmd: Command): ServerEngine {
  return {
    start: (info, io) =>
      startWasmServer(cmd, {
        glue: `${MODULE}/assets/doom-server.js`,
        wasm: `${MODULE}/assets/doom-server.wasm`,
        args: serverArgs(info),
      }, io),
  };
}
