# RemoteHand Arcade

RemoteHand Arcade is an optional collection of lightweight offline games for RemoteHand.

It is designed for the moments when the systems are healthy, the job is running, or the progress bar simply needs a little more time. Arcade stays inside the RemoteHand plugin model: RemoteHand core owns generic plugin infrastructure, while Arcade owns all game behavior, presentation, scoring, and persistence.

## Planned games

The initial Arcade design includes six games:

- **Snake** — classic grid-based snake
- **Minesweeper** — timed mine-clearing puzzle
- **Blocks** — falling-block puzzle game
- **Ping Pong** — compact Pong-style game
- **Terminal Rogue** — terminal-inspired ASCII roguelike
- **Packet Invaders** — network-themed arcade shooter

The first implementation milestone is intentionally smaller:

- Snake
- Minesweeper
- per-game local high scores

The remaining games are planned for later milestones.

## Arcade home

Opening the plugin lands on an Arcade launcher rather than starting a game immediately.

The launcher uses responsive game cards. Each card shows:

- game artwork/icon
- game name
- one-line description
- the user's personal best
- a Play action

The intended desktop layout is a 2 × 3 card grid when space allows, collapsing to fewer columns as the RemoteHand panel becomes narrower.

## High scores

Each game owns and presents its own local high-score list. There is no shared Arcade-wide leaderboard or combined High Scores screen.

Scores are local to the RemoteHand installation and persisted through Plugin API v1 `storage.plugin`.

When a completed run qualifies for that game's leaderboard, Arcade prompts the player for a display name before saving the score.

Player names:

- are user-entered
- may be changed for each qualifying score
- remember the last-used name for convenience
- are bounded and sanitized before persistence

Within a game, separate leaderboards are used where modes or difficulties are not directly comparable.

### Minesweeper timing

Minesweeper ranks by **lowest completion time**.

Elapsed time is stored internally as integer milliseconds and displayed as:

`HH:MM:SS.NNN`

Example:

`00:00:42.381`

Beginner, Intermediate, and Expert have separate leaderboards.

## Sound

Arcade supports lightweight local sound effects. v0.1.0 defaults sound effects to on and remembers the user's enabled state and volume through plugin storage.

The first implementation uses the browser audio engine to synthesize compact effects, keeping the plugin fully offline and avoiding external media dependencies. Background music remains out of scope for the first milestone.

## Architecture

RemoteHand core owns generic infrastructure:

- Plugin API v1 runtime
- plugin-scoped storage
- panel hosting
- sidebar contribution plumbing
- appearance propagation
- plugin lifecycle

RemoteHand Arcade owns:

- Arcade launcher and navigation
- all game rules and state
- game rendering and input
- scoring and timing
- high-score qualification
- player-name entry
- leaderboard persistence and presentation
- pause/restart behavior
- any game-specific sound or animation

Game-specific behavior must not be added to RemoteHand core.

## Future third-party games

Arcade is being shaped so future games can declare whether they are offline, optionally online, or require online connectivity.

Planned connectivity metadata:

- `offline` — no network required
- `optional` — playable offline with optional online features
- `required` — requires a network/server connection to play

The Arcade home can summarize the installed catalog, for example:

`2 Offline · 1 Online`

This is catalog metadata, not RemoteHand connection status.

A later Arcade Game API may allow third-party developers to package games for Arcade. That API is intentionally deferred until after the built-in v0.1.0 foundation is stable.

## Offline by design

Arcade v0.1.0 is intended to work entirely offline.

There are no accounts, cloud leaderboards, analytics, advertisements, or remote game services. Global/online leaderboards are intentionally out of scope for the first releases.

## Repository status

This repository currently contains the design foundation only. Game implementation begins after the v0.1.0 interaction and persistence model is accepted.

See [V0.1.0-DESIGN.md](V0.1.0-DESIGN.md) for the detailed first milestone.

## License

MIT.
