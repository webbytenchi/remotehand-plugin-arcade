# RemoteHand Arcade

RemoteHand Arcade is an optional collection of lightweight games for RemoteHand.

It is designed for the moments when the systems are healthy, the job is running, or the progress bar simply needs a little more time. Arcade stays inside the RemoteHand plugin model: RemoteHand core owns generic plugin infrastructure, while Arcade owns game behavior, presentation, scoring, sound, and persistence.

## v0.1.2 — Compute Empire

Compute Empire joins the playable Arcade catalog as an offline data-center management simulation. Build racks, motherboards, CPU/GPU capacity and supporting hardware; research upgrades, manage personnel, service contracts and pursue the seven Compute Singularity goals.

- Active, offline and total simulation time, plus an immutable first Singularity completion record.
- Local High Scores with sortable contract rewards, peak credits and total simulation time; eligible speedrun results are separated by difficulty.
- Konami debug panel save management: Import Save, Export Save and Export pre-import backup. JSON imports require validation, preview and explicit confirmation; imported runs are unranked.
- Existing saves migrate without a reset. Historical simulation time before timing support is not reconstructed.
- Dark-themed save dialogs and corrected diagram tooltip focus outlines.

RemoteHand Plugin API v1 and `storage.plugin` remain unchanged. Compute Empire does not require a network connection. Windows Dev VM testing and a local upgrade were accepted by the maintainer; legitimate completed speedrun ranking has automated coverage but remains pending live verification.

See [Compute Empire development and acceptance notes](docs/COMPUTE-EMPIRE-MVP.md).

## v0.1.1

v0.1.1 is a focused polish update for Snake, Minesweeper, and local high scores:

- **High Scores** — saved scores now show local date and time in `MM/DD/YYYY  h:mm AM/PM` format.
- **Snake** — the snake now has a visible directional head, tapered triangular tail, and a traveling food bulge after eating.
- **Minesweeper Custom** — adds configurable width, height, and mine count alongside Beginner, Intermediate, and Expert.
- **Safe first click** — adds a persisted On/Off option for every Minesweeper difficulty; On remains the default.
- **Rules-aware Minesweeper scores** — saved scores retain Safe On/Off and Custom board settings so unlike rulesets are not ranked together.
- **Minesweeper controls** — middle-click chording suppresses the browser/WebView autoscroll gesture, and Space resets the current board after a win or mine hit.
- **Version consistency** — runtime and manifest versions are covered by an automated test.

v0.1.1 remains offline-only, targets RemoteHand Plugin API v1, and requests only the `storage.plugin` permission.

## v0.1.0

The first playable release includes:

- **Snake** — classic grid-based Snake with keyboard controls, pause/resume, restart, sound effects, and local Top 10 scores.
- **Minesweeper** — Beginner, Intermediate, and Expert boards with first-click safety, flags, classic chord reveal, millisecond timing, sound effects, and separate local Top 10 leaderboards per difficulty.
- **Arcade Home** — responsive launcher cards for the current and planned game catalog.
- **Per-game High Scores** — each game owns its leaderboard presentation and ranking rules.
- **Local preferences** — last player name, sound enabled/muted state, and volume are persisted through Plugin API v1 storage.
- **Connectivity summary** — the launcher reports the connectivity requirements of available games, such as `2 Offline`.

v0.1.0 requires no network connection and requests only the `storage.plugin` permission.

## Planned games

The current Arcade roadmap includes six built-in game concepts:

- **Snake**
- **Minesweeper**
- **Blocks** — falling-block puzzle game
- **Ping Pong** — compact Pong-style game
- **Terminal Rogue** — terminal-inspired ASCII roguelike
- **Packet Invaders** — network-themed arcade shooter

Blocks, Ping Pong, Terminal Rogue, and Packet Invaders are intentionally shown as future games rather than active Play actions in v0.1.0.

## Arcade Home

Opening the plugin lands on the Arcade launcher rather than starting a game immediately.

Game cards can show:

- artwork/icon
- game name
- one-line description
- personal-best summary
- Play action when available
- connectivity metadata

The desktop layout uses two columns when space allows and collapses as the RemoteHand panel becomes narrower.

## High Scores

Each game owns and presents its own local high-score list. There is no shared Arcade-wide leaderboard.

Scores are persisted through RemoteHand Plugin API v1 `storage.plugin`.

When a run qualifies, Arcade asks for a player name before storing the score. The last successfully used name is remembered for convenience but remains editable.

Snake ranks higher scores first.

Minesweeper ranks lower completion times first, stores elapsed time as integer milliseconds, and displays it as:

`HH:MM:SS.NNN`

Beginner, Intermediate, and Expert remain distinct leaderboard categories. v0.1.1 also adds Custom boards and records the active Safe first click setting and Custom dimensions/mine count with each Minesweeper score so only matching rulesets are compared.

## Sound

Arcade includes lightweight synthesized local sound effects.

- sound effects default to on
- Sound/Muted is available from the Arcade header
- volume is adjustable
- mute and volume settings persist
- no remote audio assets are required
- background music is intentionally out of scope for the current Arcade releases

## Controls

### Snake

- Arrow keys — move
- Space — start / pause / resume / restart after game over
- P — pause / resume
- R — restart when applicable

Pause is only shown while a game is active. Restart is shown when the game is paused or ended. The Best display includes both the score and player name.

### Minesweeper

- Left click — reveal
- Right click — toggle flag
- Left + right click on a revealed numbered cell — chord reveal when adjacent flag count matches
- Middle click — chord reveal fallback
- Keyboard-focused cell: Enter reveals, F toggles a flag
- Space — after a game ends, reset the current board

