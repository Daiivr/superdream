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
- Emerald enhanced integration is in progress; first eight native areas and an authenticated asset loader are implemented. Initial rescue battle added; general battles, menus, specialized scene variants and other regions remain open. General cartridge compatibility, audible playback, and physical iPhone/controller tests remain open.

The live status is maintained in `dist/roadmap/` and [GitHub issues](https://github.com/Daiivr/superdream/issues). Keep the upstream iOS source intact. New work belongs in this separate web branch.

## Terms

Platform and Grove-derived code follow the upstream MIT license (see `src/samples/LICENSE` and `dist/licenses`). Third-party dependencies retain their notices and terms. The upstream enhanced Emerald code and artwork have separate noncommercial terms; do not distribute protected game files or use official branding. The legal copies imported by players stay in their own browsers.

## Preview 0.3: connected Emerald regions

The exact supported English Emerald revision has been verified privately. A read-only frame observation adapter interprets the original runtime map, coordinates, collision metatiles and visible actors. The browser renderer was independently tested with original artwork for Littleroot, Route 101, Oldale, the two floors of Brendan’s and May’s houses, and Birch’s lab. Private cartridge tests verified actual house and town transitions, the connected Route 101 actor identities, and the lab’s live furniture choice. An integrated browser session still needs testing. Classic mode remains available for unsupported maps and menus, and when assets are missing. The current region, visible neighboring regions, and exact supported actor models are requested using byte ranges of native data. This port uses real native mesh data, regions, props and camera math, with approximate lighting and limited actor animation. No protected ROM, state or artwork is tracked or served by the static preview.

See [RENDER_ASSETS.md](RENDER_ASSETS.md) for opt-in graphics installation, local imports, and authenticated Render disk integration. Prebuilt core tests: `node tests/core.test.cjs`. Synthetic Emerald tests: `node tests/emerald.test.cjs`.

## Preview 0.4: first rescue sequence

Original Route 101 starter and rescue stage with native mesh/skin data, read-only cartridge state, cursor-directed input, actual names, health and move PP. Private cartridge testing verified starter choice and Scratch damage; separate browser replay rendered the original stage, starter models and combatants. Partial idle animation and observed HP response are implemented, not complete attack choreography. Enhanced fallback preserves the real cartridge. Full live-browser integration and general battle support remain open. Run `node tests/rescue.test.cjs` for deterministic checks.

## Preview 0.5: native rescue choreography and menus

Ported initial rescue transition callbacks, the 13-pose player trainer throw with native hand grip sockets, first-move root trajectories, a subset of species joint gestures, camera movement and HP-confirmed contact. Original UIKit EncounterHUD and BattleStagePlate brush paths, color hierarchy, action-menu hierarchy and health plates now render as browser controls. Native fonts/effects and complete rig solve still differ; other menus are not ported. Run `node tests/rescue-motion.test.cjs` for deterministic transition, timing, damage-gate, lane-closing and mesh interpolation checks. Separate browser fixtures verified original mesh rendering and menu frames; fresh integrated private-ROM play and physical devices remain unverified.

## Preview 0.6: original field menus

Ported the ordinary Start menu, standard five-pocket Bag list and item actions, and ordinary Party roster/member actions from the native Start.c, Bag.c, Party.c and UIKit HUD sources. Exact cartridge data includes progress-dependent rows, encrypted inventory quantities, live OBJ icons, item descriptions, and checksum-validated party names and HP. Browser controls use normal D-pad/A/B inputs. Actual private cartridge tests passed with a Potion withdrawn through the game and a starter obtained in the original rescue. Separate browser replay verified the original-style layouts; unsupported item prompts, summary pages, settings, special menus and device QA remain Classic or pending. Run `node tests/field-menus.test.cjs`.

## Preview 0.7: native Pokémon Summary and item-use prompts

Ported the ordinary field-party Summary reader, four tabs and moves navigation from the original Emerald package, including live cartridge stats, trainer information, ability, PP and contest data, and the native cartridge portrait. Ported the ordinary field Bag recipient, message, quantity and confirmation controls; input always goes through the emulator and unsupported contexts remain in Classic mode. Private tests verified real move reordering, Potion healing from 18 to 20 HP with stock consumed, no-effect refusal and cancelling a toss. The browser layout is responsive; physical-device testing and specialized menu variants are still pending.

Run `node tests/summary-prompts.test.cjs` for input guards. Optional private fixture environment variables are documented in that file; no test ROMs or save states are distributed.

## Preview 0.8: Trainer Card and native save prompts

The original Trainer Card reader and front/reverse print design now use real trainer statistics and fold phase, with the original 11 portrait/crest/badge assets available on demand from the pinned graphics pack. The normal field Save prompt reads the cartridge’s summary, expanded printer and actual decision state; Yes and No are ordinary GBA inputs. The original Option screen remains Classic because upstream has no custom Option HUD. Private cartridge tests verified both card faces, Save No, real flash-write success, and an actual text-speed setting change. Separate responsive browser replay checked the two card faces and Save question. Specialized menu contexts and physical-device testing remain open.

Run `node tests/record-menus.test.cjs` for input guards; optional private ROM and Start-state inputs are documented in the test.

## Preview 0.9: original Pokédex IndexBook

Ported the original Pokédex list and detail readers, search-independent numeric/ordered indexes, native Start shortcuts, seen/caught filters, and original 390-face catalog. Unknown rows preserve mystery; seen-only entries reveal only a name, portrait and footprint, and caught entries include actual classification, height, weight and description. Private cartridge gameplay obtained a starter, defeated the rival and received the Pokédex normally. Actual navigation opened Torchic’s entry, moved to the seen-only Mudkip, returned to the list and opened native Area in Classic. Four original portraits and responsive list/entry/filter behavior were verified in the browser with actual readback. Search and enhanced Area, Cry and Size are still Classic until ported.

Run `node tests/dex.test.cjs` for the list/entry/revision/input guards; optional private ROM and Start snapshot support live verification.

## Preview 0.10: native Pokédex viewers

The actual compatible cartridge drives Area habitat cells/pins, Cry replay and waveform, and Size eligibility and affine height. The browser adapts the original FlyChart fallback and DexViewer/Size display. Tests verified Poochyena’s 33 habitat cells and one special point, Torchic’s unknown habitat, actual nonzero native Cry scope samples, the caught-only true size comparison and original Torchic geometry (6,332 front-winding triangles). The 1,243 additional optional asset-index entries cover model identity, scene metadata and geometry; only the selected species is fetched. No private cartridge, state or artwork is bundled. Search still uses Classic.

## Preview 0.10.1: preserve Superdream’s interface

No visual redesigns: translate the native source formulas, not independently invented layouts. Pokédex updates follow IndexBook.swift (masthead, ragged gouache strokes, optical lens, row layout, measured scrolling detail), DexViewer.swift (720-point cap, 44-point controls, exact plate and caption/replay locations), and FlyChart.swift (normalized survey union and interior coastline strokes). Browser snapshots use cartridge observation and hash-verified original portrait/model artwork. Geometry regression cases cover desktop and compact layout. CoreGraphics stroke/antialiasing and Apple-only font/icon rendering can differ in browsers; the optional authored chart was absent in the pinned graphics pack, so the upstream survey fallback is used. Native iOS screenshot comparison remains pending; other ported UI must receive this same audit rather than being called visually exact.

## Preview 0.11: original Pokédex Search

Direct translation of `DexSearch.c`, `DexSearch.swift` (SearchGrid, SearchStroke, SearchLens, native result-entry geometry) and the shared StartRow drawing. Search opens with the actual SELECT button. The ROM supplies labels, help, filter values, count, compacted result list and all entry facts, never a parallel invented search. The cartridge performs every query and receives only ordinary key input. Real cartridge tests verified RED (one result, Torchic), PINK (zero results) and retry preserving criteria, actual result entry and Area round trip, shortcuts, Search Again, and SHIFT A TO Z returning ordered visible species on the ordinary IndexBook. National mode stays locked until the exact three-part native unlock check passes. Browser fixtures checked desktop/compact layouts, original art and the native brush/lens drawing recipes; Apple-only system fonts/icons and native rasterization may still differ and physical iOS comparison remains pending.

## Preview 0.11.1: prior-screen fidelity audit, first batch

Removed the prior Start, Bag, Party and ordinary Summary visual implementations and translated StartHUD.swift, BagHUD.swift, PartyHUD.swift and PartySummaryHUD.swift frame calculations, drawing paths, source palettes, exact ragged StartRow wipe timing, and content sizing. Party obtains the authoritative icon identity from the native OBJ sheet mapping and loads real rescue/Dex portrait artwork in native priority order; Summary uses the same original busts. Native Egg shell and Party seal fallback drawings follow the original code; the optional authored seal is not in the pinned installed selection. Held item icon decoding uses the original cartridge 24px tile/palette. Actual private cartridge navigation verified Start, five Poké Balls, Bag actions, Party roster and actions, and all four Summary tabs; browser verified desktop and compact screenshots. Prior Bag recipient prompts, Trainer Card/Save and 3D/battle rendering remain to audit, and physical native iOS visual comparison is pending; Apple fonts/system symbols and rasterization differ by browser.

## Preview 0.11.2: prior-screen fidelity audit, Bag prompts and Save

Translate the original BagHUD.swift BagPromptLayout, BagRecipientRow and BagPromptView paths, colors and frame formulas, using authenticated rescue-first artwork and the real cartridge's 24px icon/palette. Native SavePrompt.swift SaveLayout/SaveInk formulas, ring, brush strokes, record typography sizing, text reveal/reflow and source-style decision buttons replace the previous flex layout. Actual private cartridge Give/Cancel, Toss amount adjustment/review/No (five Poké Balls retained), Trainer Card navigation and actual Save Yes/No with native flash write all passed. Browser fixture verified at 900×480 and 630×270; Apple fonts and system symbols use browser equivalents. Full Trainer Card drawing and 3D/battle audit remain pending. Private cartridge/graphics were never added to the source or deploy archive.

## Preview 0.11.3: prior-screen fidelity audit, Trainer Card

Translate the native CardPress vector path, gradient, typography, badge rail and reverse lighthouse/record illustrations from TrainerCardHUD.swift and PrintedArt.swift. The actual original portrait/crest/badge print layers retain their fixed original coordinates and are loaded through the existing authenticated optional-asset path. CardLayout and CardMotion are derived from source frames: native A/B identities switch with the face, exact edge-on fold, pitch, yaw, lift, zoom, foil travel, sparkle and blinking clock. Actual real cartridge front/edge/back and native return verified alongside 900×480 and compact 630×270 browser replay. Font/system-symbol rendering differences and physical iOS comparison remain. Initial 3D/battle fidelity review is next.

## Preview 0.11.4: prior 3D fidelity audit, indoor field scenes

The original Metal projection is converted to WebGL clip depth without changing framing. The common Field.metal and Meadow.metal indoor material, light and grade equations replace generic Lambert shading for rooms, with the native mesh ABI, actual textures and SHA-256-pinned sun.bin, regional sun projection and native weighted depth comparison. Full indoor triangles and normal morph targets are kept; rest/walk phase interpolation follows Renderer.swift. Shadow resolution uses a browser-scaled budget. Actual private cartridge observations from Brendan’s house, bedroom and Birch’s lab and compact lab were rendered and inspected. The outdoor renderer is intentionally unchanged until its source Grove/Horizon mesh, vegetation and performance audit is complete; specialized shade passes, wind, post-processing and physical device tests are pending. Older graphics installs missing sun.bin use the prior renderer until reinstalled. No artwork or private cartridge bytes are bundled.

## Preview 0.11.5: original outdoor Grove vegetation and soil

Verified the original compressed LZFSE plant and map packets, then decoded byte-for-byte at installation with the official pinned Apple LZFSE decoder (BSD-3-Clause). Browser validates the exact decoded hashes and ABI: seven original plant kinds, 26 blade strokes, native leaf and tuft corners, instance placement/cluster push, field channels, and legacy replacement lists. Direct Grove.swift/Grove.metal/GroveLook.h translations now select native LOD, share a triangle budget across linked maps, place and shade the native grass and tree vertices, paint the three native meadow field planes, and preserve source filtering and original rock/leaf paints. The browser uses the original source calm-atmosphere branch; dynamic Wind texture generation, distant Horizon, full post-processing and integrated physical-device performance are not yet ported. Actual original cartridge observations for Littleroot, Route 101 and Oldale rendered in browser fixtures and compact Route 101 verified; indoor lab regression checked. Reinstall the current selection for the decoded packets; older installations keep prior outdoor presentation. All installed original graphics stay off Git and public deploys. See RENDER_ASSETS.md for the optional installation-time dependency.


## Preview 0.11.6: native Wind and material-7 path lighting correction

Translated Wind.swift, Wind.h and Wind.metal to a WebGL2 ping-pong MRT: the original wrapped 160×160, 0.25-tile, three RGBA16F-layer spring field; source gust lattice, low/late/crown lean, body pressure, stable map-border anchor, time resets and quiet-mode damping. Native cloud lattice and 32-cell cache drive Field and Grove shade; the source Grove grass lean/pale-back and crown/flutter equations now read the same field in main and shadow passes. Devices without renderable half-float attachments keep the previously supported calm fallback. Foot-trail memory, Life motes, distant Horizon, post and integrated physical-device responsiveness are still pending.

Fixed the blue-green path chips without changing their original authored geometry or colors. Ray intersections against the original scene identified material 7, and an isolated material render confirmed the affected pixels. Native MeadowFrame initializes all unused contacts to SIMD4.zero; Three.Vector4() instead has w=1, producing global contact occlusion. Now all unused contacts are explicitly zero, and the real player contact uses the source radius/strength/lift equations. Actual private cartridge observation replay showed the corrected brown stones, natural warm paths and moving vegetation at successive wind times; Route 101 also rendered with the corrected lighting, and Birch's Lab remained intact. All 16 source test suites passed. No ROM, saves or external graphics bundled.


## Preview 0.11.7: original Horizon terrain

Translated Horizon.swift and Region.swift surrounding-map placement, source bounds (27 tiles west/east, 50 north, 18 south plus 25×46 border) and first-claim overlap rejection. The installer indexes all 53 original light-map and 67 ground/base-map pairs plus matching original full-map topology metadata. Browser checks actual original packet digests and draws the original indexed geometry, transforms and material colors, using source chunk visibility, distance haze and native wind cloud shade. The 0.7-second complementary grain veil is translated for full/light transfers, including Grove geometry. The existing full maps are retained; Route 102 and Route 103 are shown as their original low-detail artwork while their full field/water support remains pending. This does not unlock new playable maps. Verified exact base and distant geometry hashes and native layouts for Littleroot, Route 101 and Oldale, and rendered the restored northern scenery with actual cartridge observations. The full-to-light fade reached its 0.7-second endpoint; the reverse light-to-full fade also started in the browser replay. All 17 test suites passed. No ROM, saves or artwork included in the static deployment. Reinstall the updated optional graphics selection for Horizon files.

## Preview 0.11.8: original rescue light and lens audit

Directly translated the original rescue Field.metal/Meadow material and sunlight equations, native meadow light projection, contact ellipses and 80×80×16 original rescue probe volume. Replaced the old Lambert materials for the original models, balls and clearing with the source shader paths; all 2,384,216 original clearing triangles remain, partitioned into 82 spatial cull batches instead of fixed crops or every-N sampling. Translated the source rigid meadow depth cache, with moving actor depth; browser cached/direct command images and repeated command images matched byte-for-byte. The native rescue camera projection, introductory framing, supported initial move crops, lane fit and velocity-limited lens follow now use the original source formulas with measured original bind-body extents and currently ported root poses. Posed-body measurement and complete bone/IK motions still need the original rig audit.

The actual source-provided public asset pack deliberately uses placeholder Pokémon and trainers, not Nintendo models. Verified the Treecko, Torchic, Mudkip and Zigzagoon rescue vertex/index/skin records against their identical original Dex model records. The native personal model import/compare workflow is planned as a separate, private user-provided model path. Actual private cartridge selected Torchic, reached Fight and Move menus, and Scratch reduced Zigzagoon HP from 14 to 7. Browser desktop and compact hit replays and the native starter view were rendered. Full move rig/effect/post-processing parity and integrated browser/physical-device frame pacing remain open. 18 test suites passed; no cartridge, save or artwork bytes bundled.

## Preview 0.11.9: original rescue joint palettes

Translated the original TorchicRig.swift Motion, Step and 31-joint palette, including the two-link 3D ankle/foot solve, toe spread, crest and tail, bill articulation, idle/picker, emergence, contact and status cues, recoil and knockout; mapped the native pre-tilt matrices back to the browser skeleton without changing bind pivots. Also translated the original RescueRig.swift Treecko and Zigzagoon initial encounter palettes, including Treecko's sagittal foot solver, original joint rotations and hierarchical transforms. The current cartridge observer supplies the announcement and confirmed HP cue clocks; the existing browser root travel/camera remains a partial port. No new model art.

With the original private asset rigs, the regression tests check thousands of pose frames for finite rigid matrices, preserved parent sockets and exact bind-to-GPU transforms. A fresh private cartridge replay selected Torchic and reduced Zigzagoon's HP from 14 to 7, including recorded attack/contact/recovery observations. Browser preview unavailable during this milestone, so new visual replay and compact device validation are still pending; Mudkip native palette, posed measurements, facial atlases and effects remain open. Personal model replacements are deferred until the main port is finished per Dai's request. No ROM, save or model bytes packaged.

## Preview 0.11.10: all four rescue palettes and eye atlases

Translated original MudkipRig.swift Stance, release, attack, call, defense and knockout plus the exact 31-joint absolute solver with the four two-link paw constraints, gill/jaw/sail/tail chains, mirror, pre-tilt, roll and contact travel. The four default rescue bodies now use native source joint calculations, no art changes. Original eye atlas selection from Encounter.eyeOffset and MudkipRig.eyeOffset is bound only to the original t2/t4/t6/t7 chunks, including negative Treecko V offsets with repeat sampling (Mesh.h).

1,514 authentic Mudkip rig frames verified finite rigid matrices, unchanged parent sockets and matching browser joint transforms. Fresh actual cartridge D-pad/A selected Mudkip; Tackle reduced Zigzagoon from 14 to 8 HP, with actual attack, contact and recovery observations. Native browser command, wind-up, contact, all three starter bodies and compact starter replay rendered. All 21 test suites passed. Posed body/eye measurement, exact root timing and remaining native effects are next; no model art replacements or user ROM/save/artwork bundled.

## Preview 0.11.11: original body and health plate placement

Translated BattleStage.swift Body/Pin/measure/observe/shape/perch using all original packed skin records in packet order. Source cloud stride, 12×5 crest cells, eye/face bounds, lip/eye/tail/forefoot pins, four-weight skin deformation, held resting-posture smoothing and source contact reach are implemented. Original rescue has no duel pose observation; its initial fight uses native bind body and standing marks, as in the source. The measured contact probe now feeds lane closing and camera fit using the current partial root trajectory (exact root movement remains to audit).

StageBoard's original 14-pass plate separation, face/body avoidance, 140×41 plate size, menu clipping, original pointer brush, frame damping and alpha are translated to the browser. Browser name fitting accounts for the lack of the Apple font. Authentic 6,592/6,480/9,754/5,786 packed Treecko/Torchic/Mudkip/Zigzagoon vertices were measured, with 440/432/425/446 cloud pins. Actual Mudkip Tackle still produced 14→8 HP; desktop command and hit, compact command replay rendered and verified. All 22 suites passed. Original move-specific root timing/effects, post and wider battle coverage remain pending. No model replacements; no cartridge, save or asset bytes bundled.

## Preview 0.11.12: original initial attack effects

Translated original BattleInk.swift/MoveSlash.swift Scratch claw facets, rim strips, hot chips and grass clippings; Tackle/Pound impact bows, ballistically moving sparks and tumbling grass, Treecko palm socket and Pound spiral/sweep; Growl three pressure rings/jaw origin and Leer eye glints. Original BattleSolids component lane placement, Meadow.metal brush kinds 0/1/2, camera-ray impact light and surface pressure wave functions are used. Effects are depth-tested, dynamically streamed and cleared when the encounter leaves its beat. WebGL uses a premultiplied/additive single-source approximation of Metal’s dual-source coverage blend; source foliage displacement, post-processing and exact original root/display timeline remain pending.

Five genuine separate cartridge replays selected the three starters and actual moves: Scratch 13→7 HP, Tackle 14→8 HP, Pound 14→8 HP; Growl and Leer left HP unchanged. Browser Scratch/Tackle/Pound contact, Growl rings, Leer glints, compact wind-up and return to fight menu verified; no effect shader errors observed. All 23 regression suites passed. No replacement models or user ROM/save/asset bytes bundled.

## Preview 0.11.13: native arena presentation batch

Original BattleInk recall and summon helices, ball trail, fan and glints; original Field.metal ball hinge and trainer pitch; eight source ground tracks, grass pressure and impact kick; stateful BattleStage home and shift steps, and announcement/recovery handoff. Original MeadowFocus and Post.metal far layer, 19-tap half-size aperture, creature key line, and pressure lens are translated. The rescue pack's original static materials 0/10/11 and 2,384,216 triangles remain intact; the native renderer uses these same authored low-detail distant bushes and terrain, not independently recreated scenery. A native render also applies depth of field, which was missing from the previous browser preview.

24 automated suites pass, all eight new or affected unskinned GLES3 shader programs compile/link, and actual private cartridge observations reach recall, throw/open, summon, battle command and HP contact 13→7. Desktop and compact browser GPU replay verifies recall, opening, summon, contact HP 7/13 and cleared command menu; no WebGL shader errors. Original depth-of-field keeps the far terrain soft and original arena meshes intact. Full integrated play and device frame pacing remain open. No private asset or cartridge bytes included.

## Preview 0.11.14: ordinary wild encounter flow

The new read-only ordinary single battle reader ports BattleReader's party checksum and identity, active battler, controller commands and offers, native visible text printer, HP bar and consecutive battle events. Only the exact supported BPEE revision, ordinary wild and local single-trainer flags are admitted. Unsupported paths retain Classic; original native meadow presentation is now enabled for distinct non-shiny built-in bodies on Route 101/103 ordinary wild encounters. Actual private cartridge wild battles against Poochyena (1,945 frames) and Zigzagoon (2,200 frames) read every frame including action/move selection, actual move announcements, PP, HP changes and faint; no rejected frames in those runs. Trainer and specialized paths still need real cartridge verification. No ROM or private records are committed.

Native Duel/Encounter and StrikeClock/StrikePace now follow the actual printer, attack animation, blink and moving HP meter rather than inventing hit timing. Native StageCard gender/EXP/condition and command/PP offers, neutral key and cursor targeting, faint/return and Classic bag handoff are wired into the existing player. Actual Zigzagoon ordinary battle completed 2,935 supported frames, six real contacts and 83 moving-bar samples using cursor-directed intents; real Bag entered and B resumed the native command menu. Desktop and compact browser replays verify opening, command, attack, bar drain, faint and result with no WebGL errors. For the late faint camera insert a foreground obstruction was identified; the original source calm/reduced-motion framing is used while the exact moving knockout camera remains open, preserving the original assets and faint animation. Poochyena data is verified but its separate appearance/rig, additional encounters, trainer, capture and specialized scripts remain Classic until translated. No private cartridge, save, pack or observation file is hosted.

## Preview 0.11.15: original wild appearance packs

Poochyena (27 joints) and Wurmple (20 joints) now use the original appearance-v4 meshes, checked texture atlases, exact source AppearanceMotion and eye offsets. With assets installed, those two new opponent bodies render in supported Route 101/103 battles; missing packs safely remain Classic. Separate actual cartridge replays covered 1,909 and 1,677 active frames, eight real contacts and 122 moving HP samples through faint and field return. Desktop and compact browser command/contact/faint visual checks passed. The ordinary capture reader, dry-ground pitch and ball clock foundation was verified with a real Wurmple registration and outcome (448 throw frames, 1,200 valid frames). 3D capture presentation and specialized battle types remain pending. All 28 automated suites passed. No ROM, personal state, prototype observations or original artwork bundled.

## Preview 0.11.16: native ordinary Poké Ball capture

The dry meadow, plain Poké Ball success and escape sequences now translate Capture.swift and MoveCamera using the original ball model, trainer grip frames, source analytic flight, shell action, ribbons, lawn rebound, shake and stars. The captured cartridge determines the result, and the original brush release banner and plate suppression are used. Actual Wurmple catch rendered 974 projected capture frames (448 controller throw frames) and the separate genuine three-shake escape rendered 527 capture frames, including 40 escape frames with the real command menu returned. An actual registration/naming portrait remains cartridge video (218 sample frames), as do other ball types and unsupported arena or restore contexts. Source sky clear resolves transparent black canopy gaps. Desktop/compact browser capture and escape frames verified. 28 suites pass. The test ROM, saves and observations are never distributed.

## Preview 0.11.17: original early rival encounter

Translate the native early Route 103 rival opening, separate send-out counters and actual original opponent ball art, grip sockets, summoning geometry, command/HP response, and MoveFinish camera, celebration and portrait-mapped field actor. The cartridge still determines all results. The first supported trainer battle is verified in desktop and compact browser views. Other trainer contexts, specialized party switching, registration and result panels retain Classic. 29 automated suites pass.

## Preview 0.11.18: connected Route 102 and Route 103 fields

Added original full-detail regional geometry, checked Grove plant packets, original field costumes and connected-map placement for Route 102 and Route 103. The rendering backend now translates MapWater.metal and the shared NatureSurface water, rock and leaf algorithms for these regions, sampling the original strandArena texture; water depth, near-shore ripples, refraction and foam are driven by native packed geometry and field clock. Region.c, PropCatalog, BerryPlant.c and BerryPlant.swift drive pickup and sapling visibility, berry growth, wet soil, fruit branch poses, watering and sparkle from read-only cartridge state. Additional maps and special actions such as Surf, Cut and berry interaction menus remain outside this preview. The optional graphics install must be updated; no game or optional artwork is distributed.
