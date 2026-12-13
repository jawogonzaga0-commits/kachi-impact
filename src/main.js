import * as THREE from 'three';
import './style.css';
import { createSoundEngine } from './audio.js';
import { createEnemyManager } from './enemies.js';
import { createPlayerShip } from './player.js';
import { createPowerupManager } from './powerups.js';
import { createVfxSystem } from './vfx.js';
import { createWeaponSystem } from './weapons.js';
import { createTrenchWorld } from './world.js';
import {
  fetchRecentRuns,
  fetchTopScores,
  getClientId,
  getSavedPlayerName,
  isLeaderboardEnabled,
  sanitizePlayerName,
  savePlayerName,
  submitSortieScore
} from './leaderboard.js';

const BEST_SCORE_KEY = 'kachi_impact_best_score';

// DOM refs
const container = document.getElementById('game-container');
const flashLayer = document.getElementById('flash-layer');
const popupLayer = document.getElementById('popup-layer');

const hud = document.getElementById('hud');
const hudHp = document.getElementById('hud-hp');
const hudShield = document.getElementById('hud-shield');
const hudEmp = document.getElementById('hud-emp');
const btnEmp = document.getElementById('btn-emp');
const chipGpu = document.getElementById('chip-gpu');
const chipCpu = document.getElementById('chip-cpu');
const chipRam = document.getElementById('chip-ram');
const hudStage = document.getElementById('hud-stage');
const overdriveWrap = document.getElementById('overdrive-bar-wrap');
const overdriveFill = document.getElementById('overdrive-bar-fill');
const bossBarWrap = document.getElementById('boss-bar-wrap');
const bossNameEl = document.getElementById('boss-name');
const bossBarFill = document.getElementById('boss-bar-fill');
const hudScore = document.getElementById('hud-score');
const hudBest = document.getElementById('hud-best');
const btnAutofire = document.getElementById('btn-autofire');
const btnSound = document.getElementById('btn-sound');
const iconSoundOn = document.getElementById('icon-sound-on');
const iconSoundOff = document.getElementById('icon-sound-off');
const btnPause = document.getElementById('btn-pause');

const bannerOverlay = document.getElementById('banner-overlay');
const bannerEyebrow = document.getElementById('banner-eyebrow');
const bannerTitle = document.getElementById('banner-title');

const loadingOverlay = document.getElementById('loading-overlay');
const loadingStatus = document.getElementById('loading-status');
const startOverlay = document.getElementById('start-overlay');
const startBestRow = document.getElementById('start-best-row');
const startBestValue = document.getElementById('start-best-value');
const btnStart = document.getElementById('btn-start');

const pauseOverlay = document.getElementById('pause-overlay');
const btnResume = document.getElementById('btn-resume');
const btnRestartPause = document.getElementById('btn-restart-pause');

const gameoverOverlay = document.getElementById('gameover-overlay');
const newBestTag = document.getElementById('new-best-tag');
const finalScoreEl = document.getElementById('final-score');
const finalStageEl = document.getElementById('final-stage');
const finalKillsEl = document.getElementById('final-kills');
const finalPartsEl = document.getElementById('final-parts');
const btnRestart = document.getElementById('btn-restart');

// Leaderboard DOM refs
const startLbSection = document.getElementById('start-lb-section');
const startPlayerNameInput = document.getElementById('start-player-name');
const btnOpenLbStart = document.getElementById('btn-open-lb-start');
const startLbList = document.getElementById('start-lb-list');

const gameoverLbPanel = document.getElementById('gameover-lb-panel');
const gameoverSubmitForm = document.getElementById('gameover-submit-form');
const gameoverPlayerNameInput = document.getElementById('gameover-player-name');
const btnSubmitScore = document.getElementById('btn-submit-score');
const gameoverLbStatus = document.getElementById('gameover-lb-status');
const btnOpenLbGameover = document.getElementById('btn-open-lb-gameover');
const gameoverLbList = document.getElementById('gameover-lb-list');

const leaderboardOverlay = document.getElementById('leaderboard-overlay');
const btnCloseLb = document.getElementById('btn-close-lb');
const btnBackLb = document.getElementById('btn-back-lb');
const btnRefreshLb = document.getElementById('btn-refresh-lb');
const lbScopeGlobalBtn = document.getElementById('lb-scope-global');
const lbScopeMineBtn = document.getElementById('lb-scope-mine');
const lbModalList = document.getElementById('lb-modal-list');

const sound = createSoundEngine();

// Three.js Renderer + 2.5D Horizontal Shmup Camera
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;
renderer.outputColorSpace = THREE.SRGBColorSpace;
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();

const CAMERA_Z = 21.5;
const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.5, 120);
camera.position.set(0, 0, CAMERA_Z);
camera.lookAt(0, 0, 0);

// Rich sci-fi arcade lighting (warm key + cool cyan rim + deep violet ambient)
scene.add(new THREE.HemisphereLight(0xf3e8ff, 0x2e1065, 1.35));

const keyLight = new THREE.DirectionalLight(0xfff5e4, 2.0);
keyLight.position.set(8, 12, 16);
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.15);
rimLight.position.set(-10, -6, 9);
scene.add(rimLight);

