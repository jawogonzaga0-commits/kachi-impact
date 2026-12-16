import * as THREE from 'three';
import { CORRIDOR_HALF_H, WALL_SURFACE_Y } from './world.js';
import { createEmblemDecal } from './branding.js';
import { DIFFICULTY } from './difficulty.js';

// Shared materials for punchy 3D mechanical enemies (red/gold/gunmetal matching reference!)
const redArmorMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.34, metalness: 0.55 });
const crimsonDarkMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.42, metalness: 0.62 });
const goldTrimMat = new THREE.MeshStandardMaterial({
  color: 0xfbbf24,
  emissive: 0x92400e,
  emissiveIntensity: 0.3,
  roughness: 0.28,
  metalness: 0.8
});
const gunmetalMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.36, metalness: 0.78 });
const whiteCargoMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.3, metalness: 0.45 });
const cyanEyeMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
const yellowCoreMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
const flashMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

function buildEnemyVisual(kind, stageNum = 1) {
  const root = new THREE.Group();
  const flashMeshes = [];
  const spinParts = [];

  function addPart(geo, mat, pos = [0, 0, 0], rot = [0, 0, 0], parent = root) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(pos[0], pos[1], pos[2]);
    m.rotation.set(rot[0], rot[1], rot[2]);
    m.userData.origMat = mat;
    parent.add(m);
    flashMeshes.push(m);
    return m;
  }

  if (kind === 'scout') {
    // Red & gold bulbous Space-Impact mechanical drone (directly inspired by reference image!)
    addPart(new THREE.SphereGeometry(0.62, 14, 12), redArmorMat);
    addPart(new THREE.BoxGeometry(0.95, 0.28, 0.92), crimsonDarkMat, [0.1, 0, 0]);
    // Gold dorsal & ventral fin plates
    addPart(new THREE.BoxGeometry(0.5, 0.24, 0.26), goldTrimMat, [0.05, 0.64, 0]);
    addPart(new THREE.BoxGeometry(0.5, 0.22, 0.26), goldTrimMat, [0.05, -0.62, 0]);
    // Forward gun barrel pointing left (-X)
    addPart(new THREE.CylinderGeometry(0.11, 0.13, 0.75, 10), gunmetalMat, [-0.72, 0.12, 0], [0, 0, Math.PI / 2]);
    addPart(new THREE.SphereGeometry(0.16, 10, 10), yellowCoreMat, [-0.52, -0.05, 0.36]);
  } else if (kind === 'striker') {
    // Sleek angular interceptor arrow
    addPart(new THREE.ConeGeometry(0.52, 1.55, 5), redArmorMat, [0, 0, 0], [0, 0, Math.PI / 2]);
    addPart(new THREE.BoxGeometry(0.58, 1.38, 0.14), gunmetalMat, [0.22, 0, 0]);
    addPart(new THREE.BoxGeometry(0.32, 0.96, 0.18), goldTrimMat, [0.35, 0, 0]);
    addPart(new THREE.SphereGeometry(0.18, 10, 10), cyanEyeMat, [-0.15, 0, 0.32]);
  } else if (kind === 'turret') {
    // Ceiling/floor-mounted cannon turret
    addPart(new THREE.CylinderGeometry(0.62, 0.76, 0.56, 12), gunmetalMat, [0, 0, 0]);
    addPart(new THREE.SphereGeometry(0.46, 12, 10), redArmorMat, [0, 0.28, 0]);
    const barrelPivot = new THREE.Group();
    barrelPivot.position.set(0, 0.28, 0);
    addPart(new THREE.CylinderGeometry(0.11, 0.14, 1.0, 10), goldTrimMat, [-0.46, 0, 0], [0, 0, Math.PI / 2], barrelPivot);
    root.add(barrelPivot);
    root.userData.barrelPivot = barrelPivot;
  } else if (kind === 'carrier') {
    // Golden-white armored Hardware Supply Pod (guaranteed PC component drop!)
    addPart(new THREE.BoxGeometry(1.48, 0.96, 0.95), whiteCargoMat);
    addPart(new THREE.BoxGeometry(1.56, 0.22, 1.02), goldTrimMat, [0, 0.36, 0]);
    addPart(new THREE.BoxGeometry(1.56, 0.22, 1.02), goldTrimMat, [0, -0.36, 0]);
    addPart(new THREE.BoxGeometry(0.56, 0.42, 1.04), cyanEyeMat, [0, 0, 0]);
    const emblem = createEmblemDecal(0.78);
    emblem.position.z = 0.56;
    root.add(emblem);
    const beacon = addPart(new THREE.OctahedronGeometry(0.32, 0), yellowCoreMat, [0, 0.82, 0]);
    spinParts.push(beacon);
  } else if (kind === 'cruiser') {
    // Heavy mid-boss warship with twin plasma pods
    addPart(new THREE.BoxGeometry(2.15, 1.18, 1.2), crimsonDarkMat);
    addPart(new THREE.ConeGeometry(0.74, 1.2, 6), redArmorMat, [-1.45, 0, 0], [0, 0, Math.PI / 2]);
    addPart(new THREE.BoxGeometry(1.25, 2.15, 0.34), gunmetalMat, [0.35, 0, 0]);
    addPart(new THREE.CylinderGeometry(0.16, 0.18, 1.1, 10), goldTrimMat, [-0.7, 0.85, 0], [0, 0, Math.PI / 2]);
    addPart(new THREE.CylinderGeometry(0.16, 0.18, 1.1, 10), goldTrimMat, [-0.7, -0.85, 0], [0, 0, Math.PI / 2]);
    addPart(new THREE.SphereGeometry(0.34, 12, 12), cyanEyeMat, [-0.45, 0, 0.56]);
  } else if (kind === 'boss') {
    // Massive Space Impact End-of-Stage Boss!
    const primaryMat = stageNum % 3 === 1 ? redArmorMat : stageNum % 3 === 2 ? gunmetalMat : crimsonDarkMat;
    const secondaryMat = stageNum % 3 === 2 ? redArmorMat : gunmetalMat;

    // Main armored dreadnought hull
    addPart(new THREE.BoxGeometry(3.6, 4.4, 2.4), secondaryMat, [0.4, 0, 0]);
    addPart(new THREE.BoxGeometry(2.8, 3.2, 2.8), primaryMat, [-0.25, 0, 0]);

    // Upper & lower armored mandible cannons
    addPart(new THREE.BoxGeometry(2.6, 0.95, 1.5), primaryMat, [-1.55, 1.85, 0]);
    addPart(new THREE.BoxGeometry(2.6, 0.95, 1.5), primaryMat, [-1.55, -1.85, 0]);
    addPart(new THREE.CylinderGeometry(0.24, 0.28, 1.5, 12), goldTrimMat, [-2.9, 1.85, 0], [0, 0, Math.PI / 2]);
    addPart(new THREE.CylinderGeometry(0.24, 0.28, 1.5, 12), goldTrimMat, [-2.9, -1.85, 0], [0, 0, Math.PI / 2]);

    // Twin GPU-style cooling fans spinning on the hull!
    for (const fy of [1.15, -1.15]) {
      const fanGroup = new THREE.Group();
      fanGroup.position.set(0.35, fy, 1.46);
      addPart(new THREE.TorusGeometry(0.62, 0.1, 8, 18), goldTrimMat, [0, 0, 0], [0, 0, 0], fanGroup);
      for (let b = 0; b < 4; b++) {
        addPart(new THREE.BoxGeometry(1.05, 0.16, 0.08), gunmetalMat, [0, 0, 0], [0, 0, (b * Math.PI) / 4], fanGroup);
      }
      root.add(fanGroup);
      spinParts.push(fanGroup);
    }

    // Glowing exposed Reactor Core weakpoint in center!
    const core = addPart(new THREE.OctahedronGeometry(0.76, 1), yellowCoreMat, [-1.5, 0, 0.45]);
    spinParts.push(core);
    const coreRing = addPart(new THREE.TorusGeometry(0.95, 0.12, 10, 20), cyanEyeMat, [-1.45, 0, 0.45]);
    spinParts.push(coreRing);
  }

  return { root, flashMeshes, spinParts };
}

