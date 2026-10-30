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

## Hardware expansion checkpoint — 2026-10-30
Four additional modules are now represented in the standalone browser prototype, without altering the released Arcade plugin:
- **Ingress:** upgradeable incoming request supply (6 requests/s per ingress level); the active workload feeds a bounded CPU queue.
- **RAM:** upgradeable buffering/dispatch bandwidth; fractional dispatch budget limits how many requests are scheduled onto free CPU cores each simulated second.
- **Thermal/Cooling:** heat follows core activity; sustained high temperature throttles core processing duration; cooling level improves heat removal.
- **GPU:** purchase GPU slots to unlock a separate incoming GPU job stream, queue and completion/billing path; GPU processing is represented in a separate panel with purple request particles.
- Upgrades use credits, are disabled when unaffordable, and carry prices that rise by level. Existing save key and old CPU progression remain intact; new fields default safely on old saves.
- The welcome-back dialog now displays seconds for short absences.
- Offline rewards remain a simplified capped-throughput approximation, not a replay of every queue or thermal transition.

### Manual acceptance checklist
1. **Preserve current save:** Before testing, note credits, cores and clock. Refresh after pulling. Do not press Reset.
2. **Ingress:** purchase one level and verify arrival capacity and CPU queue behavior.
3. **RAM:** upgrade to improve CPU dispatch throughput when RAM is limiting.
4. **Thermal:** watch temperature while CPU cores are working; verify throttling when hot, then upgrade cooling and watch recovery.
5. **GPU:** buy first GPU and observe purple particles and increasing GPU completed-job count/credits.
6. Close and reopen; verify all new levels and existing cores, credits, and clock restore. Confirm the welcome-back panel.
7. Pause/resume; verify work and earnings stop while paused.

This is still **a standalone browser prototype**. No in-Arcade launcher integration, plugin-scoped storage, Windows packaged game, or automated browser acceptance is claimed. The feature branch and draft PR #1 remain unmerged.

## Fix checkpoint — 2026-10-30: scheduler and thermal display
Papa tested the expanded prototype and observed ingress upgraded to 24 req/s, RAM dispatch limited to 12 req/s, an accumulating 1,466-job CPU queue despite idle cores, thermal remaining at 25°C, and ingress diagram incorrectly fixed at 6 req/s. Root causes: RAM dispatch permitted only a small number of jobs per frame and always scanned core 1 first (starving later cores); heat formula with low active-core occupancy kept temperature at the 25°C floor; static SVG ingress label was never updated. Fix uses round-robin selection from a persisted-in-session cursor, dynamic ingress diagram label, and heat approaching an activity/cooling-derived target. **Important:** 12 req/s RAM throughput still causes queue growth with 24 req/s ingress, even when CPU capacity is higher; this is a genuine RAM bottleneck and cores may remain idle until RAM is upgraded. Updated at commit c390db12f2de3db6835889b3c3eaec6e7bc5adc6. GitHub write verified; new browser test still pending.

## Pending workload persistence fix — 2026-10-30
Papa observed that after restarting the browser, the CPU queue was cleared. Cause: earlier saves contained only completed jobs, hardware and credits. The new save snapshot retains bounded CPU/GPU queue counts, remaining time for active CPU/GPU jobs, and dispatch/arrival fractions. On resume, the offline simulation consumes previously unfinished work before newly arrived jobs, restores remaining pending work and avoids awarding completed jobs twice. Old saves lacking these fields remain compatible, but a queue already lost by an older version cannot be reconstructed. Browser acceptance pending; no change to the released Arcade plugin. Commit 78a98f83aaec8d9a03b5e4e74a8cbd205b187ffd.

## Expansion prototype — 2026-10-30

Papa authorized all five progression ideas in the standalone prototype:
- **Boards & Racks:** buy boards (additional capacity and RAM dispatch headroom), racks (capacity for two boards each). Board tabs let the player inspect per-core activity beyond the first eight; progression is currently capped at 32 owned CPU cores, 8 boards and 4 racks.
- **Client Contracts:** CPU completion milestones, claimable credits; progress begins at the current completed-request count on an upgraded save.
- **Power:** PSU supply vs installed hardware demand, throttling factor when power-starved; purchase power upgrades.
- **Research:** repeatable processing algorithm efficiency levels funded by credits.
- **Sysadmin Events:** periodically occurring thermal incidents with a paid mitigation action and incident counter.

All progression values are persisted under the existing save key and have safe defaults for old saves. Purchased CPU cores, clock levels, queued requests, GPU levels, and credits from the previous builds are retained. The new systems are a **first experimental implementation**, not final balancing. The rig still shows the selected motherboard as eight core tiles; an expanded rack overview and advanced multi-node routing will need refinement.

### First manual acceptance
1. Pull feature branch, open `prototype/compute-empire.html` without resetting progress.
2. Verify previous credits, cores, clock, hardware and queue were restored.
3. Accumulate sufficient credits and add a board; switch between BOARD 1 and BOARD 2 and purchase a ninth core if affordable. Observe busy/idle states of the selected board.
4. Complete and claim one client contract.
5. Purchase a PSU upgrade and compare supply/consumption.
6. Purchase research and confirm throughput improvement.
7. Observe a sysadmin thermal incident after about 90 seconds of active play, then resolve it for credits.
8. Close/reopen and confirm the new upgrades restore.

No merge/release. Commit references a2c5370 (feature implementation), ab010bb (board selection). Readback of repository files is not a substitute for live runtime validation.

