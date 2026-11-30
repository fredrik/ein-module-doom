import type { Command, NodeAttrs } from '@ein/client';
import { coverPathOf, keepCover, type Picture } from '@games/cover';
import { type GameNode, gameNodes } from '@games/nodes';
import { offeredGames } from '@games/offers';
import type { Engine, Game, Wad } from './api.ts';
import { rawTitlePng, titlePng } from './titlepic.ts';

/**
 * The module whose games these are, by its name on their nodes: each WAD a game of its own, a `game` node in
 * `/archive/games` holding the WAD (`@games/nodes`), so everyone signed in plays the same WADs and
 * may add to them. The free game data the module's drop-in offers is fetched into a new one by
 * `games-fetch`, and a WAD dropped on the Games page is uploaded into a new one.
 */
const MODULE = 'doom';

/**
 * The IWADs known by name, with their titles, in the order they came out, which is the list's, and
 * the order an IWAD for a PWAD is looked for in.
 */
const IWADS: {
  name: string;
  title: string;
  engine: Engine;
  maps: 'episodes' | 'levels';
  description: string;
  year?: number;
  developer: string;
  publisher?: string;
}[] = [
  {
    name: 'doom1.wad',
    year: 1993,
    developer: 'id Software',
    publisher: 'id Software',
    title: 'Doom (shareware)',
    engine: 'doom',
    maps: 'episodes',
    description:
      "Knee-Deep in the Dead, the first episode of id Software's Doom (1993): a marine alone against the demons of Hell on Mars's moon Phobos, free to play and pass on.",
  },
  {
    name: 'doom.wad',
    year: 1993,
    developer: 'id Software',
    publisher: 'id Software',
    title: 'Doom',
    engine: 'doom',
    maps: 'episodes',
    description: "id Software's 1993 first-person shooter: a marine alone against the demons of Hell on Mars's moons Phobos and Deimos, and beyond.",
  },
  {
    name: 'doom2.wad',
    year: 1994,
    developer: 'id Software',
    publisher: 'GT Interactive',
    title: 'Doom II',
    engine: 'doom',
    maps: 'levels',
    description: 'Doom II: Hell on Earth (1994): the demons have reached Earth, and the marine fights through thirty levels of a ruined city and back into Hell.',
  },
  {
    name: 'tnt.wad',
    year: 1996,
    developer: 'TeamTNT',
    publisher: 'GT Interactive',
    title: 'Final Doom: TNT: Evilution',
    engine: 'doom',
    maps: 'levels',
    description: "Half of Final Doom (1996): thirty-two levels by TeamTNT, a research base on Jupiter's moon Io overrun by Hell, on Doom II's engine.",
  },
  {
    name: 'plutonia.wad',
    year: 1996,
    developer: 'Dario and Milo Casali',
    publisher: 'GT Interactive',
    title: 'Final Doom: The Plutonia Experiment',
    engine: 'doom',
    maps: 'levels',
    description: "Half of Final Doom (1996): thirty-two hard levels by Dario and Milo Casali, on Doom II's engine.",
  },
  {
    name: 'freedoom1.wad',
    developer: 'the Freedoom project',
    title: 'Freedoom: Phase 1',
    engine: 'doom',
    maps: 'episodes',
    description: "Free game data for Doom's engine, made by its community: four episodes of new levels, monsters and music, played as the first Doom is.",
  },
  {
    name: 'freedoom2.wad',
    developer: 'the Freedoom project',
    title: 'Freedoom: Phase 2',
    engine: 'doom',
    maps: 'levels',
    description: "Free game data for Doom's engine, made by its community: thirty-two levels of new maps, monsters and music, played as Doom II is.",
  },
  {
    name: 'freedm.wad',
    title: 'FreeDM',
    engine: 'doom',
    maps: 'levels',
    description: "Freedoom's deathmatch levels, made for playing against each other.",
    developer: 'the Freedoom project',
  },
  {
    name: 'heretic1.wad',
    year: 1994,
    developer: 'Raven Software',
    publisher: 'id Software',
    title: 'Heretic (shareware)',
    engine: 'heretic',
    maps: 'episodes',
    description:
      "City of the Damned, the first episode of Raven Software's Heretic (1994): an elf alone against the Serpent Riders' undead legions, with a wand and a bag of artifacts. Free to play and pass on.",
  },
  {
    name: 'heretic.wad',
    year: 1994,
    developer: 'Raven Software',
    publisher: 'id Software',
    title: 'Heretic',
    engine: 'heretic',
    maps: 'episodes',
    description:
      "Raven Software's 1994 dark fantasy on Doom's engine: an elf against D'Sparil, the first of the Serpent Riders, through three episodes, or five in Shadow of the Serpent Riders, with artifacts to carry and a sky to look up at.",
  },
  {
    name: 'hexen.wad',
    year: 1995,
    developer: 'Raven Software',
    publisher: 'id Software',
    title: 'Hexen',
    engine: 'hexen',
    maps: 'levels',
    description:
      "Hexen: Beyond Heretic (1995), Raven Software's sequel: a fighter, a cleric or a mage against Korax, the second Serpent Rider, through hubs of levels joined by portals and puzzles.",
  },
  {
    name: 'strife1.wad',
    year: 1996,
    developer: 'Rogue Entertainment',
    publisher: 'Velocity',
    title: 'Strife',
    engine: 'strife',
    maps: 'levels',
    description:
      "Strife: Quest for the Sigil (1996), Rogue Entertainment's role-playing shooter on Doom's engine: a mercenary joins the Front against the Order, talking with the people of a town, taking on missions and carrying what they find.",
  },
];

