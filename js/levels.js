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
    },
    {
      id: 2,
      name: "Moving Walls",
      description: "Time your shots past a sliding barrier that absorbs projectiles.",
      goal: 10,
      timeLimit: 65,
      spawnMode: "single",
      spawnInterval: 2.0,
      targetSpeed: 56,
      lanes: [0, 3, 1, 4, 2],
      colorPattern: ["red", "blue", "yellow", "blue", "red", "yellow"],
      blockers: [
        {
          x: 400,
          y: 278,
          width: 160,
          height: 18,
          minX: 170,
          maxX: 630,
          speed: 135,
          direction: 1
        }
      ],
      tutorialHints: []
    },
    {
      id: 3,
      name: "Color Shuffle",
      description: "Targets alternate across lanes and mix colors frequently. Switch fast and line up each shot.",
      goal: 12,
      timeLimit: 65,
      spawnMode: "single",
      spawnInterval: 1.85,
      targetSpeed: 60,
      lanes: [0, 4, 1, 3, 2, 4, 0, 2, 3, 1],
      colorPattern: [
        "red", "yellow", "blue", "red", "blue", "yellow",
        "blue", "red", "yellow", "blue", "yellow", "red"
      ],
      blockers: [],
      tutorialHints: []
    },
    {
      id: 4,
      name: "Double Lane",
      description: "Staggered pairs drop in two lanes with breathing room to clear both.",
      goal: 14,
      timeLimit: 70,
      spawnMode: "staggered_pair",
      spawnInterval: 2.75,
      pairStaggerY: 58,
      targetSpeed: 54,
      lanePairs: [
        [0, 3],
        [1, 4],
        [2, 0],
        [3, 1],
        [4, 2]
      ],
      colorPattern: ["red", "blue", "yellow", "red", "blue", "yellow", "yellow", "blue"],
      blockers: [],
      tutorialHints: []
    }
  ];

  globalScope.COLOR_CANNON_LEVELS = LEVELS;

  if (typeof module !== "undefined" && module.exports) {
    module.exports = LEVELS;
  }
})(typeof window !== "undefined" ? window : globalThis);