## Visual-feedback refinement — 2026-10-30
Based on Papa's browser screenshot and six acceptance observations:
- Added a **rack topology** region with per-rack/per-board selectors and installed-core counts. Switching boards shows the eight actual core slots for the selected board. Extra boards are not automatically filled; purchase a ninth core to activate Board 2.
- Client contract level now adds inbound demand (4 req/s initially, increasing per completed contract) and a +10% CPU billing multiplier per claimed contract. Diagram ingress shows actual aggregate inbound rate; this may make the RAM/CPU queue grow.
- PSU is now drawn inside the rig showing demand/supply. Brownout reduces available power and processing speed; upgrading PSU can remove that constraint.
- Research efficiency multiplier is displayed in the rig, in addition to its existing effect on processing duration.
- Replaced the public maintenance countdown with an unpredictable random interval (45–185s active-play). Fault type is randomly thermal, network or PSU. The active fault appears in the main rig with a warning ribbon and changes relevant simulation capacity/heat. Resolve using credits; its next trigger is randomized again.
- Existing save fields continue working. New `eventNext` and `eventType` are optional with safe defaults for earlier saves. These are simulation mechanics; they do not perform actual hardware/network actions.
- Readback of the GitHub file verified, but no automated browser execution or Windows acceptance yet. PR #1 remains draft and unmerged.

**Next acceptance:** pull feature branch, view Rack topology, click Board 2, purchase core 9 if affordable, inspect visible PSU/research labels, claim contract and observe ingress demand, then watch for a randomized fault and the corresponding visual warning. Do not reset saved progress.

## Regression hotfix — 2026-10-30
Papa reported after the visual progression update: core tiles, animated request particles and selected-board label stopped updating, even though credits and queue numbers continued moving. Applied defensive render-order change so core tiles/particles are drawn before rack topology DOM rebuild and added null guards; moved incident alert ribbon out of CPU heading area. This is a proposed hotfix (commit c812150637c7cfcbb0c1f5825655d8cb76a5b595), not yet browser-verified. Do not reset saves. If issues persist, inspect Chrome DevTools Console for JavaScript errors and compare earliest thrown line. PR #1 remains draft.

## Rack navigation acceptance checkpoint — 2026-10-30
Added clickable rack selectors for installed and empty racks. Rack detail panel shows 0/2 to 2/2 motherboard occupancy, board navigation within selected rack, and Install next motherboard for the next sequential empty slot (credits required). Empty rack selection dims the previous board rig to avoid suggesting it belongs to the empty rack. Old saves remain compatible. Mocked DOM/frame test passed: selecting Rack 2 with 2 boards/3 racks shows empty state, installing Board 3 populates Rack 2, updates topology, and displays Board 3; no JS errors. This is not yet Windows browser acceptance. Commits d269bf6 and 1c08845; no merge/release.

## Physical placement fix — 2026-10-30
Papa found that installing a motherboard while viewing an empty rack populated an earlier rack, and new CPU cores went onto the globally next board rather than the viewed motherboard. The prototype now persists explicit `boardSlots` (physical rack slot indices, two slots per rack), `coreBoards` (board owner for each installed CPU core) and `coreSlots` (local core slot 0–7), with migrations from older sequential saves. Board purchase uses the currently selected rack's first empty slot. CPU core purchase uses the selected motherboard's first free slot; it is disabled when an empty rack is selected. The scheduler continues to use global processing indices while rendering cores through the explicit ownership maps. Mocked UI regression test passed: selecting Rack 2, installing Board 3 yielded boardSlots [0,1,2], and buying a core placed it on Board 3, slot 0; no console errors. Commits ae9818e and 68d5266. Live Windows browser verification pending, no merge/release.

## Hardware workbench redesign — 2026-10-30
Papa approved the modular, flat technical mockup direction with animated per-core requests and cooling fans. The standalone HTML now uses a two-column workbench: persistent rack/board navigation in a sidebar and a focused board SVG. Separated visual lanes: cyan ingress->RAM->core scheduling, purple GPU work, green completion/billing; dedicated PSU and rotating cooling-fan indicator, live thermal/incident/research/contract status. Existing queued-work simulation, purchasing, board/rack ownership, and `compute-empire-prototype-v1` save model remain intact. Core particle targets were re-anchored to the redesigned grid. Fan speed reflects cooling level, fan halts during a thermal fault. Reduced-motion preference is respected.
Commits: 3d511b2 visual workbench; 7abbfbb fan rotation pivot. Mocked DOM/frame test with old saved hardware assignments, 3 racks, and selection of Board 3 in Rack 3: no JS errors, core tiles rendered, running state visible, and fan animation speed populated. **Real browser layout, particle alignment and Windows acceptance still pending.** No merge/tag/release.

## Visual acceptance iteration — 2026-10-30
User compared real prototype to the approved cyberpunk dashboard mockup, noting duplicate board navigation, rack selection language, hidden queued particles, unexplained fan failure at 48C, stationary fan during fault, GPU lane appearing from nowhere, and cooling/billing crowding. Updated branch: removed duplicate board button row; rack selection automatically selects its first installed board; selected state is conveyed by button highlight rather than `SELECTED` or `View`; restored queue dots to an uncovered RAM-output location; GPU route now visibly branches from ingress; adjusted cooling/billing boundaries and dashboard palette/spacing; set SVG fan rotation reference; clarified FAN FAILURE can happen before high temperature. A thermal incident intentionally stops fan animation. GitHub DOM/frame test with 5 boards across 4 racks passed selecting Rack 2 -> Board 3, no runtime JS errors. Visual parity with the detailed approved mockup remains partial and actual browser visual check pending; preserve versioned save and do not merge/release. Commits 88a4579, 8bcfb77.