/** Hexen's demo, four of its levels, is a `hexen.wad` too, without the full game's fifth map. */
const HEXEN_DEMO = {
  title: 'Hexen (demo)',
  description: "The first four levels of Raven Software's Hexen: Beyond Heretic (1995): a fighter, a cleric or a mage in the Seven Portals hub. Free to play and pass on.",
  year: 1995,
  developer: 'Raven Software',
  publisher: 'id Software',
};

/** Strife's spoken dialogue, which is no game: Strife plays it when it is beside `strife1.wad`, in the same game. */
const VOICES = 'voices.wad';

/** Hexen's expansion, Deathkings of the Dark Citadel, played over the full Hexen as a PWAD is, whatever its header says: some releases have it an IWAD. */
const HEXDD = { name: 'hexdd.wad', title: 'Hexen: Deathkings of the Dark Citadel', year: 1996, developer: 'Raven Software', publisher: 'id Software' };

const known = (name: string) => IWADS.find((iwad) => iwad.name === name.toLowerCase());

/** Known IWADs first, then the other WADs. */
const rank = (name: string) => {
  const at = IWADS.findIndex((iwad) => iwad.name === name.toLowerCase());
  return at !== -1 ? at : IWADS.length;
};

/** A map's lump's name: Doom's and Heretic's episodes' `E1M1`, Doom II's, Hexen's and Strife's levels' `MAP01`. */
const MAP = /^(E\d+M\d+|MAP\d+)$/;

/** The maps of `wad`, by their lumps' names, in the order they are played: by episode, then by number. */
function mapsOf(wad: WadDirectory): string[] {
  const order = (map: string) => map.match(/\d+/g)!.map(Number);
  return [...wad.lumps.keys()].filter((lump) => MAP.test(lump)).sort((a, b) => {
    const [x, y] = [order(a), order(b)];
    return x[0] - y[0] || (x[1] ?? 0) - (y[1] ?? 0);
  });
}

/** In `rank`'s order of their files, and by name within it. */
const byRank = (a: Wad, b: Wad): number => rank(a.file) - rank(b.file) || a.id.localeCompare(b.id);

/** `bytes` as a person reads a size: `28 MB`. */
const sizeText = (bytes: number): string =>
  bytes >= 1e9 ? `${(bytes / 1e9).toFixed(1)} GB` : bytes >= 1e6 ? `${Math.round(bytes / 1e6)} MB` : `${Math.max(1, Math.round(bytes / 1e3))} kB`;

/** Where a lump's bytes are in its WAD. */
type Lump = { at: number; size: number };

/** A WAD's header and directory: an IWAD is a whole game, a PWAD adds to one; its lumps by name, the last of a name the one Doom uses. */
type WadDirectory = { path: string; kind: 'IWAD' | 'PWAD'; lumps: Map<string, Lump> };

