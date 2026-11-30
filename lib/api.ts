/** Which of Crispy Doom's games a WAD is played on: Doom, Heretic or Hexen. */
export type Engine = 'doom' | 'heretic' | 'hexen';

/**
 * A `.wad` in the WAD folder, as `doom-wads` answers it: what the Games page reads of it (its
 * `GameEntry`), and what the adapter needs to start it: the IWAD a PWAD is played with.
 */
export type Wad = {
  /** The file's name, which is also how a game's page and a card remember it. */
  id: string;
  /** What the Games page calls it: the game's title for a known IWAD, else the file's name. */
  title: string;
  state: 'installed';
  /** The file. */
  path: string;
  /** Its file's name and size, and what it is played with, as the Games page shows them under its title. */
  detail: string;
  /** What the game is, for an IWAD the module knows, shown under its title on its page. */
  description?: string;
  /** Its genre on the Games page: `Shooter`, as libretro's database names Doom's. */
  genre: 'Shooter';
  /** Bytes. */
  size: number;
  /**
   * Its picture, `coverPath` once it is there: its title screen, Doom's `TITLEPIC` or Heretic's and
   * Hexen's `TITLE`, written there as a PNG the first time it is listed, or a frame taken on its page
   * since; none when there is none to show.
   */
  cover?: string;
  /** `coverPhoto` beneath its file, where its picture is kept. */
  coverPath: string;
  /** Whether it is a whole game, an IWAD, or adds to one, a PWAD. */
  kind: 'IWAD' | 'PWAD';
  /** The game it is played on: an IWAD's own, a PWAD's IWAD's. */
  engine: Engine;
  /** A PWAD's IWAD, the one in the folder it is played with; none when there is none for it here. */
  iwad?: string;
  /** Its maps by their lumps' names (`E1M1`, `MAP01`): a PWAD's own, or its IWAD's when it has none. */
  maps: string[];
  /** Whether it can be hosted for others to join: it has maps, and a PWAD has its IWAD here. */
  hostable: boolean;
  /** False for a game whose deathmatch has no time limit, Heretic's and Hexen's; Doom's has. */
  limits?: false;
};

/** A WAD of the free game data the drop-in offers (`etc/games.d/games.json`), which `games-fetch` fetches, while it is not in the folder. */
export type OfferedWad = {
  /** The file it is fetched as, and what `games-fetch doom` takes. */
  id: string;
  title: string;
  state: 'offered';
  /** Its genre on the Games page, as its offer in the drop-in says it. */
  genre?: string;
  /** What it is, and the bytes fetching it downloads. */
  about: string;
  download: number;
};

/** A WAD as `doom-wads` answers it: in the folder, or offered to fetch. */
export type Game = Wad | OfferedWad;
