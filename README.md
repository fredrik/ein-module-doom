# doom

A module for [EiN](https://einhq.eu) that plays Doom, Heretic, Hexen and Strife in the browser.

The games have sound and music, mouse look, keys you can rebind, and controls for a touch screen.
They are played alone or, but for Strife, together, on servers EiN hosts, and a link shares a game
with someone who has no account. They are on EiN's **Games** page, which the games module gives: this module brings
the engines and the WADs, and the games module the page each is played on, the saves, the sound,
and the upload of a WAD you drop on the page.

The engines are [Crispy Doom](https://github.com/fabiangreffrath/crispy-doom)'s Doom, Heretic,
Hexen and Strife, each built to WebAssembly with Emscripten, single-threaded, with a platform layer of their
own (`engine/ein_*.c`) and no SDL. A game runs in the module's Web Worker, on the games module's kit
for an engine in a worker, not on the page: the worker loads its engine at runtime from the
module's `assets/` directory and reads the WADs from EiN a piece at a time as the game asks for
them, so a level is downloaded as it is played. Crispy draws at 640 by 400, wider to fit a wide
screen, and as often as the screen shows a frame, its movement drawn between the game's 35 tics a
second; the frames come out at the shape they had on a 4:3 CRT.

It is not one of EiN's own modules and has nothing to do with a family's archive.

## How it fits together

```
 the Games page (games module)                   the engine's worker (this module)
┌────────────────────────────────┐ tick, input  ┌──────────────────────────────────┐
│ the canvas, the keyboard and   │ ───────────▶ │ doom.wasm, heretic.wasm or       │
│ the mouse, Web Audio, and the  │              │ hexen.wasm: Crispy Doom, its     │
│ player's saves and settings in │ ◀─────────── │ effects mixed over OPL3 music    │
│ ~/.games/doom                  │  the frame,  └──────────────────────────────────┘
└────────────────────────────────┘  the sound,           │ a piece of a WAD,
                                    files it wrote       ▼ as the game asks for it
                                          /archive/games/<game>/<file>.wad
```

The page and the worker talk by `postMessage` only, with no shared memory. Each animation frame the
page sends a tick; the worker runs the game's frame and answers with it, the sound for the time
since the last tick, and whether the game's menu is up. Nothing of the game's runs on the page's
thread.

## Install

It needs an EiN whose core has module API 0.15.77 or later, which gives a module its Web Workers,
and EiN's games module (`games`, 0.3.0-dev.7 or later, where every game is a node of its own in `/archive/games`). As
an administrator, open **Settings → Modules**, choose **Install**, and give
`https://github.com/fredrik/ein-module-doom` under **From a repository**.

The games are on the **Games** page, under Browse in the sidebar, a card each. The module comes with
no game data. Until it is there, the Games page offers free game data under **Free downloads**:
[Freedoom](https://freedoom.github.io), whose **Phase 1** plays as Doom and **Phase 2** as Doom II,
**Heretic (shareware)**, its first episode, and **Hexen (demo)**, its first four levels, which
Raven Software let anyone play and pass on. **Download**, for an administrator (EiN lets only the
administrator fetch from the internet), downloads Freedoom's release or the game's from the
[idgames archive](https://www.doomworld.com/idgames/), checks it against its SHA-256 and puts the
WAD in a game of its own: Freedoom's release holds both phases, and each **Download** keeps the one
it was chosen on. Nothing is downloaded when the module is installed.

## Play

Each WAD is a game of its own, a node in `/archive/games` named after its file without `.wad`
(`doom2.wad` is `doom2`), which holds the WAD and its cover. Its card on the Games page has its
title screen, read out of the WAD (a PWAD without one shows its IWAD's), and under its title its
file's name and size, and for a PWAD the IWAD it is played with; the known games come first, in the
order they came out. Choose one to open its page, `/games/doom/<game>`, and **Play** to play it.

Click the game, so it has the keyboard and the mouse. They play as the quake module plays Quake,
where the game has the same: the mouse looks around, up and down too, its left button fires and its
right runs forward, the wheel changes weapons; WASD or the arrows move, Ctrl fires, Shift runs, Alt
strafes; Escape opens the game's menu and gives the mouse back, Tab shows the map. E opens doors,
and Space goes up, as in Quake: Doom, Hexen and Strife jump, Heretic, which does not, flies up once
it has wings. Heretic and Hexen also fly and use their artifacts from the keyboard. While the game
has the focus it takes these keys before EiN does, Alt+letter included; click outside it to give
them back.

Strife has keys of its own, which the module moves off WASD: E also talks, and in a conversation
the arrows choose an answer and Enter gives it; Enter uses the item chosen in the inventory, [ and ]
choose another, Backspace drops it, H uses a medical kit, Q shows what you carry, M the mission,
and C levels the view.

On a phone or a tablet the game is played full screen, the screen turned on its side, with
controls beside it. On the left a joystick walks forward and back, and through the game's menus, and
turns, slowly near its middle and faster the further out, and a tap in its middle uses; over it
**Menu** is Escape, **OK** chooses in a menu and answers in Strife's conversations (Enter, which
in Heretic, Hexen and Strife also uses the artifact or item), and **Map** shows the map. On the right a slider looks up and down, faster the further
from its middle, and levels the view again when let go; slid a little left it jumps (Heretic's
**Fly**, up on its wings), right it fires. **Weapon** above it takes the next weapon, and **Run**
below it runs until tapped again. A finger dragged over the game turns and looks around as the mouse
does: across the frame is about half a turn. Each control presses your key of what it does, so a key
changed in **Keys** is the one it presses too. **Edit controls**, under the game paused, hides,
moves, sizes and renames them, for everyone who plays the WAD.

Where a keyboard plays, the page's header shows the keys and the mouse the game is played with. The
game has no menu to change them in, so **Keys**, in the ⋮ menu, is where they change: click a key,
then press the one it is to be. A change is kept in your settings, and the game running takes it at
once. Crispy's own menu, **Crispness** in the options, sets the rest: mouse look, the resolution,
the widescreen and how many frames are drawn. The buttons in
the header turn the sound off and on, which the browser remembers for next time, and show the game
full screen, as F11 does. A tab that is hidden holds the game and its sound until it shows again.
Quit in Doom's menu leaves the page as it was before **Play**.

## Play together

Doom, Heretic and Hexen are played together; Strife is played alone, and its page has no server to
start or join. Playing together is in the game's page's header, as the games module gives it to any game module
that asks. **Start server** starts a server of the WAD that everyone here can play on: choose the
map, deathmatch (everyone against everyone) or cooperative (together against the monsters), and how
many may play, from 2 to 4. It is played at Hurt Me Plenty, a deathmatch without the map's monsters.
A Doom deathmatch may have a time limit, in minutes, after which the level ends and the next begins;
it has none unless its host sets one. Heretic and Hexen have no time limit.
While it runs, **Join** at the foot of the game's frame enters it and says whose server it is and
who plays; **Play** still starts the game alone. The one who started it, or an administrator, has
**Stop server**, which drops everyone in it. A server nobody has played on for five minutes stops by
itself.

The game's own main menu has **Join Game**, which lists the servers of the WAD that run here, found
as on a home network, and joins the one you choose, from the title screen or from a game alone.
Hexen asks for your class first, as its New Game does; the page's **Join** asks too.

A game is joined whenever it is: one being played is joined at once, though Doom's games are played
in lockstep, every player's game running the same tics, and can take no one in once they have
begun. The server keeps every tic played, and the game of whoever joins plays the game through
from its first tic, silently and unseen, as a demo plays, a few seconds for a long game, until it
is where everyone else's is (**Joining the game: catching up**). Then they come into the game at a
tic every player's game is told of, at a player start in a cooperative game or a deathmatch start
in a deathmatch, and the others see "Player 2 joined the game". Meanwhile the others' games wait
for them, a moment's pause. Whoever leaves, or closes the page, is gone from the game at once, their
body left where it was, and someone else may join in their place.

The server runs on EiN, not in anyone's browser: the module's `doom-server` service runs each
hosted game as Crispy Doom's own server, built for it beside the games (`assets/doom-server.wasm`),
in a worker of EiN's own, so a slow moment never holds up EiN. It runs no game and needs no WAD;
it passes each player's ticcmds to the others, the same for Doom, Heretic and Hexen, and keeps the
tics played for whoever joins later. The games module's `GameServers` does the rest: it listens on
each game's socket node, seats each connection under its account's name at a fake address
(10.66.0.2 and on), and carries the game's datagrams both ways. To a player each server is at an
address of its own, 10.66.1.1 and on, which the game's search for games, a broadcast, reaches. You
play under your account's name, which the game keeps as its `player_name`.

An administrator starts the service with `service start doom-server`; it runs until it is stopped.
A game's hosted games are in it, in its `.servers`, which the games module leads to their folder in
`/var/lib/games/servers`, a folder each with its `server.json` and its `socket`, so whatever shares
the game shares them; the service empties them when it starts, since no game outlives it.

### Someone without an account

**⋮** > **Share** on a game's page makes a link to the game that you send to someone without an
account here: they open it in their browser and play the game, alone or on a server of it that runs
here. Nothing of theirs is kept. It is the games module's share link (its documentation has the
rest); `doom-wads <path>` lists that game alone, which is all they read. A PWAD's link gives them no
IWAD to play it on, since its IWAD is another game, so share an IWAD: Doom II, say, not a PWAD over it.

### In the terminal

The games module's commands host, list, join and stop the games, of this module as of any other;
a game is the module's name and the game's:

| Command                                                           | What it does                                                                                                                                       |
| ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `games-host doom <game> [map] [--max N] [--mode M] [--minutes T]` | Hosts a game (`--mode deathmatch` or `coop`) and prints its id once its server runs; a Doom deathmatch's level ends after `T` minutes, 0 for never |
| `games-servers [--module doom]`                                   | Lists the hosted games, with who plays in each                                                                                                     |
| `games-join <id>`, `games-stop <id>`                              | The way into a game, and stopping it                                                                                                               |

## Saved games and settings

**Save Game** and **Load Game** keep your games in your home, in `~/.games/doom/<game>/`, one folder for
each WAD you play, so a save is loaded only into the game it was made in and nobody else sees it.
Crispy has pages of six slots each. A Doom slot is a file, `doomsav<slot>.dsg`, and a Heretic slot
`hticsav<slot>.hsg`; a Hexen slot is a folder, `slot<slot>/`, of the files Hexen keeps for it, one
for the slot and one for each map of the hub it remembers. Strife has a page of six slots, each a
folder as Strife has it, `strfsav<slot>.ssg/`, of its name, its mission and a file for each map it
remembers; a new game asks for the slot and a name first, and Strife saves into it as you go from
one map to another.

The settings are kept beside the saves, each WAD's its own, so a change made playing one WAD stays
with it. They are two files: the game's own, `default.cfg`, `heretic.cfg`, `hexen.cfg` or `strife.cfg`, with the volumes, the screen
size, messages and the keys bound, and Crispy's, `crispy-doom.cfg`, `crispy-heretic.cfg`,
`crispy-hexen.cfg` or `crispy-strife.cfg`, with Crispy's further ones. Until you change them, mouse look is on, the games
are drawn at 16:9 and as many frames as the screen shows, and they play with the Crispness the
household chose: translucency, smooth lighting, freelook and a dot of a crosshair in all four,
brightmaps but in Strife, which has none, and in Doom jumping, coloured blood and status bar, and
more. The settings are written
when you close the game's menu, quit, go to another page of EiN's or close the tab, and read when
the game starts, all but the sound's sample rate, which is the browser's.

Without an account, saves and settings last only as long as the page.

## On a dashboard

With EiN's Dashboards module, add the **Doom** card to a dashboard and choose its game, one of the
games there are; without a choice it is the first of them. The card plays the game as Doom does when
nobody plays: its title screen, and a few seconds later the demos recorded in the WAD, one after the
other. It makes no sound and takes no keys.

## Add your own WADs

Drag one or more `.wad` files from your computer and drop them anywhere on the Games page. The
Games page knows a WAD by its first bytes, `IWAD` or `PWAD`; it is uploaded into a new game named
after its file without `.wad`, the next free name when that one is taken, and appears as a card.

- An IWAD is a whole game: `doom.wad`, `doom2.wad`, `plutonia.wad`, `tnt.wad`, the shareware
  `doom1.wad`; `heretic.wad` or the shareware `heretic1.wad`; `hexen.wad`, the full game or its
  demo; `strife1.wad`. Its card calls a known one by its game's name; an IWAD by another name is
  played as the game its lumps say.
- `voices.wad`, Strife's spoken conversations, is no game: dropped on the Games page it goes into
  the Strife game, which plays them; without it Strife's conversations are text alone.
- A PWAD adds levels or changes to a game. Playing one plays it over an IWAD it fits, another game,
  which its node names as the game it needs: one whose maps
  have scripts over Hexen (`hexdd.wad`, Deathkings of the Dark Citadel, is one), one with Strife's
  conversations (`SCRIPT00`) over Strife, one with `MAP01`
  levels over Doom II (or Final Doom, or Freedoom: Phase 2), one with `E1M1` episodes over Doom (or
  Freedoom: Phase 1), or over Heretic where there is no Doom with episodes. The games will not add a
  PWAD to a shareware or demo IWAD.

The games are kept in `/archive/games`, so everyone with an account plays the same ones and may add
to them, and they stay when the module is updated or installed again. **Delete game**, in the ⋮
menu of a game's page, deletes it for everyone; the free game data is offered again once its game
is gone. In EiN's terminal, `games-fetch doom` with `freedoom1`, `freedoom2`, `heretic1` or `hexen`
fetches it, as **Download** does.

An installation that kept the WADs in one folder, `/groups/users/doom`, has them made games of their
own the first time the module is set up (`setup.sh`, with the games module's `games-adopt`): each is
named after its file without `.wad`, keeps its cover, and players' saves and favourites follow it.
Strife's voices go into its game, `strife1`. The folder goes once nothing else is in it.

In EiN's terminal, `doom-wads` lists the games with their titles and the game each is played on, and
the free game data not fetched yet; `games-list` lists them with every other game module's games.

## Sound

The sound effects are mixed in the engine, each at the volume, side and pitch the game gives it,
over the music, and played through the browser's Web Audio: a worker has no Web Audio of its own,
so the engine hands the page the finished mix. The music is the game's own: its MUS tracks played on
an emulated OPL3, the FM chip of the Sound Blaster and AdLib cards, by Crispy Doom's OPL music code
and the [Nuked OPL3](https://github.com/nukeykt/Nuked-OPL3) emulator, so E1M1 sounds much as it
did out of a Sound Blaster in 1993. The game's sound volume menu sets both.

## Not yet

No starting on a map: the games module has it for a game module that asks for it; the module does
not ask yet. A game played together cannot be saved and loaded as one: Doom's own netgame save is
each player's, and loading one needs every player to have it. Strife is not played together: its
netgame, deathmatch alone, waits for `engine/multiplayer.patch` to take it in.

## Layout

| Path                                       | What it is for                                                                                                                                                                                                                                      |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `mod.json`                                 | The manifest: the games module it needs, the engine's worker, and the routes of a game's page and the dashboard card.                                                                                                                               |
| `etc/games.d/games.json`                   | What the games module knows of the module: its title, icon and route, its list and fetch commands, the free game data it offers, a game each, the WADs it takes when dropped, each a new game, and how its games are played together.               |
| `etc/games.d/help.md`                      | What the Games page's help says of the WADs to drop.                                                                                                                                                                                                |
| `setup.sh`                                 | Run at each setup of the module: once, makes each WAD of an installation's old WAD folder, `/groups/users/doom`, a game of its own with `games-adopt`.                                                                                              |
| `ui/pages/game.tsx`                        | A game's page, `/games/doom/<game>`: the games module's page for a game, with the module's adapter.                                                                                                                                                 |
| `ui/cards/demo.tsx`                        | The dashboard card, offered in `etc/dashboard.d/cards.json`: the games module's demo card, a game running its demos.                                                                                                                                |
| `ui/adapter.ts`                            | The adapter the games module plays the WADs with: lists them, starts one, says how it is played, draws its keys, and names the saves and settings kept.                                                                                             |
| `ui/doom/engine.ts`                        | Starts a WAD on its engine in the worker: the build, the command line, the WADs to read from EiN, the player's saves and settings, the keys and the mouse.                                                                                          |
| `ui/doom/engine-worker.ts`                 | The engine's worker: loads the game's build, starts it, and answers each frame with its picture and sound, and the saves and settings the game writes.                                                                                              |
| `ui/doom/start.ts`                         | What the page and the worker share: what the engine is started with, and where the player's files are in the game's file system.                                                                                                                    |
| `ui/doom/keys.ts`                          | Browser key codes to SDL's scancodes, which the engine takes, and to the numbers the settings files keep keys as.                                                                                                                                   |
| `ui/doom/binds.ts`                         | The player's keys and mouse buttons out of the settings files, and a key changed in the Keys dialog, written back and handed to the game.                                                                                                           |
| `ui/doom/pad.tsx`                          | The drawing of the keyboard and the mouse with the player's keys, in the page's header and the Keys dialog, where a click and a key change one.                                                                                                     |
| `ui/doom/touch.ts`                         | The controls on a touch screen beside the game, pressing the player's keys, and how far a finger dragged over the game turns it.                                                                                                                    |
| `bin/doom-wads`                            | Lists the games, a WAD each, with their titles, title screens and IWADs, and the free game data not fetched yet, for the Games page, a game's page and the card's choice of game.                                                                   |
| `lib/wads.ts`, `lib/api.ts`                | The module's games and the WAD in each, the games known by name, the game a WAD is played on and the IWAD a PWAD needs, the drop-in's free game data not fetched yet, and the shape `doom-wads` answers in.                                         |
| `lib/titlepic.ts`                          | Draws a WAD's title screen out of Doom's `TITLEPIC` or Heretic's and Hexen's `TITLE` and its palette, as a PNG.                                                                                                                                     |
| `bin/doom-fetch`                           | Fetches Heretic's shareware into a new game, `heretic1`, for `games-fetch`, its installer split in two; the drop-in's `offers` say the rest, which `games-fetch` fetches itself.                                                                    |
| `bin/doom-server`, `services/doom-server/` | The service that runs the hosted games with the games module's `GameServers`: `lib/server.ts` runs each server in a worker of its own with the games module's `startWasmServer`.                                                                    |
| `engine/ein_main.c`                        | The engine's start and tick for the worker, in place of Crispy's `i_main.c`.                                                                                                                                                                        |
| `engine/ein_video.c`                       | The frame and the input for the worker, in place of Crispy's `i_video.c`: the 8-bit frame as R, G, B, A bytes, the keys and the mouse as SDL's events.                                                                                              |
| `engine/ein_sound.c`                       | The sound module: mixes the effects on their channels over the music, as the worker asks for samples.                                                                                                                                               |
| `engine/opl_ein.c`                         | Crispy's OPL library on Nuked OPL3, rendering the music under the effects.                                                                                                                                                                          |
| `engine/ein_sdl.c`                         | The few SDL calls left outside video, sound and the joystick: the time, the configuration directory, the input's state.                                                                                                                             |
| `engine/ein_stubs.c`                       | What the engine has no use for: the joystick, ENDOOM, the startup screens, the network's text-mode waiting screen.                                                                                                                                  |
| `engine/net_ein.c`                         | The network module, in place of SDL_net's UDP: the datagrams go through the page's or the server's network over EiN's socket nodes.                                                                                                                 |
| `engine/ein_net.c`                         | Joining a hosted game a frame at a time: connecting, the game's start, playing a game under way through to now; and the search Join Game lists.                                                                                                     |
| `engine/ein_solo.c`                        | Strife's in `ein_net.c`'s place: it is played alone, and joins nothing.                                                                                                                                                                             |
| `engine/ein_server.c`                      | The hosted games' server for the doom-server service's worker: Crispy's own server, started with the game's settings and run every few milliseconds.                                                                                                |
| `engine/config.h`                          | What Crispy's build system would write into `config.h`.                                                                                                                                                                                             |
| `engine/loop.patch`                        | Makes each game's loop hand its frame to the worker rather than run forever, Doom's screen melt wait by returning rather than spinning, and Strife's wipe go on a step a frame.                                                                     |
| `engine/actions.patch`                     | Calls each of Doom's state actions with as many arguments as it takes, which WebAssembly holds it to.                                                                                                                                               |
| `engine/multiplayer.patch`                 | Playing together: the server starts a hosted game itself and seats a player while it is played at a tic every game is told of, keeping the tics played, which whoever joins asks for and plays through; Join Game in each game's menu but Strife's. |
| `engine/build.sh`                          | Compiles and links the four games and the server.                                                                                                                                                                                                   |
| `engine/Containerfile`                     | The build: pinned emsdk image, Crispy Doom release and SDL headers.                                                                                                                                                                                 |
| `assets/<game>.js`, `assets/<game>.wasm`   | The built engines, `doom`, `heretic`, `hexen` and `strife`, committed, since a module is installed as its repository stands. `assets/doom-build.txt` says what built them.                                                                          |
| `assets/doom-server.*`                     | The built server, which the doom-server service runs.                                                                                                                                                                                               |
| `scripts/build-engine.sh`                  | Rebuilds the engines in `assets/`.                                                                                                                                                                                                                  |
| `test/smoke.mjs`                           | Signs in with headless Chrome, plays a little, saves screenshots.                                                                                                                                                                                   |
| `deno.jsonc`                               | Generated from `mod.json` by core's `deno task sync:modules`, for type-checking in a core checkout.                                                                                                                                                 |

## Building the engine

Needs only docker with buildx, or podman; nothing is installed on the host.

    scripts/build-engine.sh

It builds `engine/Containerfile` and exports the result into `assets/` with the local exporter. The
source of the committed engines is Crispy Doom at the release `engine/Containerfile` pins, with
`engine/loop.patch`, `engine/actions.patch` and `engine/multiplayer.patch` applied, compiled against
SDL 2's headers at the release it pins, with the `engine/` files in place of Crispy's platform files
(`engine/build.sh` names those left out). Each is built for a Web Worker (`-sENVIRONMENT=worker`), as
an ES module that runs nothing by itself (`-sINVOKE_RUN=0`) and touches no DOM: the worker starts
the game. The server is Crispy's network files alone with `engine/ein_server.c`, built for the web
runtime, which a Deno worker takes once it is handed the wasm.

## Developing

Mount the checkout read-only in EiN's container as `/modules-dev/doom` and set
`DEV_MODULES_PATH=/modules-dev`; EiN sets the module up when it starts, and it runs instead of an
installed one. The games module has to be there too, installed or mounted beside it. After a change
under `ui/`, run `ui-build doom` in EiN's terminal and reload the browser; after a change to
`mod.json`, `mod setup doom`. A file in `assets/` is read as it is.

`deno.jsonc` reaches core and the games module by relative paths, so for type-checking the checkout
sits in a checkout of EiN core as `modules/doom`, with the games module beside it as
`modules/games`. Core's `deno task sync:modules` writes `deno.jsonc` again after a change to
`mod.json`.

The smoke test wants a running EiN with the games module, this one and a game (`--game`,
`freedoom1` when not given), Google Chrome, and Node 22 or later:

    EIN_PASSWORD=... node test/smoke.mjs --game freedoom1 --out /some/directory

`--url` and `--user` say which EiN and who (`http://localhost:8080` and `admin` when not given), and
`CHROME` where Chrome is when it is not where macOS has it.

## Releases

A release is the version in `mod.json` and a tag of the same name, such as `v0.11.0`; EiN installs
the repository as it stands. What each one changed is on the repository's
[releases page](https://github.com/fredrik/ein-module-doom/releases).

## Licence

GPL-2.0-or-later, as Crispy Doom and Chocolate Doom, which it is made from, are: see `LICENSE`. The
games' source is © id Software, Raven Software, and the Chocolate Doom and Crispy Doom authors;
their notices are in the source the build fetches. Nuked OPL3 (`opl3.c`) is LGPL-2.1-or-later, ©
Nuke.YKT. The `.js` files in `assets/` are Emscripten's runtime, under the MIT licence. None of the
game data is shipped: Freedoom, which the Games page offers to fetch, is under its own BSD-style
licence, and Heretic's shareware and Hexen's demo, offered beside it, are Raven Software's, who let
anyone play them and pass them on.