/** `length` bytes of the file at `path` from `at` on, fewer when it ends sooner. */
async function readRange(cmd: Command, path: string, at: number, length: number): Promise<Uint8Array> {
  const handle = await cmd.sys.vfs.open(cmd.access, path, { mode: 'r' });
  try {
    // 0 is SEEK_SET: from the start of the file.
    await handle.seek(at, 0);
    const bytes = new Uint8Array(length);
    let filled = 0;
    while (filled < length) {
      const chunk = await handle.read(length - filled);
      if (chunk.length === 0) break;
      bytes.set(chunk, filled);
      filled += chunk.length;
    }
    return bytes.subarray(0, filled);
  } finally {
    await handle.close();
  }
}

/** The header and directory of the WAD at `path`, reading only those; undefined when it is not a WAD. */
async function readDirectory(cmd: Command, path: string): Promise<WadDirectory | undefined> {
  const header = await readRange(cmd, path, 0, 12);
  const magic = String.fromCharCode(...header.subarray(0, 4));
  if (header.length < 12 || (magic !== 'IWAD' && magic !== 'PWAD')) return undefined;
  const view = new DataView(header.buffer, header.byteOffset, header.byteLength);
  const count = view.getInt32(4, true);
  const offset = view.getInt32(8, true);
  if (count < 0 || offset < 12) return undefined;
  const directory = await readRange(cmd, path, offset, count * 16);
  if (directory.length < count * 16) return undefined;
  const entries = new DataView(directory.buffer, directory.byteOffset, directory.byteLength);
  const lumps = new Map<string, Lump>();
  for (let i = 0; i < count; i++) {
    const name = String.fromCharCode(...directory.subarray(i * 16 + 8, i * 16 + 16)).replace(/\0.*$/s, '').toUpperCase();
    lumps.set(name, { at: entries.getInt32(i * 16, true), size: entries.getInt32(i * 16 + 4, true) });
  }
  return { path, kind: magic, lumps };
}

/** Whether a WAD has Strife's conversations, its `SCRIPT00` and those of its maps. */
const strifeScripts = (wad: WadDirectory): boolean => [...wad.lumps.keys()].some((lump) => /^SCRIPT\d\d$/.test(lump));

/**
 * The game an IWAD is, by its name when it is known, else by its lumps: Hexen's maps have scripts
 * (`BEHAVIOR`) and a `MAPINFO`, Strife has conversations (`SCRIPT00`), Heretic's title screen is a
 * `TITLE` where Doom's is a `TITLEPIC`.
 */
function engineOf(name: string, iwad: WadDirectory): Engine {
  const named = known(name)?.engine;
  if (named) return named;
  if (iwad.lumps.has('MAPINFO') && iwad.lumps.has('BEHAVIOR')) return 'hexen';
  if (strifeScripts(iwad)) return 'strife';
  if (iwad.lumps.has('TITLE') && !iwad.lumps.has('TITLEPIC')) return 'heretic';
  return 'doom';
}

/** The IWADs here: each one's game by name, its node, its WAD's file and directory, the game it is, and whether it is Hexen's demo. */
type Here = { game: string; path: string; file: string; directory: WadDirectory; engine: Engine; demo: boolean }[];

/** Whether `file` is Hexen's demo: a `hexen.wad` without the full game's fifth map. */
const hexenDemo = (file: string, wad: WadDirectory): boolean => file.toLowerCase() === 'hexen.wad' && !wad.lumps.has('MAP05');

/** The game a PWAD adds to, by its lumps: Hexen's for maps with scripts (`BEHAVIOR`), Strife's for conversations (`SCRIPT00`), else Doom's or Heretic's. */
function familyOf(file: string, pwad: WadDirectory): 'hexen' | 'strife' | 'doom' {
  if (file.toLowerCase() === HEXDD.name || pwad.lumps.has('BEHAVIOR')) return 'hexen';
  return strifeScripts(pwad) ? 'strife' : 'doom';
}

/** The family of games an engine plays, as `familyOf` names them: Doom's and Heretic's together. */
const familyOfEngine = (engine: Engine): 'hexen' | 'strife' | 'doom' => engine === 'hexen' || engine === 'strife' ? engine : 'doom';