const warmRim = new THREE.DirectionalLight(0xf97316, 0.75);
warmRim.position.set(-6, 5, -4);
scene.add(warmRim);

// Core subsystems
const world = createTrenchWorld(scene);
const vfx = createVfxSystem(scene);
const weapons = createWeaponSystem(scene, vfx);
const powerups = createPowerupManager(scene, vfx);
const enemies = createEnemyManager(scene, vfx, weapons, powerups, sound);

let player = null;

// Dynamic playable horizontal bounds computed from camera frustum at Z=0
const bounds = { left: -13.5, right: 13.5 };
function updateCameraBounds() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);

  const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * CAMERA_Z;
  const halfW = halfH * camera.aspect;
  bounds.left = -Math.max(9.5, halfW - 0.35);
  bounds.right = Math.max(9.5, halfW - 0.35);
}
updateCameraBounds();

// Game State
let gameState = 'loading'; // 'loading' | 'menu' | 'playing' | 'paused' | 'gameover'
let score = 0;
let bestScore = Number(localStorage.getItem(BEST_SCORE_KEY) || 0);
let stage = 1;
let hp = 3;
const MAX_HP = 5;
let weaponLevel = 1;  // GPU Spread (1..4)
let fireRateLevel = 1; // CPU Overclock (1..4)
let speedLevel = 0;    // SSD Boost (0..4)
let empCharges = 1;    // PSU Supercapacitor
let enemiesDestroyed = 0;
let partsCollected = 0;
let autoFire = true;

let fireTimer = 0;
let screenShake = 0;
let bannerTimer = 0;

// Leaderboard state
const clientId = getClientId();
let leaderboardOpen = false;
let lbModalScope = 'global';
let startLbReqId = 0;
let gameoverLbReqId = 0;
let modalLbReqId = 0;
let sortieSubmitToken = 0;
let lastSortieSummary = null;
let lastSubmittedEntryId = null;
let isSubmittingScore = false;

// Hardcore 8-wave Stage Director (only 1 guarded Supply Carrier per stage!)
const WAVE_SCRIPT = [
  'sine_scouts',
  'v_strikers',
  'turret_gauntlet',
  'pincer_rush',
  'supply_carrier',
  'heavy_cruiser',
  'turret_gauntlet',
  'double_cruiser'
];
let waveIndex = 0;
let waveTimer = 1.2;
let bossPending = false;
let bossWarningTimer = 0;
let stageClearTimer = 0;

// Input state
const input = {
  up: false,
  down: false,
  left: false,
  right: false,
  fire: false,
  pointerActive: false,
  pointerWorld: new THREE.Vector3()
};

const _proj = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();
const _playPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);

function spawnWorldPopup(worldPos, text, { color = '#fde047', isComponent = false } = {}) {
  _proj.copy(worldPos).project(camera);
  if (_proj.z > 1) return;
  const sx = (_proj.x * 0.5 + 0.5) * window.innerWidth;
  const sy = (-_proj.y * 0.5 + 0.5) * window.innerHeight;

  const el = document.createElement('div');
  el.className = isComponent ? 'world-popup component' : 'world-popup';
  el.textContent = text;
  el.style.color = color;
  el.style.left = `${sx}px`;
  el.style.top = `${sy}px`;
  popupLayer.appendChild(el);
  setTimeout(() => el.remove(), 920);
}

function triggerScreenFlash(isDamage = false) {
  flashLayer.classList.toggle('damage', isDamage);
  flashLayer.classList.add('active');
  requestAnimationFrame(() => {
    requestAnimationFrame(() => flashLayer.classList.remove('active'));
  });
}

function showBanner(eyebrow, title, duration = 2.4, isClear = false) {
  bannerEyebrow.textContent = eyebrow;
  bannerTitle.textContent = title;
  bannerOverlay.classList.toggle('clear', isClear);
  bannerOverlay.classList.remove('hidden');
  bannerTimer = duration;
}

function syncHUD() {
  hudScore.textContent = score.toLocaleString();
  hudBest.textContent = Math.max(bestScore, score).toLocaleString();

  // Hull pips
  hudHp.replaceChildren();
  for (let i = 0; i < MAX_HP; i++) {
    const pip = document.createElement('span');
    pip.className = `pip${i < hp ? ' hp-on' : ''}`;
    hudHp.appendChild(pip);
  }

  // Shield pips
  const sh = player ? player.getShieldPips() : 0;
  hudShield.replaceChildren();
  for (let i = 0; i < 3; i++) {
    const pip = document.createElement('span');
    pip.className = `pip${i < sh ? ' shield-on' : ''}`;
    hudShield.appendChild(pip);
  }

  hudEmp.textContent = String(empCharges);
  btnEmp.classList.toggle('empty', empCharges <= 0);

  chipGpu.textContent = `GPU Lv.${weaponLevel}`;
  chipCpu.textContent = `CPU Lv.${fireRateLevel}`;
  chipRam.textContent = `RAM ×${player ? player.getDroneCount() : 0}`;

  const pal = world.getStagePalette(stage);
  hudStage.textContent = `STAGE ${stage} · ${pal.name}`;

  if (player && player.isOverdrive()) {
    overdriveWrap.classList.remove('hidden');
    const pct = Math.min(100, (player.getOverdriveRemaining() / 7.5) * 100);
    overdriveFill.style.width = `${pct}%`;
  } else {
    overdriveWrap.classList.add('hidden');
  }

  const boss = enemies.getActiveBoss();
  if (boss) {
    bossBarWrap.classList.remove('hidden');
    bossNameEl.textContent = boss.bossName || 'STAGE BOSS';
    bossBarFill.style.width = `${Math.max(0, (boss.hp / boss.maxHp) * 100)}%`;
  } else {
    bossBarWrap.classList.add('hidden');
  }
}

