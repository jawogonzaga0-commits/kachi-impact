import * as THREE from 'three';
import { CORRIDOR_HALF_H, WALL_SURFACE_Y } from './world.js';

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
    const { root, flashMeshes, spinParts } = buildEnemyVisual(kind, stageNum);
    root.position.set(x, y, 0);
    if (kind === 'turret' && isCeiling) {
      root.rotation.z = Math.PI;
    }
    scene.add(root);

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
      baseY: y,
      age: 0,
      phaseOffset,
      isCeiling,
      fireCooldown: kind === 'boss' ? 1.4 : 0.7 + Math.random() * 1.1,
      patternTimer: 0,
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

  return {
    enemies,
    getActiveBoss() {
      return activeBoss && !activeBoss.dead ? activeBoss : null;
    },

    spawnWave(waveType, rightBound, stageNum) {
      const hpScale = 1 + (stageNum - 1) * 0.42;
      const spdScale = 1 + (stageNum - 1) * 0.14;

      if (waveType === 'sine_scouts') {
        const y = (Math.random() - 0.5) * (CORRIDOR_HALF_H * 1.15);
        const count = 4 + Math.min(3, stageNum);
        for (let i = 0; i < count; i++) {
          spawnEnemy({
            kind: 'scout',
            x: rightBound + 1.8 + i * 2.0,
            y,
            hp: Math.round(2 * hpScale),
            score: 120,
            radius: 0.78,
            speed: 5.2 * spdScale,
            stageNum,
            phaseOffset: i * 0.55
          });
        }
      } else if (waveType === 'v_strikers') {
        const centerY = (Math.random() - 0.5) * 3.8;
        const offsets = [
          [0, 0],
          [1.6, 1.35],
          [1.6, -1.35],
          [3.2, 2.55],
          [3.2, -2.55]
        ];
        for (const [ox, oy] of offsets) {
          const clampedY = THREE.MathUtils.clamp(centerY + oy, -CORRIDOR_HALF_H + 0.9, CORRIDOR_HALF_H - 0.9);
          spawnEnemy({
            kind: 'striker',
            x: rightBound + 2.0 + ox,
            y: clampedY,
            hp: Math.round(2 * hpScale),
            score: 150,
            radius: 0.76,
            speed: 7.4 * spdScale,
            stageNum
          });
        }
      } else if (waveType === 'turret_gauntlet') {
        // Classic Space Impact ceiling & floor mounted laser turrets + scouts
        for (let i = 0; i < 3; i++) {
          const isTop = i % 2 === 0;
          spawnEnemy({
            kind: 'turret',
            x: rightBound + 2.2 + i * 4.4,
            y: isTop ? WALL_SURFACE_Y - 0.48 : -WALL_SURFACE_Y + 0.48,
            hp: Math.round(4 * hpScale),
            score: 220,
            radius: 0.85,
            speed: 4.5, // Matches trench scroll feel
            stageNum,
            isCeiling: isTop
          });
        }
        spawnEnemy({
          kind: 'scout',
          x: rightBound + 4.5,
          y: 0,
          hp: Math.round(2 * hpScale),
          score: 120,
          radius: 0.78,
          speed: 5.5 * spdScale,
          stageNum
        });
      } else if (waveType === 'supply_carrier') {
        // Armored PC-Hardware Supply Carrier + 2 escort scouts
        const y = (Math.random() - 0.5) * 4.5;
        spawnEnemy({
          kind: 'carrier',
          x: rightBound + 2.2,
          y,
          hp: Math.round(5 * hpScale),
          score: 300,
          radius: 0.96,
          speed: 3.8 * spdScale,
          stageNum
        });
        for (const dy of [-1.8, 1.8]) {
          spawnEnemy({
            kind: 'striker',
            x: rightBound + 3.8,
            y: THREE.MathUtils.clamp(y + dy, -CORRIDOR_HALF_H + 0.8, CORRIDOR_HALF_H - 0.8),
            hp: Math.round(2 * hpScale),
            score: 140,
            radius: 0.75,
            speed: 6.2 * spdScale,
            stageNum
          });
        }
      } else if (waveType === 'heavy_cruiser') {
        const y = (Math.random() - 0.5) * 4.0;
        spawnEnemy({
          kind: 'cruiser',
          x: rightBound + 3.0,
          y,
          hp: Math.round(14 * hpScale),
          score: 550,
          radius: 1.45,
          speed: 2.8 * spdScale,
          stageNum
        });
      }
    },

    spawnBoss(rightBound, stageNum) {
      const bossHp = 75 + (stageNum - 1) * 55;
      return spawnEnemy({
        kind: 'boss',
        x: rightBound + 5.0,
        y: 0,
        hp: bossHp,
        score: 2500 * stageNum,
        radius: 2.35,
        speed: 3.2,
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

        // Drop Computer Component Power-Ups!
        if (enemy.kind === 'carrier') {
          powerups.spawn(enemy.pos.x, enemy.pos.y, null, playerStats);
        } else if (enemy.kind === 'cruiser') {
          powerups.spawn(enemy.pos.x, enemy.pos.y, null, playerStats);
        } else if (enemy.kind === 'boss') {
          // Boss shower of 2 PC Component upgrades!
          powerups.spawn(enemy.pos.x - 0.6, enemy.pos.y + 1.0, 'gpu', playerStats);
          powerups.spawn(enemy.pos.x + 0.6, enemy.pos.y - 1.0, 'mobo', playerStats);
        } else if (Math.random() < 0.16) {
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
            e.pos.x = Math.max(anchorX, e.pos.x - 4.5 * dt);
          } else {
            const amp = 2.6;
            const speedMult = e.hp < e.maxHp * 0.45 ? 1.55 : 1.0;
            e.pos.y = Math.sin(e.age * 1.15 * speedMult) * amp;
            e.pos.x = anchorX + Math.sin(e.age * 0.7) * 0.9;
          }
        }

        // Enemy firing AI (only when on screen!)
        if (e.pos.x < bounds.right - 0.4 && e.pos.x > bounds.left + 1.0) {
          e.fireCooldown -= dt;
          if (e.fireCooldown <= 0) {
            if (e.kind === 'scout') {
              weapons.fireEnemyShot(e.pos.x - 0.85, e.pos.y, -12.5, 0, false);
              e.fireCooldown = 1.9 + Math.random() * 0.8;
            } else if (e.kind === 'striker') {
              const dx = playerPos.x - e.pos.x;
              const dy = playerPos.y - e.pos.y;
              const d = Math.max(0.1, Math.hypot(dx, dy));
              weapons.fireEnemyShot(e.pos.x - 0.7, e.pos.y, (dx / d) * 13.5, (dy / d) * 13.5, false);
              e.fireCooldown = 1.65 + Math.random() * 0.6;
            } else if (e.kind === 'turret') {
              const dx = playerPos.x - e.pos.x;
              const dy = playerPos.y - e.pos.y;
              const d = Math.max(0.1, Math.hypot(dx, dy));
              weapons.fireEnemyShot(e.pos.x, e.pos.y + (e.isCeiling ? -0.5 : 0.5), (dx / d) * 11.5, (dy / d) * 11.5, true);
              e.fireCooldown = 1.55;
            } else if (e.kind === 'cruiser') {
              weapons.fireEnemyShot(e.pos.x - 1.2, e.pos.y + 0.85, -13, 1.4, false);
              weapons.fireEnemyShot(e.pos.x - 1.2, e.pos.y, -14, 0, true);
              weapons.fireEnemyShot(e.pos.x - 1.2, e.pos.y - 0.85, -13, -1.4, false);
              e.fireCooldown = 1.45;
            } else if (e.kind === 'boss') {
              e.patternTimer = (e.patternTimer + 1) % 3;
              const enraged = e.hp < e.maxHp * 0.45;
              if (e.patternTimer === 0) {
                // Twin mandible laser beams + aimed center orb
                weapons.fireEnemyShot(e.pos.x - 2.9, e.pos.y + 1.85, -14.5, 0, false);
                weapons.fireEnemyShot(e.pos.x - 2.9, e.pos.y - 1.85, -14.5, 0, false);
                const dx = playerPos.x - (e.pos.x - 1.6);
                const dy = playerPos.y - e.pos.y;
                const d = Math.max(0.1, Math.hypot(dx, dy));
                weapons.fireEnemyShot(e.pos.x - 1.6, e.pos.y, (dx / d) * 13, (dy / d) * 13, true);
              } else if (e.patternTimer === 1) {
                // Classic Space Impact fan spread!
                const count = enraged ? 7 : 5;
                for (let k = 0; k < count; k++) {
                  const a = Math.PI + ((k - (count - 1) / 2) * 0.21);
                  weapons.fireEnemyShot(e.pos.x - 1.8, e.pos.y, Math.cos(a) * 12.2, Math.sin(a) * 12.2, true);
                }
              } else {
                // Dual sweeping cannon barrage
                for (const sy of [-1.85, 1.85]) {
                  for (const vy of [-2.4, 0, 2.4]) {
                    weapons.fireEnemyShot(e.pos.x - 2.6, e.pos.y + sy, -13.5, vy, false);
                  }
                }
              }
              e.fireCooldown = enraged ? 0.85 : 1.15;
            }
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
