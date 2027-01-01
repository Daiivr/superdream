/* Development status is maintained here. Mark a milestone verified only after its
   acceptance checks have been demonstrated. Edit evidence to identify the check. */
window.ROADMAP = {
  updated: "2027-01-01",
  version: "Preview 0.4 · first rescue battle",
  releaseNote: "Eight connected maps plus the original Route 101 starter and rescue scene now render. Private cartridge tests verified starter selection, move selection and real damage/PP changes. Separate WebGL replay verified original models and the live-state HUD. Full integrated browser gameplay, other battles, choreography, shaders and device QA remain open.",
  phases: [
    {
      id: "foundation", title: "Port foundation", subtitle: "Establish the architecture and legal boundary before building.",
      tasks: [
        { id: "upstream", title: "Map the original source", status: "verified", detail: "The original project separates the mGBA core, emulator session, game-specific packages and Metal renderer.", acceptance: "Identify the native core, rendering and game-state interfaces from upstream documentation.", evidence: "Upstream README, package architecture and dependency rebuild guide reviewed." },
        { id: "rights", title: "Define licensing and ROM policy", status: "verified", detail: "Independent web branding; users bring their own lawful game copies. Platform and enhancement assets have separate terms.", acceptance: "Record the MIT platform grant, noncommercial Emerald grant, asset terms and third-party notices.", evidence: "Upstream licensing guide reviewed. Public or commercial distribution is not approved by this review." },
        { id: "scaffold", title: "Browser app shell", status: "verified", detail: "A handheld-inspired responsive player and an independent development roadmap.", acceptance: "App and roadmap routes load without installation on a modern browser.", evidence: "Browser player and responsive layout opened; roadmap route included." }
      ]
    },
    {
      id: "classic", title: "Playable classic mode", subtitle: "Run a real cartridge rather than rebuilding its gameplay.",
      tasks: [
        { id: "wasm-core", title: "mGBA WebAssembly core", status: "verified", detail: "Compile or adapt the actual mGBA core and expose its run-frame, framebuffer, input and save interfaces.", acceptance: "Load and step a ROM in the browser; verify that the output is produced by the emulator core.", evidence: "Pinned mGBA WASM boot, native 240×160 framebuffer and 59.7275 Hz timing tested. Exact upstream 0.10.5 build parity remains open." },
        { id: "rom-load", title: "Private local ROM import", status: "verified", detail: "Read a user's GB, GBC or GBA game file on-device. Reject unsupported or invalid files clearly.", acceptance: "Run a supported file without uploading it to a server or bundling game ROMs.", evidence: "Browser file picker loaded the exact MIT sample locally. Private Emerald boot and save tests passed in the same WASM core; ROMs are never hosted. Other cartridges need compatibility QA." },
        { id: "first-play", title: "First playable sample", status: "verified", detail: "Use a legally distributable or user-supplied test ROM to prove gameplay, not just a splash screen.", acceptance: "At least one real title boots, reacts to input and progresses beyond its initial screen.", evidence: "Actual original Sunseed cartridge booted, moved and pollinated a flower; seven core checks passed." },
        { id: "controls", title: "Keyboard, touch and gamepad", status: "in-progress", detail: "Map handheld inputs for desktop keyboards, phone touch controls and common controllers.", acceptance: "Directional and held/released button input works, including simultaneous inputs, without stuck buttons.", evidence: "Keyboard and browser pointer controls implemented and tested; physical multitouch and gamepads remain unverified." },
        { id: "audio", title: "Emulator audio", status: "in-progress", detail: "Stream the audio from the player's own cartridge with browser volume controls and mute.", acceptance: "Audio playback can be enabled by a user gesture, muted, and paused with the emulation.", evidence: "Native PCM audio queue, gesture unlock and mute implemented; included sample is silent, so audible playback requires lawful test media." },
        { id: "saves", title: "Save data and recovery", status: "in-progress", detail: "Store saves locally, support import/export and avoid replacing existing saves unexpectedly.", acceptance: "Export a save, reload, import it and recover in-game progress; test persistence across sessions.", evidence: "Native state restored position in tests and score in browser. Battery/export/import and cross-session device QA remain." }
      ]
    },
    {
      id: "enhanced", title: "Enhanced rendering", subtitle: "Preserve the same cartridge logic while porting the separate 3D presentation.",
      tasks: [
        { id: "observations", title: "Read-only game-state observations", status: "in-progress", detail: "Port the source's state observation interface so the renderer can follow an actual running cartridge.", acceptance: "A supported revision exposes verified positions, scene state and input context without altering gameplay logic.", evidence: "Exact Emerald BPEE observations verified: movement, door transitions between town and house, Route 101 neighbor actors, and live lab furniture selection. Initial starter selection, battle menus, HP and PP now read the exact cartridge. Other readers remain open." },
        { id: "renderer", title: "Web graphics backend", status: "in-progress", detail: "Port the reusable Metal rendering pieces, shaders, camera and animation to browser graphics APIs.", acceptance: "Render a real game-driven enhanced scene with correct geometry and motion on the target browser backend.", evidence: "Original native geometry for eight connected maps rendered in browser fixtures, including actor costumes and dynamic laboratory props. Current region and adjacent visible mesh chunks are streamed. Meadow shaders and device performance remain open." },
        { id: "grove", title: "Original sample package", status: "verified", detail: "Port the upstream sample integration as a reference for package recognition, game-state mapping and enhanced scene behavior.", acceptance: "The sample runs in classic and enhanced modes with shared game progress.", evidence: "Exact original Sunseed cartridge and first-pass Grove scene verified in browser; visual parity and performance remain part of renderer milestone." },
        { id: "emerald", title: "Emerald package and graphics packs", status: "in-progress", detail: "Port the supported cartridge revision's interpretation, scenes, characters, UI and pack handling, within applicable rights.", acceptance: "Observe genuine cartridge state, synchronize scenes and input, and load authorized assets; no ROMs distributed.", evidence: "Live observer and renderer now support eight map definitions, two player appearances, original actor aliases, props and linked region offsets. Private real-cartridge transition tests and separate browser rendering tests passed. Native rescue artwork and rig decoding now render in a separate real-state browser replay. Remaining regions, full browser integration and general battles remain open." },
        { id: "battle", title: "Enhanced battles, menus and transitions", status: "in-progress", detail: "Match the source's enhanced interactions, animation timing, menus, camera movement and transitions.", acceptance: "Play a representative supported route and battle sequence without desynchronizing the cartridge.", evidence: "Verified original starter picker and confirmation using real D-pad/A input; separate Torchic battle showed Scratch reduce Zigzagoon HP from 13 to 8 and PP from 35 to 34. Original 3D rescue models and HUD rendered in replay. Attack choreography, all other battles and integrated browser play remain open." },
        { id: "switching", title: "Classic / enhanced mode switching", status: "verified", detail: "Change the visuals without replacing the running cartridge, its memory, or saved progress.", acceptance: "Switch back and forth during play, preserve state and fall back gracefully if an enhanced pack is unavailable.", evidence: "Browser switched from 3D back to classic with the original score and state intact." }
      ]
    },
    {
      id: "release", title: "Device verification and release", subtitle: "Validate playability, stability and the right to distribute.",
      tasks: [
        { id: "desktop", title: "Desktop browser gameplay", status: "in-progress", detail: "Test the player on desktop browsers at normal window sizes, including resize, fullscreen, keyboard/gamepad and saves.", acceptance: "Complete a real gameplay session with stable controls, layout and accurate core speed on tested browsers.", evidence: "Desktop Chrome classic mode observed at 60 FPS; 3D software rendering needs further profiling." },
        { id: "iphone", title: "Physical iPhone Safari", status: "planned", detail: "Test touch controls in landscape, audio unlock, safe areas, background/resume and sustained rendering performance.", acceptance: "Verify a real session and save round-trip on physical iPhone Safari; desktop device emulation alone is not enough." },
        { id: "distribution", title: "Distribution readiness", status: "in-progress", detail: "Review licenses and independent branding, preserve required notices and confirm each included asset's redistribution rights.", acceptance: "Separate the MIT platform from noncommercial enhancements, validate included assets and document remaining restrictions before public release.", evidence: "Independent branding, public source branch and notices. Verified installer extracts 113 selected graphics files and authenticated byte-range serving restricts paths. No ROM/graphics shipped in static preview. Wider release review remains." }
      ]
    }
  ],
  sources: [
    { title: "Web port source branch", url: "https://github.com/Daiivr/superdream/tree/web-port" },
    { title: "Live development issues", url: "https://github.com/Daiivr/superdream/issues" },
    { title: "Original Superdream repository", url: "https://github.com/achimala/superdream" },
    { title: "Game package architecture", url: "https://github.com/achimala/superdream/blob/main/ios/Packages/README.md" },
    { title: "Core rebuild guide", url: "https://github.com/achimala/superdream/blob/main/DEPENDENCY_REBUILD.md" },
    { title: "Licensing and distribution", url: "https://github.com/achimala/superdream/blob/main/LICENSING.md" }
  ]
};