function updateStartBestDisplay() {
  if (bestScore > 0) {
    startBestRow.classList.remove('hidden');
    startBestValue.textContent = bestScore.toLocaleString();
  } else {
    startBestRow.classList.add('hidden');
  }
}

function formatRelativeTime(iso) {
  if (!iso) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 45) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function renderLeaderboardRows(containerEl, rows, { scope = 'global', highlightEntryId = null, emptyMessage = 'No sorties posted yet — claim #1!' } = {}) {
  containerEl.replaceChildren();
  if (!rows || rows.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'lb-empty';
    empty.textContent = emptyMessage;
    containerEl.appendChild(empty);
    return;
  }

  rows.forEach((row, idx) => {
    const el = document.createElement('div');
    const isMine = Boolean(clientId && row.client_id && row.client_id === clientId);
    const isFresh = Boolean(highlightEntryId && row.id === highlightEntryId);
    el.className = `lb-row${isMine ? ' is-mine' : ''}${isFresh ? ' is-fresh' : ''}`;

    const rankEl = document.createElement('span');
    if (scope === 'global') {
      const rankNum = idx + 1;
      rankEl.className = `lb-rank${rankNum <= 3 ? ` rank-${rankNum}` : ''}`;
      rankEl.textContent = `#${rankNum}`;
    } else {
      rankEl.className = 'lb-rank';
      rankEl.textContent = formatRelativeTime(row.created_at);
    }

    const nameWrap = document.createElement('div');
    nameWrap.className = 'lb-name-wrap';

    const nameEl = document.createElement('span');
    nameEl.className = 'lb-name';
    nameEl.textContent = row.player_name;
    nameWrap.appendChild(nameEl);

    if (isMine && scope === 'global') {
      const chip = document.createElement('span');
      chip.className = 'lb-you-chip';
      chip.textContent = 'YOU';
      nameWrap.appendChild(chip);
    }

    const metaEl = document.createElement('span');
    metaEl.className = 'lb-meta';
    metaEl.textContent = `STG ${row.stage || 1} · ${row.kills || 0}K`;

    const scoreEl = document.createElement('span');
    scoreEl.className = 'lb-score';
    scoreEl.textContent = Number(row.score || 0).toLocaleString();

    el.append(rankEl, nameWrap, metaEl, scoreEl);
    containerEl.appendChild(el);
  });
}

function setGameOverStatus(message, { variant = 'ok', retryName = null } = {}) {
  gameoverLbStatus.replaceChildren();
  gameoverLbStatus.className = `lb-status${variant === 'error' ? ' error' : variant === 'pending' ? ' pending' : ''}`;
  const span = document.createElement('span');
  span.textContent = message;
  gameoverLbStatus.appendChild(span);

  if (retryName) {
    const retryBtn = document.createElement('button');
    retryBtn.type = 'button';
    retryBtn.className = 'lb-retry-btn';
    retryBtn.textContent = 'Retry';
    retryBtn.addEventListener('click', () => submitLastSortie(retryName));
    gameoverLbStatus.appendChild(retryBtn);
  }
  gameoverLbStatus.classList.remove('hidden');
}

async function refreshStartLeaderboard() {
  if (!isLeaderboardEnabled()) return;
  const reqId = ++startLbReqId;
  const { rows, error } = await fetchTopScores(3);
  if (reqId !== startLbReqId) return;
  if (error) {
    renderLeaderboardRows(startLbList, [], { emptyMessage: 'Unable to reach leaderboard.' });
    return;
  }
  renderLeaderboardRows(startLbList, rows, {
    scope: 'global',
    emptyMessage: 'No ace pilots yet — launch and claim #1!'
  });
}

async function refreshGameOverLeaderboard(highlightId = lastSubmittedEntryId) {
  if (!isLeaderboardEnabled()) return;
  const reqId = ++gameoverLbReqId;
  const { rows, error } = await fetchTopScores(5);
  if (reqId !== gameoverLbReqId) return;
  if (error) {
    renderLeaderboardRows(gameoverLbList, [], { emptyMessage: 'Unable to load scores.' });
    return;
  }
  renderLeaderboardRows(gameoverLbList, rows, {
    scope: 'global',
    highlightEntryId: highlightId,
    emptyMessage: 'No sorties posted yet — post yours!'
  });
}