## Next visual pass — 2026-10-30
Added motherboard thumbnail cards in the rack sidebar showing per-board core counts and a clear active-board state; added five individually visualized GPU activity modules within the GPU accelerator (the count remains accurate when more than five GPUs exist), separated incoming GPU lane and completed GPU output, plus a compact traffic-color legend. These changes affect presentation only; versioned storage key, hardware placement and economy remain the same. Commits dd52aa4 and a09ba2d. Mocked frame test with Rack 3/Board 3 and five GPUs passed with no JS errors and all 10 GPU SVG elements present. Chrome visual acceptance still required. The detailed reference mockup is a target direction, not yet pixel-identical.

## CPU/GPU routing cleanup — 2026-10-30
Responding to Papa's screenshot: CPU completion path no longer runs through the cooling fan. Static green CPU billing route now leaves CPU on the right and travels via a dedicated overhead corridor, avoiding the cooling module. Animated completed CPU packets follow the same waypoint corridor. GPU input follows a visible branch from Ingress into the accelerator; GPU completion packets follow their own right-edge return route to Billing. The GPU display is narrower and shifted down, separating it from the thermal status box. Waypoint particle animation is added alongside the previous two-point particle form; no save data changes. Mocked simulation frame check passed with 10 cores, 5 GPUs, 50 active visual particles, and no JS exceptions. Commit 440d7dd; actual Windows Chrome visual inspection still required. Unmerged draft PR #1.

## Radiator fan array — 2026-10-30
Replaced the off-center single fan with a dynamically rendered radiator/fan array. Current cooling level displays up to four visual fans (levels beyond four continue to increase cooling performance but do not add visual fans). Fans are centered and laid out in one-to-four arrangements within their radiator frame, spin using CSS with rotation based on cooling level, and all stop/turn fault-red during thermal incidents. Preserved existing cooling level, costs, heat simulation, save key, and other hardware. Commit b8817f2. Mocked UI/frame run at cooling level 4 returned four fan groups, no JS errors. Chrome visual acceptance pending; still draft PR.

## Radiator motion fix — 2026-10-30
Papa noticed fans did not spin and display stopped at 4. Cause: rebuilding fan SVG groups on every animation frame restarted CSS rotation continuously. Now groups are retained across frames until count or thermal-fault status changes; only animation duration is updated. Fan arrangement expands to nine visible fans (1–3 across, up to 3 rows) and cooling beyond 9 still improves simulation without adding rendered units. Fan-failure incidents intentionally stop animation; prefers-reduced-motion also turns off motion. Commit bd82228. Mocked DOM/frame test at cooling level 7: seven fans rendered, first fan node retained over 20 frames, duration 0.77s, no JS errors. Browser motion verification pending; no game save changes or merge.

## Rack acquisition and ingress/GPU flow — 2026-10-30
Papa requested an Install next rack button in the rack sidebar, visible cyan Ingress-to-RAM arrivals, and more visible GPU traffic. Implemented a purchase action at bottom of rack topology until the existing four-rack limit; button is disabled if unaffordable, deducts the normal rack price and selects the newly purchased rack. Incoming CPU requests now animate over the cyan segment from Ingress to RAM. GPU-compatible arrival rate scales as min(35% of effective ingress, 2.5 jobs/s per installed GPU) rather than the previous min(2 * ingress level, 4 jobs/s) cap. The same arrival formula is used for bounded offline GPU simulation and income/s display. Kept per-GPU 0.65s service time, balance remains experimental. Commit 840d1be. Mocked test with one rack, one GPU and credits confirmed new rack button, purchased Rack 2, saved credits and continued live simulation without JS exceptions. Browser verification pending; no merge/release.

## Rack cards and GPU queue visual/performance fix — 2026-10-30
Rack topology uses compact illustrated rack cards with selected highlight. GPU per-unit bars now show progressing activity instead of flat static busy bars; all eight installed GPU units can be visualized in the existing panel. Existing prototype limits GPU purchases to eight. GPU requests had a modeled arrival capacity of up to 2.5 jobs/s/GPU but could only process 1/0.65 = 1.54 jobs/s/GPU, creating inevitable backlog. GPU service time now defaults to 0.32s, improving further with the research multiplier; the matching bounded offline throughput and projected income were updated. Previously saved queued GPU requests remain and can drain as capacity permits. In a mocked ~40s run with five GPUs and 600 queued GPU requests, the queue decreased to 474 and no JS errors occurred. Gameplay balancing and real browser animation acceptance remain pending; current cap eight GPUs; no PR merge or release. Commit 34420d6.

## GPU dual-column layout and RAM limit — 2026-10-30
Eight GPU progress indicators are now arranged 2 columns x 4 rows within their accelerator box. RAM upgrade cap raised from level 20 (84 GB) to level 64 (260 GB), preserving the original formula 4 + 4 × RAM level and existing pricing/progress; other limits unchanged. Loading old saves is backward-compatible with increased RAM cap. Mocked UI check with eight GPUs and RAM level 20 produced 16 progress SVG elements, 84 GB status, enabled RAM upgrade, and no JS errors. GitHub commit 327a1e3, browser acceptance pending, no merge.

## Ownership redesign decision — 2026-10-30 (design, not implemented)

