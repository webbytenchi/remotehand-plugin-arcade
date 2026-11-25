# Changelog

All notable changes to RemoteHand Arcade are documented here.

The format follows Keep a Changelog and Semantic Versioning.

## [0.1.2] - 2026-11-25

### Added

- Playable Compute Empire: data-center hardware expansion, research, CPU/GPU workloads, contracts, staff, maintenance, incidents and the seven Singularity goals.
- Persistent active/offline/total simulation timing and frozen first completion; separate difficulty-aware speedrun records.
- Sortable local High Scores with total simulation time and peak credits.
- Debug-only JSON import/export and pre-import recovery backup, validation preview, explicit confirmation and unranked imported runs.

### Fixed

- Existing saves retain finite trillion-dollar balances and migrate without invented historic time.
- Dark save controls and semantic validation messages; SVG tooltip clicks no longer show the browser group bounding outline.
- Windows packaging fails closed on test/build failure.

### Compatibility and verification

- RemoteHand Plugin API v1; only `storage.plugin`; no core changes.
- Accepted Windows development build: cd343b00391fcc03a5aa322e7e5df0f5da085998, timing/import regression tests, eight Rust tests, verified ZIP, all eight UI checks, local upgrade accepted by maintainer.
- Runtime fixture verified first-completion persistence, import/backup recovery and unranked exclusion. Eligible legitimate completed speedrun ranking remains automated-only.
- Version 0.1.2 metadata build must be verified separately before distributing a release package.

## [0.1.1] - 2026-09-29

### Added

- Minesweeper Custom difficulty with configurable width, height, and mine count.
- Persisted Minesweeper Safe first click On/Off option for all difficulties, with On as the default.
- Snake directional head, tapered triangular tail, and traveling food-bulge animation after eating.
- Date and time on saved Snake and Minesweeper high-score entries.
- Minesweeper score metadata for Safe first click and Custom board rules so only matching rulesets are ranked together.
- Runtime/manifest version consistency test.

### Improved

- Minesweeper middle-click chording now suppresses the browser/WebView autoscroll gesture.
- Space resets the current Minesweeper board after a win or mine hit.
- Arcade home game badges now show v0.1.1.

### Compatibility

- Targets RemoteHand Plugin API **v1**.
- Requests only `storage.plugin`.
- No network connection is required.

### Verification

- Windows manual acceptance confirmed the Snake visual updates, Custom Minesweeper setup, Safe first click behavior, middle-click chording, Space reset after game end, and updated version badges.
- Windows package builds completed through `scripts/build-windows.ps1` during v0.1.1 acceptance testing.

## [0.1.0] - 2026-09-28

### Added

- Responsive Arcade launcher with cards for Snake, Minesweeper, and the planned Blocks, Ping Pong, Terminal Rogue, and Packet Invaders catalog.
- Connectivity summary driven by available-game metadata; v0.1.0 reports two offline games.
- Playable Snake with arrow-key movement, Space/P pause-resume flow, contextual Pause/Restart actions, sound effects, and player-attributed Best display.
- Playable Minesweeper with Beginner, Intermediate, and Expert difficulties, first-click safety, flags, classic chord reveal by left+right click, middle-click chord fallback, and millisecond timing.
- Per-game local Top 10 high scores with user-entered names and deterministic sorting.
- Separate Minesweeper leaderboards for each difficulty.
- Persisted last player name, high scores, sound enabled state, and volume through RemoteHand Plugin API v1 storage.
- Synthesized offline sound effects with global mute and volume controls.
- Plugin-owned Arcade sidebar icon and Windows packaging script.

### Improved

- High Scores navigation uses a game-specific Return action while the global Arcade action always returns to the launcher.
- Snake controls expose Pause only while active and Restart only while paused or ended.
- Minesweeper hover feedback emphasizes the cell border instead of changing gameplay semantics.
- Panel requests are serialized so storage-backed score/settings operations remain ordered through the Plugin API v1 runtime.

### Compatibility