async function submitLastSortie(rawName) {
  if (!isLeaderboardEnabled() || !lastSortieSummary || isSubmittingScore) return;
  const cleanName = sanitizePlayerName(rawName);
  if (!cleanName) {
    gameoverSubmitForm.classList.remove('hidden');
    setGameOverStatus('Enter a callsign (1–20 chars) to post your score.', { variant: 'error' });
    gameoverPlayerNameInput.focus();
    return;
  }

  const token = sortieSubmitToken;
  const sortie = { ...lastSortieSummary };
  isSubmittingScore = true;
  btnSubmitScore.disabled = true;
  gameoverSubmitForm.classList.add('hidden');
  setGameOverStatus('Uploading sortie to Global Leaderboard...', { variant: 'pending' });

  savePlayerName(cleanName);
  startPlayerNameInput.value = cleanName;
  gameoverPlayerNameInput.value = cleanName;

  const { entry, rank, error } = await submitSortieScore({
    playerName: cleanName,
    score: sortie.score,
    stage: sortie.stage,
    kills: sortie.kills,
    parts: sortie.parts
  });

  if (token !== sortieSubmitToken) {
    isSubmittingScore = false;
    btnSubmitScore.disabled = false;
    return;
  }

  isSubmittingScore = false;
  btnSubmitScore.disabled = false;

  if (error || !entry) {
    setGameOverStatus(`Could not save sortie: ${error || 'Network error'}`, {
      variant: 'error',
      retryName: cleanName
    });
    return;
  }

  lastSubmittedEntryId = entry.id;
  const rankText = typeof rank === 'number' ? ` · Global Rank #${rank}` : '';
  setGameOverStatus(`Saved as ${entry.player_name}${rankText}`, { variant: 'ok' });
  refreshGameOverLeaderboard(entry.id);
  refreshStartLeaderboard();
}

function updateLeaderboardModalTabs() {
  const isGlobal = lbModalScope === 'global';
  lbScopeGlobalBtn.classList.toggle('active', isGlobal);
  lbScopeGlobalBtn.setAttribute('aria-selected', String(isGlobal));
  lbScopeMineBtn.classList.toggle('active', !isGlobal);
  lbScopeMineBtn.setAttribute('aria-selected', String(!isGlobal));
}

async function refreshLeaderboardModal() {
  if (!isLeaderboardEnabled()) return;
  const reqId = ++modalLbReqId;
  lbModalList.replaceChildren();
  const loading = document.createElement('div');
  loading.className = 'lb-empty';
  loading.textContent = 'Loading rankings...';
  lbModalList.appendChild(loading);

  const scope = lbModalScope;
  const result = scope === 'global' ? await fetchTopScores(10) : await fetchRecentRuns(10);
  if (reqId !== modalLbReqId) return;
  if (result.error) {
    renderLeaderboardRows(lbModalList, [], { emptyMessage: `Error: ${result.error}` });
    return;
  }

  renderLeaderboardRows(lbModalList, result.rows, {
    scope,
    highlightEntryId: lastSubmittedEntryId,
    emptyMessage:
      scope === 'global'
        ? 'No sorties posted yet — launch and claim #1!'
        : 'No sorties posted from this device yet.'
  });
}

function openLeaderboardModal(scope = 'global') {
  if (!isLeaderboardEnabled()) return;
  lbModalScope = scope;
  leaderboardOpen = true;
  startOverlay.classList.add('hidden');
  gameoverOverlay.classList.add('hidden');
  leaderboardOverlay.classList.remove('hidden');
  updateLeaderboardModalTabs();
  refreshLeaderboardModal();
}

function closeLeaderboardModal() {
  if (!leaderboardOpen) return;
  leaderboardOpen = false;
  leaderboardOverlay.classList.add('hidden');
  if (gameState === 'menu') {
    startOverlay.classList.remove('hidden');
  } else if (gameState === 'gameover') {
    gameoverOverlay.classList.remove('hidden');
  }
}

function getPlayerStatsSnapshot() {
  return {
    hp,
    maxHp: MAX_HP,
    weaponLevel,
    fireRateLevel,
    shield: player ? player.getShieldPips() : 0,
    droneCount: player ? player.getDroneCount() : 0
  };
}

function addScore(pts, pos = null) {
  const mult = player && player.isOverdrive() ? 2 : 1;
  const gained = pts * mult;
  score += gained;
  if (score > bestScore) {
    bestScore = score;
    localStorage.setItem(BEST_SCORE_KEY, String(bestScore));
  }
  if (pos && gained >= 250) {
    spawnWorldPopup(pos, `+${gained.toLocaleString()}`, { color: '#fef08a' });
  }
}