/**
 * The IWAD a PWAD is played with, out of the IWADs `here`: a Hexen one for a PWAD whose maps have
 * scripts (`BEHAVIOR`), a Strife one for one with conversations (`SCRIPT00`), else one with the
 * same kind of maps, `MAP01` for Doom II's levels or `E1M1` for Doom's and Heretic's episodes,
 * Doom's before Heretic's, in `IWADS`' order of their files and then any other here of the game.
 * The shareware and demo IWADs are never one, since the games refuse to add a PWAD to them.
 */
function iwadFor(file: string, pwad: WadDirectory, here: Here): Here[number] | undefined {
  const lumps = [...pwad.lumps.keys()];
  const levels = lumps.some((lump) => /^MAP\d\d$/.test(lump));
  const episodes = lumps.some((lump) => /^E\dM\d$/.test(lump));
  const family = familyOf(file, pwad);
  const fits = (iwad: { engine: Engine; maps: 'episodes' | 'levels' }) =>
    familyOfEngine(iwad.engine) === family && (family !== 'doom' || levels === episodes || iwad.maps === (levels ? 'levels' : 'episodes'));
  const full = here.filter((iwad) => !iwad.demo && !['doom1.wad', 'heretic1.wad'].includes(iwad.file.toLowerCase()));
  for (const iwad of IWADS.filter(fits)) {
    const found = full.find((each) => each.file.toLowerCase() === iwad.name);
    if (found) return found;
  }
  return full.find((each) => !known(each.file) && familyOfEngine(each.engine) === family);
}

/**
 * A WAD's title screen as the game shows it, out of `wads`, the WADs it is played with, an IWAD and
 * a PWAD over it, in the order the game loads them: the last that has a lump is the one the game
 * uses, so a PWAD without a title screen or a palette of its own shows its IWAD's. Doom's and
 * Strife's is their `TITLEPIC` (`titlePng`), Heretic's and Hexen's a `TITLE` of raw pixels
 * (`rawTitlePng`). Only the
 * two lumps are read; undefined when there is no title screen or no palette.
 */
async function titlePicture(cmd: Command, wads: WadDirectory[]): Promise<Picture | undefined> {
  const find = (name: string) => wads.map((wad) => wad.lumps.has(name) ? { path: wad.path, ...wad.lumps.get(name)! } : undefined).filter((lump) => lump !== undefined).at(-1);
  const patch = find('TITLEPIC');
  const raw = patch ? undefined : find('TITLE');
  const title = patch ?? raw;
  const palette = find('PLAYPAL');
  if (!title || !palette) return undefined;
  const [picture, colours] = await Promise.all([readRange(cmd, title.path, title.at, title.size), readRange(cmd, palette.path, palette.at, 768)]);
  return await (patch ? titlePng(picture, colours) : rawTitlePng(picture, colours));
}

/** Whether a file named `name` is a WAD the module plays: a `.wad`, and not Strife's voices (`VOICES`). */
const playable = (name: string): boolean => /\.wad$/i.test(name) && name.toLowerCase() !== VOICES;

/**
 * The module's games, known IWADs first, then the free game data the drop-in offers that is not
 * there, as `doom-wads` lists them. A game without a WAD the module plays in it, Strife's voices
 * alone say, is left out. With `only`, a game's path as `games-of` gives it, that game
 * alone, or none when it is no game of the module's: what someone who opened a share link to it
 * reads, who may not read the other games, so a PWAD shared has no IWAD for them.
 */
export async function findWads(cmd: Command, only?: string): Promise<Game[]> {
  if (only !== undefined) {
    const [game] = await gameNodes(cmd, MODULE, only);
    if (!game) return [];
    const all = await gameNodes(cmd, MODULE);
    return await readWads(cmd, all.some((each) => each.name === game.name) ? all : [game], game.name);
  }
  const offered = await offeredGames(cmd, MODULE);
  return [...await readWads(cmd, await gameNodes(cmd, MODULE)), ...offered];
}

/**
 * The WAD in the game `game`: the first by name of the files in it that is a WAD the module plays,
 * with its size and directory, and Strife's voices (`VOICES`) when they are beside it; undefined
 * when there is none.
 */