Papa confirmed physical resource ownership for the next milestone:
- **Per motherboard:** CPU core slots, RAM amount/bandwidth, clock level, and GPU units/processing.
- **Per rack:** PSU capacity and radiator/cooling level (shared across the rack's installed motherboards).
- **Data-center-wide:** Credits, contracts, ingress, research, rack inventory, achievements, and overall billing.
- Each rack owns **two independently selectable board slots**. A board upgrade must affect only the selected board; a PSU/cooling upgrade must affect only the selected rack.
- Status and warning indicators should identify the affected rack or board. Rack power shortage affects only its boards. Rack cooling faults affect only its boards; unrelated racks remain operational.
- GPU requests should be scheduled among boards with GPU capacity, and CPU requests among cores of the owning boards. Keep actual board-specific queues and routing legible.

### Save migration requirements
Current v1 save has global `ram`, `clock`, `gpu`, `power`, `cooling` and a scalar `heat`. These are **not** yet locally owned. Before enabling the new simulation, migrate atomically from a validated snapshot into explicit per-board and per-rack records, while preserving purchase value, installed cores, currency, queued work and completed counts. Do not multiply purchased upgrades merely because multiple boards or racks exist. An appropriate conservative mapping is: legacy RAM/clock/GPU to the first installed motherboard, legacy PSU/cooling to the first rack, base values on new hardware, with visible migration notice and optional allocation/reassignment later. Support old saves and retain a recoverable backup of their exact original data. Validate migration idempotence and offline processing semantics with multiple racks; avoid a release until tested.

### Implementation sequencing
1. Add versioned physical ownership model and non-destructive save migration + rollback tests.
2. Switch simulation throughput/heat/power and request scheduling to board/rack-local calculations.
3. Update upgrade buttons to target selected board/rack, per-system status and diagram.
4. Test multi-rack throttling/isolation, offline earnings, and local save recovery.

**Status:** architectural decision recorded only. Existing prototype behavior has NOT yet been migrated; no release or merge.

## Local hardware ownership implementation — 2026-10-30
Implemented on `emma/compute-empire-core-prototype` without merging:
- Persistent `boardHardware[]` arrays with per-board RAM level, clock level and GPU count; `rackHardware[]` with PSU, cooling and temperature. Upgrade buttons now target selected motherboard or rack; board-targeting upgrades are disabled when a rack without its selected board is active.
- Original save key remains `compute-empire-prototype-v1`; older saves migrate once by transferring the purchased global RAM/clock/GPU to Board 1 and PSU/cooling to Rack 1, giving baseline hardware to other units. The exact pre-migration JSON is copied to `compute-empire-prototype-v1-backup-v1` in localStorage where available. Existing core placement and credits, global queued jobs and completed counters are preserved.
- Per-board RAM dispatch permits and CPU timing, rack-local PSU limits, temperature/cooling and randomized rack-local PSU/fan incidents are modeled. GPU processors are assigned to boards; selected board shows only its units and activity. Shared data-center CPU/GPU queues are retained in this iteration. Aggregated CPU and GPU capacity governs projected income and offline estimates; offline processing remains approximate rather than per-board event replay.
- Newly purchased board/rack units initialize with basic RAM/clock/GPU and PSU/cooling; legacy GPU upgrades are not multiplied across all boards.
- Mocked browser-DOM/frame regression tested upgrading RAM, clock and GPU on Board 2 and PSU/cooling on Rack 2, with old-format save: other board/rack levels were unchanged and no JS errors occurred. **Actual Windows Chrome acceptance and offline consistency checks remain pending.** Do not merge, tag or publish until verified.
- Commits ad0e4bc, c427cd8, e6b77e9, d79afec, 141fcf5, 25718b1.

## Upgrade card cleanup and reset regression — 2026-10-30
Removed redundant Boards & Racks expansion card; rack and motherboard installation controls remain in the sidebar. Added compact built-in symbol icons to the contract, power, research, sysadmin, ingress, RAM, cooling and GPU cards without external assets. Corrected reset behavior after local hardware ownership migration: Reset now clears boardHardware and rackHardware arrays to one baseline board and rack; restores clock L1, GPU 0, cooling L1, power L1, RAM L1 and two cores along with the rest of the standard reset state. Regression tested against a save with upgraded board/rack records: resulting arrays reset, UI showed 1 fan, GPU locked and clock L1, no JS errors. Commits b0fa160 and 8a3b56f. Browser acceptance pending, draft PR unmerged.

## Empty-rack diagram and RAM queue visual — 2026-10-30
Added a dedicated 2x5 yellow-dot queue indicator immediately below the RAM/queue box, reflecting up to ten currently waiting CPU requests. The full queue count remains in the RAM label; no queued jobs are discarded. When a rack has no installed motherboard, the board diagram stays visible at full opacity but masks board/rack-specific CPU/RAM/GPU/PSU/cooling components with clearly labeled uninstalled hardware placeholders, keeping global ingress, billing, contract and research context. Buying the first motherboard in that rack automatically restores the installed-board display. No simulation or saved hardware ownership data changes. Mocked UI check: Rack 1 displayed 10 dots and no empty overlay; selecting empty Rack 2 displayed zero dots and the overlay; installing Board 2 hid the overlay and put the board into Rack 2. No JS exceptions. Commit 9460e66. Actual Windows browser acceptance pending. Draft PR remains unmerged.

## Unconfigured rack/board purchase dependencies — 2026-10-30
Newly purchased racks now begin with PSU level 0 and cooling level 0; newly purchased motherboards start RAM level 0, GPU 0, clock level 1, and no CPU cores. Existing saved upgraded machines retain their current hardware; zero-valued fields are valid on reload. An empty rack can purchase a PSU (initial cost $90) before a motherboard. Installing the first board into a PSU-equipped otherwise-empty rack receives a one-time $90 motherboard price credit, avoiding double-charging PSU startup cost; the second board has no credit. Cooling requires an installed motherboard; RAM/GPU upgrades require the selected installed board, and clock upgrades require at least one installed CPU core. CPU needs RAM, powered rack and cooling to dispatch work. GPU needs a powered/cooled rack to process jobs. Empty-rack selections suppress animated particles and displayed CPU queue dots, without stopping the global data-center simulation. Legacy saves retain previously purchased baseline hardware. Mocked test: new Rack 2 created with power/cooling 0, initial PSU bought, motherboard price $510 instead of $600, installed Board 2 had RAM/GPU 0 and clock upgrades disabled, with no runtime errors. Commits 82ddf82, af2df49. Live Chrome acceptance and more detailed per-board work queues remain outstanding; do not merge or release.

## Board/rack issue indicators — 2026-10-30
Rack topology and motherboard cards now show an unobtrusive orange warning dot for unconfigured hardware or high temperature, or a red dot for PSU/thermal fault, power shortage or severe overheating. Severity rolls up from installed board cards to the containing rack, with the highest level shown. An active rack network incident is also critical. Card title/accessible label conveys the issue. No dot means nominal. Indicators update with navigation and relevant state changes. Simulated render test with an unconfigured board in Rack 2 showed orange dots on both board and rack and no JS errors. Commit 47cdd56. Browser acceptance pending.

## Runtime CPU fault performance — 2026-10-30
Active CPU jobs now advance in baseline work-seconds scaled by the current rack PSU and thermal factor each frame. A rack with no PSU or no radiator pauses in-flight CPU work rather than completing it while offline; recovery resumes surviving work. Thermal throttling and power shortages also slow in-flight work. New dispatched jobs store baseline duration; the board diagram shows current requests/sec/core and current performance percentage, or OFFLINE — NO POWER / OFFLINE — NO COOLING / OFFLINE — NO RAM. Rack-local failures should not halt healthy rack workloads. Simulated normal-operation frame test showed 2.00 req/s/core and 100%; simulated PSU-off view reported OFFLINE — NO POWER without JS errors. No merge/release; Chrome acceptance still pending. Implementation commit dbf209d.

## Board health badge — 2026-10-30
Moved current performance percentage from the CPU footer to a compact diagram upper-right badge with ONLINE (green), DEGRADED (amber), or OFFLINE (red) plus computed percent. CPU footer keeps total cores and current requests per second per core. State uses selected rack PSU and thermal factors, board installation and available compute, and network incident conditions; a network incident can show DEGRADED even if CPU performance is still 100%, since it affects ingress. Mocked DOM frame test showed ONLINE 100% PERF and 2.00 REQ/S/CORE without JS errors. Commit c89850a. Chrome visual acceptance pending, no merge.

## Missing-RAM diagnosis and click reliability — 2026-10-30
Fixed offline diagnosis ordering: a selected installed board with CPU cores but 0 GB RAM reports OFFLINE — NO RAM instead of misleading OFFLINE — NO COMPUTE. Rack and board navigation previously recreated DOM buttons whenever credits crossed $100 increments, thermal values crossed bands, or incidents changed; these frequent rerenders could cause pointer clicks to miss if the target was replaced during the gesture. Navigation DOM now remains stable unless rack/board selection or installed topology changes, while status severity indicators and affordability refresh independently every frame. Motherboard purchase prices are recalculated upon click so PSU credit changes are honored even when controls remain mounted. Mocked frame test with second board, two installed cores and no RAM produced OFFLINE — NO RAM, maintained the same board button over 90 simulation frames, and raised no JavaScript errors. Commits 97c6dcd and 16971f0; actual Chrome click acceptance remains pending. Draft PR unmerged.

## Playable management alpha — 2026-10-30
Added a Hardware Maintenance & Staff section to the standalone prototype, keeping the global v1 save key and legacy compatibility. New nested `maintenance` record contains CPU-core / board RAM+GPU / rack PSU+cooling health values, employee roster, incident response timer, playtime, operations log, expenses and bankruptcy. Each owned hardware unit appears with a health meter plus Repair and Sell; one-level sell uses 50% of current component-level cost, refunding cash and affecting available components. CPU cores can be removed independently; selling RAM/GPU/rack hardware downgrades levels. Old save hardware is initialized at full condition. Wear is deliberately very slow (~1% per six active hours at typical load); heat accelerates it. Component health now contributes to CPU, RAM, PSU, cooling and GPU throughput; CPUs at 0% cease contributing.
Recruitable staff: junior $0.35/s, 55s response; engineer $1.10/s, 20s; expert $2.70/s, 5s. Highest-response-speed employee automatically clears active incident after delay if $75 repair fee is affordable. Salary and a small power usage operating expense are deducted continuously. Player may dismiss latest employee. Operations log retains last 100 entries and shows last 12. 60 seconds continuous negative cash results in BANKRUPT, simulation stops, Start New Empire invokes the existing confirmed Reset Progress handler.
Important alpha limits: no NPC portraits, personality/skill growth, shifts, or advanced repair assignment yet. No independent report page or per-component age/transaction ledger; reporting is inline in the management section. Health is grouped at RAM/GPU board level rather than one physical module per upgrade. Hardware +/- buttons are in the management panel, not yet anchored over SVG placeholders. Bankruptcy and economy balance require live Windows Chrome acceptance.
Commits 4d0b764 and 7991637. DOM-based tests: interface rendered six repair/sell rows; hiring persisted; actions generated ledger entries; 100 sec simulated workload produced no JS errors and an expensive workforce ran into a financial deficit / bankruptcy status. Branch remains unmerged/unreleased.

## Operations reporting alpha polish — 2026-10-30
Added Maintenance & Staff / Reports tabs inside the operations panel. Reports shows the recent event log, total expenses and breakdown (wages, repairs, utilities), current cash and number of resolved incidents. Selling all cores now survives reload rather than clamping to two. Post-bankruptcy developer-cheat, direct selling and shared buy helper actions are blocked pending a new empire. Mocked UI test passed switching to Reports and calculating financial totals with no runtime errors. Commits a9da0d2 and 76ae85b. Live Chrome acceptance and balancing remain pending.

## Bankruptcy Game Over and sysadmin resignations — 2026-10-30
On bankruptcy, present a centered Game Over dialog summarizing duration, final cash (including negative balance), racks, boards, cores, GPUs, jobs, contracts, incidents, operating expenses and salary expenses. Persist each completed round once to a separate localStorage key `compute-empire-round-history-v1` retaining last 20 rounds, and display last 10 on Reports tab after replay. View Reports dismisses modal for the current bankrupt session, and Start New Empire uses existing confirmed reset. Hired staff have random resignation hazard (roughly 1 per 12 active hours per employee while solvent, increasing to roughly 1 per 90 sec while cash-negative); logs include which role resigned and why. Simulated restore from -$430.32 verified final balance preserved, saved score, reports open without modal reappearing, and no JS errors. Browser acceptance still pending. Changes committed 4ddc319, 1fbb343, 2c55e55. Draft branch unmerged/unreleased.

## Hardware diagram management and operations modal — 2026-10-30

Implemented the user-approved reduction of permanent dashboard clutter. The formerly inline Data Center Operations panel now opens as a dismissible, keyboard-focusable fixed overlay using two new toolbar buttons above the live schematic: **Maintenance & Staff** and **Reports**. The Game Over **Review reports** action opens the same modal, preserving the end-of-round workflow. The old component list remains available in source for migration compatibility but is hidden from the modal; staff recruitment, dismissal, event log, finances, and round history remain usable.

**Inline hardware affordances:** SVG health bars now appear at the bottom of owned CPU core tiles and on RAM, GPU, PSU, and radiator modules. Green represents healthy condition (70–100%); amber 30–69%; red below 30%. A colored numeric health percentage accompanies each bar. Clicking a worn bar prompts an on-component repair using the existing credit cost and repair logic. The SVG adds an upper-right contextual **+** for unoccupied core tiles and empty modules, or **−** for installed parts. CPU plus installs the specific chosen core slot; other plus controls call the existing purchase handlers and minus controls use the existing validated sale function with confirmation. Disabled controls are visibly dimmed. No changes were made to the localStorage save key or game economics.

**Caveats / next iteration:** GPU and RAM health are still aggregated per motherboard, and PSU/cooling health per rack; upgrading a level is not yet a separate SVG control once a component is installed (existing upgrade cards still cover that). Real Chrome styling, touch targets, zoom, and keyboard interactions require physical acceptance; direct SVG controls should be checked for accidental misses under rapid updates. The modal retains an optional report view but not a permanently open management section. The planned long-term module-by-module inventory/replacement model is not part of this pass.

**Tests:** JavaScript syntax compilation passed; mocked browser frame rendered 27 SVG health/control nodes with 12 interactive controls and no JS exceptions. The staff modal opened and closed; reports modal opened with valid breakdown. A controlled test clicking **+** on CPU slot 8 purchased precisely slot index 7, increased cores from 2 to 3, initialized the new health to 100%, deducted the stated $30, and produced no JS errors. Browser acceptance remains pending. Implemented on draft branch, not merged.

## Inline diagram control refinement — 2026-10-30

After Chrome screenshot review, user reported hardware control buttons overlapping module titles, absent separate upgrade plus controls for installed RAM/PSU/Radiator/GPU, radiator health bar masking the fan/level caption, and requested descriptive hover help. Updated SVG controls as follows:

- Moved CPU core buttons above their tiles (outside the top-right content inset), and relocated module buttons just above the module's upper-right edge; RAM at y=108, PSU at y=361, radiator at y=101, GPU at y=307, using SVG viewBox coordinates.
- Non-CPU components now get an independent **+** upgrade button and an adjacent **−** sell/downgrade button when installed. The plus action delegates to the existing upgrade button handler for affordability, cost, and save consistency. Empty slots only show plus; disabled options are dimmed. CPU controls continue to be per-slot plus for empty slots and minus for installed cores.
- Radiator health meter moved below the fan-count caption to y=239, avoiding the caption at y=233.
- Added native SVG title tooltips for components and all hardware controls with the component's function and why it matters. RAM: "Limits queued work and CPU dispatch bandwidth." CPU: core execution and concurrent throughput. PSU: rack power and throttling. Radiator: temperature, throttling, and wear. GPU: GPU-compatible processing.
- Retained color-coded health indicators, on-bar repair and existing browser storage compatibility.

Validation: JavaScript syntax compilation passed. A simulated browser DOM/frame test showed all four installed component upgrade buttons enabled and verified RAM 1→2, GPU 1→2, PSU 1→2, radiator 1→2 with no JavaScript errors. Visual placement and actual mouse hover require Chrome acceptance. Commits 789bc18 and 60ee7fb. Draft branch remains unmerged.

## Diagram toolbar placement and human-readable event timestamps — 2026-10-30
Moved Maintenance & Staff / Reports modal buttons from the top of the schematic to beneath the flow legend at the bottom, retaining the existing modal handlers. Operations log entries now record an ISO wall-clock timestamp when an event occurs, and Reports formats those timestamps in the player's browser-local date/time using `toLocaleString()`. Existing entries from older saves without a wall-clock timestamp keep a truthful `T+...s (elapsed)` label rather than inventing historical event dates. Same storage key; legacy saves remain compatible. Static placement verification and JavaScript syntax compilation passed. Commit 15689c6; browser acceptance pending, no merge/release.

## Hardware diagram transaction UX cleanup — 2026-10-30

Implemented user's approved cleanup after browser acceptance screenshots:
- Removed lower hardware-upgrade cards from visual layout: RAM, cooling, GPU, and the duplicate CPU core button. Original handlers and elements remain hidden in the DOM for compatibility with existing calculations and SVG click delegation. The redundant rack POWER/PSU expansion card is also hidden (its button remains in DOM solely as a bridge to the original purchase logic).
- Diagram upgrade **+** and sell/downgrade **−** actions now open a custom in-game confirmation modal showing affected component, a summary of its processing role and effect, and the exact cost or refund amount. Cancel changes nothing; Confirm delegates to the existing purchase/sale handlers. The sale path bypasses its older browser confirmation after the player confirms the custom modal (avoiding two prompts).
- All RAM, PSU, cooling and GPU control pairs use a common 23-unit horizontal spacing and are anchored above the modules as in the RAM example. CPU core control remains at the top of each slot, with install on empty slots and remove on occupied slots.
- The existing developer cheat, contracts, research, sysadmin events, clock upgrade, stats and operations modals remain accessible. No save migration was required.

Validation: Standalone JS syntax compile and mocked UI transaction test passed: clicking RAM + opened modal with $35 price; cancelling did not change RAM; confirming upgraded RAM level 1 to 2 for $35 with no JS errors. Browser visual/click acceptance and sell-mode tests are still outstanding. Commits 19af7f4, 92a6cdd, c1bcf3e. Draft PR unmerged.

## Diagram control alignment and lower dashboard reflow — 2026-10-30
Standardized RAM, PSU, Radiator, GPU +/− button positioning through one shared `pair(boxX,boxY,boxWidth,...)` layout: controls use `x = boxX + boxWidth - 46`, `y = boxY - 12`, and 23 SVG units spacing. CPU tile controls also anchor to the upper-right using slot bounds, with one action for occupied/empty slot. Kept the transaction modal and corrected core selling to avoid an unwanted second native confirmation. Moved Ingress into the expansion-card container as its first item, followed by Client Contracts, Research Lab and Sysadmin Events. Lower cards use a responsive CSS auto-fit grid (minimum 245px preferred) instead of fixed empty columns; hidden PSU and retired duplicate hardware cards no longer occupy space. Existing statistics/clock and pause/reset/developer controls remain. Source JavaScript compiled and markup order/alignment assertions passed. Live browser appearance and mouse testing remain pending. Commit b6560dc; branch still draft/unmerged.

## Critical repair — simulation stopped on second board — 2026-10-30
User observed `SIMULATION ERROR: Cannot read properties of undefined (reading 'ram')` after adding a second motherboard; all processing stopped. Root cause: motherboard install appended `boardHardware` but did not append corresponding `maintenance.boards` health record. Similar missing-health risk existed for rack install and legacy core purchase. Fixed all installation paths to create health records at 100%, added `reconcileHardwareHealth()` during save restore and each simulation frame to fill *missing* core/board/rack health entries without replacing existing health values, and guarded board RAM rate against absent board hardware. Existing save key unchanged and no reset required. Reproduced from an intentionally inconsistent v1 save (2 boards, 5 cores, only one board health record); 400 mocked frames ran with no JS errors, completion counter advanced to 119, and missing board health was reconstructed while original health persisted. Commit adc7f9d. Chrome acceptance still pending; branch unmerged.

## Clock placement and header pause/play — 2026-10-30
Moved the CPU Clock Level upgrade out of the lower control card into the live motherboard schematic beneath the CPU scheduler, showing `CLOCK L<level>` with + (upgrade via existing click handler and hardware transaction confirmation) and − (one-level downgrade, 50% refund of the corresponding original clock upgrade price, using the same confirmation modal). Level 1 is the minimum. A compact `⏸` / `▶` pause/resume control now sits beside header financial metrics, with dynamic accessible label/title. Removed the duplicate lower Pause and visible Clock Upgrade buttons while keeping hidden clock handler as the transaction bridge; reset and developer cheat stay below. No storage format change or save reset. Source JavaScript syntax compilation passed; Windows browser acceptance remains pending. Commit 3a8033e; draft branch unmerged.

## Clock module visual separation — 2026-10-30
Added a separate compact CLOCK LEVEL outlined module directly beneath the CPU/CORE scheduler at SVG x=411 y=351, with a readable label and contextual hover explanation of clock throughput impact. Relocated +/− upgrade/downgrade controls to the module's top-right edge while retaining existing modal confirmation, pricing, refund and save behavior. JavaScript syntax validation passed; browser positioning/hover acceptance pending. Implementation commit d2dda47; branch remains unmerged.

## Compact scheduler, Ingress actions and bottleneck borders — 2026-10-30
Reduced the CPU scheduler box height from 274 to 257 SVG units and lifted the dedicated Clock Level module and its +/− controls by 17 units. Standardized hardware control colors: + retains bright outline, − uses darker semi-transparent fill. Ingress now has + upgrade / − downgrade buttons anchored at its top-right (same 20px/23-unit control system) with explanatory hover text; upgrades use the original Ingress pricing and confirmation modal, downgrades refund 50% of the previous upgrade cost, with minimum level 1. Removed the Ingress card visually while retaining its hidden purchase handler to maintain compatibility. Added configurable border highlighting on CPU, RAM, PSU, Radiator, Clock and Ingress for the primary processing bottleneck, with normal borders restored when not critical. Highlight logic takes power and thermal conditions first, then compares CPU, RAM and ingress throughput; clock can accompany CPU bottleneck at low levels. GPU retains normal border until GPU-specific bottleneck metrics are refined. Mocked DOM frame test: no errors across 50 frames; Ingress + modal displayed $30 and confirmed upgrade from 1 to 2; clock label rendered. No data migration. Commits b30a1d9, 3e98087; Chrome visual acceptance pending and feature branch still unmerged.

## PSU width, GPU lane clearance and simulated clock frequency — 2026-10-30
Reduced the rack PSU / POWER SVG box from 174 to 129 viewBox units, matching the width of INGRESS; centered its text and resized/repositioned its health bar and upper-right controls. Shifted contract, research and aggregate core labels down 17 units below the GPU lane to reduce visual clashes with the dedicated CLOCK module. Clock text now shows both progression level and an illustrative frequency: `CLOCK L<n> • <2.00 × 1.25^(n−1)> GHz`, mirroring the existing clock-speed throughput multiplier. The GHz number is an in-game equivalent, not a physical hardware specification. No economy or save changes; syntax compilation passed. Commit 04d8fc1, browser visual acceptance pending; branch unmerged.

## GPU route and live-affordability transaction modal — 2026-10-30
Rerouted purple GPU work lane from SVG y=369 to y=397, below the Clock Level module (ending y=372), with corresponding particle route adjusted and contract/research/core captions shifted down to avoid crossing. Diagram upgrade `+` buttons now always open their transaction modal even when credits are insufficient; dependency/max-level restrictions are shown in the modal, while Confirm is disabled whenever insufficient funds or blocked. The modal recalculates affordability during the existing render loop, so Confirm automatically enables once credits become available without reopening. The `−` control now remains drawn but disabled even when a GPU (or other module) is empty, preserving paired visual layout. At confirmation the game rechecks cost and eligibility. Test: mocked browser opened RAM upgrade with $1, showed missing $34 and disabled Confirm, after developer credit addition the same open modal enabled Confirm, transaction upgraded RAM from level 1→2 with no JS errors. Branch remains unmerged; Chrome acceptance pending. Commit 29a15cf.

## Header reset, Konami developer cheat and top-right alerts — 2026-10-30
Moved Reset Progress into a ♻ icon button in the header beside pause/play. Reset now uses an in-game confirmation dialog requiring the exact uppercase string `RESET`, with Confirm disabled until typed; Cancel makes no changes. Existing round history remains separate from reset. Removed the visible DEV CHEAT control and bound the conventional Konami sequence (↑ ↑ ↓ ↓ ← → ← → B A) to its existing +$1,000,000 testing handler, ignoring key input inside text fields. Moved bottleneck warning/status from the lower-left card to a compact right-aligned line above the diagram; removed both redundant bottom panels from the displayed layout, retaining required legacy element IDs in an invisible container so simulation and purchasing code remain compatible. Mocked DOM test: reset button opened dialog with disabled confirmation; typing RESET enabled it; cancel closed it; Konami triggered +$1,000,000; no JS exceptions. Actual Chrome visual placement and reset acceptance still pending. Commits 05f0275 and 33e7ab3; branch unmerged.

## Radiator health strip inside its placeholder — 2026-10-30
Accepted user decision to use a horizontal internal bottom health strip. The radiator box is now 133 SVG units high (was 119), with existing fan caption at y=233 and health strip moved to y=245 (inside bottom at y=252), so health no longer overhangs the placeholder. The thermal readout box and its text move downward by 12 units to clear the taller radiator. Fan grid, interactive controls and saved hardware state are unchanged. Static JavaScript compilation passed; Chrome screenshot acceptance pending. Commit 905081a; draft branch remains unmerged.

## Radiator/Thermal alignment polish — 2026-10-30
Following approved visual mockup, radiator moved 28 SVG units left (x 741→713), retaining its 119-unit width. Its title, fins, fan centers, caption, hover region and +/− controls were shifted together. Radiator height increased 133→141 (bottom y=260), while internal health strip moved to x=723,y=250 to leave 5 px padding below the 5 px bar. Thermal box moved left to x=712 to align with radiator and slightly up to y=265 (from 266), including its labels, leaving more clearance above GPU. Existing hardware behavior and save storage unchanged. JavaScript syntax compilation passed; Chrome visual acceptance pending. Commit 17f7523, draft branch unmerged.

## Radiator spacing adjustment — October 30, 2026
Moved the Radiator and aligned Thermal box 12 SVG units to the right, giving the green dotted line more room beside the Radiator. Fan positions, fins, labels, health strip, control buttons, and hover region were moved together. No gameplay or save changes. JavaScript syntax checked. Chrome visual acceptance pending. Commit d920ced; no merge or release.