function applyComponentPowerup(item) {
  partsCollected++;
  sound.playPowerup();
  addScore(250);

  let label = `${item.def.name} · ${item.def.effect}`;

  if (item.type === 'gpu') {
    if (weaponLevel < 4) {
      weaponLevel++;
      label = `RTX GPU · SPREAD Lv.${weaponLevel}!`;
    } else {
      addScore(500);
      label = 'RTX GPU MAX · +500 PTS!';
    }
  } else if (item.type === 'cpu') {
    if (fireRateLevel < 4) {
      fireRateLevel++;
      label = `OVERCLOCK CPU · RATE Lv.${fireRateLevel}!`;
    } else {
      addScore(500);
      label = 'CPU MAX CLOCK · +500 PTS!';
    }
  } else if (item.type === 'ram') {
    const cur = player.getDroneCount();
    if (cur < 2) {
      player.setDroneCount(cur + 1);
      label = `DDR5 RAM · WINGMAN DRONE ×${cur + 1}!`;
    } else {
      player.setShieldPips(player.getShieldPips() + 1);
      addScore(400);
      label = 'DDR5 DUAL CHANNEL · +SHIELD!';
    }
  } else if (item.type === 'ssd') {
    speedLevel = Math.min(4, speedLevel + 1);
    player.setSpeedBoost(speedLevel);
    player.setShieldPips(player.getShieldPips() + 1);
    label = 'NVMe SSD · TURBO + SHIELD!';
  } else if (item.type === 'psu') {
    empCharges = Math.min(5, empCharges + 1);
    label = `1000W PSU · EMP NOVA ×${empCharges}!`;
  } else if (item.type === 'cooler') {
    if (hp < MAX_HP) {
      hp++;
      label = 'AIO COOLER · +1 HULL + CRYO SHIELD!';
    } else {
      addScore(500);
      label = 'AIO COOLER · CRYO INVULN +500!';
    }
    player.setInvulnerable(2.6);
  } else if (item.type === 'mobo') {
    player.triggerOverdrive(7.5);
    label = 'ATX MOTHERBOARD · FULL RIG OVERDRIVE!';
  }

  spawnWorldPopup(item.mesh.position, label, { color: item.def.cssColor, isComponent: true });
  syncHUD();
}

function triggerEmpSpecial() {
  if (gameState !== 'playing' || !player || empCharges <= 0) return;
  empCharges--;
  sound.playSpecial();
  triggerScreenFlash();
  screenShake = 0.65;
  vfx.spawnEmpWave(player.pos);
  weapons.clearEnemyBullets(true);

  const stats = getPlayerStatsSnapshot();
  for (const e of [...enemies.enemies]) {
    if (e.dead) continue;
    enemies.damageEnemy(e, 22, e.pos, stats, handleEnemyKilled);
  }

  spawnWorldPopup(player.pos, '⚡ PSU EMP NOVA!', { color: '#facc15', isComponent: true });
  syncHUD();
}

function handleEnemyKilled(enemy) {
  enemiesDestroyed++;
  addScore(enemy.score, enemy.pos);

  if (enemy.kind === 'boss') {
    screenShake = 0.95;
    triggerScreenFlash();
    sound.playStageClear();
    showBanner(`STAGE ${stage} CLEARED!`, 'BOSS DESTROYED · NEXT SECTOR', 2.8, true);
    stageClearTimer = 3.2;
  } else if (enemy.kind === 'cruiser') {
    screenShake = Math.max(screenShake, 0.35);
  }
  syncHUD();
}

function damagePlayer(hitPos, amount = 1) {
  if (!player || player.isInvulnerable() || gameState !== 'playing') return;

  const incoming = Math.max(1, Math.round(amount));
  let remaining = incoming;
  const sh = player.getShieldPips();

  if (sh > 0) {
    const absorbed = Math.min(sh, remaining);
    player.setShieldPips(sh - absorbed);
    remaining -= absorbed;

    if (remaining <= 0) {
      player.setInvulnerable(0.95);
      sound.playHit();
      vfx.spawnPickupBurst(player.pos, 0x34d399);
      screenShake = 0.28 + absorbed * 0.1;
      spawnWorldPopup(player.pos, absorbed >= 2 ? `SHIELD -${absorbed}!` : 'SHIELD ABSORBED!', { color: '#34d399' });
      syncHUD();
      return;
    }
  }

  hp = Math.max(0, hp - remaining);
  sound.playPlayerHit();
  triggerScreenFlash(true);
  vfx.spawnExplosion(hitPos || player.pos, remaining >= 2 ? 1.55 : 1.15);
  screenShake = remaining >= 2 ? 0.78 : 0.55;
  player.setInvulnerable(1.35);

  const label =
    sh > 0
      ? `SHIELD BROKEN! -${remaining} HULL!`
      : remaining >= 2
        ? `-${remaining} HULL HEAVY HIT!`
        : '-1 HULL!';
  spawnWorldPopup(player.pos, label, { color: '#fb7185', isComponent: remaining >= 2 });

  if (weaponLevel > 1) weaponLevel--;
  syncHUD();

  if (hp <= 0) {
    triggerGameOver();
  }
}

