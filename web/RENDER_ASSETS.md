# Render persistent disk: Emerald graphics only

This is the optional **noncommercial**, ten connected regions and initial rescue integration for Prism Pocket Preview 0.11.18. The current browser runtime does not include the artwork or Nintendo ROMs. Cartridge bytes, state, and battery saves remain in each user's browser. The original graphics copyright and CC BY-NC attribution are recorded in `dist/emerald-graphics-catalog.json` and the Credits page; this does not grant rights in the underlying game IP. Only install/serve artwork for which you have the necessary rights.

## Disk layout

Use the persistent disk mount you already have (for example `/var/data`):

```
/var/data/prism/emerald-field-03/
  rights.json
  scene.bin
  scene.json
  sun.bin
  t1.png ... t24.png
  regions/
  humans/
  props/
  grove/
```

The optional combined selection indexes 685,096,563 bytes (~685 MB, 2,059 artwork and metadata files); the new model index includes 1,243 entries for on-demand size silhouettes. The upstream compact complete pack is 768,329,487 bytes; its full expanded inventory is 4,083,051,013 bytes. Reserve about 6 GB for a future full install including staging. Do not commit the art or put it into a static build directory.

Render persistent disks exist only at **runtime**, not during build or pre-deploy. Install from a runtime shell after deployment. The disk is only accessible to the service to which it is attached; it prevents scaling that service to multiple instances or zero-downtime deploys. [Official Render documentation](https://render.com/docs/disks).

## Install the ten-region selection

From the web port runtime with Node 22+ and a writable disk, run:

```sh
node scripts/install-emerald-graphics.mjs /var/data/prism/emerald-field-03
```

This is opt-in. It fetches only the official graphics release parts overlapping the selected maps, textures, actors, portraits and size models. A browser player streams individual ranges and never downloads the whole pack up front. It checks pinned SHA-256 digests before decompressing, validates every selected member, writes to a new generation directory atomically, and refuses an existing destination. The installed files are **artwork only**, not ROMs. For local/offline work, pass a directory containing all required verified BRD parts as the second argument; the same checks apply.

## Existing Node/Express service

If your site already has Discord sessions, do **not** introduce a second login. Register an authenticated route before the static app route. For Express, mount without a prefix on the main app since the adapter checks the exact path:

```js
import { graphicsHandler } from './web/scripts/graphics-http.mjs';

app.use(graphicsHandler({
  root: process.env.PRISM_GRAPHICS_ROOT,
  authorize: req => Boolean(req.session?.user?.id)
}));
```

Adapt the auth callback to your existing verified account/session and graphics-access policy; keep authentication enabled. Set `PRISM_GRAPHICS_ROOT=/var/data/prism/emerald-field-03` on the service. If mounting Prism Pocket under a subpath, route the exact relative `graphics/emerald-v2/` URL to the same handler, stripping only the known application prefix. Expose the web build at the same origin; the player never sends ROM bytes to this route. The handler responds to GET/HEAD for the pinned asset filenames only, supports bounded byte ranges, rejects unauthenticated requests and refuses ROM/save paths. Do not make the entire disk public.

The player can also select a locally extracted artwork directory without a server. Click **Use hosted artwork** after importing the compatible cartridge, then **Enhanced 3D** when in a supported field. Unsupported scenes and scripted dialogue remain Classic for now. Browser-rendered native mesh geometry is an initial port, not a complete Meadow shader or gameplay-scene conversion. The actual Render account and deployment have not been accessed or changed.

The prototype browser uses the original scene's chunk format, texture slots and coordinate system, fetching individual native spans on demand. The current map and immediately linked native regions are streamed independently, with previous-map mesh reuse and a bounded region cache. Original rescue models, original trainer animation poses and native mesh/skin ranges load on demand; Route 101 preloads the rescue stage. Unsupported scripted actors and other battles remain Classic. Porting the remaining regions, scene variants, menus/battles, and physical phone/GPU validation are next.

Trainer Card prints (two trainer portraits, crest, eight badges) are checked against the pinned pack directory and loaded only when required. For an existing graphics installation from Preview 0.7 or earlier, install the current selection into a **new directory**, then select that directory or switch the authorized server route; no private ROMs/saves are required. The card’s data and flip timing come from the running cartridge.

Pokédex portrait selection: 386 main dex faces and four rescue fallback entries are indexed in the pinned graphics directory. Only visible discovered rows and the selected entry request their portrait; each response is hash-checked and the cartridge front picture remains the original fallback if the artwork is not installed. The installer may need additional upstream parts; the browser does not fetch the entire portrait catalogue, only requested images.

Size silhouettes fetch the root model manifest, selected species identity/scene metadata and geometry only, without textures. The additional index is dist/emerald-size-models.json; existing graphics installations retain the native measured-height fallback until upgraded to a new installation.

Preview 0.11.4 adds the upstream verified sun.bin and source-translated common indoor Field/Meadow lighting with native room geometry and shadow projection. An older installed selection can still run the previous renderer; reinstall into a new directory to use the updated indoor renderer. The outdoor Grove/Horizon vegetation and shading passes remain a separate fidelity task.

Preview 0.11.5 includes the original Grove packets for Littleroot, Route 101 and Oldale, plus four deterministically decoded files. The installer verifies the source packet and the decoded file SHA-256, and compiles the official Apple BSD-3-Clause LZFSE decoder from the pinned source archive (tar, make and a C compiler are required). You can instead set PRISM_LZFSE_DECODER to an existing compatible LZFSE command-line decoder. [Official decoder source and license](https://github.com/lzfse/lzfse/tree/e634ca58b4821d9f3d560cdc6df5dec02ffc93fd). The browser fetches only the map packet and shared plants it needs; it never decompresses the entire release. The website and repository contain no graphics bytes; do not commit the installed directory. The current port renders the verified original vegetation and soil in a calm frame; dynamic wind, native horizon and mobile GPU QA remain pending.


Horizon graphics selection: 53 authentic light map pairs and 67 surrounding base pairs from the original archive are now indexed, with 53 full-region metadata files for the native topology (two metadata files were already included). The browser requests the current base and only the light maps in the connected Horizon view; each loaded entire light/base packet and its metadata are verified against the original SHA-256. Full-detail regions continue to stream independently. Older selections without far/base files retain the earlier backdrop until reinstalled. Route 102/103 retain their native low-detail art as scenery, not newly playable regions, until full field/water support is complete.

The native rescue light-volume packet (rescue/meadow.bin, 80×80×16 RGBA8) is now indexed and SHA-256 checked. Older installations fall back to the same neutral-127 probe volume used by TownAssets when the file is absent. The public pack’s Pokémon and trainers are the upstream author’s placeholders, not official Nintendo assets; personal model imports remain separate and are not bundled.

Preview 0.11.15: two original optional normal appearance texture pairs for Poochyena (286) and Wurmple (290) are pinned in dist/emerald-appearance-assets.json, matching the existing manifest and skin geometry. They are requested only while preparing the initial grass battle. Older installations retain Classic if those exact verified packs are absent. Preview 0.11.16 uses the original dry-meadow Poké Ball actor and trainer grip from the battle pack for normal capture, success and escape. Other ball types and registration/naming remain cartridge video.

Preview 0.11.17 reuses the original battle grip/ball meshes and portrait-mapped field model (humans/89) from the existing authenticated graphics catalog; no new artwork is distributed with the browser build.

Preview 0.11.18 adds full original Route 102 and 103 mesh and Grove packets, original route actors, berry plot and fruit assets, saplings, and the exact strandArena/t1.png shoreline texture. Install into a new generation directory using the current catalog. The original graphics remain operator-installed and streamed on demand; the site build contains only implementation code and asset integrity descriptors.