Incorrect flags can make a chord reveal open a mine, matching classic Minesweeper behavior.

## Architecture

RemoteHand core owns generic infrastructure:

- Plugin API v1 runtime
- plugin-scoped storage
- panel hosting
- sidebar contribution plumbing
- appearance and host interaction behavior
- plugin lifecycle

RemoteHand Arcade owns:

- launcher and game navigation
- game rules and state
- rendering and input
- scoring and timing
- per-game leaderboard semantics
- player-name entry
- sound effects
- pause/restart behavior
- game catalog metadata

Game-specific behavior stays out of RemoteHand core.

## Future third-party games

Arcade is intentionally being shaped toward a future **Arcade Game API** so third-party developers can eventually package games for Arcade without turning every game into a full RemoteHand plugin.

Planned connectivity metadata:

- `offline` — no network required
- `optional` — playable offline with optional online features
- `required` — requires a network/server connection to play

The launcher can summarize the available catalog, for example:

`2 Offline · 1 Online`

This describes game requirements; it is not RemoteHand connection status.

External game-package loading is not part of the current Arcade releases. The current built-in catalog and internal registry are the foundation for that later API.

## Build on Windows

Requirements:

- Rust toolchain compatible with Rust 1.85 or later
- PowerShell
- a compatible RemoteHand Plugin API v1 host

Run:

```powershell
cargo test
powershell -ExecutionPolicy Bypass -File .\scripts\build-windows.ps1
```

The build script creates:

```text
dist\remotehand-arcade-windows-x86_64\
dist\remotehand-arcade-v0.1.0-windows-x86_64.zip
dist\SHA256SUMS.txt
```

## License

MIT.


## Compute Empire — accepted playable MVP (integration candidate)

Compute Empire is now a third **offline** built-in Arcade game alongside Snake and Minesweeper. Its card opens the full data-center simulator inside the Arcade panel, with company creation, racks and boards, incidents, hired teams, client contracts, research queue and finances. The bundled game lives at `ui/compute-empire.html`, copied from the accepted standalone `prototype/compute-empire.html` at integration time. Both currently match byte-for-byte. It uses browser-local storage for company state; it does **not** use the Snake/Minesweeper high-score endpoints or RemoteHand plugin storage. The save origin may differ from running the standalone prototype using a file URL; test persistence in the actual RemoteHand host before treating existing standalone saves as migrated. The game iframe remains loaded when returning to the Arcade launcher, so simulation can continue until the panel is closed/paused. Windows packaging already includes every `ui/*` asset. Integration needs in-host acceptance, and no main-branch merge or release has happened yet.

### Compute Empire Arcade navigation and score
Compute Empire appears first on the launcher. It uses in-place panel-document replacement rather than nested iframes or URL navigation; the game has an Arcade return control. Its launcher card shows the highest saved in-game credit balance for the current Arcade browser origin (not a cross-user leaderboard). Saves remain local to the game's page origin. Actual navigation inside the RemoteHand host requires acceptance testing.


## Compute Empire integration status — October 31, 2026

**Development acceptance:** Compute Empire is the first playable Arcade card and launches successfully inside RemoteHand v1.3.8. The user has visually accepted the latest rack sidebar scrollbar-gutter correction and is planning an independent test in their actual RemoteHand installation. **Production installation, restart/persistence, regression, and rollout acceptance remain pending.** Draft PR #1 remains unmerged; no version bump or release tag has been created.

The RemoteHand plugin panel is a sandboxed `srcDoc` document with a strict CSP. Do not add nested iframes or navigate to relative `ui/*.html` URLs: the first is blocked and the second caused recursive RemoteHand shells. The current Arcade launcher embeds the game document in `ui/index.html` and swaps its own panel document in place; `ui/compute-empire.html` is the editable source for the integrated game and **must be synchronized into the embedded copy** after every game UI edit. The isolated prototype lives in `prototype/compute-empire.html` and is not automatically kept in sync.

Current integrated polish includes a responsive in-game command/metrics header, condensed rack column matching diagram height, independent rack scrolling with themed scrollbars and no empty reserved gutter when idle, styled dialogs, pointer-safe backdrop dismissal, and Enter/Escape keyboard controls on supported confirmation dialogs. Company setup and bankruptcy are intentionally non-dismissible. The Arcade launcher shows a **Best credits** high-water balance (not a global leaderboard or lifetime earnings metric). State remains browser-origin localStorage; standalone file saves must not be assumed to migrate into the RemoteHand host.

Before publishing: verify the actual RemoteHand installation, company save and restart recovery, research and contracts, rack scroll when populated, keyboard/modal controls, Snake/Minesweeper regressions, and backup/rollback of the installed plugin. This was the pre-release acceptance gate; maintainer approval to merge and tag v0.1.2 was received on November 25, 2026.

### Compute Empire — latest testing checkpoint (October 31, 2026)

Historical development checkpoint: Compute Empire was unreleased on Draft PR #1 at this date. Rack thermal throttling visibly disables a proportional set of CPU cores and GPU cards, distributes available processing resources across boards, and pauses in-flight jobs on throttled hardware until recovery. CPU completion packets now enter the Billing path from the output corridor rather than traveling from individual core slots. Sound Settings includes independently opt-in CPU and GPU processing tones, with distinct synthesized voices, rate limits, master volume/effects controls, and **selected-board-only playback**: other boards process silently while not selected. Papa confirmed the selected-board audio sounds good and the CPU completion animation looks better. Longer-term fan/thermal balancing, full recovery testing, and other gameplay checks remain open. Preserve existing saves, maintain synchronization between `ui/compute-empire.html` and the embedded game in `ui/index.html`, and require maintainer approval for future merges, tags or publishing.