function startRun() {
  if (!player) return;
  sound.playStart();

  weapons.clear();
  enemies.clear();
  powerups.clear();
  vfx.clear();

  score = 0;
  stage = 1;
  hp = 3;
  weaponLevel = 1;
  fireRateLevel = 1;
  speedLevel = 0;
  empCharges = 1;
  enemiesDestroyed = 0;
  partsCollected = 0;
  fireTimer = 0;
  screenShake = 0;
  bannerTimer = 0;

  waveIndex = 0;
  waveTimer = 0.9;
  bossPending = false;
  bossWarningTimer = 0;
  stageClearTimer = 0;

  world.setStage(1);
  player.reset(bounds.left * 0.62);

  gameState = 'playing';
  leaderboardOpen = false;
  sortieSubmitToken++;
  lastSortieSummary = null;
  lastSubmittedEntryId = null;
  isSubmittingScore = false;
  startOverlay.classList.add('hidden');
  pauseOverlay.classList.add('hidden');
  gameoverOverlay.classList.add('hidden');
  leaderboardOverlay.classList.add('hidden');
  bannerOverlay.classList.add('hidden');
  hud.classList.remove('hidden');

  showBanner('STAGE 1', 'CIRCUIT TRENCH · ENGAGE!', 1.8, true);
  syncHUD();
}

function triggerGameOver() {
  gameState = 'gameover';
  player.root.visible = false;
  vfx.spawnExplosion(player.pos, 2.2);
  sound.playExplosion(true);

  const isNewBest = score > 0 && score >= bestScore;
  if (isNewBest) {
    bestScore = score;
    localStorage.setItem(BEST_SCORE_KEY, String(bestScore));
  }

  finalScoreEl.textContent = score.toLocaleString();
  finalStageEl.textContent = String(stage);
  finalKillsEl.textContent = String(enemiesDestroyed);
  finalPartsEl.textContent = String(partsCollected);
  newBestTag.classList.toggle('hidden', !isNewBest);
  updateStartBestDisplay();

  sortieSubmitToken++;
  lastSubmittedEntryId = null;
  lastSortieSummary = {
    score,
    stage,
    kills: enemiesDestroyed,
    parts: partsCollected
  };

  if (isLeaderboardEnabled()) {
    refreshGameOverLeaderboard(null);
    if (score > 0) {
      const savedName = sanitizePlayerName(startPlayerNameInput.value || getSavedPlayerName());
      if (savedName) {
        submitLastSortie(savedName);
      } else {
        gameoverPlayerNameInput.value = '';
        gameoverLbStatus.classList.add('hidden');
        gameoverSubmitForm.classList.remove('hidden');
      }
    } else {
      gameoverSubmitForm.classList.add('hidden');
      setGameOverStatus('Score over 0 to post to the leaderboard.', { variant: 'pending' });
    }
  }

  hud.classList.add('hidden');
  bannerOverlay.classList.add('hidden');
  setTimeout(() => {
    if (gameState === 'gameover') gameoverOverlay.classList.remove('hidden');
  }, 650);
}

function togglePause() {
  if (gameState === 'playing') {
    gameState = 'paused';
    pauseOverlay.classList.remove('hidden');
  } else if (gameState === 'paused') {
    gameState = 'playing';
    pauseOverlay.classList.add('hidden');
  }
}

// Keyboard Controls
window.addEventListener('keydown', (e) => {
  const isTyping =
    e.target instanceof HTMLInputElement ||
    e.target instanceof HTMLTextAreaElement ||
    e.target?.isContentEditable;

  if (isTyping) {
    if (e.code === 'Escape') {
      e.target.blur();
    } else if (e.code === 'Enter' && e.target === startPlayerNameInput && gameState === 'menu') {
      e.preventDefault();
      savePlayerName(startPlayerNameInput.value);
      startPlayerNameInput.blur();
      startRun();
    }
    return;
  }

  if (leaderboardOpen) {
    if (e.code === 'Escape') {
      e.preventDefault();
      closeLeaderboardModal();
    }
    return;
  }

  if (e.code === 'KeyM' && !e.repeat) {
    const muted = sound.toggleMute();
    iconSoundOn.classList.toggle('hidden', muted);
    iconSoundOff.classList.toggle('hidden', !muted);
    return;
  }

  if (e.code === 'KeyF' && !e.repeat) {
    autoFire = !autoFire;
    btnAutofire.classList.toggle('active', autoFire);
    return;
  }

  if (gameState === 'menu' && (e.code === 'Space' || e.code === 'Enter')) {
    e.preventDefault();
    startRun();
    return;
  }

  if (gameState === 'gameover' && (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyR')) {
    e.preventDefault();
    startRun();
    return;
  }

  if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat && (gameState === 'playing' || gameState === 'paused')) {
    e.preventDefault();
    togglePause();
    return;
  }

  if (e.code === 'ArrowUp' || e.code === 'KeyW') input.up = true;
  if (e.code === 'ArrowDown' || e.code === 'KeyS') input.down = true;
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = true;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = true;
  if (e.code === 'Space' || e.code === 'KeyZ' || e.code === 'KeyJ') {
    input.fire = true;
    if (gameState === 'playing') e.preventDefault();
  }
  if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyE' || e.code === 'KeyX') && !e.repeat) {
    triggerEmpSpecial();
  }
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'ArrowUp' || e.code === 'KeyW') input.up = false;
  if (e.code === 'ArrowDown' || e.code === 'KeyS') input.down = false;
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = false;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = false;
  if (e.code === 'Space' || e.code === 'KeyZ' || e.code === 'KeyJ') input.fire = false;
});

