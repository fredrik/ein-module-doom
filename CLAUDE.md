# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A module for [EiN](https://einhq.eu) that plays Doom in the browser. It is not a standalone app: nothing here runs without an EiN core (module API `^0.15.77`) and EiN's `games` module, and the repository has no package manager, bundler or test runner of its own. EiN installs the repository as it stands, which is why the built engine in `assets/` is committed.

`README.md` is the full reference (user-facing behaviour, a per-file layout table, build and dev notes). Keep it in step with any change: it describes behaviour and files in detail.

## Commands

On the host, from this repository:

```sh
scripts/build-engine.sh        # rebuild assets/doom.js, doom.wasm, doom-build.txt (docker buildx or podman only)
EIN_PASSWORD=... node test/smoke.mjs --game freedoom1.wad --out /some/directory   # browser smoke test
```

The smoke test is the only test. It needs a running EiN with this module, the games module and the WAD, plus Google Chrome and Node 22+. `--url` and `--user` default to `http://localhost:8080` and `admin`; `CHROME` overrides the macOS Chrome path. It fails if the page threw, the game never drew a non-black frame, a game key navigated the page, fullscreen did not take, or Alt+H outside the game did not reach the shell.

In EiN's terminal, with the checkout mounted read-only at `/modules-dev/doom` and `DEV_MODULES_PATH=/modules-dev`:

```sh
ui-build doom      # after a change under ui/, then reload the browser
mod setup doom     # after a change to mod.json
doom-wads          # list the WADs, as the Games page reads them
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

Three layers, each with a different runtime:

1. **Commands (`bin/`, `lib/`)** run inside EiN's server, not on the host. `bin/doom-wads` is `#!ts` (EiN's TypeScript command runtime: a default-exported function with a `.spec`); `bin/doom-fetch` is `#!bash` (EiN's own bash executor, with its `arg` builtin and commands such as `attrs`). Neither can be run with the host's shell or Deno directly. `lib/wads.ts` reads WAD headers and directories through EiN's VFS with range reads, picks the IWAD for a PWAD by map naming (`MAP01` vs `E1M1`), and `lib/titlepic.ts` renders `TITLEPIC` to a PNG cover.

2. **Page side (`ui/`)** is thin on purpose. The games module owns the page, canvas, keyboard, Web Audio, and the storage of saves and settings; this module supplies a `GameAdapter` (`ui/adapter.ts`) and the two route components are one-line wrappers around `@games/page` and `@games/card`. `ui/doom/engine.ts` builds Doom's command line and the file list, and starts the worker through `@games/worker`.

3. **Engine worker (`ui/doom/engine-worker.ts` + `engine/`)** is doomgeneric compiled to WebAssembly, running in the module's Web Worker on the games module's `@games/engine` kit. The page and worker talk by `postMessage` only: the page sends a tick per animation frame, and the worker runs the due tics and answers with the frame, the mixed sound, and whether the menu is up. WADs are mounted lazily and fetched by HTTP range as Doom reads them.

`engine/doomgeneric_ein.c` is the platform layer (no SDL, no DOM, no loop of its own); `ein_sound.c` mixes effects over OPL3 music from `opl_ein.c`. The `.patch` files modify upstream doomgeneric at the commit pinned in `engine/Containerfile`.

### Things that must change together

- **The C exports.** A function called from the worker needs `EMSCRIPTEN_KEEPALIVE` in the C, an entry in `-sEXPORTED_FUNCTIONS` in `engine/Containerfile`, and a member of the `DoomModule` type in `ui/doom/engine-worker.ts`.
- **Anything under `engine/`.** Rebuild with `scripts/build-engine.sh` and commit `assets/doom.js`, `assets/doom.wasm` and `assets/doom-build.txt` with the source change. `assets/doom.js` is generated; never edit it by hand.
- **A new or renamed patch.** Its `COPY`/`git apply` step and the `doom-build.txt` line at the end of `engine/Containerfile`, plus the layout table and "Building the engine" section of `README.md`.
- **Kept files.** `ui/doom/start.ts` (`KEPT`, `SHARED`, `enginePath`) mirrors where doomgeneric reads and writes saves (`/.savegame/`) and settings (`/.default.cfg`, `/.doomgenericdoom.cfg`). `start.ts` is imported by the worker, so it must stay free of the DOM and of `@ein/ui` imports.
- **The WAD directory `/groups/users/doom`.** It is named in `lib/wads.ts`, `bin/doom-fetch` and `etc/games.d/games.json`.
- **The Freedoom release.** The version and SHA-256 are in `bin/doom-fetch`; the download size is in `OFFERS` in `lib/wads.ts`.
- **`mod.json` imports.** `deno.jsonc` is generated from them by core's `deno task sync:modules`; do not edit it by hand.

`etc/games.d/games.json` and `etc/dashboard.d/cards.json` are how the games and dashboards modules discover this one (list and fetch commands, drop rules by magic bytes, the card and its `game` parameter).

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