async function wadIn(cmd: Command, game: GameNode): Promise<{ file: string; size: number; directory: WadDirectory; voices?: string } | undefined> {
  const children = await cmd.sys.vfs.children<NodeAttrs & { size?: number }>(cmd.access, game.path).catch(() => []);
  const files = children.filter((child) => child.node.type === 'file' && playable(child.name)).sort((a, b) => a.name.localeCompare(b.name));
  const voices = children.find((child) => child.node.type === 'file' && child.name.toLowerCase() === VOICES)?.name;
  for (const child of files) {
    const directory = await readDirectory(cmd, `${game.path}/${child.name}`).catch(() => undefined);
    if (directory) return { file: child.name, size: child.node.attrs.size ?? 0, directory, ...(voices ? { voices } : {}) };
  }
  return undefined;
}

/**
 * The games of `games` that hold a WAD, in `rank`'s order of their WADs; with `wanted`, that one
 * alone, the others read only for the IWAD a PWAD is played with.
 */
async function readWads(cmd: Command, games: GameNode[], wanted?: string): Promise<Wad[]> {
  const read = await Promise.all(games.map(async (game) => {
    const wad = await wadIn(cmd, game);
    return wad && { game, ...wad };
  }));
  const wads = read.filter((wad) => wad !== undefined);
  const kindOf = (file: string, directory: WadDirectory) => file.toLowerCase() === HEXDD.name ? 'PWAD' : directory.kind;
  const here: Here = wads.filter((wad) => kindOf(wad.file, wad.directory) === 'IWAD').map(({ game, file, directory }) => ({
    game: game.name,
    path: game.path,
    file,
    directory,
    engine: engineOf(file, directory),
    demo: hexenDemo(file, directory),
  }));
  const installed = await Promise.all(
    wads.filter((wad) => wanted === undefined || wad.game.name === wanted).map(async ({ game, file, size, directory, voices }): Promise<Wad> => {
      const kind = kindOf(file, directory);
      // What the game shows: the IWAD's lumps, and the PWAD's over them.
      const under = kind === 'PWAD' ? iwadFor(file, directory, here) : undefined;
      const engine = under?.engine ?? (kind === 'IWAD' ? engineOf(file, directory) : familyOf(file, directory));
      const cover = await keepCover(cmd, game.path, () => titlePicture(cmd, under ? [under.directory, directory] : [directory]));
      const naming = hexenDemo(file, directory) ? HEXEN_DEMO : file.toLowerCase() === HEXDD.name ? HEXDD : known(file);
      const title = naming?.title ?? game.name;
      const description = naming && 'description' in naming ? naming.description : undefined;
      const iwadTitle = (wad: string) => wad.toLowerCase() === 'hexen.wad' ? 'Hexen' : known(wad)?.title ?? wad;
      const played = kind === 'PWAD' ? under ? `on ${iwadTitle(under.file)}` : 'no IWAD here for it' : undefined;
      const detail = [title === file ? undefined : file, sizeText(size), played].filter(Boolean).join(' · ');
      // A PWAD is played on its own maps, and one without any on its IWAD's.
      const own = mapsOf(directory);
      const maps = own.length > 0 || !under ? own : mapsOf(under.directory);
      return {
        id: game.name,
        title,
        state: 'installed',
        path: game.path,
        file,
        detail,
        ...(description ? { description } : {}),
        genre: 'Shooter',
        ...(naming?.year ? { year: naming.year } : {}),
        ...(naming?.developer ? { developer: naming.developer } : {}),
        ...(naming?.publisher ? { publisher: naming.publisher } : {}),
        players: engine === 'strife' ? 1 : 4,
        platform: 'dos',
        size,
        ...(cover ? { cover } : {}),
        coverPath: coverPathOf(game.path),
        kind,
        engine,
        family: engine,
        ...(under ? { needs: under.game, iwad: { path: under.path, file: under.file } } : {}),
        ...(engine === 'strife' && voices ? { voices } : {}),
        maps,
        // Strife is played alone: multiplayer.patch leaves it as it was.
        hostable: engine !== 'strife' && maps.length > 0 && (kind === 'IWAD' || under !== undefined),
        ...(engine === 'doom' ? {} : { limits: false as const }),
      };
    }),
  );
  return installed.sort(byRank);
}