// Pointer / Touch Drag Flight Controls
function updatePointerWorld(clientX, clientY) {
  _ndc.x = (clientX / window.innerWidth) * 2 - 1;
  _ndc.y = -(clientY / window.innerHeight) * 2 + 1;
  _raycaster.setFromCamera(_ndc, camera);
  _raycaster.ray.intersectPlane(_playPlane, input.pointerWorld);
}

renderer.domElement.addEventListener('pointerdown', (e) => {
  if (gameState !== 'playing') return;
  if (e.button === 2) {
    triggerEmpSpecial();
    return;
  }
  input.pointerActive = true;
  input.fire = true;
  updatePointerWorld(e.clientX, e.clientY);
});

window.addEventListener('pointermove', (e) => {
  if (!input.pointerActive || gameState !== 'playing') return;
  updatePointerWorld(e.clientX, e.clientY);
});

window.addEventListener('pointerup', () => {
  input.pointerActive = false;
  input.fire = false;
});

renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());

// Button Bindings
btnStart.addEventListener('click', startRun);
btnRestart.addEventListener('click', startRun);
btnRestartPause.addEventListener('click', startRun);
btnPause.addEventListener('click', togglePause);
btnResume.addEventListener('click', togglePause);
btnEmp.addEventListener('click', (e) => {
  e.currentTarget.blur();
  triggerEmpSpecial();
});
btnAutofire.addEventListener('click', (e) => {
  e.currentTarget.blur();
  autoFire = !autoFire;
  btnAutofire.classList.toggle('active', autoFire);
});
btnSound.addEventListener('click', (e) => {
  e.currentTarget.blur();
  const muted = sound.toggleMute();
  iconSoundOn.classList.toggle('hidden', muted);
  iconSoundOff.classList.toggle('hidden', !muted);
});

// Leaderboard & Callsign Bindings
startPlayerNameInput.addEventListener('input', () => {
  const clean = savePlayerName(startPlayerNameInput.value);
  gameoverPlayerNameInput.value = clean;
});
startPlayerNameInput.addEventListener('blur', () => {
  const clean = savePlayerName(startPlayerNameInput.value);
  startPlayerNameInput.value = clean;
  gameoverPlayerNameInput.value = clean;
});

gameoverSubmitForm.addEventListener('submit', (e) => {
  e.preventDefault();
  submitLastSortie(gameoverPlayerNameInput.value);
});

btnOpenLbStart.addEventListener('click', () => openLeaderboardModal('global'));
btnOpenLbGameover.addEventListener('click', () => openLeaderboardModal('global'));
btnCloseLb.addEventListener('click', closeLeaderboardModal);
btnBackLb.addEventListener('click', closeLeaderboardModal);
btnRefreshLb.addEventListener('click', refreshLeaderboardModal);
leaderboardOverlay.addEventListener('click', (e) => {
  if (e.target === leaderboardOverlay) closeLeaderboardModal();
});
lbScopeGlobalBtn.addEventListener('click', () => {
  lbModalScope = 'global';
  updateLeaderboardModalTabs();
  refreshLeaderboardModal();
});
lbScopeMineBtn.addEventListener('click', () => {
  lbModalScope = 'mine';
  updateLeaderboardModalTabs();
  refreshLeaderboardModal();
});

window.addEventListener('resize', updateCameraBounds);

// Main Game Loop
const clock = new THREE.Clock();
let elapsed = 0;

function updateWaveDirector(dt) {
  if (stageClearTimer > 0) {
    stageClearTimer -= dt;
    if (stageClearTimer <= 0) {
      stage++;
      waveIndex = 0;
      waveTimer = 1.4;
      bossPending = false;
      world.setStage(stage);
      const pal = world.getStagePalette(stage);
      showBanner(`STAGE ${stage}`, `${pal.name} · ENGAGE!`, 2.0, true);
      syncHUD();
    }
    return;
  }

  if (enemies.getActiveBoss()) return;

  if (bossPending) {
    bossWarningTimer -= dt;
    if (bossWarningTimer <= 0) {
      bossPending = false;
      enemies.spawnBoss(bounds.right, stage);
      syncHUD();
    }
    return;
  }

  waveTimer -= dt;
  if (waveTimer <= 0) {
    if (waveIndex < WAVE_SCRIPT.length) {
      const waveType = WAVE_SCRIPT[waveIndex];
      enemies.spawnWave(waveType, bounds.right, stage);
      waveIndex++;
      waveTimer = Math.max(2.1, 3.3 - (stage - 1) * 0.25);
    } else if (enemies.enemies.length === 0) {
      bossPending = true;
      bossWarningTimer = 2.4;
      sound.playBossWarning();
      showBanner(`STAGE ${stage} BOSS`, 'WARNING // BOSS APPROACHING', 2.35, false);
    } else {
      waveTimer = 0.6;
    }
  }
}

