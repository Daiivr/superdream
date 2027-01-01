# Prism Pocket (Superdream web port)

An independently branded, noncommercial browser adaptation of the upstream Superdream platform. This preview runs actual GB/GBC/GBA cartridge code through mGBA WebAssembly, not a gameplay recreation. No commercial ROM, BIOS, user save or Emerald asset pack is included.

## Build and run

On Linux, install Node.js (22+), npm, Python 3, and GNU ARM binutils (e.g. `binutils-arm-none-eabi`). Then:

```sh
bash setup-web.sh
python3 -m http.server 8080 --directory dist
```

Open http://localhost:8080/ and choose the built-in MIT-licensed Sunseed Grove sample or import a lawful cartridge file locally. The sample build must match upstream SHA-1 `a3a4f2622911c92a6205336ffcbb578005060fe7`. Nothing generated belongs in Git. Dependencies are pinned and SHA-512 checked. See `dist/licenses/` for notices and corresponding sources.

## Status

- Classic mode, native frame rendering, keyboard and touch inputs, local saves and ROM import are implemented. The original Sunseed cartridge has been tested both in the browser and with seven automated core tests.
- Grove enhanced graphics adapt upstream MIT-licensed procedural geometry and game-state markers to WebGL2. Classic and enhanced modes share the emulator session. Shader fidelity and 3D performance require further work.
- The current web core is the mGBA-wasm 0.3.1 build (mGBA c034660f); upstream iOS uses mGBA 0.10.5. Exact native core version parity remains open. A read-only GBA snapshot bridge now supports the first Emerald field observations.
- Emerald enhanced integration is in progress; only the first Littleroot field renderer and asset loader are implemented. Battles, menus and other areas remain open. General cartridge compatibility, audible playback, and physical iPhone/controller tests remain open.

The live status is maintained in `dist/roadmap/` and [GitHub issues](https://github.com/Daiivr/superdream/issues). Keep the upstream iOS source intact. New work belongs in this separate web branch.

## Terms

Platform and Grove-derived code follow the upstream MIT license (see `src/samples/LICENSE` and `dist/licenses`). Third-party dependencies retain their notices and terms. The upstream enhanced Emerald code and artwork have separate noncommercial terms; do not distribute protected game files or use official branding. The legal copies imported by players stay in their own browsers.

## Preview 0.2: Emerald foundation

The exact supported English Emerald revision has been verified privately. A read-only frame observation adapter interprets the original runtime map, coordinates, collision metatiles and visible actors. The browser's first native Littleroot renderer was tested against original separately supplied graphics, and the observer was tested against the cartridge; an integrated browser session still needs testing. Classic mode remains available for unsupported maps and menus, and when assets are missing. This first port uses real native mesh data and camera math, with approximate lighting and limited actor animation. No protected ROM, state or artwork is tracked or served by the static preview.

See [RENDER_ASSETS.md](RENDER_ASSETS.md) for opt-in graphics installation, local imports, and authenticated Render disk integration. Prebuilt core tests: `node tests/core.test.cjs`. Synthetic Emerald tests: `node tests/emerald.test.cjs`.
