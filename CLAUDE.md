# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A module for [EiN](https://einhq.eu) that plays Doom, Heretic, Hexen and Strife in the browser, alone or, all but Strife, together on servers EiN hosts. It is not a standalone app: nothing here runs without an EiN core (module API `^0.15.77`) and EiN's `games` module (the version in `dependencies` in `mod.json`), and the repository has no package manager, bundler or test runner of its own. EiN installs the repository as it stands, which is why the built engines in `assets/` are committed.

`README.md` is the full reference (user-facing behaviour, a per-file layout table, build and dev notes). Keep it in step with any change: it describes behaviour and files in detail.

Keep this file in step too. When a change adds, moves or renames something named here (a file, a symbol, a command, a rule under "Things that must change together"), update this file in the same commit.

## Commands

On the host, from this repository:

```sh
scripts/build-engine.sh        # rebuild the four games and the server in assets/, and doom-build.txt (docker buildx or podman only)
EIN_PASSWORD=... node test/smoke.mjs --game freedoom1 --out /some/directory   # browser smoke test
```

The smoke test is the only test. It needs a running EiN with this module, the games module and the game, plus Google Chrome and Node 22+. `--url` and `--user` default to `http://localhost:8080` and `admin`; `CHROME` overrides the macOS Chrome path. It fails if the page threw, the game never drew a non-black frame, a game key navigated the page, fullscreen did not take, or Alt+H outside the game did not reach the shell.

In EiN's terminal, with the checkout mounted read-only at `/modules-dev/doom` and `DEV_MODULES_PATH=/modules-dev`:

```sh
ui-build doom      # after a change under ui/, then reload the browser
mod setup doom     # after a change to mod.json
doom-wads          # list the games, as the Games page reads them
service start doom-server   # as an administrator: run the games people host
```

Files in `assets/` are served as they are, with no build step.

Type-checking, linting and formatting come from EiN core, not from here. `deno.jsonc` resolves `@ein/ui/*` and `@games/*` by relative paths, so they only work when this checkout sits at `modules/doom` inside a core checkout with the games module at `modules/games`. From the core root:

```sh
deno task check          # includes check:bins (the #!ts files in bin/) and check:ui (ui/ pages)
deno task lint
deno task sync:modules   # regenerates deno.jsonc from mod.json
```

Core's formatter settings apply: 175-column lines, two-space indent, single quotes.

## Architecture

Four parts, each with a different runtime:

1. **Commands (`bin/`, `lib/`)** run inside EiN's server, not on the host. `bin/doom-wads` and `bin/doom-server` are `#!ts` (EiN's TypeScript command runtime: a default-exported function with a `.spec`); `bin/doom-fetch` is `#!bash` (EiN's own bash executor, with its `arg` builtin and commands such as `attrs`). None of them can be run with the host's shell or Deno directly. `lib/wads.ts` reads WAD headers and directories through EiN's VFS with range reads, says which of the four games a WAD is played on (by its name, else by its lumps), and picks the IWAD for a PWAD (Hexen where the maps have `BEHAVIOR`, Strife where there are `SCRIPTnn` conversations, else by map naming, `MAP01` vs `E1M1`). `lib/titlepic.ts` renders Doom's and Strife's `TITLEPIC` or Heretic's and Hexen's `TITLE` to a PNG cover. The free game data is not in the code: it is the `offers` in `etc/games.d/games.json`, which the games module reads (`@games/offers`) and fetches with its own `games-fetch`. Heretic's shareware is the one exception, since its installer needs unpacking twice, which is all `bin/doom-fetch` does, into a game it makes with `games-new`, its work folder in the module's data folder, `/var/lib/games/doom`.

2. **Page side (`ui/`)**. The games module owns the page, canvas, keyboard, Web Audio, the touch controls' drawing, and the storage of saves and settings; this module supplies a `GameAdapter` (`ui/adapter.ts`) and the two route components are one-line wrappers around `@games/page` and `@games/card`. `ui/doom/engine.ts` builds the game's command line and the file list, and starts the worker through `@games/worker`. The keys are the module's own: `keys.ts` maps browser key codes to SDL scancodes and to the numbers Crispy's settings files keep, `binds.ts` reads and writes the player's bindings in those files and holds the settings the module starts a new player with (`moduleDefaults`), `pad.tsx` draws them for the header and the Keys dialog, and `touch.ts` lays out the touch controls, each pressing the player's key for what it does.

3. **Engine worker (`ui/doom/engine-worker.ts` + `engine/`)** is Crispy Doom's Doom, Heretic, Hexen and Strife, each compiled to WebAssembly (`assets/<game>.js` and `.wasm`), running in the module's Web Worker on the games module's `@games/engine` kit. The page and worker talk by `postMessage` only: the page sends a tick per animation frame, and the worker runs the game's frame and answers with it, the mixed sound, and whether the menu is up. After each tick it also hands back the saves and settings files the game wrote. WADs are mounted lazily and fetched by HTTP range as the game reads them.

4. **Hosted games (`bin/doom-server`, `services/doom-server/`, `lib/server.ts`)**. The `doom-server` service runs each game people host as Crispy Doom's own server, a fourth build (`assets/doom-server.js` and `.wasm`, from `engine/ein_server.c`), in a worker of EiN's through the games module's `GameServers` and `startWasmServer`. The server runs no game and reads no WAD; `lib/server.ts` only builds its command line from the game's map, mode, number of players and time limit.

The `engine/ein_*.c` files are the platform layer, in place of Crispy's SDL files (no SDL linked, no DOM, no loop of its own): `ein_main.c` is the start and the tick, `ein_video.c` the frame and the input, `ein_sdl.c` and `ein_stubs.c` what is left of SDL and what the build has no use for, `ein_sound.c` mixes effects over OPL3 music from `opl_ein.c`, `net_ein.c` and `ein_net.c` are the network and joining a hosted game, and `ein_server.c` is the server. The `.patch` files modify Crispy Doom at the release pinned in `engine/Containerfile`. `engine/build.sh` compiles and links the four builds, and names the files of Crispy's it leaves out.

### Things that must change together

- **The C exports.** A function called from the worker needs `EMSCRIPTEN_KEEPALIVE` in the C, an entry in the games' `-sEXPORTED_FUNCTIONS` in `engine/build.sh`, and a member of the `CrispyModule` type in `ui/doom/engine-worker.ts`. The server's build has a list of its own in `build.sh`; its exports (`ein_start`, `ein_tick`, `ein_status`, `ein_left`) are called from the games module (`@games/wasm-server`), not from code here.
- **Anything under `engine/`.** Rebuild with `scripts/build-engine.sh` and commit everything it writes to `assets/` (the four `.js` files, the four `.wasm` files and `doom-build.txt`) with the source change. The `.js` files are generated; never edit them by hand.
- **A new or renamed patch.** Its `COPY`/`git apply` step and the `doom-build.txt` line at the end of `engine/Containerfile`, plus the layout table and "Building the engine" section of `README.md`.
- **A new C file.** The `COPY` line in `engine/Containerfile`, the list it belongs to in `engine/build.sh` (the files every game shares, each game's own, or the server's), and the layout table of `README.md`.
- **The four games.** Each is named in `Engine` in `lib/api.ts`, `SETTINGS` in `ui/doom/start.ts`, `CONTROLS` and `moduleDefaults` in `ui/doom/binds.ts`, `SPACE` in `ui/doom/pad.tsx` and the `for game in` loop of `engine/build.sh`. Strife is played alone: it links `engine/ein_solo.c` in `ein_net.c`'s place, `multiplayer.patch` leaves it out, and `lib/wads.ts` never makes it `hostable`; its saves are a folder per slot (`strfsav<n>.ssg/`, kept by `keepStrifeSlots` in `ui/doom/engine-worker.ts`).
- **Kept files.** `ui/doom/start.ts` (`KEPT`, `SETTINGS`, `SAVES`, `enginePath`) mirrors where Crispy Doom reads and writes: saves in `/saves` (the `-savedir` that `engine.ts` passes) and each game's two settings files in `/`. `keepWritten` in `engine-worker.ts` has patterns of its own for the saves, which must match `KEPT`. `start.ts` is imported by the worker, so it must stay free of the DOM and of `@ein/ui` imports.
- **The games.** Each WAD is a `game` node of the module's in `/archive/games` (`@games/nodes`), named after its file without `.wad`; `findWads` in `lib/wads.ts` lists them and finds the WAD in each, and a PWAD's entry names its IWAD's game (`needs`) and that WAD's node and file (`iwad`), which `ui/doom/engine.ts` reads it from. The offers' ids in `etc/games.d/games.json` are the games' names, and `bin/doom-fetch` makes `heretic1` with `games-new`. `setup.sh` makes the WADs of an installation's old folder, `/groups/users/doom`, games once.
- **The free game data.** Each offer's URL, SHA-256, download size and the files kept of it are in `offers` in `etc/games.d/games.json`; Freedoom's release is there twice, once for each phase, each keeping its own WAD. Heretic's shareware has its URL and SHA-256 in `bin/doom-fetch` and only its size in `games.json`. `etc/games.d/help.md` and the Install section of `README.md` name what is offered.
- **Playing together.** The modes are in `multiplayer` in `etc/games.d/games.json` and in `MODES` in `lib/server.ts`; the most players is in `games.json` and in the README's "Play together". The time limit is `multiplayer.limits` in `games.json`, `limits: false` for Heretic and Hexen in `lib/wads.ts`, `-timer` in `lib/server.ts` and `engine/ein_server.c`, and `ein_hosted_timelimit` in `engine/multiplayer.patch`.
- **The games module's version.** It is in `dependencies` in `mod.json` and in the Install section of `README.md`.
- **`mod.json` imports.** `deno.jsonc` is generated from them by core's `deno task sync:modules`; do not edit it by hand.

`etc/games.d/games.json` and `etc/dashboard.d/cards.json` are how the games and dashboards modules discover this one (list and fetch commands, the free game data offered, drop rules by magic bytes, how its games are played together, the card and its `game` parameter). `etc/games.d/help.md` is what the Games page's help says of the WADs to drop.

## Conventions

- WAD files are never committed (`.gitignore` excludes `*.wad`); game data lives in EiN's tree.
- Licence is GPL-2.0-or-later. New C files carry the GPL header used by the existing `engine/*.c` files.
- Comments and the README are written as plain descriptive prose about what a thing is for; match that voice when editing them.

## Releasing

A release ("release X", "do X", "bump to X") is these steps, in order:

1. Bump `version` in `mod.json`, and nothing else.
2. Commit straight on `main` as `release vX.Y.Z`, without a pull request.
3. Tag that commit: `git tag -a vX.Y.Z -m "doom X.Y.Z"`.
4. Push both: `git push origin main vX.Y.Z`.
5. Publish a GitHub release for the tag, with short notes of what changed since the last one, citing pull request numbers: `gh release create vX.Y.Z --verify-tag --title vX.Y.Z --notes-file <notes>`.

The release notes on GitHub's releases page are the only changelog. `README.md` links to that page; don't add a list of changes back to it.

When a release goes out without `deno task check` or the smoke test having been run, say so.