function resolveCombatCollisions() {
  const stats = getPlayerStatsSnapshot();

  // Player bullets vs Enemies
  for (let bi = weapons.playerBullets.length - 1; bi >= 0; bi--) {
    const b = weapons.playerBullets[bi];
    const bPos = b.mesh.position;
    let hit = false;

    for (const e of enemies.enemies) {
      if (e.dead) continue;
      const dist = Math.hypot(bPos.x - e.pos.x, bPos.y - e.pos.y);
      if (dist < b.radius + e.radius) {
        enemies.damageEnemy(e, b.damage, bPos, stats, handleEnemyKilled);
        weapons.removePlayerBulletAt(bi);
        hit = true;
        break;
      }
    }
    if (hit) continue;
  }

  // Enemy bullets vs Player (high-damage crimson orbs deal 2 DMG!)
  for (let bi = weapons.enemyBullets.length - 1; bi >= 0; bi--) {
    const b = weapons.enemyBullets[bi];
    const dist = Math.hypot(b.mesh.position.x - player.pos.x, b.mesh.position.y - player.pos.y);
    if (dist < b.radius + player.radius * 0.72) {
      const hitPos = b.mesh.position.clone();
      const bulletDmg = b.damage || 1;
      weapons.removeEnemyBulletAt(bi);
      damagePlayer(hitPos, bulletDmg);
    }
  }
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  if (gameState === 'paused') {
    renderer.render(scene, camera);
    return;
  }

  elapsed += dt;

  if (bannerTimer > 0) {
    bannerTimer -= dt;
    if (bannerTimer <= 0) bannerOverlay.classList.add('hidden');
  }

  const scrollSpeed = gameState === 'playing' ? 8.8 + (stage - 1) * 1.25 : 4.2;
  world.update(dt, scrollSpeed);

  if (player) {
    player.update(dt, elapsed, input, bounds, gameState === 'playing');
  }

  if (gameState === 'playing' && player) {
    updateWaveDirector(dt);

    // Firing cooldown (scaled by CPU Overclock level + ATX Overdrive!)
    fireTimer -= dt;
    const shouldFire = autoFire || input.fire;
    if (shouldFire && fireTimer <= 0) {
      const baseCooldown = Math.max(0.085, 0.21 - (fireRateLevel - 1) * 0.032);
      fireTimer = player.isOverdrive() ? baseCooldown * 0.68 : baseCooldown;
      weapons.firePlayerVolley(
        player.getMuzzlePosition(),
        weaponLevel,
        player.isOverdrive(),
        player.getDronePositions()
      );
      sound.playShoot(player.isOverdrive() ? 4 : weaponLevel);
    }

    weapons.update(dt, bounds, enemies.enemies);
    enemies.update(dt, bounds, player.pos, scrollSpeed, (enemy) => {
      damagePlayer(enemy.pos, enemy.collisionDamage || 2);
      if (enemy.kind !== 'boss') {
        enemies.damageEnemy(enemy, 99, enemy.pos, getPlayerStatsSnapshot(), handleEnemyKilled);
      }
    });
    powerups.update(dt, player.pos, player.radius, bounds.left, applyComponentPowerup);
    resolveCombatCollisions();
    syncHUD();
  }

  vfx.update(dt);

  // Subtle camera follow & impact shake
  let camX = 0;
  let camY = player && gameState === 'playing' ? player.pos.y * 0.08 : 0;
  if (screenShake > 0.005) {
    camX += (Math.random() - 0.5) * screenShake;
    camY += (Math.random() - 0.5) * screenShake;
    screenShake *= Math.exp(-8.5 * dt);
  } else {
    screenShake = 0;
  }
  camera.position.set(camX, camY, CAMERA_Z);
  camera.lookAt(camX * 0.25, camY * 0.25, 0);

  renderer.render(scene, camera);
}

async function init() {
  try {
    loadingStatus.textContent = 'Loading Kachi Impact 3D fighter model...';
    player = await createPlayerShip(scene, vfx);
    player.reset(bounds.left * 0.42);
    player.setInvulnerable(0);
    updateStartBestDisplay();

    // Debug / verification hook
    window.__kachiImpact = {
      get state() { return gameState; },
      get score() { return score; },
      get stage() { return stage; },
      get hp() { return hp; },
      get weaponLevel() { return weaponLevel; },
      get enemyCount() { return enemies.enemies.length; },
      get powerupCount() { return powerups.items.length; },
      startRun,
      triggerEmpSpecial,
      spawnPowerup: (type) => powerups.spawn(4.5, 0, type, getPlayerStatsSnapshot()),
      spawnBossNow: () => enemies.spawnBoss(bounds.right, stage),
      setWeaponLevel: (lv) => { weaponLevel = lv; syncHUD(); },
      setDrones: (n) => { player.setDroneCount(n); syncHUD(); },
      openLeaderboardModal,
      closeLeaderboardModal,
      leaderboardEnabled: isLeaderboardEnabled()
    };

    const initialName = getSavedPlayerName();
    startPlayerNameInput.value = initialName;
    gameoverPlayerNameInput.value = initialName;

    if (!isLeaderboardEnabled()) {
      startLbSection.classList.add('hidden');
      gameoverLbPanel.classList.add('hidden');
    } else {
      refreshStartLeaderboard();
    }

    loadingOverlay.classList.add('hidden');
    startOverlay.classList.remove('hidden');
    gameState = 'menu';
    animate();
  } catch (err) {
    console.error('Failed to load Kachi Impact:', err);
    loadingStatus.textContent = `Load error: ${err?.message || err}`;
  }
}

init();
