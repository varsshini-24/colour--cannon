(function () {
  "use strict";

  const game = window.ColorCannon;
  const levels = window.COLOR_CANNON_LEVELS;
  const results = [];

  function assert(condition, message) {
    if (!condition) {
      throw new Error(message || "Assertion failed");
    }
  }

  function assertEqual(actual, expected, message) {
    if (actual !== expected) {
      throw new Error(`${message || "Values not equal"} (expected ${expected}, got ${actual})`);
    }
  }

  function createMemoryStorage() {
    const map = {};
    return {
      getItem(key) {
        return Object.prototype.hasOwnProperty.call(map, key) ? map[key] : null;
      },
      setItem(key, value) {
        map[key] = String(value);
      }
    };
  }

  function runTest(name, fn) {
    try {
      fn();
      results.push({ name, passed: true });
    } catch (error) {
      results.push({ name, passed: false, error: error.message });
    }
  }

  runTest("Matching hit clears target, awards 100 points, and hits only one object", () => {
    game.loadLevel(0);
    game.state.targets = [
      { x: 400, y: 200, radius: 22, speed: 0, paintKey: "red", wrongHitFlash: 0 },
      { x: 400, y: 200, radius: 22, speed: 0, paintKey: "red", wrongHitFlash: 0 }
    ];
    game.state.projectiles = [
      { x: 400, y: 200, vy: 0, radius: 10, paintKey: "red" }
    ];

    game.update(0.016);

    assertEqual(game.state.score, 100, "Score should increase by 100");
    assertEqual(game.state.cleared, 1, "Cleared count should be 1");
    assertEqual(game.state.projectiles.length, 0, "Projectile should be consumed");
    assertEqual(game.state.targets.length, 1, "Only one target should be cleared per shot");
  });

  runTest("Wrong-color hit removes projectile but leaves target in play", () => {
    game.loadLevel(0);
    game.selectPaint("blue");
    game.state.targets = [
      { x: 260, y: 210, radius: 22, speed: 0, paintKey: "red", wrongHitFlash: 0 }
    ];
    game.state.projectiles = [
      { x: 260, y: 210, vy: 0, radius: 10, paintKey: "blue" }
    ];

    game.update(0.016);

    assertEqual(game.state.projectiles.length, 0, "Wrong-color shot should disappear");
    assertEqual(game.state.targets.length, 1, "Target should remain in play");
    assertEqual(game.state.score, 0, "Score should not change");
    assert(game.state.targets[0].wrongHitFlash > 0, "Wrong-hit visual cue should trigger");
  });

  runTest("Moving blocker absorbs projectile before reaching target", () => {
    game.loadLevel(1); // Level 2: Moving Walls
    const blocker = game.state.blockers[0];
    assert(blocker, "Level 2 should have a blocker");
    game.state.targets = [
      { x: blocker.x, y: blocker.y - 60, radius: 22, speed: 0, paintKey: "red", wrongHitFlash: 0 }
    ];
    game.state.projectiles = [
      { x: blocker.x, y: blocker.y, vy: 0, radius: 10, paintKey: "red" }
    ];

    game.update(0.016);

    assertEqual(game.state.projectiles.length, 0, "Blocker should absorb projectile");
    assertEqual(game.state.targets.length, 1, "Target behind blocker should remain intact");
    assert(blocker.hitFlash > 0, "Blocker flash should trigger");
  });

  runTest("Danger-line crossing removes target and costs one life until loss", () => {
    game.loadLevel(0);
    game.state.targets = [
      { x: 400, y: game.DANGER_LINE_Y - 10, radius: 22, speed: 0, paintKey: "yellow", wrongHitFlash: 0 }
    ];
    game.update(0.016);
    assertEqual(game.state.lives, 2, "Lives should drop from 3 to 2");
    assertEqual(game.state.targets.length, 0, "Target should disappear after crossing danger line");

    game.state.lives = 1;
    game.state.targets = [
      { x: 400, y: game.DANGER_LINE_Y - 10, radius: 22, speed: 0, paintKey: "yellow", wrongHitFlash: 0 }
    ];
    game.update(0.016);
    assertEqual(game.state.lives, 0, "Lives should drop to 0");
    assertEqual(game.state.mode, "lost", "Game should enter lost state at 0 lives");
  });

  runTest("Countdown freezes while paused and triggers loss at zero", () => {
    game.loadLevel(0);
    assertEqual(game.state.timeRemaining, null, "Level 1 should have no timer");

    game.loadLevel(1); // Level 2: 65s
    assertEqual(game.state.timeRemaining, 65, "Level 2 should start with 65s");
    game.update(1.0);
    assert(game.state.timeRemaining < 65 && game.state.timeRemaining >= 63.9, "Timer should count down while playing");

    const frozenTime = game.state.timeRemaining;
    game.pauseGame();
    game.update(5.0);
    assertEqual(game.state.timeRemaining, frozenTime, "Timer must freeze while paused");

    game.resumeGame();
    game.state.timeRemaining = 0.2;
    game.update(0.5);
    assertEqual(game.state.timeRemaining, 0, "Timer should clamp at 0");
    assertEqual(game.state.mode, "lost", "Running out of time should lose the level");
  });

  runTest("Restart resets attempt state while preserving saved campaign progress", () => {
    game.applySavedProgress({
      unlockedLevel: 4,
      clearedLevels: { 1: true, 2: true, 3: true },
      bestScores: { 1: 800, 2: 1000, 3: 1200 },
      muted: true
    });
    game.loadLevel(2); // Level 3
    game.state.score = 500;
    game.state.cleared = 5;
    game.state.lives = 1;
    game.state.cannon.x = 180;
    game.state.timeRemaining = 12;
    game.state.targets = [{ x: 200, y: 120, radius: 22, speed: 50, paintKey: "red", wrongHitFlash: 0 }];
    game.state.projectiles = [{ x: 200, y: 300, vy: -500, radius: 10, paintKey: "red" }];

    game.restartAttempt();

    assertEqual(game.state.score, 0, "Score should reset to 0");
    assertEqual(game.state.cleared, 0, "Cleared count should reset to 0");
    assertEqual(game.state.lives, 3, "Lives should reset to 3");
    assertEqual(game.state.cannon.x, game.CANVAS_WIDTH / 2, "Cannon should recenter");
    assertEqual(game.state.timeRemaining, 65, "Timer should reset to level timeLimit");
    assertEqual(game.state.targets.length, 0, "Targets should clear");
    assertEqual(game.state.projectiles.length, 0, "Projectiles should clear");
    assertEqual(game.state.unlockedLevel, 4, "Unlocked level progress should remain");
    assertEqual(game.state.clearedLevels[2], true, "Cleared levels should remain");
    assertEqual(game.state.bestScores[2], 1000, "Best scores should remain");
    assertEqual(game.state.muted, true, "Mute preference should remain");
  });

  runTest("Save and load round-trips unlocks, cleared levels, best scores, and mute state", () => {
    const store = createMemoryStorage();
    game.applySavedProgress({
      unlockedLevel: 5,
      clearedLevels: { 1: true, 2: true, 3: true, 4: true },
      bestScores: { 1: 800, 4: 1400 },
      muted: true
    });
    assert(game.saveProgress(store), "saveProgress should succeed");

    const loaded = game.loadProgress(store);
    assertEqual(loaded.unlockedLevel, 5, "Unlocked level should persist");
    assertEqual(loaded.clearedLevels[4], true, "Cleared level should persist");
    assertEqual(loaded.bestScores[4], 1400, "Best score should persist");
    assertEqual(loaded.muted, true, "Muted preference should persist");

    store.setItem(game.STORAGE_KEY, "{bad json");
    const fallback = game.loadProgress(store);
    assertEqual(fallback.unlockedLevel, 1, "Corrupt save should fall back to Level 1");
    assertEqual(fallback.muted, false, "Corrupt save should fall back to unmuted");
  });

  runTest("All eight levels have valid goals, reachable lanes, and fair blocker openings", () => {
    assertEqual(levels.length, 8, "Campaign must have exactly 8 levels");
    const expectedNames = [
      "Training Bay",
      "Moving Walls",
      "Color Shuffle",
      "Double Lane",
      "Wave Break",
      "Gate Timing",
      "Paint Rush",
      "Final Splash"
    ];

    levels.forEach((level, idx) => {
      assertEqual(level.id, idx + 1, `Level ${idx + 1} id mismatch`);
      assertEqual(level.name, expectedNames[idx], `Level ${idx + 1} name mismatch`);
      assert(level.goal >= 8, `${level.name} should have a valid target goal`);

      game.LANES.forEach((laneX) => {
        assert(
          laneX >= game.CANNON_MARGIN && laneX <= game.CANVAS_WIDTH - game.CANNON_MARGIN,
          `Lane X=${laneX} must be reachable by cannon`
        );
      });

      if (Array.isArray(level.blockers)) {
        level.blockers.forEach((blocker) => {
          const travelSpan = blocker.maxX - blocker.minX;
          assert(travelSpan >= 200, `${level.name} blocker must move across playfield leaving openings`);
          assert(blocker.width <= 180, `${level.name} blocker must not seal off the playfield`);
        });
      }
    });
  });

  const passedCount = results.filter((r) => r.passed).length;
  const failedCount = results.length - passedCount;
  window.__TEST_RESULTS__ = { total: results.length, passed: passedCount, failed: failedCount, results };

  const summaryEl = document.getElementById("test-summary");
  const listEl = document.getElementById("test-list");

  if (summaryEl) {
    summaryEl.textContent = `${passedCount} / ${results.length} tests passed${failedCount > 0 ? ` (${failedCount} failed)` : ""}`;
    summaryEl.className = `summary ${failedCount === 0 ? "summary--pass" : "summary--fail"}`;
  }

  if (listEl) {
    results.forEach((result) => {
      const li = document.createElement("li");
      li.innerHTML = result.passed
        ? `<span class="pass">PASS</span> — ${result.name}`
        : `<span class="fail">FAIL</span> — ${result.name}: ${result.error}`;
      listEl.appendChild(li);
    });
  }

  document.title = failedCount === 0 ? `PASS (${passedCount}/${results.length}) - Color Cannon Tests` : `FAIL (${failedCount}) - Color Cannon Tests`;
})();
