# Compute Empire — Core Prototype

Status: playable isolated MVP on `emma/compute-empire-core-prototype`. This is an **original game concept** inspired by the general idle hardware-management genre, not a recreation of another game's assets/UI.

## Play now
Open `prototype/compute-empire.html` in a desktop browser. No server, build, network, or dependencies are required. Progress is stored in browser localStorage under `compute-empire-prototype-v1` (temporary prototype persistence, **not** yet the RemoteHand `storage.plugin` bridge).

This is a **standalone acceptance prototype**, not yet registered as an Arcade home game. Existing Snake/Minesweeper and the Rust plugin are unchanged. The follow-up integration step should inline the game assets into `ui/index.html` and implement storage access via the existing serialized Plugin API v1 request bridge.

## First playable loop
- Six requests arrive each second. The scheduler dispatches FIFO to the first idle core.
- The first rig has two cores, each completing one request every 0.5 seconds; incoming traffic initially exceeds throughput.
- A yellow queue grows ahead of the CPU; cyan dots travel into individual assigned cores; cores visibly show busy/idle; green dots flow into billing.
- Completed requests yield five tokens and $0.50, with money accumulating toward upgrades.
- Adding a core costs $30 initially and increases capacity. Clock speed costs $45 initially and reduces processing duration by 20%. Prices rise geometrically.
- Pause/resume, reset with confirmation, automatic browser-local save, progress counters, and warning/normal status.
- Eight visual core slots initially, extensible as the larger rig game evolves.

## Acceptance
1. Observe growing queue with two cores.
2. Observe cyan particles dispatched into specific available core slots, with each slot alternating busy/idle.
3. Accumulate credits to $30, buy a third core, observe capacity grow from 4 to 6 req/s and queue stabilize.
4. Buy another core or clock upgrade and observe queue drain and bottleneck warning clear.
5. Pause and verify earnings and queue stop; resume.
6. Refresh page to verify saved credits and upgrades are restored. Reset to clear saved progression.

## Design boundaries
The simulation is virtual and does not stress the actual host CPU. Graphics are light SVG. The economic model and visuals are provisional. No real network calls, advertisements, monetization, or random paid cards. Future: real Arcade integration, persistent game-specific storage via host, tests, thermal, RAM, GPU, clients, racks and prestige. Avoid copying Idle CPU's exact artwork and layout.

## Important technical follow-up
This isolated HTML deliberately uses `localStorage` to make instant standalone testing possible. RemoteHand's normal panel is an iframe `srcDoc`, and its reliable deployed asset is `ui/index.html` with inline CSS/JS. Do **not** assume external `ui/*.js` or a sibling HTML file is automatically loaded into the packaged plugin. At integration, move this game into the inline bundle, reuse existing `request()` serialization and add a narrowly scoped `compute.get`/`compute.set` bridge for `storage.plugin` with payload limits. Then add regression tests and verify on Windows.

## Persistence and offline earnings checkpoint (2026-10-30)
- Browser prototype retains the same `compute-empire-prototype-v1` localStorage key; existing credits, upgrades, and completed work are preserved.
- Save includes `savedAt` timestamp. Earlier saves without timestamp restore without retroactive earnings.
- On reopening, the game grants simulated completed requests based on the saved hardware throughput, limited by 6 incoming requests/s and a maximum of **24 hours** away. Each request yields five tokens and $0.50. No wall-clock work is performed during absence.
- A dismissible **Welcome back, Operator!** panel summarizes away duration, jobs, tokens, and credits.
- Normal progress is saved every five active seconds, on upgrades and on page hide; reset requires explicit confirmation.
- Browser `localStorage` can be deleted by browser data clearing. Durable RemoteHand plugin `storage.plugin` integration, update/reinstall lifecycle tests, and recovery from power failure are **not yet implemented or verified**. Don't promise persistence across these plugin lifecycle operations until integration testing passes.
- Offline capacity uses the restored core count/clock speed; this is a simple economy approximation. Queue, individual in-flight packets and pending jobs intentionally restart empty. Future revisions may model bounded backlog and resource constraints.