- Targets RemoteHand Plugin API **v1**.
- Requests only `storage.plugin`.
- v0.1.0 itself requires no network connection.

### Verification

- Windows manual acceptance confirmed Arcade installation/enabling, launcher rendering, Snake play, Minesweeper play, per-game high-score saving, sound controls, and chord interaction.
- The plugin was exercised inside RemoteHand docked panels during v0.1.0 development.
- Windows package builds completed through `scripts/build-windows.ps1` during acceptance testing.


## Unreleased — Compute Empire Arcade integration

- Add Compute Empire as a playable third offline game on the Arcade launcher.
- Embed the accepted MVP in its own view, retaining its full simulation and browser-local save model.
- Update launcher catalog count from two offline games to three.
- Preserve Snake and Minesweeper game logic, scores and controls.
- Pending acceptance in the actual RemoteHand host and packaging; no version bump or release yet.


### Development validation checkpoint — October 31, 2026 (unreleased)

- Confirmed Compute Empire launches within the RemoteHand development host; resolved recursive-shell navigation by loading the game into the existing authorized panel document.
- Placed Compute Empire first on the Arcade launcher; shows a locally saved Best credits high-water mark.
- Refined game layout with responsive toolbar, narrower rack sidebar matching diagram height, themed conditional scrollbars, and no unused gutter when the list fits.
- Added no-select/right-click protection and confirmation-dialog keyboard/backdrop handling; adjusted dismissal so drags from within a dialog do not count as outside clicks.
- Most recent rack gutter correction visually accepted by the user. Testing on the user's actual RemoteHand installation remains pending; no merge, version bump, or release.


### Backlog fixes (unreleased)
- Expand employee candidate names and limit newly generated gender values to Male/Female.
- Show manual incident resolution cost, close Sysadmin Events after successful resolution, and refresh offer button state when a contract finishes.


### Concurrent contracts and finance indicators (unreleased)
- Up to five active client contracts with separate CPU/GPU progress, dropped traffic/SLA and payouts, including legacy-save migration and persisted active contracts.
- Live active-contract progress rows in Client Contracts while offers remain selectable up to the limit.
- Income/s green/red/neutral relative to payroll; Credits color tracks increasing/decreasing/stable balance.
- Pending actual RemoteHand acceptance; feature branch remains unmerged.

### Compute Empire hardware visuals and audio (unreleased; October 31, 2026)

- Fixed Ingress purchases above the obsolete 20-level hidden-button cap; user accepted the purchase behavior.
- Represented thermal CPU and GPU performance loss as visibly throttled processing slots, withholding dispatch and pausing existing jobs; adjusted selection to distribute available hardware across boards in each rack. Visual throttling seen in user screenshots; extended recovery validation remains open.
- Started green CPU completion packets at the Billing output corridor to eliminate the stray green dot near CPU slots; user accepted visual improvement. GPU packet routing remains unchanged.
- Added separate, default-off CPU and GPU processing audio checkboxes, persisted locally, using distinct rate-limited Web Audio tones triggered by job dispatch rather than completion. Increased audibility after user feedback and scoped playback to the currently selected rack/board only. **Selected-board audio accepted by user**.
- Updated both the editable game and embedded Arcade copy. No change to public release, version or merge status.

### Compute Empire tab restoration (unreleased)
- Keep track of the active Compute Empire game across Arcade plugin-panel recreation and reopen it automatically rather than returning unexpectedly to Arcade Home. Explicit in-game `← Arcade` clears that marker. Existing game persistence/offline catch-up handles remounts; detach CSS issue remains separate and unresolved. Windows acceptance pending.

- Fixed inactive-tab simulation timing: elapsed wall-clock time is replayed on resumed WebView frames, rather than capped to 0.1 seconds per frame. CPU/GPU sounds stay quiet during catch-up; Windows acceptance pending.

- Added a 24-hour offline progression ceiling with accelerated simulation after five minutes and a Welcome Back summary for time spent away from Arcade (Windows acceptance pending).
