(function (globalScope) {
  "use strict";

  const LEVELS = [
    {
      id: 1,
      name: "Training Bay",
      description: "Slow, widely spaced targets with no timer. Learn movement, paint switching, and firing.",
      goal: 8,
      timeLimit: null,
      spawnMode: "single",
      spawnInterval: 2.35,
      targetSpeed: 48,
      lanes: [0, 2, 4, 1, 3],
      colorPattern: ["red", "red", "blue", "blue", "yellow", "yellow", "red", "blue", "yellow", "red", "blue"],
      blockers: [],
      tutorialHints: [
        "Move with Left/Right Arrows or A/D",
        "Switch paint: 1 Red Circle • 2 Blue Square • 3 Yellow Triangle",
        "Press Space to fire matching paint!"
      ]
    }
  ];

  globalScope.COLOR_CANNON_LEVELS = LEVELS;

  if (typeof module !== "undefined" && module.exports) {
    module.exports = LEVELS;
  }
})(typeof window !== "undefined" ? window : globalThis);
