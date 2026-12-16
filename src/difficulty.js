// All difficulty tuning lives here. The multipliers scale the base enemy
// values in enemies.js; below 1 is easier (except fireInterval, where higher
// means enemies shoot less often).
export const DIFFICULTY = {
  // Player
  startHp: 4,
  startEmp: 2,
  hitInvuln: 2.1,          // seconds of safety after losing hull
  shieldInvuln: 1.4,       // seconds of safety after a shield hit

  // Enemies
  enemyHp: 0.7,
  bossHp: 0.65,
  enemySpeed: 0.85,
  bulletSpeed: 0.8,
  fireInterval: 1.5,
  heavyDamageFromStage: 3, // before this stage every hit costs 1 hull
  hpPerStage: 0.4,
  speedPerStage: 0.12,

  // Power-up drop chance
  dropChance: 0.14,
  cruiserDropChance: 0.8,

  // Seconds between waves
  waveGap: 4.2,
  waveGapPerStage: 0.25,
  waveGapMin: 2.9
};

// Two supply carriers per stage guarantee at least two upgrades before the boss
export const WAVE_SCRIPT = [
  'sine_scouts',
  'supply_carrier',
  'v_strikers',
  'turret_gauntlet',
  'pincer_rush',
  'supply_carrier',
  'heavy_cruiser'
];
