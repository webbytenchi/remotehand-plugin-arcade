# Changelog

All notable changes to RemoteHand Arcade are documented here.

The format follows Keep a Changelog and Semantic Versioning.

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
