import * as THREE from 'three';
import { CORRIDOR_HALF_H } from './world.js';

export function createWeaponSystem(scene, vfx) {
  const playerBullets = [];
  const enemyBullets = [];

  // Tapered bright orange-yellow plasma bolt matching reference screenshot!
  const pBoltCoreGeo = new THREE.ConeGeometry(0.14, 0.92, 8);
  pBoltCoreGeo.rotateZ(-Math.PI / 2); // Tip points +X (right)
  const pBoltCoreMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

  const pBoltTrailGeo = new THREE.ConeGeometry(0.19, 1.05, 8);
  pBoltTrailGeo.rotateZ(Math.PI / 2); // Trail tapers back -X
  const pBoltTrailMat = new THREE.MeshBasicMaterial({
    color: 0xf97316,
    transparent: true,
    opacity: 0.88
  });

  // Homing overdrive missile (Motherboard overdrive!)
  const missileGeo = new THREE.ConeGeometry(0.16, 0.78, 6);
  missileGeo.rotateZ(-Math.PI / 2);
  const missileMat = new THREE.MeshBasicMaterial({ color: 0x34d399 });

  // Enemy cyan-blue plasma bolt (matching reference blue enemy shots!)
  const eBoltGeo = new THREE.ConeGeometry(0.16, 0.88, 8);
  eBoltGeo.rotateZ(Math.PI / 2); // Tip points -X (left)
  const eBoltMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const eBoltInnerGeo = new THREE.SphereGeometry(0.12, 8, 8);
  const eBoltInnerMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });

  const eOrbGeo = new THREE.SphereGeometry(0.24, 10, 10);
  const eOrbMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });

  // Heavy high-damage crimson plasma ordnance (2 DMG!)
  const eHeavyOrbGeo = new THREE.SphereGeometry(0.32, 12, 12);
  const eHeavyOrbMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
  const eHeavyCoreGeo = new THREE.SphereGeometry(0.17, 8, 8);
  const eHeavyCoreMat = new THREE.MeshBasicMaterial({ color: 0xffe4e6 });
  const eHeavyBoltMat = new THREE.MeshBasicMaterial({ color: 0xfb7185 });

  function spawnPlayerBolt({ x, y, vx, vy, damage = 1, scale = 1, homing = false, colorHex = null }) {
    const group = new THREE.Group();

    if (homing) {
      const mesh = new THREE.Mesh(missileGeo, missileMat);
      group.add(mesh);
    } else {
      const core = new THREE.Mesh(pBoltCoreGeo, pBoltCoreMat);
      core.position.x = 0.14;
      group.add(core);
      const trail = new THREE.Mesh(pBoltTrailGeo, pBoltTrailMat);
      trail.position.x = -0.34;
      group.add(trail);
    }

    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: homing ? vfx.textures.cyanGlowTex : vfx.textures.orangeGlowTex,
        color: colorHex || (homing ? 0x34d399 : 0xfb923c),
        transparent: true,
        opacity: 0.75,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    glow.scale.set(1.3 * scale, 0.9 * scale, 1);
    group.add(glow);

    group.position.set(x, y, 0);
    group.scale.setScalar(scale);
    group.rotation.z = Math.atan2(vy, vx);
    scene.add(group);

    playerBullets.push({
      mesh: group,
      glowMat: glow.material,
      vx,
      vy,
      damage,
      radius: 0.34 * scale,
      homing,
      age: 0
    });
  }

  function spawnEnemyBolt({ x, y, vx, vy, isOrb = false, damage = 1, radius = null }) {
    const isHeavy = damage >= 2;
    const group = new THREE.Group();
    if (isOrb) {
      if (isHeavy) {
        group.add(new THREE.Mesh(eHeavyOrbGeo, eHeavyOrbMat));
        group.add(new THREE.Mesh(eHeavyCoreGeo, eHeavyCoreMat));
      } else {
        group.add(new THREE.Mesh(eOrbGeo, eOrbMat));
      }
    } else {
      group.add(new THREE.Mesh(eBoltGeo, isHeavy ? eHeavyBoltMat : eBoltMat));
      const inner = new THREE.Mesh(eBoltInnerGeo, isHeavy ? eHeavyCoreMat : eBoltInnerMat);
      inner.position.x = -0.18;
      group.add(inner);
      if (isHeavy) group.scale.setScalar(1.22);
    }

    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: isHeavy ? vfx.textures.orangeGlowTex : vfx.textures.cyanGlowTex,
        color: isHeavy ? 0xf43f5e : 0x38bdf8,
        transparent: true,
        opacity: isHeavy ? 0.92 : 0.8,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    glow.scale.setScalar(isHeavy ? 1.65 : isOrb ? 1.25 : 1.05);
    group.add(glow);

    group.position.set(x, y, 0);
    if (!isOrb) {
      group.rotation.z = Math.atan2(vy, vx) + Math.PI;
    }
    scene.add(group);

    enemyBullets.push({
      mesh: group,
      glowMat: glow.material,
      vx,
      vy,
      damage,
      isHeavy,
      radius: radius ?? (isHeavy ? 0.34 : 0.28),
      age: 0
    });
  }

  return {
    playerBullets,
    enemyBullets,

    firePlayerVolley(muzzlePos, weaponLevel, overdriveActive, dronePositions = []) {
      const lv = overdriveActive ? 4 : weaponLevel;
      const spd = overdriveActive ? 34 : 29 + weaponLevel * 1.6;
      const dmg = overdriveActive ? 1.45 : 1;

      vfx.spawnMuzzleFlash(muzzlePos, lv >= 3 || overdriveActive);

      if (lv <= 1) {
        spawnPlayerBolt({ x: muzzlePos.x, y: muzzlePos.y, vx: spd, vy: 0, damage: dmg, scale: 1.0 });
      } else if (lv === 2) {
        spawnPlayerBolt({ x: muzzlePos.x, y: muzzlePos.y + 0.28, vx: spd, vy: 0.6, damage: dmg, scale: 0.95 });
        spawnPlayerBolt({ x: muzzlePos.x, y: muzzlePos.y - 0.28, vx: spd, vy: -0.6, damage: dmg, scale: 0.95 });
      } else if (lv === 3) {
        // Classic Reference 3-Way Golden Fan Spread!
        spawnPlayerBolt({ x: muzzlePos.x + 0.15, y: muzzlePos.y, vx: spd, vy: 0, damage: dmg * 1.1, scale: 1.08 });
        spawnPlayerBolt({ x: muzzlePos.x, y: muzzlePos.y + 0.2, vx: spd * 0.95, vy: 5.4, damage: dmg, scale: 0.95 });
        spawnPlayerBolt({ x: muzzlePos.x, y: muzzlePos.y - 0.2, vx: spd * 0.95, vy: -5.4, damage: dmg, scale: 0.95 });
      } else {
        // Max Level 4: 5-Way RTX Spread Fan!
        const angles = [0, 0.14, -0.14, 0.28, -0.28];
        angles.forEach((a, idx) => {
          spawnPlayerBolt({
            x: muzzlePos.x + (idx === 0 ? 0.18 : 0),
            y: muzzlePos.y,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            damage: idx === 0 ? dmg * 1.15 : dmg * 0.92,
            scale: idx === 0 ? 1.12 : 0.92
          });
        });
      }

      // Overdrive homing micro-missiles!
      if (overdriveActive) {
        spawnPlayerBolt({
          x: muzzlePos.x - 0.2,
          y: muzzlePos.y + 0.5,
          vx: 16,
          vy: 7.5,
          damage: 1.6,
          scale: 0.95,
          homing: true
        });
        spawnPlayerBolt({
          x: muzzlePos.x - 0.2,
          y: muzzlePos.y - 0.5,
          vx: 16,
          vy: -7.5,
          damage: 1.6,
          scale: 0.95,
          homing: true
        });
      }

      // Orbiting RAM Wingman Drones fire synchronized bolts!
      for (const dp of dronePositions) {
        spawnPlayerBolt({
          x: dp.x + 0.45,
          y: dp.y,
          vx: spd * 0.98,
          vy: 0,
          damage: 0.85,
          scale: 0.78,
          colorHex: 0xc084fc
        });
      }
    },

    fireEnemyShot(x, y, vx, vy, isOrb = false, damage = 1) {
      spawnEnemyBolt({ x, y, vx, vy, isOrb, damage });
    },

    clearEnemyBullets(spawnSparks = false) {
      for (const b of enemyBullets) {
        if (spawnSparks) vfx.spawnHitSpark(b.mesh.position, true);
        scene.remove(b.mesh);
        b.glowMat.dispose();
      }
      enemyBullets.length = 0;
    },

    update(dt, bounds, enemies) {
      // Update player bullets
      for (let i = playerBullets.length - 1; i >= 0; i--) {
        const b = playerBullets[i];
        b.age += dt;

        // Homing guidance toward nearest enemy ahead
        if (b.homing && enemies.length > 0) {
          let best = null;
          let bestDist = Infinity;
          for (const e of enemies) {
            if (e.dead) continue;
            const d = Math.hypot(e.pos.x - b.mesh.position.x, e.pos.y - b.mesh.position.y);
            if (d < bestDist) {
              bestDist = d;
              best = e;
            }
          }
          if (best) {
            const desiredAngle = Math.atan2(best.pos.y - b.mesh.position.y, best.pos.x - b.mesh.position.x);
            const spd = Math.hypot(b.vx, b.vy);
            const curAngle = Math.atan2(b.vy, b.vx);
            let diff = desiredAngle - curAngle;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            const nextAngle = curAngle + THREE.MathUtils.clamp(diff, -7.5 * dt, 7.5 * dt);
            b.vx = Math.cos(nextAngle) * Math.min(30, spd + 14 * dt);
            b.vy = Math.sin(nextAngle) * Math.min(30, spd + 14 * dt);
            b.mesh.rotation.z = nextAngle;
          }
        }

        b.mesh.position.x += b.vx * dt;
        b.mesh.position.y += b.vy * dt;

        // Spark when clipping ceiling or floor trench wall (just like reference!)
        if (Math.abs(b.mesh.position.y) > CORRIDOR_HALF_H + 0.55) {
          vfx.spawnHitSpark(b.mesh.position, false);
          scene.remove(b.mesh);
          b.glowMat.dispose();
          playerBullets.splice(i, 1);
          continue;
        }

        if (b.mesh.position.x > bounds.right + 2.5 || b.mesh.position.x < bounds.left - 2.5) {
          scene.remove(b.mesh);
          b.glowMat.dispose();
          playerBullets.splice(i, 1);
        }
      }

      // Update enemy bullets
      for (let i = enemyBullets.length - 1; i >= 0; i--) {
        const b = enemyBullets[i];
        b.age += dt;
        b.mesh.position.x += b.vx * dt;
        b.mesh.position.y += b.vy * dt;

        if (
          b.mesh.position.x < bounds.left - 2.5 ||
          b.mesh.position.x > bounds.right + 3.0 ||
          Math.abs(b.mesh.position.y) > CORRIDOR_HALF_H + 0.9
        ) {
          scene.remove(b.mesh);
          b.glowMat.dispose();
          enemyBullets.splice(i, 1);
        }
      }
    },

    removePlayerBulletAt(index) {
      const b = playerBullets[index];
      if (!b) return;
      scene.remove(b.mesh);
      b.glowMat.dispose();
      playerBullets.splice(index, 1);
    },

    removeEnemyBulletAt(index) {
      const b = enemyBullets[index];
      if (!b) return;
      scene.remove(b.mesh);
      b.glowMat.dispose();
      enemyBullets.splice(index, 1);
    },

    clear() {
      for (const b of playerBullets) {
        scene.remove(b.mesh);
        b.glowMat.dispose();
      }
      playerBullets.length = 0;
      this.clearEnemyBullets(false);
    }
  };
}