const BOSS_NAMES = [
  'RTX-9000 OVERHEAT DREADNOUGHT',
  'SILICON HYDRA MAINFRAME',
  'QUANTUM OVERCLOCK TITAN'
];

export function createEnemyManager(scene, vfx, weapons, powerups, sound) {
  const enemies = [];
  let activeBoss = null;

  function spawnEnemy({ kind, x, y, hp, score, radius, speed, stageNum = 1, isCeiling = false, phaseOffset = 0 }) {
    hp = Math.max(1, Math.round(hp * (kind === 'boss' ? DIFFICULTY.bossHp : DIFFICULTY.enemyHp)));
    speed *= DIFFICULTY.enemySpeed;
    const { root, flashMeshes, spinParts } = buildEnemyVisual(kind, stageNum);
    root.position.set(x, y, 0);
    if (kind === 'turret' && isCeiling) {
      root.rotation.z = Math.PI;
    }
    scene.add(root);

    const collisionDamage =
      stageNum < DIFFICULTY.heavyDamageFromStage ? 1 :
      kind === 'boss' || kind === 'cruiser' || kind === 'turret' ? 3 : 2;

    const enemy = {
      kind,
      mesh: root,
      pos: root.position,
      flashMeshes,
      spinParts,
      hp,
      maxHp: hp,
      score,
      radius,
      speed,
      collisionDamage,
      baseY: y,
      age: 0,
      phaseOffset,
      isCeiling,
      fireCooldown: (kind === 'boss' ? 0.95 : 0.45 + Math.random() * 0.75) * DIFFICULTY.fireInterval,
      patternTimer: 0,
      escortTimer: 4.5,
      hitFlash: 0,
      dead: false,
      bossName: kind === 'boss' ? BOSS_NAMES[(stageNum - 1) % BOSS_NAMES.length] : null,
      stageNum
    };
    enemies.push(enemy);
    if (kind === 'boss') {
      activeBoss = enemy;
    }
    return enemy;
  }

  // Enemy shots go through here so speed and damage follow the difficulty settings
  function fireShot(enemy, x, y, vx, vy, isOrb, damage) {
    const dmg = enemy.stageNum < DIFFICULTY.heavyDamageFromStage ? 1 : damage;
    weapons.fireEnemyShot(x, y, vx * DIFFICULTY.bulletSpeed, vy * DIFFICULTY.bulletSpeed, isOrb, dmg);
  }

  return {
    enemies,
    getActiveBoss() {
      return activeBoss && !activeBoss.dead ? activeBoss : null;
    },

    spawnWave(waveType, rightBound, stageNum) {
      const hpScale = 1 + (stageNum - 1) * DIFFICULTY.hpPerStage;
      const spdScale = 1 + (stageNum - 1) * DIFFICULTY.speedPerStage;

      if (waveType === 'sine_scouts') {
        const y = (Math.random() - 0.5) * (CORRIDOR_HALF_H * 1.1);
        const count = 4 + Math.min(4, stageNum);
        for (let i = 0; i < count; i++) {
          spawnEnemy({
            kind: 'scout',
            x: rightBound + 1.6 + i * 1.75,
            y,
            hp: Math.round(3 * hpScale),
            score: 150,
            radius: 0.78,
            speed: 6.2 * spdScale,
            stageNum,
            phaseOffset: i * 0.52
          });
        }
      } else if (waveType === 'v_strikers') {
        const centerY = (Math.random() - 0.5) * 3.4;
        const offsets = [
          [0, 0],
          [1.45, 1.25],
          [1.45, -1.25],
          [2.9, 2.45],
          [2.9, -2.45]
        ];
        if (stageNum >= 3) offsets.push([4.35, 3.6], [4.35, -3.6]);
        for (const [ox, oy] of offsets) {
          const clampedY = THREE.MathUtils.clamp(centerY + oy, -CORRIDOR_HALF_H + 0.85, CORRIDOR_HALF_H - 0.85);
          spawnEnemy({
            kind: 'striker',
            x: rightBound + 1.8 + ox,
            y: clampedY,
            hp: Math.round(3 * hpScale),
            score: 185,
            radius: 0.76,
            speed: 8.6 * spdScale,
            stageNum
          });
        }
      } else if (waveType === 'pincer_rush') {
        // Dual high/low scout squadrons + fast center striker spearhead
        for (let i = 0; i < 4; i++) {
          spawnEnemy({
            kind: 'scout',
            x: rightBound + 1.8 + i * 1.9,
            y: 2.8,
            hp: Math.round(3 * hpScale),
            score: 150,
            radius: 0.78,
            speed: 6.4 * spdScale,
            stageNum,
            phaseOffset: i * 0.6
          });
          spawnEnemy({
            kind: 'scout',
            x: rightBound + 2.6 + i * 1.9,
            y: -2.8,
            hp: Math.round(3 * hpScale),
            score: 150,
            radius: 0.78,
            speed: 6.4 * spdScale,
            stageNum,
            phaseOffset: i * 0.6 + Math.PI
          });
        }
        spawnEnemy({
          kind: 'striker',
          x: rightBound + 3.2,
          y: 0,
          hp: Math.round(4 * hpScale),
          score: 210,
          radius: 0.78,
          speed: 9.2 * spdScale,
          stageNum
        });
      } else if (waveType === 'turret_gauntlet') {
        // Dense Space Impact ceiling & floor laser turrets + aggressive scouts
        for (let i = 0; i < 4; i++) {
          const isTop = i % 2 === 0;
          spawnEnemy({
            kind: 'turret',
            x: rightBound + 2.0 + i * 3.5,
            y: isTop ? WALL_SURFACE_Y - 0.48 : -WALL_SURFACE_Y + 0.48,
            hp: Math.round(6 * hpScale),
            score: 280,
            radius: 0.85,
            speed: 5.2,
            stageNum,
            isCeiling: isTop
          });
        }
        for (let s = 0; s < 3; s++) {
          spawnEnemy({
            kind: 'scout',
            x: rightBound + 3.6 + s * 2.4,
            y: (s - 1) * 1.7,
            hp: Math.round(3 * hpScale),
            score: 150,
            radius: 0.78,
            speed: 6.5 * spdScale,
            stageNum,
            phaseOffset: s * 1.1
          });
        }
      } else if (waveType === 'supply_carrier') {
        // Heavily armored & escorted Supply Carrier (only 1 per stage — earn your upgrade!)
        const y = (Math.random() - 0.5) * 4.2;
        spawnEnemy({
          kind: 'carrier',
          x: rightBound + 2.2,
          y,
          hp: Math.round(8 * hpScale),
          score: 380,
          radius: 0.96,
          speed: 4.5 * spdScale,
          stageNum
        });
        for (const [ox, dy] of [[1.4, -1.9], [1.4, 1.9], [3.0, 0]]) {
          spawnEnemy({
            kind: 'striker',
            x: rightBound + 2.4 + ox,
            y: THREE.MathUtils.clamp(y + dy, -CORRIDOR_HALF_H + 0.8, CORRIDOR_HALF_H - 0.8),
            hp: Math.round(3 * hpScale),
            score: 180,
            radius: 0.75,
            speed: 7.4 * spdScale,
            stageNum
          });
        }
      } else if (waveType === 'heavy_cruiser') {
        const y = (Math.random() - 0.5) * 3.8;
        spawnEnemy({
          kind: 'cruiser',
          x: rightBound + 3.0,
          y,
          hp: Math.round(20 * hpScale),
          score: 700,
          radius: 1.45,
          speed: 3.3 * spdScale,
          stageNum
        });
        for (const dy of [-2.4, 2.4]) {
          spawnEnemy({
            kind: 'striker',
            x: rightBound + 4.4,
            y: THREE.MathUtils.clamp(y + dy, -CORRIDOR_HALF_H + 0.9, CORRIDOR_HALF_H - 0.9),
            hp: Math.round(3 * hpScale),
            score: 185,
            radius: 0.76,
            speed: 8.2 * spdScale,
            stageNum
          });
        }
      } else if (waveType === 'double_cruiser') {
        // High-intensity pre-boss siege wave!
        const cruiserCount = stageNum >= 2 ? 2 : 1;
        for (let c = 0; c < cruiserCount; c++) {
          spawnEnemy({
            kind: 'cruiser',
            x: rightBound + 3.0 + c * 2.4,
            y: cruiserCount === 2 ? (c === 0 ? 2.2 : -2.2) : 0,
            hp: Math.round(20 * hpScale),
            score: 750,
            radius: 1.45,
            speed: 3.4 * spdScale,
            stageNum
          });
        }
        // Pair of ceiling/floor heavy turrets backing the siege
        spawnEnemy({
          kind: 'turret',
          x: rightBound + 2.6,
          y: WALL_SURFACE_Y - 0.48,
          hp: Math.round(6 * hpScale),
          score: 280,
          radius: 0.85,
          speed: 5.2,
          stageNum,
          isCeiling: true
        });
        spawnEnemy({
          kind: 'turret',
          x: rightBound + 5.2,
          y: -WALL_SURFACE_Y + 0.48,
          hp: Math.round(6 * hpScale),
          score: 280,
          radius: 0.85,
          speed: 5.2,
          stageNum,
          isCeiling: false
        });
      }
    },

    spawnBoss(rightBound, stageNum) {
      const bossHp = 115 + (stageNum - 1) * 75;
      return spawnEnemy({
        kind: 'boss',
        x: rightBound + 5.0,
        y: 0,
        hp: bossHp,
        score: 3200 * stageNum,
        radius: 2.35,
        speed: 3.8,
        stageNum
      });
    },

    damageEnemy(enemy, amount, hitPos, playerStats, onEnemyKilled) {
      if (enemy.dead) return;
      enemy.hp -= amount;
      enemy.hitFlash = 0.09;
      vfx.spawnHitSpark(hitPos || enemy.pos, false);

      if (enemy.hp <= 0) {
        enemy.dead = true;
        const isBig = enemy.kind === 'boss' || enemy.kind === 'cruiser';
        vfx.spawnExplosion(enemy.pos, enemy.kind === 'boss' ? 2.5 : enemy.kind === 'cruiser' ? 1.5 : 1.0);
        sound.playExplosion(isBig);

        // Computer Component Power-Ups!
        if (enemy.kind === 'carrier') {
          powerups.spawn(enemy.pos.x, enemy.pos.y, null, playerStats);
        } else if (enemy.kind === 'cruiser') {
          if (Math.random() < DIFFICULTY.cruiserDropChance) {
            powerups.spawn(enemy.pos.x, enemy.pos.y, null, playerStats);
          }
        } else if (enemy.kind === 'boss') {
          // Single prized boss reward component
          powerups.spawn(enemy.pos.x, enemy.pos.y, null, playerStats);
        } else if (Math.random() < DIFFICULTY.dropChance) {
          powerups.spawn(enemy.pos.x, enemy.pos.y, null, playerStats);
        }

        if (enemy === activeBoss) activeBoss = null;
        onEnemyKilled(enemy);
      } else {
        sound.playHit();
      }
    },

    update(dt, bounds, playerPos, scrollSpeed, onEnemyCollisionWithPlayer) {
      for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];
        if (e.dead) {
          scene.remove(e.mesh);
          enemies.splice(i, 1);
          continue;
        }

        e.age += dt;

        // Hit flash feedback
        if (e.hitFlash > 0) {
          e.hitFlash -= dt;
          const useFlash = e.hitFlash > 0;
          for (const m of e.flashMeshes) {
            m.material = useFlash ? flashMat : m.userData.origMat;
          }
        }

        for (const sp of e.spinParts) {
          sp.rotation.z += 4.5 * dt;
          if (e.kind === 'carrier') sp.rotation.y += 3.0 * dt;
        }

        // Movement behaviors per enemy archetype
        if (e.kind === 'scout') {
          e.pos.x -= e.speed * dt;
          e.pos.y = THREE.MathUtils.clamp(
            e.baseY + Math.sin(e.age * 3.1 + e.phaseOffset) * 2.1,
            -CORRIDOR_HALF_H + 0.7,
            CORRIDOR_HALF_H - 0.7
          );
          e.mesh.rotation.x = Math.cos(e.age * 3.1 + e.phaseOffset) * 0.25;
        } else if (e.kind === 'striker') {
          e.pos.x -= e.speed * dt;
          e.pos.y += Math.sin(e.age * 2.0) * 0.6 * dt;
          e.mesh.rotation.x += 1.6 * dt;
        } else if (e.kind === 'turret') {
          e.pos.x -= scrollSpeed * dt;
          const pivot = e.mesh.userData.barrelPivot;
          if (pivot) {
            const ang = Math.atan2(playerPos.y - e.pos.y, playerPos.x - e.pos.x);
            pivot.rotation.z = e.isCeiling ? ang - Math.PI : ang;
          }
        } else if (e.kind === 'carrier') {
          e.pos.x -= e.speed * dt;
          e.pos.y = e.baseY + Math.sin(e.age * 2.2) * 0.85;
        } else if (e.kind === 'cruiser') {
          const targetX = bounds.right - 4.2;
          if (e.pos.x > targetX) {
            e.pos.x -= e.speed * 1.4 * dt;
          } else {
            e.pos.x -= e.speed * 0.35 * dt;
          }
          e.pos.y = THREE.MathUtils.clamp(
            e.baseY + Math.sin(e.age * 1.4) * 1.9,
            -CORRIDOR_HALF_H + 1.4,
            CORRIDOR_HALF_H - 1.4
          );
        } else if (e.kind === 'boss') {
          const anchorX = bounds.right - 3.9;
          if (e.pos.x > anchorX) {
            e.pos.x = Math.max(anchorX, e.pos.x - 5.2 * dt);
          } else {
            const amp = 2.9;
            const enraged = e.hp < e.maxHp * 0.55;
            const speedMult = enraged ? 1.75 : 1.15;
            e.pos.y = Math.sin(e.age * 1.25 * speedMult) * amp;
            e.pos.x = anchorX + Math.sin(e.age * 0.85) * 1.05;

            // Enraged boss summons fast scout escorts!
            if (enraged && enemies.length < 5) {
              e.escortTimer -= dt;
              if (e.escortTimer <= 0) {
                e.escortTimer = 5.2;
                const side = Math.random() < 0.5 ? 2.6 : -2.6;
                spawnEnemy({
                  kind: 'scout',
                  x: bounds.right + 1.5,
                  y: side,
                  hp: Math.round(3 * (1 + (e.stageNum - 1) * 0.5)),
                  score: 160,
                  radius: 0.78,
                  speed: 7.0,
                  stageNum: e.stageNum,
                  phaseOffset: Math.random() * 3
                });
              }
            }
          }
        }

        // High-damage Enemy firing AI (only when on screen!)
        if (e.pos.x < bounds.right - 0.3 && e.pos.x > bounds.left + 1.0) {
          e.fireCooldown -= dt;
          if (e.fireCooldown <= 0) {
            const stageDmgBoost = e.stageNum >= 3 ? 2 : 1;
            if (e.kind === 'scout') {
              if (e.stageNum >= 2) {
                const dx = playerPos.x - e.pos.x;
                const dy = playerPos.y - e.pos.y;
                const d = Math.max(0.1, Math.hypot(dx, dy));
                fireShot(e, e.pos.x - 0.85, e.pos.y, (dx / d) * 15.5, (dy / d) * 15.5, false, stageDmgBoost);
              } else {
                fireShot(e, e.pos.x - 0.85, e.pos.y, -15.5, 0, false, 1);
              }
              e.fireCooldown = Math.max(0.9, 1.35 - (e.stageNum - 1) * 0.12) + Math.random() * 0.45;
            } else if (e.kind === 'striker') {
              const dx = playerPos.x - e.pos.x;
              const dy = playerPos.y - e.pos.y;
              const d = Math.max(0.1, Math.hypot(dx, dy));
              const strikerDmg = e.stageNum >= 2 ? 2 : 1;
              const vx = (dx / d) * 16.5;
              const vy = (dy / d) * 16.5;
              fireShot(e, e.pos.x - 0.7, e.pos.y + 0.18, vx, vy + 0.9, false, strikerDmg);
              fireShot(e, e.pos.x - 0.7, e.pos.y - 0.18, vx, vy - 0.9, false, strikerDmg);
              e.fireCooldown = Math.max(0.85, 1.25 - (e.stageNum - 1) * 0.1) + Math.random() * 0.4;
            } else if (e.kind === 'turret') {
              // Turrets fire lethal 2-damage heavy crimson plasma orbs!
              const dx = playerPos.x - e.pos.x;
              const dy = playerPos.y - e.pos.y;
              const d = Math.max(0.1, Math.hypot(dx, dy));
              fireShot(e, e.pos.x, e.pos.y + (e.isCeiling ? -0.5 : 0.5), (dx / d) * 14.5, (dy / d) * 14.5, true, 2);
              e.fireCooldown = Math.max(0.78, 1.15 - (e.stageNum - 1) * 0.1);
            } else if (e.kind === 'cruiser') {
              // 5-way cruiser barrage with 2-damage heavy crimson center orbs!
              fireShot(e, e.pos.x - 1.2, e.pos.y + 0.9, -15.5, 2.8, false, 1);
              fireShot(e, e.pos.x - 1.2, e.pos.y + 0.45, -16.0, 1.1, true, 2);
              fireShot(e, e.pos.x - 1.2, e.pos.y, -16.5, 0, true, 2);
              fireShot(e, e.pos.x - 1.2, e.pos.y - 0.45, -16.0, -1.1, true, 2);
              fireShot(e, e.pos.x - 1.2, e.pos.y - 0.9, -15.5, -2.8, false, 1);
              e.fireCooldown = Math.max(0.82, 1.15 - (e.stageNum - 1) * 0.08);
            } else if (e.kind === 'boss') {
              e.patternTimer = (e.patternTimer + 1) % 3;
              const enraged = e.hp < e.maxHp * 0.55;
              if (e.patternTimer === 0) {
                // Heavy mandible 2-DMG salvos + aimed triple crimson core orbs
                for (const sy of [-1.85, 1.85]) {
                  fireShot(e, e.pos.x - 2.9, e.pos.y + sy, -17.5, 0, false, 2);
                  fireShot(e, e.pos.x - 2.9, e.pos.y + sy, -16.2, sy > 0 ? 1.8 : -1.8, false, 2);
                }
                const baseA = Math.atan2(playerPos.y - e.pos.y, playerPos.x - (e.pos.x - 1.6));
                for (const off of enraged ? [-0.16, 0, 0.16] : [-0.1, 0.1]) {
                  fireShot(
                    e,
                    e.pos.x - 1.6,
                    e.pos.y,
                    Math.cos(baseA + off) * 15.2,
                    Math.sin(baseA + off) * 15.2,
                    true,
                    2
                  );
                }
              } else if (e.patternTimer === 1) {
                // Dense high-damage Space Impact plasma fan!
                const count = enraged ? 9 : 7;
                for (let k = 0; k < count; k++) {
                  const a = Math.PI + ((k - (count - 1) / 2) * 0.19);
                  const dmg = k % 2 === 0 ? 2 : 1;
                  fireShot(e, e.pos.x - 1.8, e.pos.y, Math.cos(a) * 14.4, Math.sin(a) * 14.4, true, dmg);
                }
              } else {
                // Dual sweeping 4-shot mandible wall
                for (const sy of [-1.85, 1.85]) {
                  for (const vy of [-3.6, -1.2, 1.2, 3.6]) {
                    fireShot(e, e.pos.x - 2.6, e.pos.y + sy, -16.0, vy, false, enraged ? 2 : 1);
                  }
                }
              }
              e.fireCooldown = enraged ? 0.68 : 0.94;
            }
            e.fireCooldown *= DIFFICULTY.fireInterval;
          }
        }

        // Check collision with player ship
        const pDist = Math.hypot(e.pos.x - playerPos.x, e.pos.y - playerPos.y);
        if (pDist < e.radius + 0.72) {
          onEnemyCollisionWithPlayer(e);
        }

        // Off-screen left cleanup (never cull boss)
        if (e.kind !== 'boss' && e.pos.x < bounds.left - 3.5) {
          scene.remove(e.mesh);
          enemies.splice(i, 1);
        }
      }
    },

    clear() {
      for (const e of enemies) {
        scene.remove(e.mesh);
      }
      enemies.length = 0;
      activeBoss = null;
    }
  };
}
