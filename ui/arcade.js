(() => {
  "use strict";

  const rawRequest = (method, params = null) => window.remotehand.request(method, params);
  let requestQueue = Promise.resolve();

  // Plugin API v1 runtimes process host requests synchronously. Serialize panel
  // requests so a second host.request cannot arrive while the runtime is waiting
  // for a host.response to its storage call.
  const request = (method, params = null) => {
    const run = () => rawRequest(method, params);
    const result = requestQueue.then(run, run);
    requestQueue = result.catch(() => {});
    return result;
  };

  const views = {
    home: document.getElementById("homeView"),
    snake: document.getElementById("snakeView"),
    minesweeper: document.getElementById("minesweeperView"),
    scores: document.getElementById("scoresView")
  };
  const viewTitle = document.getElementById("viewTitle");
  const backBtn = document.getElementById("backBtn");
  const connectivitySummary = document.getElementById("connectivitySummary");
  const gameCatalog = [
    { id: "snake", connectivity: "offline", available: true },
    { id: "minesweeper", connectivity: "offline", available: true },
    { id: "blocks", connectivity: "offline", available: false },
    { id: "ping-pong", connectivity: "offline", available: false },
    { id: "terminal-rogue", connectivity: "offline", available: false },
    { id: "packet-invaders", connectivity: "offline", available: false }
  ];
  const snakeBestEl = document.getElementById("snakeBest");
  const mineBestEl = document.getElementById("mineBest");
  const soundToggleBtn = document.getElementById("soundToggleBtn");
  const soundVolumeInput = document.getElementById("soundVolume");

  let currentView = "home";
  let scoresReturnView = "home";
  let lastPlayerName = "";
  let soundEnabled = true;
  let soundVolume = 0.55;
  let audioContext = null;

  const safeArray = value => Array.isArray(value) ? value : [];
  const clampName = value => String(value ?? "").replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 16);
  const dateText = value => {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString();
  };
  const formatInteger = value => Math.max(0, Number(value) || 0).toLocaleString();
  const formatDuration = value => {
    let ms = Math.max(0, Math.floor(Number(value) || 0));
    const hours = Math.floor(ms / 3600000);
    ms -= hours * 3600000;
    const minutes = Math.floor(ms / 60000);
    ms -= minutes * 60000;
    const seconds = Math.floor(ms / 1000);
    const millis = ms - seconds * 1000;
    return [hours, minutes, seconds].map(v => String(v).padStart(2, "0")).join(":") + "." + String(millis).padStart(3, "0");
  };

  function showView(name, title) {
    Object.entries(views).forEach(([key, element]) => element.hidden = key !== name);
    currentView = name;
    viewTitle.textContent = title;
    backBtn.hidden = name === "home";
    if (name === "snake") requestAnimationFrame(() => snakeCanvas.focus());
  }

  function ensureAudio() {
    if (!soundEnabled) return null;
    if (!audioContext) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return null;
      audioContext = new AudioContextClass();
    }
    if (audioContext.state === "suspended") void audioContext.resume();
    return audioContext;
  }

  function tone(frequency, duration = 0.08, type = "sine", gainValue = 0.18, delay = 0) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, gainValue * soundVolume), start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  function sweep(from, to, duration = 0.18, type = "sine", gainValue = 0.16) {
    const ctx = ensureAudio();
    if (!ctx) return;
    const start = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), start + duration);
    gain.gain.setValueAtTime(Math.max(0.0001, gainValue * soundVolume), start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  function playSfx(name) {
    if (!soundEnabled || soundVolume <= 0) return;
    switch (name) {
      case "snake-eat":
        tone(720, 0.055, "square", 0.12);
        tone(940, 0.07, "square", 0.09, 0.045);
        break;
      case "snake-over":
        sweep(360, 95, 0.32, "sawtooth", 0.12);
        break;
      case "pause":
        tone(440, 0.06, "triangle", 0.08);
        break;
      case "mine-reveal":
        tone(260, 0.045, "triangle", 0.07);
        break;
      case "mine-flag":
        tone(520, 0.055, "square", 0.08);
        break;
      case "mine-hit":
        sweep(190, 48, 0.38, "sawtooth", 0.16);
        break;
      case "win":
        tone(523, 0.11, "triangle", 0.11);
        tone(659, 0.11, "triangle", 0.11, 0.10);
        tone(784, 0.16, "triangle", 0.11, 0.20);
        break;
      case "high-score":
        tone(659, 0.08, "sine", 0.10);
        tone(880, 0.10, "sine", 0.10, 0.07);
        tone(1047, 0.14, "sine", 0.10, 0.15);
        break;
    }
  }

  function renderSoundControls() {
    soundToggleBtn.textContent = soundEnabled ? "🔊 Sound" : "🔇 Muted";
    soundToggleBtn.setAttribute("aria-pressed", String(soundEnabled));
    soundVolumeInput.value = String(Math.round(soundVolume * 100));
  }

  async function loadSettings() {
    try {
      const stored = await request("settings.get");
      if (stored && typeof stored.lastPlayerName === "string") {
        lastPlayerName = clampName(stored.lastPlayerName);
      }
      if (stored && typeof stored.soundEnabled === "boolean") soundEnabled = stored.soundEnabled;
      if (stored && Number.isFinite(Number(stored.soundVolume))) {
        soundVolume = Math.max(0, Math.min(1, Number(stored.soundVolume)));
      }
      renderSoundControls();
    } catch (error) {
      console.warn("Arcade settings restore failed:", error);
    }
  }

  async function saveSettings() {
    try {
      await request("settings.set", { version: 1, lastPlayerName, soundEnabled, soundVolume });
    } catch (error) {
      console.warn("Arcade settings save failed:", error);
    }
  }

  async function getSnakeScores() {
    try {
      const stored = await request("scores.get", { game: "snake" });
      return {
        version: 1,
        scores: safeArray(stored?.scores)
          .filter(item => item && Number.isFinite(Number(item.scoreValue)))
          .map(item => ({
            playerName: clampName(item.playerName) || "Player",
            scoreValue: Math.max(0, Math.floor(Number(item.scoreValue))),
            achievedAt: item.achievedAt || new Date(0).toISOString()
          }))
          .sort((a, b) => b.scoreValue - a.scoreValue || String(a.achievedAt).localeCompare(String(b.achievedAt)))
          .slice(0, 10)
      };
    } catch (error) {
      console.warn("Snake scores restore failed:", error);
      return { version: 1, scores: [] };
    }
  }

  async function setSnakeScores(value) {
    await request("scores.set", { game: "snake", value });
  }

  async function getMineScores() {
    try {
      const stored = await request("scores.get", { game: "minesweeper" });
      const normalize = mode => safeArray(stored?.scores?.[mode])
        .filter(item => item && Number.isFinite(Number(item.scoreValue)))
        .map(item => ({
          playerName: clampName(item.playerName) || "Player",
          scoreValue: Math.max(0, Math.floor(Number(item.scoreValue))),
          achievedAt: item.achievedAt || new Date(0).toISOString()
        }))
        .sort((a, b) => a.scoreValue - b.scoreValue || String(a.achievedAt).localeCompare(String(b.achievedAt)))
        .slice(0, 10);
      return {
        version: 1,
        scores: {
          beginner: normalize("beginner"),
          intermediate: normalize("intermediate"),
          expert: normalize("expert")
        }
      };
    } catch (error) {
      console.warn("Minesweeper scores restore failed:", error);
      return { version: 1, scores: { beginner: [], intermediate: [], expert: [] } };
    }
  }

  async function setMineScores(value) {
    await request("scores.set", { game: "minesweeper", value });
  }

  async function refreshHomeBests() {
    const [snake, mines] = await Promise.all([getSnakeScores(), getMineScores()]);
    snakeBestEl.textContent = snake.scores.length ? "Best: " + formatInteger(snake.scores[0].scoreValue) : "No score yet";
    const beginner = mines.scores.beginner;
    mineBestEl.textContent = beginner.length ? "Beginner: " + formatDuration(beginner[0].scoreValue) : "No score yet";
    if (snake.scores.length) {
      snakeSideBest.textContent = formatInteger(snake.scores[0].scoreValue);
      snakeSideBestName.textContent = snake.scores[0].playerName;
      snakeSideBestName.hidden = false;
    } else {
      snakeSideBest.textContent = "—";
      snakeSideBestName.textContent = "";
      snakeSideBestName.hidden = true;
    }
  }

  const nameModal = document.getElementById("nameModal");
  const nameForm = document.getElementById("nameForm");
  const playerName = document.getElementById("playerName");
  const nameScoreText = document.getElementById("nameScoreText");
  const nameError = document.getElementById("nameError");
  const nameCancelBtn = document.getElementById("nameCancelBtn");
  const saveScoreBtn = document.getElementById("saveScoreBtn");
  let nameResolver = null;

  function promptForName(scoreText) {
    return new Promise(resolve => {
      nameResolver = resolve;
      nameScoreText.textContent = scoreText;
      playerName.value = lastPlayerName;
      nameError.textContent = "";
      nameModal.hidden = false;
      requestAnimationFrame(() => {
        playerName.focus();
        playerName.select();
      });
    });
  }

  function finishName(value) {
    nameModal.hidden = true;
    const resolve = nameResolver;
    nameResolver = null;
    if (resolve) resolve(value);
  }

  function acceptHighScoreName() {
    const value = clampName(playerName.value);
    if (!value) {
      nameError.textContent = "Enter a name to save this score.";
      playerName.focus();
      return;
    }
    lastPlayerName = value;
    finishName(value);
    void saveSettings();
  }

  saveScoreBtn.addEventListener("click", acceptHighScoreName);
  playerName.addEventListener("keydown", event => {
    if (event.key === "Enter") {
      event.preventDefault();
      acceptHighScoreName();
    } else if (event.key === "Escape") {
      event.preventDefault();
      finishName(null);
    }
  });
  nameCancelBtn.addEventListener("click", () => finishName(null));

  async function recordSnakeScore(score) {
    const data = await getSnakeScores();
    const qualifies = data.scores.length < 10 || score > data.scores[data.scores.length - 1].scoreValue;
    if (!qualifies) return;
    playSfx("high-score");
    const name = await promptForName("Snake score: " + formatInteger(score));
    if (!name) return;
    data.scores.push({ playerName: name, scoreValue: score, achievedAt: new Date().toISOString() });
    data.scores.sort((a, b) => b.scoreValue - a.scoreValue || String(a.achievedAt).localeCompare(String(b.achievedAt)));
    data.scores = data.scores.slice(0, 10);
    await setSnakeScores(data);
    await refreshHomeBests();
  }

  async function recordMineScore(mode, elapsed) {
    const data = await getMineScores();
    const list = data.scores[mode];
    const qualifies = list.length < 10 || elapsed < list[list.length - 1].scoreValue;
    if (!qualifies) return;
    playSfx("high-score");
    const name = await promptForName("Minesweeper " + mode[0].toUpperCase() + mode.slice(1) + ": " + formatDuration(elapsed));
    if (!name) return;
    list.push({ playerName: name, scoreValue: elapsed, achievedAt: new Date().toISOString() });
    list.sort((a, b) => a.scoreValue - b.scoreValue || String(a.achievedAt).localeCompare(String(b.achievedAt)));
    data.scores[mode] = list.slice(0, 10);
    await setMineScores(data);
    await refreshHomeBests();
  }

  // Snake
  const snakeCanvas = document.getElementById("snakeCanvas");
  const snakeCtx = snakeCanvas.getContext("2d");
  const snakeScoreEl = document.getElementById("snakeScore");
  const snakeSideBest = document.getElementById("snakeSideBest");
  const snakeSideBestName = document.getElementById("snakeSideBestName");
  const snakeRestartBtn = document.getElementById("snakeRestartBtn");
  const snakeStatus = document.getElementById("snakeStatus");
  const snakeOverlay = document.getElementById("snakeStartOverlay");
  const snakePauseBtn = document.getElementById("snakePauseBtn");
  const snakeGrid = 20;
  const snakeCell = snakeCanvas.width / snakeGrid;
  let snake = [];
  let snakeDirection = { x: 1, y: 0 };
  let snakeNextDirection = { x: 1, y: 0 };
  let snakeFood = { x: 15, y: 10 };
  let snakeScore = 0;
  let snakeTimer = null;
  let snakeRunning = false;
  let snakePaused = false;

  function randomFood() {
    const occupied = new Set(snake.map(part => part.x + "," + part.y));
    const free = [];
    for (let y = 0; y < snakeGrid; y++) {
      for (let x = 0; x < snakeGrid; x++) {
        if (!occupied.has(x + "," + y)) free.push({ x, y });
      }
    }
    return free.length ? free[Math.floor(Math.random() * free.length)] : null;
  }

  function drawSnake() {
    snakeCtx.clearRect(0, 0, snakeCanvas.width, snakeCanvas.height);
    snakeCtx.fillStyle = "#0b1117";
    snakeCtx.fillRect(0, 0, snakeCanvas.width, snakeCanvas.height);
    snakeCtx.strokeStyle = "rgba(130,150,170,.08)";
    snakeCtx.lineWidth = 1;
    for (let i = 1; i < snakeGrid; i++) {
      const p = i * snakeCell;
      snakeCtx.beginPath(); snakeCtx.moveTo(p, 0); snakeCtx.lineTo(p, snakeCanvas.height); snakeCtx.stroke();
      snakeCtx.beginPath(); snakeCtx.moveTo(0, p); snakeCtx.lineTo(snakeCanvas.width, p); snakeCtx.stroke();
    }
    if (snakeFood) {
      snakeCtx.fillStyle = "#e96f7c";
      snakeCtx.beginPath();
      snakeCtx.roundRect(snakeFood.x * snakeCell + 5, snakeFood.y * snakeCell + 5, snakeCell - 10, snakeCell - 10, 6);
      snakeCtx.fill();
    }
    snake.forEach((part, index) => {
      snakeCtx.fillStyle = index === 0 ? "#91e2b8" : "#65bf91";
      snakeCtx.beginPath();
      snakeCtx.roundRect(part.x * snakeCell + 2, part.y * snakeCell + 2, snakeCell - 4, snakeCell - 4, 6);
      snakeCtx.fill();
    });
  }

  function resetSnake(showOverlay = true) {
    clearInterval(snakeTimer);
    snakeTimer = null;
    snake = [{ x: 8, y: 10 }, { x: 7, y: 10 }, { x: 6, y: 10 }, { x: 5, y: 10 }];
    snakeDirection = { x: 1, y: 0 };
    snakeNextDirection = { x: 1, y: 0 };
    snakeScore = 0;
    snakeScoreEl.textContent = "0";
    snakeFood = randomFood();
    snakeRunning = false;
    snakePaused = false;
    snakePauseBtn.textContent = "Pause";
    snakePauseBtn.hidden = true;
    snakeRestartBtn.hidden = true;
    snakeStatus.textContent = "Ready";
    snakeOverlay.hidden = !showOverlay;
    drawSnake();
  }

  function startSnake() {
    resetSnake(false);
    snakeRunning = true;
    snakePauseBtn.hidden = false;
    snakeRestartBtn.hidden = true;
    snakePauseBtn.textContent = "Pause";
    snakeStatus.textContent = "Playing";
    snakeTimer = setInterval(stepSnake, 120);
    snakeCanvas.focus();
  }

  function stepSnake() {
    if (!snakeRunning || snakePaused) return;
    snakeDirection = snakeNextDirection;
    const head = { x: snake[0].x + snakeDirection.x, y: snake[0].y + snakeDirection.y };
    const hitWall = head.x < 0 || head.y < 0 || head.x >= snakeGrid || head.y >= snakeGrid;
    const hitSelf = snake.some(part => part.x === head.x && part.y === head.y);
    if (hitWall || hitSelf) {
      void endSnake();
      return;
    }
    snake.unshift(head);
    if (snakeFood && head.x === snakeFood.x && head.y === snakeFood.y) {
      snakeScore += 10;
      snakeScoreEl.textContent = formatInteger(snakeScore);
      playSfx("snake-eat");
      snakeFood = randomFood();
      if (!snakeFood) {
        void endSnake();
        return;
      }
    } else {
      snake.pop();
    }
    drawSnake();
  }

  async function endSnake() {
    clearInterval(snakeTimer);
    snakeTimer = null;
    snakeRunning = false;
    snakePaused = false;
    snakePauseBtn.hidden = true;
    snakeRestartBtn.hidden = false;
    snakeStatus.textContent = "Game over";
    playSfx("snake-over");
    drawSnake();
    if (snakeScore > 0) await recordSnakeScore(snakeScore);
  }

  function setSnakeDirection(x, y) {
    if (!snakeRunning || snakePaused) return;
    if (x === -snakeDirection.x && y === -snakeDirection.y) return;
    snakeNextDirection = { x, y };
  }

  function toggleSnakePause() {
    if (!snakeRunning) return;
    snakePaused = !snakePaused;
    snakePauseBtn.textContent = snakePaused ? "Resume" : "Pause";
    snakeRestartBtn.hidden = !snakePaused;
    snakeStatus.textContent = snakePaused ? "Paused" : "Playing";
    playSfx("pause");
  }

  document.getElementById("snakeStartBtn").addEventListener("click", startSnake);
  snakeRestartBtn.addEventListener("click", startSnake);
  snakePauseBtn.addEventListener("click", toggleSnakePause);

  // Minesweeper
  const mineBoard = document.getElementById("mineBoard");
  const mineDifficulty = document.getElementById("mineDifficulty");
  const mineCountEl = document.getElementById("mineCount");
  const mineTimeEl = document.getElementById("mineTime");
  const mineStatus = document.getElementById("mineStatus");
  const mineModes = {
    beginner: { cols: 9, rows: 9, mines: 10 },
    intermediate: { cols: 16, rows: 16, mines: 40 },
    expert: { cols: 30, rows: 16, mines: 99 }
  };
  let mineCells = [];
  let mineStarted = false;
  let mineEnded = false;
  let mineStartTime = 0;
  let mineElapsed = 0;
  let mineTimer = null;
  let mineFlags = 0;
  let suppressMineContextMenuUntil = 0;

  function mineIndex(x, y, cols) { return y * cols + x; }
  function mineNeighbors(index, cfg) {
    const x = index % cfg.cols;
    const y = Math.floor(index / cfg.cols);
    const result = [];
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < cfg.cols && ny < cfg.rows) result.push(mineIndex(nx, ny, cfg.cols));
      }
    }
    return result;
  }

  function buildMines(firstIndex) {
    const mode = mineDifficulty.value;
    const cfg = mineModes[mode];
    const candidates = Array.from({ length: cfg.cols * cfg.rows }, (_, i) => i).filter(i => i !== firstIndex);
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }
    candidates.slice(0, cfg.mines).forEach(index => mineCells[index].mine = true);
    mineCells.forEach((cell, index) => {
      cell.adjacent = mineNeighbors(index, cfg).filter(n => mineCells[n].mine).length;
    });
  }

  function stopMineTimer() {
    clearInterval(mineTimer);
    mineTimer = null;
  }

  function updateMineTimer() {
    if (mineStarted && !mineEnded) mineElapsed = Math.max(0, Math.floor(performance.now() - mineStartTime));
    mineTimeEl.textContent = formatDuration(mineElapsed);
  }

  function resetMines() {
    stopMineTimer();
    const cfg = mineModes[mineDifficulty.value];
    mineCells = Array.from({ length: cfg.cols * cfg.rows }, () => ({ mine: false, adjacent: 0, revealed: false, flagged: false }));
    mineStarted = false;
    mineEnded = false;
    mineStartTime = 0;
    mineElapsed = 0;
    mineFlags = 0;
    mineStatus.textContent = "Ready";
    mineCountEl.textContent = String(cfg.mines);
    mineTimeEl.textContent = formatDuration(0);
    renderMines();
  }

  function renderMines() {
    const cfg = mineModes[mineDifficulty.value];
    mineBoard.style.gridTemplateColumns = "repeat(" + cfg.cols + ", 30px)";
    mineBoard.replaceChildren();
    mineCells.forEach((cell, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "mine-cell";
      button.dataset.index = String(index);
      button.setAttribute("role", "gridcell");
      button.setAttribute("aria-label", cell.flagged ? "Flagged cell" : cell.revealed ? "Revealed cell" : "Hidden cell");
      if (cell.revealed) {
        button.classList.add("revealed");
        if (cell.mine) {
          button.classList.add("mine");
          button.textContent = "✹";
        } else if (cell.adjacent > 0) {
          button.classList.add("n" + cell.adjacent);
          button.textContent = String(cell.adjacent);
        }
      } else if (cell.flagged) {
        button.classList.add("flagged");
        button.textContent = "⚑";
      }
      mineBoard.appendChild(button);
    });
  }

  function startMines(firstIndex) {
    if (mineStarted) return;
    buildMines(firstIndex);
    mineStarted = true;
    mineStartTime = performance.now();
    mineElapsed = 0;
    mineStatus.textContent = "Playing";
    mineTimer = setInterval(updateMineTimer, 29);
  }

  function floodReveal(index) {
    const cfg = mineModes[mineDifficulty.value];
    const queue = [index];
    const seen = new Set();
    while (queue.length) {
      const current = queue.shift();
      if (seen.has(current)) continue;
      seen.add(current);
      const cell = mineCells[current];
      if (!cell || cell.flagged || cell.revealed) continue;
      cell.revealed = true;
      if (!cell.mine && cell.adjacent === 0) {
        mineNeighbors(current, cfg).forEach(next => {
          if (!seen.has(next) && !mineCells[next].mine) queue.push(next);
        });
      }
    }
  }

  function revealMineCell(index) {
    if (mineEnded) return;
    const cell = mineCells[index];
    if (!cell || cell.flagged || cell.revealed) return;
    startMines(index);
    playSfx("mine-reveal");
    if (cell.mine) {
      cell.revealed = true;
      loseMines();
      return;
    }
    floodReveal(index);
    checkMineWin();
    renderMines();
  }

  function toggleFlag(index) {
    if (mineEnded) return;
    const cell = mineCells[index];
    if (!cell || cell.revealed) return;
    const cfg = mineModes[mineDifficulty.value];
    cell.flagged = !cell.flagged;
    playSfx("mine-flag");
    mineFlags += cell.flagged ? 1 : -1;
    mineCountEl.textContent = String(Math.max(0, cfg.mines - mineFlags));
    renderMines();
  }

  function chordMineCell(index) {
    if (mineEnded || !mineStarted) return;
    const cfg = mineModes[mineDifficulty.value];
    const cell = mineCells[index];
    if (!cell || !cell.revealed || cell.adjacent <= 0) return;

    const neighbors = mineNeighbors(index, cfg);
    const flaggedCount = neighbors.filter(next => mineCells[next].flagged).length;
    if (flaggedCount !== cell.adjacent) return;

    const targets = neighbors.filter(next => !mineCells[next].flagged && !mineCells[next].revealed);
    if (!targets.length) return;

    playSfx("mine-reveal");

    const mineTarget = targets.find(next => mineCells[next].mine);
    if (mineTarget !== undefined) {
      mineCells[mineTarget].revealed = true;
      loseMines();
      return;
    }

    targets.forEach(next => floodReveal(next));
    void checkMineWin();
    renderMines();
  }

  function loseMines() {
    mineEnded = true;
    updateMineTimer();
    stopMineTimer();
    mineStatus.textContent = "Mine hit";
    playSfx("mine-hit");
    mineCells.forEach(cell => { if (cell.mine) cell.revealed = true; });
    renderMines();
  }

  async function checkMineWin() {
    const cfg = mineModes[mineDifficulty.value];
    const revealedSafe = mineCells.filter(cell => cell.revealed && !cell.mine).length;
    if (revealedSafe !== cfg.cols * cfg.rows - cfg.mines) return;
    mineEnded = true;
    updateMineTimer();
    stopMineTimer();
    mineStatus.textContent = "Cleared!";
    playSfx("win");
    mineCells.forEach(cell => { if (cell.mine) cell.flagged = true; });
    mineFlags = cfg.mines;
    mineCountEl.textContent = "0";
    renderMines();
    await recordMineScore(mineDifficulty.value, mineElapsed);
  }

  mineBoard.addEventListener("click", event => {
    const cell = event.target.closest(".mine-cell");
    if (!cell) return;
    revealMineCell(Number(cell.dataset.index));
  });
  mineBoard.addEventListener("mousedown", event => {
    const cell = event.target.closest(".mine-cell");
    if (!cell) return;
    if (event.buttons === 3) {
      event.preventDefault();
      suppressMineContextMenuUntil = performance.now() + 1500;
      chordMineCell(Number(cell.dataset.index));
    }
  });
  mineBoard.addEventListener("auxclick", event => {
    const cell = event.target.closest(".mine-cell");
    if (!cell || event.button !== 1) return;
    event.preventDefault();
    chordMineCell(Number(cell.dataset.index));
  });
  document.addEventListener("contextmenu", event => {
    if (performance.now() < suppressMineContextMenuUntil) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    const cell = event.target.closest?.(".mine-cell");
    if (!cell || !mineBoard.contains(cell)) return;
    event.preventDefault();
    toggleFlag(Number(cell.dataset.index));
  }, true);
  mineBoard.addEventListener("keydown", event => {
    const cell = event.target.closest(".mine-cell");
    if (!cell) return;
    if (event.key.toLowerCase() === "f") {
      event.preventDefault();
      toggleFlag(Number(cell.dataset.index));
    }
  });
  mineDifficulty.addEventListener("change", resetMines);
  document.getElementById("mineRestartBtn").addEventListener("click", resetMines);

  // Per-game high scores
  const scoresTitle = document.getElementById("scoresTitle");
  const scoresSubtitle = document.getElementById("scoresSubtitle");
  const scoreValueHeading = document.getElementById("scoreValueHeading");
  const scoresBody = document.getElementById("scoresBody");
  const scoresEmpty = document.getElementById("scoresEmpty");
  const scoresModeTabs = document.getElementById("scoresModeTabs");
  const scoresReturnBtn = document.getElementById("scoresReturnBtn");
  let scoreGame = "snake";
  let mineScoreMode = "beginner";

  async function openScores(game) {
    scoreGame = game;
    scoresReturnView = currentView === "scores" ? scoresReturnView : currentView;
    showView("scores", game === "snake" ? "Snake High Scores" : "Minesweeper High Scores");
    await renderScores();
  }

  async function renderScores() {
    scoresBody.replaceChildren();
    scoresModeTabs.replaceChildren();
    if (scoreGame === "snake") {
      scoresTitle.textContent = "Snake High Scores";
      scoresSubtitle.textContent = "Top 10 · higher score wins";
      scoreValueHeading.textContent = "Score";
      scoresModeTabs.hidden = true;
      const data = await getSnakeScores();
      renderScoreRows(data.scores, formatInteger);
      return;
    }

    scoresTitle.textContent = "Minesweeper High Scores";
    scoresSubtitle.textContent = "Top 10 per difficulty · lower time wins";
    scoreValueHeading.textContent = "Time";
    scoresModeTabs.hidden = false;
    ["beginner", "intermediate", "expert"].forEach(mode => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = mode[0].toUpperCase() + mode.slice(1);
      button.className = mode === mineScoreMode ? "active" : "";
      button.addEventListener("click", () => {
        mineScoreMode = mode;
        void renderScores();
      });
      scoresModeTabs.appendChild(button);
    });
    const data = await getMineScores();
    renderScoreRows(data.scores[mineScoreMode], formatDuration);
  }

  function renderScoreRows(rows, formatter) {
    scoresEmpty.hidden = rows.length > 0;
    rows.forEach((row, index) => {
      const tr = document.createElement("tr");
      [String(index + 1), row.playerName, formatter(row.scoreValue), dateText(row.achievedAt)].forEach(value => {
        const td = document.createElement("td");
        td.textContent = value;
        tr.appendChild(td);
      });
      scoresBody.appendChild(tr);
    });
  }

  document.getElementById("snakeScoresBtn").addEventListener("click", () => void openScores("snake"));
  document.getElementById("mineScoresBtn").addEventListener("click", () => void openScores("minesweeper"));
  scoresReturnBtn.addEventListener("click", () => {
    if (scoresReturnView === "snake") showView("snake", "Snake");
    else if (scoresReturnView === "minesweeper") showView("minesweeper", "Minesweeper");
    else showView("home", "Arcade");
  });

  document.getElementById("gameGrid").addEventListener("click", event => {
    const button = event.target.closest(".play-btn");
    if (!button) return;
    const game = button.dataset.game;
    if (game === "snake") {
      showView("snake", "Snake");
      resetSnake(true);
    } else if (game === "minesweeper") {
      showView("minesweeper", "Minesweeper");
      resetMines();
    }
  });

  backBtn.addEventListener("click", () => {
    if (currentView === "snake") {
      clearInterval(snakeTimer);
      snakeTimer = null;
      snakeRunning = false;
    }
    if (currentView === "minesweeper") stopMineTimer();
    showView("home", "Arcade");
    void refreshHomeBests();
  });

  document.addEventListener("keydown", event => {
    if (currentView !== "snake" || nameResolver || /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)) return;
    const key = event.key;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "p", "P", "r", "R", " "].includes(key)) event.preventDefault();
    if (key === "ArrowUp") setSnakeDirection(0, -1);
    else if (key === "ArrowDown") setSnakeDirection(0, 1);
    else if (key === "ArrowLeft") setSnakeDirection(-1, 0);
    else if (key === "ArrowRight") setSnakeDirection(1, 0);
    else if (key === " ") {
      if (!snakeRunning) startSnake();
      else toggleSnakePause();
    }
    else if (key.toLowerCase() === "p") toggleSnakePause();
    else if (key.toLowerCase() === "r") startSnake();
  });

  function refreshConnectivitySummary() {
    const available = gameCatalog.filter(game => game.available);
    const offline = available.filter(game => game.connectivity === "offline").length;
    const online = available.filter(game => game.connectivity === "required").length;
    const optional = available.filter(game => game.connectivity === "optional").length;
    const parts = [];
    if (offline) parts.push(offline + " Offline");
    if (online) parts.push(online + " Online");
    if (optional) parts.push(optional + " Hybrid");
    connectivitySummary.textContent = parts.join(" · ") || "No games available";
  }

  soundToggleBtn.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    renderSoundControls();
    if (soundEnabled) {
      ensureAudio();
      tone(660, 0.08, "triangle", 0.08);
    }
    void saveSettings();
  });

  soundVolumeInput.addEventListener("input", () => {
    soundVolume = Math.max(0, Math.min(1, Number(soundVolumeInput.value) / 100));
    if (soundEnabled && soundVolume > 0) tone(520, 0.035, "triangle", 0.05);
  });
  soundVolumeInput.addEventListener("change", () => void saveSettings());

  async function initialize() {
    resetSnake(true);
    resetMines();
    refreshConnectivitySummary();
    await loadSettings();
    await refreshHomeBests();
  }

  void initialize();
})();
