/** Which of Crispy Doom's games a WAD is played on: Doom, Heretic, Hexen or Strife. */
export type Engine = 'doom' | 'heretic' | 'hexen' | 'strife';

/**
 * A game, a `game` node of the module's holding a `.wad`, as `doom-wads` answers it: what the Games
 * page reads of it (its `GameEntry`), and what the adapter needs to start it: the WAD's file, and the
 * IWAD a PWAD is played with.
 */
export type Wad = {
  /** Its node's name, which is also how a game's page, its saves and a card know it. */
  id: string;
  /** What the Games page calls it: the game's title for a known IWAD, else its node's name. */
  title: string;
  state: 'installed';
  /** Its node, `/archive/games/<id>`. */
  path: string;
  /** The WAD's file's name in its node, which is also its name in the game's own file system: `doom2.wad`. */
  file: string;
  /** Its file's name and size, and what it is played with, as the Games page shows them under its title. */
  detail: string;
  /** What the game is, for an IWAD the module knows, shown under its title on its page. */
  description?: string;
  /** Its genre on the Games page: `Shooter`, as libretro's database names Doom's. */
  genre: 'Shooter';
  /** For an IWAD the module knows: the year it came out, who made it and who published it. */
  year?: number;
  developer?: string;
  publisher?: string;
  /** The most who play it at once: 4 as the module hosts it, 1 for Strife, which is played alone. */
  players: 1 | 4;
  /** What it was made for: DOS, as every WAD was. */
  platform: 'dos';
  /** Bytes. */
  size: number;
  /**
   * Its picture, `coverPath` once it is there: its title screen, Doom's and Strife's `TITLEPIC` or
   * Heretic's and Hexen's `TITLE`, written there as a PNG the first time it is listed, or a frame
   * taken on its page since; none when there is none to show.
   */
  cover?: string;
  /** `coverPhoto` in its node, where its picture is kept. */
  coverPath: string;
  /** Whether it is a whole game, an IWAD, or adds to one, a PWAD. */
  kind: 'IWAD' | 'PWAD';
  /** The game it is played on: an IWAD's own, a PWAD's IWAD's. */
  engine: Engine;
  /** The same, as the Games page knows it: which games a dropped file goes into (`drops` in `etc/games.d/games.json`). */
  family: Engine;
  /** A PWAD's IWAD, the game it is played with, by its node's name; none when there is none for it here. */
  needs?: string;
  /** That IWAD's node and its WAD's file's name in it, which the engine reads it from. */
  iwad?: { path: string; file: string };
  /** Strife's spoken dialogue, `voices.wad`, by its file's name in the game's node, when it is there beside `strife1.wad`. */
  voices?: string;
  /** Its maps by their lumps' names (`E1M1`, `MAP01`): a PWAD's own, or its IWAD's when it has none. */
  maps: string[];
  /** Whether it can be hosted for others to join: it has maps, a PWAD has its IWAD here, and it is not Strife's. */
  hostable: boolean;
  /** False for a game whose deathmatch has no time limit, Heretic's and Hexen's; Doom's has. */
  limits?: false;
};

/** A WAD of the free game data the drop-in offers (`etc/games.d/games.json`), which `games-fetch` fetches, while there is no game by its name. */
export type OfferedWad = {
  /** The name of the game it is fetched as, and what `games-fetch doom` takes. */
  id: string;
  title: string;
  state: 'offered';
  /** Its genre on the Games page, as its offer in the drop-in says it. */
  genre?: string;
  /** What it is, and the bytes fetching it downloads. */
  about: string;
  download: number;
};

/** A WAD as `doom-wads` answers it: a game here, or offered to fetch. */
export type Game = Wad | OfferedWad;
