(function () {
  "use strict";

  const CANVAS_WIDTH = 800;
  const CANVAS_HEIGHT = 540;
  const DANGER_LINE_Y = 448;
  const CANNON_MARGIN = 46;
  const FIRE_COOLDOWN = 0.24;
  const PROJECTILE_SPEED = 580;
  const PROJECTILE_RADIUS = 10;
  const TARGET_RADIUS = 22;
  const POINTS_PER_MATCH = 100;
  const STARTING_LIVES = 3;
  const DEFAULT_GOAL = 8;
  const STORAGE_KEY = "colorCannonSave_v1";
  const LANES = [120, 260, 400, 540, 680];
  const PAINT_KEYS = ["red", "blue", "yellow"];

  const PAINTS = {
    red: {
      key: "red",
      label: "Red",
      shape: "circle",
      fill: "#ff4d5a",
      stroke: "#ffe4e6",
      hotkey: "1"
    },
    blue: {
      key: "blue",
      label: "Blue",
      shape: "square",
      fill: "#38bdf8",
      stroke: "#e0f2fe",
      hotkey: "2"
    },
    yellow: {
      key: "yellow",
      label: "Yellow",
      shape: "triangle",
      fill: "#facc15",
      stroke: "#fef9c3",
      hotkey: "3"
    }
  };

  const canvas = document.getElementById("game-canvas");
  const ctx = canvas ? canvas.getContext("2d") : null;
  const menuScreenEl = document.getElementById("menu-screen");
  const levelSelectScreenEl = document.getElementById("level-select-screen");
  const levelGridEl = document.getElementById("level-grid");
  const levelsBackBtn = document.getElementById("levels-back-btn");
  const howtoScreenEl = document.getElementById("howto-screen");
  const howtoBackBtn = document.getElementById("howto-back-btn");
  const howtoPlayBtn = document.getElementById("howto-play-btn");
  const level1HintBarEl = document.getElementById("level1-hint-bar");
  const level1HintTextEl = document.getElementById("level1-hint-text");
  const playScreenEl = document.getElementById("play-screen");
  const menuPlayBtn = document.getElementById("menu-play-btn");
  const menuLevelsBtn = document.getElementById("menu-levels-btn");
  const menuHowToBtn = document.getElementById("menu-howto-btn");
  const paintButtons = Array.from(document.querySelectorAll(".paint-btn"));
  const hudLevelNameEl = document.getElementById("hud-level-name");
  const hudScoreEl = document.getElementById("hud-score");
  const hudProgressEl = document.getElementById("hud-progress");
  const hudProgressFillEl = document.getElementById("hud-progress-fill");
  const hudLivesEl = document.getElementById("hud-lives");
  const hudPaintEl = document.getElementById("hud-paint");
  const hudTimeEl = document.getElementById("hud-time");
  const pauseOverlayEl = document.getElementById("pause-overlay");
  const pauseResumeBtn = document.getElementById("pause-resume-btn");
  const pauseRestartBtn = document.getElementById("pause-restart-btn");
  const pauseMenuBtn = document.getElementById("pause-menu-btn");
  const stageOverlayEl = document.getElementById("stage-overlay");
  const overlayTitleEl = document.getElementById("overlay-title");
  const overlayMessageEl = document.getElementById("overlay-message");
  const overlayNextBtn = document.getElementById("overlay-next-btn");
  const overlayRetryBtn = document.getElementById("overlay-retry-btn");
  const overlayMenuBtn = document.getElementById("overlay-menu-btn");
  const campaignOverlayEl = document.getElementById("campaign-overlay");
  const campaignMessageEl = document.getElementById("campaign-message");
  const campaignReplayBtn = document.getElementById("campaign-replay-btn");
  const campaignRetryBtn = document.getElementById("campaign-retry-btn");
  const campaignMenuBtn = document.getElementById("campaign-menu-btn");
  const hudPauseBtn = document.getElementById("hud-pause-btn");
  const hudRestartBtn = document.getElementById("hud-restart-btn");
  const hudMenuBtn = document.getElementById("hud-menu-btn");
  const touchLeftBtn = document.getElementById("touch-left-btn");
  const touchRightBtn = document.getElementById("touch-right-btn");
  const touchFireBtn = document.getElementById("touch-fire-btn");
  const muteToggleBtn = document.getElementById("mute-toggle-btn");

  let audioCtx = null;

  const input = {
    left: false,
    right: false,
    fire: false
  };

  const LEVELS = Array.isArray(window.COLOR_CANNON_LEVELS) && window.COLOR_CANNON_LEVELS.length > 0
    ? window.COLOR_CANNON_LEVELS
    : [
        {
          id: 1,
          name: "Training Bay",
          goal: DEFAULT_GOAL,
          timeLimit: null,
          spawnMode: "single",
          spawnInterval: 2.35,
          targetSpeed: 48,
          lanes: [0, 2, 4, 1, 3],
          colorPattern: ["red", "blue", "yellow"],
          blockers: [],
          tutorialHints: []
        }
      ];

  const state = {
    screen: "menu",
    mode: "menu",
    lastTimestamp: 0,
    elapsed: 0,
    currentLevelIndex: 0,
    unlockedLevel: 1,
    clearedLevels: {},
    bestScores: {},
    muted: false,
    selectedPaint: "red",
    score: 0,
    lives: STARTING_LIVES,
    cleared: 0,
    goal: DEFAULT_GOAL,
    timeRemaining: null,
    fireCooldown: 0,
    projectiles: [],
    targets: [],
    blockers: [],
    feedbackCues: [],
    particles: [],
    rings: [],
    dangerPulse: 0,
    spawnTimer: 0.7,
    spawnIndex: 0,
    waveIndex: 0,
    waveSpawnedInBurst: 0,
    waveBreakTimer: 0,
    waveCueTimer: 0,
    waveCueText: "Wave incoming",
    cannon: {
      x: CANVAS_WIDTH / 2,
      y: CANVAS_HEIGHT - 44,
      width: 64,
      height: 30,
      speed: 390
    }
  };

  function getAudioContext() {
    if (audioCtx) {
      if (audioCtx.state === "suspended") {
        audioCtx.resume().catch(() => {});
      }
      return audioCtx;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) {
      return null;
    }
    audioCtx = new AudioCtor();
    return audioCtx;
  }

  function playTone(freq, duration, waveType, volume, delay, endFreq) {
    const context = getAudioContext();
    if (!context) {
      return;
    }
    const now = context.currentTime + (delay || 0);
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = waveType || "sine";
    osc.frequency.setValueAtTime(freq, now);
    if (typeof endFreq === "number") {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(volume || 0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(context.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  function playSound(effect) {
    if (state.muted) {
      return;
    }
    try {
      if (effect === "fire") {
        playTone(460, 0.09, "triangle", 0.07, 0, 680);
      } else if (effect === "match") {
        playTone(540, 0.09, "sine", 0.09, 0, 760);
        playTone(760, 0.12, "sine", 0.08, 0.05, 920);
      } else if (effect === "wrong") {
        playTone(190, 0.14, "sawtooth", 0.06, 0, 140);
      } else if (effect === "block") {
        playTone(260, 0.08, "square", 0.05, 0, 180);
      } else if (effect === "lifeLost") {
        playTone(280, 0.16, "sawtooth", 0.08, 0, 130);
      } else if (effect === "win") {
        playTone(523, 0.11, "triangle", 0.08, 0);
        playTone(659, 0.11, "triangle", 0.08, 0.09);
        playTone(784, 0.18, "triangle", 0.09, 0.18);
      } else if (effect === "lose") {
        playTone(320, 0.14, "sawtooth", 0.07, 0);
        playTone(240, 0.14, "sawtooth", 0.07, 0.12);
        playTone(170, 0.22, "sawtooth", 0.07, 0.24);
      } else if (effect === "select") {
        playTone(420, 0.05, "sine", 0.05, 0);
      }
    } catch (err) {
      // Ignore Web Audio errors when autoplay is blocked.
    }
  }

  function updateMuteButton() {
    if (!muteToggleBtn) {
      return;
    }
    muteToggleBtn.textContent = state.muted ? "Sound: Off" : "Sound: On";
    muteToggleBtn.setAttribute("aria-pressed", state.muted ? "true" : "false");
  }

  function toggleMute() {
    state.muted = !state.muted;
    updateMuteButton();
    saveProgress();
    if (!state.muted) {
      playSound("select");
    }
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function selectPaint(paintKey) {
    if (!PAINTS[paintKey]) {
      return;
    }
    if (state.selectedPaint !== paintKey && state.screen === "play") {
      playSound("select");
    }
    state.selectedPaint = paintKey;
    paintButtons.forEach((button) => {
      const isMatch = button.dataset.paint === paintKey;
      button.classList.toggle("is-selected", isMatch);
      button.setAttribute("aria-pressed", isMatch ? "true" : "false");
    });
    updatePaintIndicator();
  }

  function updatePaintIndicator() {
    if (!hudPaintEl) {
      return;
    }
    const paint = PAINTS[state.selectedPaint] || PAINTS.red;
    const glyph = paint.shape === "circle" ? "●" : paint.shape === "square" ? "■" : "▲";
    const shapeLabel = paint.shape.charAt(0).toUpperCase() + paint.shape.slice(1);
    hudPaintEl.textContent = `${glyph} ${paint.label} ${shapeLabel}`;
    hudPaintEl.className = `hud-value hud-paint-badge hud-paint-badge--${paint.key}`;
  }

  function tryFire() {
    if (state.mode !== "playing" || state.fireCooldown > 0) {
      return;
    }
    state.projectiles.push({
      x: state.cannon.x,
      y: state.cannon.y - 38,
      vy: -PROJECTILE_SPEED,
      radius: PROJECTILE_RADIUS,
      paintKey: state.selectedPaint
    });
    state.fireCooldown = FIRE_COOLDOWN;
    playSound("fire");
  }

  function handleKeyDown(event) {
    const key = event.key.toLowerCase();
    if (key === "escape") {
      if (state.screen === "play" && (state.mode === "playing" || state.mode === "paused")) {
        event.preventDefault();
        togglePause();
      }
      return;
    }
    if (state.mode !== "playing") {
      return;
    }
    if (key === "arrowleft" || key === "a") {
      input.left = true;
      if (key === "arrowleft") {
        event.preventDefault();
      }
    } else if (key === "arrowright" || key === "d") {
      input.right = true;
      if (key === "arrowright") {
        event.preventDefault();
      }
    } else if (key === "1") {
      selectPaint("red");
    } else if (key === "2") {
      selectPaint("blue");
    } else if (key === "3") {
      selectPaint("yellow");
    } else if (event.code === "Space" || key === " ") {
      event.preventDefault();
      input.fire = true;
      tryFire();
    }
  }

  function handleKeyUp(event) {
    const key = event.key.toLowerCase();
    if (key === "arrowleft" || key === "a") {
      input.left = false;
    } else if (key === "arrowright" || key === "d") {
      input.right = false;
    } else if (event.code === "Space" || key === " ") {
      input.fire = false;
    }
  }

  function updateCannon(dt) {
    let dir = 0;
    if (input.left) {
      dir -= 1;
    }
    if (input.right) {
      dir += 1;
    }
    if (dir !== 0) {
      state.cannon.x = clamp(
        state.cannon.x + dir * state.cannon.speed * dt,
        CANNON_MARGIN,
        CANVAS_WIDTH - CANNON_MARGIN
      );
    }
  }

  function updateProjectiles(dt) {
    if (state.fireCooldown > 0) {
      state.fireCooldown = Math.max(0, state.fireCooldown - dt);
    }
    if (input.fire && state.fireCooldown <= 0) {
      tryFire();
    }
    for (let i = state.projectiles.length - 1; i >= 0; i -= 1) {
      const projectile = state.projectiles[i];
      projectile.y += projectile.vy * dt;
      if (projectile.y < -projectile.radius * 2) {
        state.projectiles.splice(i, 1);
      }
    }
  }

  function spawnTarget(laneIndex, paintKey, speed, yOffset) {
    const safeLane = ((laneIndex % LANES.length) + LANES.length) % LANES.length;
    state.targets.push({
      x: LANES[safeLane],
      y: -TARGET_RADIUS - (yOffset || 0),
      radius: TARGET_RADIUS,
      speed: speed || 58,
      paintKey: PAINTS[paintKey] ? paintKey : "red",
      wrongHitFlash: 0
    });
  }

  function clearInputState() {
    input.left = false;
    input.right = false;
    input.fire = false;
    [touchLeftBtn, touchRightBtn, touchFireBtn].forEach((btn) => {
      if (btn) {
        btn.classList.remove("is-active");
      }
    });
  }

  function bindHoldButton(button, inputKey, onPress) {
    if (!button) {
      return;
    }
    const startHold = (event) => {
      event.preventDefault();
      if (state.mode !== "playing") {
        return;
      }
      input[inputKey] = true;
      button.classList.add("is-active");
      if (onPress) {
        onPress();
      }
    };
    const endHold = () => {
      input[inputKey] = false;
      button.classList.remove("is-active");
    };
    button.addEventListener("pointerdown", startHold);
    button.addEventListener("pointerup", endHold);
    button.addEventListener("pointercancel", endHold);
    button.addEventListener("pointerleave", endHold);
  }

  function pauseGame() {
    if (state.screen !== "play" || state.mode !== "playing") {
      return;
    }
    state.mode = "paused";
    clearInputState();
    if (pauseOverlayEl) {
      pauseOverlayEl.classList.remove("is-hidden");
    }
    if (pauseResumeBtn) {
      pauseResumeBtn.focus();
    }
    if (hudPauseBtn) {
      hudPauseBtn.textContent = "Resume";
    }
  }

  function resumeGame() {
    if (state.screen !== "play" || state.mode !== "paused") {
      return;
    }
    clearInputState();
    state.mode = "playing";
    if (pauseOverlayEl) {
      pauseOverlayEl.classList.add("is-hidden");
    }
    if (hudPauseBtn) {
      hudPauseBtn.textContent = "Pause";
    }
  }

  function togglePause() {
    if (state.mode === "playing") {
      pauseGame();
    } else if (state.mode === "paused") {
      resumeGame();
    }
  }

  function handleWindowBlur() {
    clearInputState();
    if (state.screen === "play" && state.mode === "playing") {
      pauseGame();
    }
  }

  function handleVisibilityChange() {
    if (document.hidden) {
      clearInputState();
      if (state.screen === "play" && state.mode === "playing") {
        pauseGame();
      }
    }
  }

  function showOverlay(title, message, retryLabel, showNext) {
    if (!stageOverlayEl) {
      return;
    }
    if (overlayTitleEl) {
      overlayTitleEl.textContent = title;
    }
    if (overlayMessageEl) {
      overlayMessageEl.textContent = message;
    }
    if (overlayRetryBtn && retryLabel) {
      overlayRetryBtn.textContent = retryLabel;
    }
    if (overlayNextBtn) {
      overlayNextBtn.classList.toggle("is-hidden", !showNext);
    }
    stageOverlayEl.classList.remove("is-hidden");
    if (showNext && overlayNextBtn) {
      overlayNextBtn.focus();
    } else if (overlayRetryBtn) {
      overlayRetryBtn.focus();
    }
  }

  function showCampaignComplete() {
    if (!campaignOverlayEl) {
      return;
    }
    if (campaignMessageEl) {
      campaignMessageEl.textContent = `You cleared Final Splash with ${state.score} points and completed all 8 levels!`;
    }
    campaignOverlayEl.classList.remove("is-hidden");
    if (campaignReplayBtn) {
      campaignReplayBtn.focus();
    }
  }

  function hideOverlay() {
    if (pauseOverlayEl) {
      pauseOverlayEl.classList.add("is-hidden");
    }
    if (stageOverlayEl) {
      stageOverlayEl.classList.add("is-hidden");
    }
    if (campaignOverlayEl) {
      campaignOverlayEl.classList.add("is-hidden");
    }
    if (hudPauseBtn) {
      hudPauseBtn.textContent = "Pause";
    }
  }

  function finishLevel(isWin, reason) {
    state.mode = isWin ? "won" : "lost";
    clearInputState();
    if (isWin) {
      playSound("win");
      const level = getCurrentLevel();
      state.clearedLevels[level.id] = true;
      state.bestScores[level.id] = Math.max(state.bestScores[level.id] || 0, state.score);
      if (level.id >= state.unlockedLevel && level.id < LEVELS.length) {
        state.unlockedLevel = level.id + 1;
      }
      saveProgress();
      updateMenuPlayButton();

      const hasNext = state.currentLevelIndex < LEVELS.length - 1;
      if (!hasNext) {
        showCampaignComplete();
        return;
      }
      showOverlay(
        "Level Cleared!",
        `Score: ${state.score} • Targets: ${state.cleared}/${state.goal}`,
        "Replay Level",
        true
      );
    } else {
      playSound("lose");
      showOverlay("Level Failed", reason || "Out of lives! Try again.", "Retry", false);
    }
  }

  function goToNextLevel() {
    if (state.currentLevelIndex < LEVELS.length - 1) {
      loadLevel(state.currentLevelIndex + 1);
    }
  }

  function getCurrentLevel() {
    return LEVELS[state.currentLevelIndex] || LEVELS[0];
  }

  function createDefaultSave() {
    return {
      unlockedLevel: 1,
      clearedLevels: {},
      bestScores: {},
      muted: false
    };
  }

  function loadProgress(storage) {
    const store = storage || (typeof window !== "undefined" ? window.localStorage : null);
    const defaults = createDefaultSave();
    if (!store) {
      return defaults;
    }
    try {
      const raw = store.getItem(STORAGE_KEY);
      if (!raw) {
        return defaults;
      }
      const parsed = JSON.parse(raw);
      const unlocked = Number.isInteger(parsed.unlockedLevel)
        ? clamp(parsed.unlockedLevel, 1, LEVELS.length)
        : 1;
      const cleared = parsed.clearedLevels && typeof parsed.clearedLevels === "object"
        ? parsed.clearedLevels
        : {};
      const bests = parsed.bestScores && typeof parsed.bestScores === "object"
        ? parsed.bestScores
        : {};
      return {
        unlockedLevel: unlocked,
        clearedLevels: cleared,
        bestScores: bests,
        muted: Boolean(parsed.muted)
      };
    } catch (err) {
      return defaults;
    }
  }

  function saveProgress(storage) {
    const store = storage || (typeof window !== "undefined" ? window.localStorage : null);
    if (!store) {
      return false;
    }
    try {
      const payload = {
        unlockedLevel: state.unlockedLevel,
        clearedLevels: state.clearedLevels,
        bestScores: state.bestScores,
        muted: state.muted
      };
      store.setItem(STORAGE_KEY, JSON.stringify(payload));
      return true;
    } catch (err) {
      return false;
    }
  }

  function applySavedProgress(saved) {
    state.unlockedLevel = saved.unlockedLevel;
    state.clearedLevels = { ...saved.clearedLevels };
    state.bestScores = { ...saved.bestScores };
    state.muted = Boolean(saved.muted);
    updateMuteButton();
  }

  function updateMenuPlayButton() {
    if (!menuPlayBtn) {
      return;
    }
    const hasProgress = state.unlockedLevel > 1 || Object.keys(state.clearedLevels).length > 0;
    menuPlayBtn.textContent = hasProgress
      ? `Continue (Level ${state.unlockedLevel})`
      : "Play";
  }

  function getLevelStatus(levelId) {
    if (state.clearedLevels[levelId]) {
      return "Cleared";
    }
    if (levelId <= state.unlockedLevel) {
      return "Available";
    }
    return "Locked";
  }

  function renderLevelSelect() {
    if (!levelGridEl) {
      return;
    }
    levelGridEl.innerHTML = "";
    LEVELS.forEach((level, index) => {
      const status = getLevelStatus(level.id);
      const isLocked = status === "Locked";
      const best = state.bestScores[level.id];

      const card = document.createElement("button");
      card.type = "button";
      card.className = "level-card";
      card.disabled = isLocked;
      card.dataset.levelId = String(level.id);

      const timerLabel = typeof level.timeLimit === "number" ? `${level.timeLimit}s` : "No Timer";
      const bestLabel = typeof best === "number" && best > 0 ? ` • Best: ${best}` : "";

      card.innerHTML = `
        <div class="level-card-top">
          <span class="level-num">Level ${level.id}</span>
          <span class="level-status level-status--${status.toLowerCase()}">${status}</span>
        </div>
        <h3 class="level-card-name">${level.name}</h3>
        <p class="level-card-meta">Goal: ${level.goal} targets • ${timerLabel}${bestLabel}</p>
      `;

      if (!isLocked) {
        card.addEventListener("click", () => {
          loadLevel(index);
        });
      }

      levelGridEl.appendChild(card);
    });
  }

  function updateTutorialHintBar() {
    if (!level1HintBarEl || !level1HintTextEl) {
      return;
    }
    const level = getCurrentLevel();
    const hints = level.tutorialHints || [];
    if (hints.length === 0 || state.mode !== "playing") {
      level1HintBarEl.classList.add("is-hidden");
      return;
    }
    level1HintBarEl.classList.remove("is-hidden");
    const index = Math.min(hints.length - 1, Math.floor(state.elapsed / 4.5));
    level1HintTextEl.textContent = hints[index];
  }

  function showScreen(screenName) {
    state.screen = screenName;
    if (menuScreenEl) {
      menuScreenEl.classList.toggle("is-hidden", screenName !== "menu");
    }
    if (levelSelectScreenEl) {
      levelSelectScreenEl.classList.toggle("is-hidden", screenName !== "level-select");
    }
    if (howtoScreenEl) {
      howtoScreenEl.classList.toggle("is-hidden", screenName !== "howto");
    }
    if (playScreenEl) {
      playScreenEl.classList.toggle("is-hidden", screenName !== "play");
    }
    if (screenName === "level-select") {
      renderLevelSelect();
    } else if (screenName === "menu") {
      updateMenuPlayButton();
    }
  }

  function backToMenu() {
    state.mode = "menu";
    clearInputState();
    hideOverlay();
    showScreen("menu");
  }

  function loadLevel(levelIndex) {
    const safeIndex = clamp(levelIndex, 0, LEVELS.length - 1);
    const level = LEVELS[safeIndex];
    state.currentLevelIndex = safeIndex;
    showScreen("play");
    state.mode = "playing";
    state.elapsed = 0;
    state.score = 0;
    state.lives = STARTING_LIVES;
    state.cleared = 0;
    state.goal = level.goal;
    state.timeRemaining = typeof level.timeLimit === "number" ? level.timeLimit : null;
    state.fireCooldown = 0;
    state.projectiles = [];
    state.targets = [];
    state.blockers = (level.blockers || []).map((blocker) => ({
      x: blocker.x,
      y: blocker.y,
      width: blocker.width,
      height: blocker.height,
      minX: blocker.minX,
      maxX: blocker.maxX,
      speed: blocker.speed,
      direction: blocker.direction || 1,
      hitFlash: 0
    }));
    state.feedbackCues = [];
    state.particles = [];
    state.rings = [];
    state.dangerPulse = 0;
    state.spawnTimer = 0.7;
    state.spawnIndex = 0;
    state.waveIndex = 0;
    state.waveSpawnedInBurst = 0;
    state.waveBreakTimer = 0;
    state.waveCueTimer = Array.isArray(level.waves) && level.waves.length > 0 ? 1.5 : 0;
    state.waveCueText = "Wave incoming";
    state.cannon.x = CANVAS_WIDTH / 2;
    clearInputState();
    hideOverlay();
    updateHud();
    updateTutorialHintBar();
  }

  function restartAttempt() {
    loadLevel(state.currentLevelIndex);
  }

  function formatTime(seconds) {
    if (seconds === null || seconds === undefined) {
      return "No Timer";
    }
    const whole = Math.max(0, Math.ceil(seconds));
    const mins = Math.floor(whole / 60);
    const secs = whole % 60;
    return mins > 0 ? `${mins}:${String(secs).padStart(2, "0")}` : `${secs}s`;
  }

  function updateHud() {
    const level = getCurrentLevel();
    if (hudLevelNameEl) {
      hudLevelNameEl.textContent = `${level.id}. ${level.name}`;
    }
    if (hudScoreEl) {
      hudScoreEl.textContent = String(state.score);
    }
    if (hudProgressEl) {
      hudProgressEl.textContent = `${state.cleared} / ${state.goal}`;
    }
    if (hudProgressFillEl) {
      const pct = state.goal > 0 ? clamp((state.cleared / state.goal) * 100, 0, 100) : 0;
      hudProgressFillEl.style.width = `${pct}%`;
    }
    if (hudLivesEl) {
      const hearts = "♥".repeat(state.lives) + "♡".repeat(Math.max(0, STARTING_LIVES - state.lives));
      hudLivesEl.textContent = `${hearts} (${state.lives})`;
    }
    updatePaintIndicator();
    if (hudTimeEl) {
      hudTimeEl.textContent = formatTime(state.timeRemaining);
      const isLow = state.timeRemaining !== null && state.timeRemaining <= 10;
      hudTimeEl.classList.toggle("hud-value--warning", isLow);
    }
  }

  function updateCountdown(dt) {
    if (state.timeRemaining === null) {
      return;
    }
    const prevWhole = Math.ceil(state.timeRemaining);
    state.timeRemaining = Math.max(0, state.timeRemaining - dt);
    const nextWhole = Math.ceil(state.timeRemaining);
    if (nextWhole !== prevWhole || state.timeRemaining === 0) {
      updateHud();
    }
    if (state.timeRemaining <= 0) {
      finishLevel(false, "Time ran out before reaching the goal.");
    }
  }

  function spawnFromConfig(level, speedOverride, modeOverride) {
    const lanes = level.lanes && level.lanes.length ? level.lanes : [0, 1, 2, 3, 4];
    const colors = level.colorPattern && level.colorPattern.length ? level.colorPattern : PAINT_KEYS;
    const speed = speedOverride || level.targetSpeed || 52;
    const mode = modeOverride || level.spawnMode;

    if (mode === "staggered_pair") {
      const pairLanes = level.lanePairs && level.lanePairs.length
        ? level.lanePairs[state.spawnIndex % level.lanePairs.length]
        : [lanes[state.spawnIndex % lanes.length], lanes[(state.spawnIndex + 2) % lanes.length]];
      const firstColor = colors[(state.spawnIndex * 2) % colors.length];
      const secondColor = colors[(state.spawnIndex * 2 + 1) % colors.length];
      const staggerY = level.pairStaggerY || 56;
      spawnTarget(pairLanes[0], firstColor, speed, 0);
      spawnTarget(pairLanes[1], secondColor, speed, staggerY);
    } else {
      const lane = lanes[state.spawnIndex % lanes.length];
      const paintKey = colors[state.spawnIndex % colors.length];
      spawnTarget(lane, paintKey, speed, 0);
    }
    state.spawnIndex += 1;
  }

  function updateWaveSpawner(level, dt) {
    if (state.waveCueTimer > 0) {
      state.waveCueTimer = Math.max(0, state.waveCueTimer - dt);
    }

    if (state.waveBreakTimer > 0) {
      state.waveBreakTimer -= dt;
      if (state.waveBreakTimer <= 1.4 && state.waveBreakTimer > 0 && state.waveCueTimer <= 0) {
        state.waveCueText = "Wave incoming";
        state.waveCueTimer = 1.4;
      }
      if (state.waveBreakTimer <= 0) {
        state.waveBreakTimer = 0;
        state.spawnTimer = 0.1;
      }
      return;
    }

    const waves = level.waves;
    const currentWave = waves[Math.min(state.waveIndex, waves.length - 1)];

    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnFromConfig(level, currentWave.speed || level.targetSpeed, currentWave.mode || "single");
      state.waveSpawnedInBurst += 1;

      if (state.waveSpawnedInBurst >= currentWave.bursts) {
        state.waveSpawnedInBurst = 0;
        state.waveIndex = Math.min(state.waveIndex + 1, waves.length - 1);
        state.waveBreakTimer = currentWave.breakAfter || 2.8;
      } else {
        state.spawnTimer = currentWave.interval || 1.25;
      }
    }
  }

  function updateTargets(dt) {
    const level = getCurrentLevel();
    if (Array.isArray(level.waves) && level.waves.length > 0) {
      updateWaveSpawner(level, dt);
    } else {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        spawnFromConfig(level);
        state.spawnTimer = level.spawnInterval || 2.0;
      }
    }

    for (let i = state.targets.length - 1; i >= 0; i -= 1) {
      const target = state.targets[i];
      target.y += target.speed * dt;
      if (target.wrongHitFlash > 0) {
        target.wrongHitFlash = Math.max(0, target.wrongHitFlash - dt);
      }
      if (target.y + target.radius >= DANGER_LINE_Y) {
        state.targets.splice(i, 1);
        state.lives = Math.max(0, state.lives - 1);
        state.dangerPulse = 0.45;
        spawnBurst(target.x, DANGER_LINE_Y, "#f87171", 10, 0.9);
        spawnRing(target.x, DANGER_LINE_Y, "#ef4444", 10, 42);
        addFeedbackCue("-1 Life", target.x, DANGER_LINE_Y - 14, "#fca5a5");
        playSound("lifeLost");
        updateHud();
        if (state.lives <= 0) {
          finishLevel(false, "All three lives were lost.");
          return;
        }
      }
    }
  }

  function circlesOverlap(a, b) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    const combinedRadius = a.radius + b.radius;
    return dx * dx + dy * dy <= combinedRadius * combinedRadius;
  }

  function circleRectOverlap(circle, rect) {
    const halfW = rect.width / 2;
    const halfH = rect.height / 2;
    const closestX = clamp(circle.x, rect.x - halfW, rect.x + halfW);
    const closestY = clamp(circle.y, rect.y - halfH, rect.y + halfH);
    const dx = circle.x - closestX;
    const dy = circle.y - closestY;
    return dx * dx + dy * dy <= circle.radius * circle.radius;
  }

  function updateBlockers(dt) {
    for (const blocker of state.blockers) {
      blocker.x += blocker.direction * blocker.speed * dt;
      if (blocker.x >= blocker.maxX) {
        blocker.x = blocker.maxX;
        blocker.direction = -1;
      } else if (blocker.x <= blocker.minX) {
        blocker.x = blocker.minX;
        blocker.direction = 1;
      }
      if (blocker.hitFlash > 0) {
        blocker.hitFlash = Math.max(0, blocker.hitFlash - dt);
      }
    }
  }

  function handleProjectileBlockerCollisions() {
    for (let pIndex = state.projectiles.length - 1; pIndex >= 0; pIndex -= 1) {
      const projectile = state.projectiles[pIndex];
      for (const blocker of state.blockers) {
        if (circleRectOverlap(projectile, blocker)) {
          state.projectiles.splice(pIndex, 1);
          blocker.hitFlash = 0.24;
          spawnBurst(projectile.x, blocker.y + blocker.height / 2, "#94a3b8", 6, 0.7);
          spawnRing(projectile.x, blocker.y + blocker.height / 2, "#cbd5e1", 6, 22);
          addFeedbackCue("Blocked!", projectile.x, blocker.y + blocker.height / 2 + 16, "#cbd5e1");
          playSound("block");
          break;
        }
      }
    }
  }

  const reducedMotionQuery = typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : null;

  function prefersReducedMotion() {
    return Boolean(reducedMotionQuery && reducedMotionQuery.matches);
  }

  function spawnBurst(x, y, color, count, speedScale) {
    if (prefersReducedMotion()) {
      return;
    }
    const particleCount = count || 10;
    const scale = speedScale || 1;
    for (let i = 0; i < particleCount; i += 1) {
      const angle = (Math.PI * 2 * i) / particleCount + (i % 2) * 0.2;
      const speed = (75 + (i % 3) * 35) * scale;
      state.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 3 + (i % 3),
        color,
        ttl: 0.38,
        maxTtl: 0.38
      });
    }
  }

  function spawnRing(x, y, color, startRadius, endRadius) {
    if (prefersReducedMotion()) {
      return;
    }
    state.rings.push({
      x,
      y,
      color,
      startRadius: startRadius || 8,
      endRadius: endRadius || 34,
      ttl: 0.3,
      maxTtl: 0.3
    });
  }

  function addFeedbackCue(text, x, y, color) {
    state.feedbackCues.push({
      text,
      x,
      y,
      color,
      ttl: 0.65,
      maxTtl: 0.65
    });
  }

  function handleProjectileTargetCollisions() {
    for (let pIndex = state.projectiles.length - 1; pIndex >= 0; pIndex -= 1) {
      const projectile = state.projectiles[pIndex];
      let hitHandled = false;

      for (let tIndex = state.targets.length - 1; tIndex >= 0; tIndex -= 1) {
        const target = state.targets[tIndex];
        if (!circlesOverlap(projectile, target)) {
          continue;
        }

        // A shot can hit only one object.
        state.projectiles.splice(pIndex, 1);
        hitHandled = true;

        if (projectile.paintKey === target.paintKey) {
          const matchColor = PAINTS[target.paintKey].fill;
          state.targets.splice(tIndex, 1);
          state.score += POINTS_PER_MATCH;
          state.cleared += 1;
          spawnBurst(target.x, target.y, matchColor, 12, 1.1);
          spawnRing(target.x, target.y, matchColor, 12, 42);
          addFeedbackCue(`+${POINTS_PER_MATCH}`, target.x, target.y, matchColor);
          playSound("match");
          updateHud();
          if (state.cleared >= state.goal) {
            finishLevel(true);
            return;
          }
        } else {
          target.wrongHitFlash = 0.32;
          spawnRing(projectile.x, projectile.y, "#94a3b8", 8, 24);
          addFeedbackCue("Wrong Color!", target.x, target.y - 12, "#fca5a5");
          playSound("wrong");
        }
        break;
      }

      if (hitHandled) {
        continue;
      }
    }
  }

  function updateFeedbackCues(dt) {
    if (state.dangerPulse > 0) {
      state.dangerPulse = prefersReducedMotion() ? 0 : Math.max(0, state.dangerPulse - dt);
    }
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const particle = state.particles[i];
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.ttl -= dt;
      if (particle.ttl <= 0) {
        state.particles.splice(i, 1);
      }
    }
    for (let i = state.rings.length - 1; i >= 0; i -= 1) {
      const ring = state.rings[i];
      ring.ttl -= dt;
      if (ring.ttl <= 0) {
        state.rings.splice(i, 1);
      }
    }
    for (let i = state.feedbackCues.length - 1; i >= 0; i -= 1) {
      const cue = state.feedbackCues[i];
      if (!prefersReducedMotion()) {
        cue.y -= 26 * dt;
      }
      cue.ttl -= dt;
      if (cue.ttl <= 0) {
        state.feedbackCues.splice(i, 1);
      }
    }
  }

  function update(dt) {
    if (state.mode !== "playing") {
      return;
    }
    state.elapsed += dt;
    updateTutorialHintBar();
    updateCountdown(dt);
    if (state.mode !== "playing") {
      return;
    }
    updateCannon(dt);
    updateBlockers(dt);
    updateProjectiles(dt);
    updateTargets(dt);
    if (state.mode !== "playing") {
      return;
    }
    handleProjectileBlockerCollisions();
    handleProjectileTargetCollisions();
    updateFeedbackCues(dt);
  }

  function drawPlayfield(context) {
    const gradient = context.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    gradient.addColorStop(0, "#0a1228");
    gradient.addColorStop(1, "#111f42");
    context.fillStyle = gradient;
    context.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Subtle vertical guide lanes for readability
    context.strokeStyle = "rgba(148, 163, 184, 0.08)";
    context.lineWidth = 1;
    const laneCount = 5;
    for (let i = 1; i < laneCount; i += 1) {
      const x = (CANVAS_WIDTH / laneCount) * i;
      context.beginPath();
      context.moveTo(x, 0);
      context.lineTo(x, DANGER_LINE_Y);
      context.stroke();
    }

    // Danger zone floor
    const pulseAlpha = state.dangerPulse > 0 ? 0.08 + (state.dangerPulse / 0.45) * 0.26 : 0.08;
    context.fillStyle = `rgba(239, 68, 68, ${pulseAlpha.toFixed(3)})`;
    context.fillRect(0, DANGER_LINE_Y, CANVAS_WIDTH, CANVAS_HEIGHT - DANGER_LINE_Y);

    // Danger line
    context.save();
    context.strokeStyle = state.dangerPulse > 0 ? "#ef4444" : "rgba(248, 113, 113, 0.7)";
    context.lineWidth = state.dangerPulse > 0 ? 3.5 : 2;
    context.setLineDash([10, 8]);
    context.beginPath();
    context.moveTo(0, DANGER_LINE_Y);
    context.lineTo(CANVAS_WIDTH, DANGER_LINE_Y);
    context.stroke();
    context.restore();
  }

  function drawPaintSymbol(context, paintKey, x, y, radius) {
    const paint = PAINTS[paintKey] || PAINTS.red;
    context.save();
    context.fillStyle = paint.fill;
    context.strokeStyle = paint.stroke;
    context.lineWidth = 2.5;
    context.beginPath();

    if (paint.shape === "circle") {
      context.arc(x, y, radius, 0, Math.PI * 2);
    } else if (paint.shape === "square") {
      const side = radius * 1.72;
      context.roundRect(x - side / 2, y - side / 2, side, side, 4);
    } else {
      const topY = y - radius * 1.1;
      const bottomY = y + radius * 0.85;
      const halfBase = radius * 1.05;
      context.moveTo(x, topY);
      context.lineTo(x + halfBase, bottomY);
      context.lineTo(x - halfBase, bottomY);
      context.closePath();
    }

    context.fill();
    context.stroke();
    context.restore();
  }

  function drawCannon(context) {
    const { x, y, width, height } = state.cannon;
    const activePaint = PAINTS[state.selectedPaint] || PAINTS.red;
    context.save();
    context.translate(x, y);

    // Cannon barrel
    context.fillStyle = "#cbd5e1";
    context.strokeStyle = "#0f172a";
    context.lineWidth = 2;
    context.beginPath();
    context.roundRect(-12, -32, 24, 26, 6);
    context.fill();
    context.stroke();

    // Barrel tip rim tinted with active paint
    context.fillStyle = activePaint.fill;
    context.beginPath();
    context.roundRect(-15, -36, 30, 8, 4);
    context.fill();
    context.stroke();

    // Cannon carriage body
    context.fillStyle = "#334155";
    context.beginPath();
    context.roundRect(-width / 2, -height / 2 + 4, width, height, 10);
    context.fill();
    context.stroke();

    // Wheels
    context.fillStyle = "#1e293b";
    context.beginPath();
    context.arc(-width / 2 + 12, height / 2 + 2, 9, 0, Math.PI * 2);
    context.arc(width / 2 - 12, height / 2 + 2, 9, 0, Math.PI * 2);
    context.fill();
    context.stroke();

    // Selected paint badge on cannon center
    drawPaintSymbol(context, state.selectedPaint, 0, 5, 10);

    context.restore();
  }

  function drawProjectiles(context) {
    for (const projectile of state.projectiles) {
      const paint = PAINTS[projectile.paintKey] || PAINTS.red;
      context.save();
      context.fillStyle = paint.fill;
      context.globalAlpha = 0.28;
      context.beginPath();
      context.ellipse(projectile.x, projectile.y + 12, 5, 10, 0, 0, Math.PI * 2);
      context.fill();
      context.restore();

      drawPaintSymbol(context, projectile.paintKey, projectile.x, projectile.y, projectile.radius);
    }
  }

  function drawBlockers(context) {
    for (const blocker of state.blockers) {
      const left = blocker.x - blocker.width / 2;
      const top = blocker.y - blocker.height / 2;
      context.save();
      context.fillStyle = blocker.hitFlash > 0 ? "#64748b" : "#334155";
      context.strokeStyle = blocker.hitFlash > 0 ? "#f8fafc" : "#94a3b8";
      context.lineWidth = 2;
      context.beginPath();
      context.roundRect(left, top, blocker.width, blocker.height, 7);
      context.fill();
      context.stroke();

      // Subtle inner stripe for visual contrast against targets
      context.fillStyle = "rgba(148, 163, 184, 0.35)";
      context.fillRect(left + 10, top + 5, blocker.width - 20, 4);
      context.restore();
    }
  }

  function drawTargets(context) {
    for (const target of state.targets) {
      context.save();
      context.fillStyle = target.wrongHitFlash > 0
        ? "rgba(248, 113, 113, 0.45)"
        : "rgba(15, 23, 42, 0.78)";
      context.beginPath();
      context.arc(target.x, target.y, target.radius + 5, 0, Math.PI * 2);
      context.fill();
      context.restore();

      drawPaintSymbol(context, target.paintKey, target.x, target.y, target.radius);
    }
  }

  function drawFeedbackCues(context) {
    for (const ring of state.rings) {
      const progress = 1 - clamp(ring.ttl / ring.maxTtl, 0, 1);
      const radius = ring.startRadius + (ring.endRadius - ring.startRadius) * progress;
      context.save();
      context.globalAlpha = 1 - progress;
      context.strokeStyle = ring.color;
      context.lineWidth = 2.5;
      context.beginPath();
      context.arc(ring.x, ring.y, radius, 0, Math.PI * 2);
      context.stroke();
      context.restore();
    }

    for (const particle of state.particles) {
      const alpha = clamp(particle.ttl / particle.maxTtl, 0, 1);
      context.save();
      context.globalAlpha = alpha;
      context.fillStyle = particle.color;
      context.beginPath();
      context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }

    for (const cue of state.feedbackCues) {
      const alpha = clamp(cue.ttl / cue.maxTtl, 0, 1);
      context.save();
      context.globalAlpha = alpha;
      context.fillStyle = cue.color;
      context.font = "bold 15px system-ui, sans-serif";
      context.textAlign = "center";
      context.fillText(cue.text, cue.x, cue.y);
      context.restore();
    }
  }

  function drawTutorialCue(context) {
    const level = getCurrentLevel();
    if (!level.tutorialHints || level.tutorialHints.length === 0 || state.elapsed > 14) {
      return;
    }
    const hintIndex = Math.min(
      level.tutorialHints.length - 1,
      Math.floor(state.elapsed / 4.5)
    );
    const hintText = level.tutorialHints[hintIndex];
    context.save();
    context.fillStyle = "rgba(15, 23, 42, 0.85)";
    context.strokeStyle = "rgba(56, 189, 248, 0.45)";
    context.lineWidth = 1.5;
    context.beginPath();
    context.roundRect(140, 14, 520, 34, 8);
    context.fill();
    context.stroke();

    context.fillStyle = "#e2e8f0";
    context.font = "600 14px system-ui, sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(hintText, CANVAS_WIDTH / 2, 31);
    context.restore();
  }

  function drawWaveCue(context) {
    if (state.waveCueTimer <= 0 || state.mode !== "playing") {
      return;
    }
    context.save();
    context.fillStyle = "rgba(15, 23, 42, 0.88)";
    context.strokeStyle = "rgba(250, 204, 21, 0.7)";
    context.lineWidth = 2;
    context.beginPath();
    context.roundRect(CANVAS_WIDTH / 2 - 110, 14, 220, 32, 16);
    context.fill();
    context.stroke();

    context.fillStyle = "#fef08a";
    context.font = "700 14px system-ui, sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(state.waveCueText, CANVAS_WIDTH / 2, 30);
    context.restore();
  }

  function render() {
    if (!ctx) {
      return;
    }
    drawPlayfield(ctx);
    drawTargets(ctx);
    drawBlockers(ctx);
    drawProjectiles(ctx);
    drawCannon(ctx);
    drawFeedbackCues(ctx);
    drawTutorialCue(ctx);
    drawWaveCue(ctx);
  }

  function tick(timestamp) {
    if (!state.lastTimestamp) {
      state.lastTimestamp = timestamp;
    }
    const dt = Math.min((timestamp - state.lastTimestamp) / 1000, 0.05);
    state.lastTimestamp = timestamp;

    update(dt);
    render();
    window.requestAnimationFrame(tick);
  }

  function init() {
    if (!canvas || !ctx) {
      return;
    }
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", handleWindowBlur);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    paintButtons.forEach((button) => {
      button.addEventListener("click", () => {
        selectPaint(button.dataset.paint);
      });
    });
    if (pauseResumeBtn) {
      pauseResumeBtn.addEventListener("click", resumeGame);
    }
    if (pauseRestartBtn) {
      pauseRestartBtn.addEventListener("click", restartAttempt);
    }
    if (pauseMenuBtn) {
      pauseMenuBtn.addEventListener("click", backToMenu);
    }
    if (hudPauseBtn) {
      hudPauseBtn.addEventListener("click", togglePause);
    }
    if (menuPlayBtn) {
      menuPlayBtn.addEventListener("click", () => {
        const targetIndex = clamp(state.unlockedLevel - 1, 0, LEVELS.length - 1);
        loadLevel(targetIndex);
      });
    }
    if (menuLevelsBtn) {
      menuLevelsBtn.addEventListener("click", () => showScreen("level-select"));
    }
    if (levelsBackBtn) {
      levelsBackBtn.addEventListener("click", () => showScreen("menu"));
    }
    if (menuHowToBtn) {
      menuHowToBtn.addEventListener("click", () => showScreen("howto"));
    }
    if (howtoBackBtn) {
      howtoBackBtn.addEventListener("click", () => showScreen("menu"));
    }
    if (howtoPlayBtn) {
      howtoPlayBtn.addEventListener("click", () => {
        const targetIndex = clamp(state.unlockedLevel - 1, 0, LEVELS.length - 1);
        loadLevel(targetIndex);
      });
    }
    if (overlayNextBtn) {
      overlayNextBtn.addEventListener("click", goToNextLevel);
    }
    if (overlayRetryBtn) {
      overlayRetryBtn.addEventListener("click", restartAttempt);
    }
    if (overlayMenuBtn) {
      overlayMenuBtn.addEventListener("click", backToMenu);
    }
    if (campaignReplayBtn) {
      campaignReplayBtn.addEventListener("click", () => loadLevel(0));
    }
    if (campaignRetryBtn) {
      campaignRetryBtn.addEventListener("click", restartAttempt);
    }
    if (campaignMenuBtn) {
      campaignMenuBtn.addEventListener("click", backToMenu);
    }
    if (hudRestartBtn) {
      hudRestartBtn.addEventListener("click", restartAttempt);
    }
    if (hudMenuBtn) {
      hudMenuBtn.addEventListener("click", backToMenu);
    }
    if (muteToggleBtn) {
      muteToggleBtn.addEventListener("click", toggleMute);
    }
    bindHoldButton(touchLeftBtn, "left");
    bindHoldButton(touchRightBtn, "right");
    bindHoldButton(touchFireBtn, "fire", tryFire);
    applySavedProgress(loadProgress());
    updateMenuPlayButton();
    selectPaint(state.selectedPaint);
    showScreen("menu");
    render();
    window.requestAnimationFrame(tick);
  }

  window.ColorCannon = {
    CANVAS_WIDTH,
    CANVAS_HEIGHT,
    DANGER_LINE_Y,
    CANNON_MARGIN,
    POINTS_PER_MATCH,
    STARTING_LIVES,
    STORAGE_KEY,
    PAINTS,
    LANES,
    LEVELS,
    state,
    loadLevel,
    restartAttempt,
    selectPaint,
    tryFire,
    pauseGame,
    resumeGame,
    togglePause,
    toggleMute,
    update,
    spawnTarget,
    circlesOverlap,
    circleRectOverlap,
    createDefaultSave,
    loadProgress,
    saveProgress,
    applySavedProgress,
    getLevelStatus,
    showScreen,
    backToMenu,
    goToNextLevel
  };

  init();
})();
