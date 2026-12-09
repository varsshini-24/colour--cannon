(function () {
  "use strict";

  const CANVAS_WIDTH = 800;
  const CANVAS_HEIGHT = 540;
  const DANGER_LINE_Y = 448;

  const canvas = document.getElementById("game-canvas");
  const ctx = canvas ? canvas.getContext("2d") : null;

  const state = {
    mode: "playing",
    lastTimestamp: 0,
    elapsed: 0
  };

  function update(dt) {
    state.elapsed += dt;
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

  function render() {
    if (!ctx) {
      return;
    }
    drawPlayfield(ctx);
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
    render();
    window.requestAnimationFrame(tick);
  }

  init();
})();
