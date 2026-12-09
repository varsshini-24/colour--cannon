(function () {
  "use strict";

  const CANVAS_WIDTH = 800;
  const CANVAS_HEIGHT = 540;
  const DANGER_LINE_Y = 448;
  const CANNON_MARGIN = 46;

  const canvas = document.getElementById("game-canvas");
  const ctx = canvas ? canvas.getContext("2d") : null;

  const input = {
    left: false,
    right: false
  };

  const state = {
    mode: "playing",
    lastTimestamp: 0,
    elapsed: 0,
    cannon: {
      x: CANVAS_WIDTH / 2,
      y: CANVAS_HEIGHT - 44,
      width: 64,
      height: 30,
      speed: 390
    }
  };

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function handleKeyDown(event) {
    const key = event.key.toLowerCase();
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
    }
  }

  function handleKeyUp(event) {
    const key = event.key.toLowerCase();
    if (key === "arrowleft" || key === "a") {
      input.left = false;
    } else if (key === "arrowright" || key === "d") {
      input.right = false;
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

  function update(dt) {
    state.elapsed += dt;
    updateCannon(dt);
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
    context.fillStyle = "rgba(239, 68, 68, 0.08)";
    context.fillRect(0, DANGER_LINE_Y, CANVAS_WIDTH, CANVAS_HEIGHT - DANGER_LINE_Y);

    // Danger line
    context.save();
    context.strokeStyle = "rgba(248, 113, 113, 0.7)";
    context.lineWidth = 2;
    context.setLineDash([10, 8]);
    context.beginPath();
    context.moveTo(0, DANGER_LINE_Y);
    context.lineTo(CANVAS_WIDTH, DANGER_LINE_Y);
    context.stroke();
    context.restore();
  }

  function drawCannon(context) {
    const { x, y, width, height } = state.cannon;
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

    // Barrel tip rim
    context.fillStyle = "#94a3b8";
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

    context.restore();
  }

  function render() {
    if (!ctx) {
      return;
    }
    drawPlayfield(ctx);
    drawCannon(ctx);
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
    render();
    window.requestAnimationFrame(tick);
  }

  init();
})();
