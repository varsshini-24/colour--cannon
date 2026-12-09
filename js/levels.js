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
    },
    {
      id: 5,
      name: "Wave Break",
      description: "Short bursts of targets with a breather between each incoming wave.",
      goal: 15,
      timeLimit: 75,
      spawnMode: "waves",
      targetSpeed: 58,
      lanes: [1, 3, 0, 4, 2],
      colorPattern: ["red", "red", "blue", "yellow", "blue", "yellow", "red", "yellow", "blue"],
      waves: [
        { bursts: 4, interval: 1.35, speed: 56, mode: "single", breakAfter: 3.0 },
        { bursts: 5, interval: 1.25, speed: 58, mode: "single", breakAfter: 3.0 },
        { bursts: 6, interval: 1.2, speed: 60, mode: "single", breakAfter: 2.8 },
        { bursts: 5, interval: 1.2, speed: 60, mode: "single", breakAfter: 2.6 }
      ],
      blockers: [],
      tutorialHints: []
    },
    {
      id: 6,
      name: "Gate Timing",
      description: "Two sliding gates move in opposite directions, opening clean lanes for your shots.",
      goal: 16,
      timeLimit: 80,
      spawnMode: "single",
      spawnInterval: 1.85,
      targetSpeed: 58,
      lanes: [0, 4, 2, 1, 3, 2],
      colorPattern: ["blue", "red", "yellow", "red", "yellow", "blue", "yellow", "blue", "red"],
      blockers: [
        {
          x: 200,
          y: 230,
          width: 150,
          height: 18,
          minX: 150,
          maxX: 650,
          speed: 145,
          direction: 1
        },
        {
          x: 600,
          y: 318,
          width: 150,
          height: 18,
          minX: 150,
          maxX: 650,
          speed: 145,
          direction: -1
        }
      ],
      tutorialHints: []
    },
    {
      id: 7,
      name: "Paint Rush",
      description: "Quicker mixed-color waves keep your fingers moving between all three paints.",
      goal: 18,
      timeLimit: 85,
      spawnMode: "waves",
      targetSpeed: 62,
      lanes: [0, 3, 1, 4, 2, 0, 4, 2],
      colorPattern: [
        "red", "blue", "yellow", "blue", "red", "yellow",
        "yellow", "red", "blue", "red", "yellow", "blue"
      ],
      waves: [
        { bursts: 5, interval: 1.25, speed: 60, mode: "single", breakAfter: 2.6 },
        { bursts: 6, interval: 1.15, speed: 63, mode: "single", breakAfter: 2.5 },
        { bursts: 6, interval: 1.1, speed: 65, mode: "single", breakAfter: 2.4 },
        { bursts: 6, interval: 1.1, speed: 66, mode: "single", breakAfter: 2.3 }
      ],
      blockers: [],
      tutorialHints: []
    },
    {
      id: 8,
      name: "Final Splash",
      description: "Staggered pairs, mixed-color waves, and a moving wall build toward a fast finale.",
      goal: 20,
      timeLimit: 90,
      spawnMode: "waves",
      pairStaggerY: 58,
      targetSpeed: 58,
      lanes: [0, 3, 1, 4, 2],
      lanePairs: [
        [0, 3],
        [4, 1],
        [2, 0],
        [3, 1]
      ],
      colorPattern: [
        "red", "blue", "yellow", "blue", "red", "yellow",
        "yellow", "red", "blue", "red", "yellow", "blue"
      ],
      waves: [
        { bursts: 4, interval: 1.5, speed: 54, mode: "single", breakAfter: 2.8 },
        { bursts: 3, interval: 2.45, speed: 56, mode: "staggered_pair", breakAfter: 2.8 },
        { bursts: 5, interval: 1.2, speed: 60, mode: "single", breakAfter: 2.5 },
        { bursts: 4, interval: 2.15, speed: 62, mode: "staggered_pair", breakAfter: 2.4 }
      ],
      blockers: [
        {
          x: 400,
          y: 266,
          width: 145,
          height: 18,
          minX: 165,
          maxX: 635,
          speed: 140,
          direction: 1
        }
      ],
      tutorialHints: []
    }
  ];

  globalScope.COLOR_CANNON_LEVELS = LEVELS;

  if (typeof module !== "undefined" && module.exports) {
    module.exports = LEVELS;
  }
})(typeof window !== "undefined" ? window : globalThis);
