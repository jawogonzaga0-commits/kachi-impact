import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import kachiModelUrl from '../kachi-impact.glb?url';
import { CORRIDOR_HALF_H } from './world.js';

function createWingmanDroneMesh(vfx) {
  // Inspired directly by the white/orange orb drone beneath the fighter in the reference!
  const group = new THREE.Group();

  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.25, metalness: 0.5 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.7 });
  const orangeMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0x9a3412,
    emissiveIntensity: 0.45,
    roughness: 0.3,
    metalness: 0.6
  });
  const coreMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

  group.add(new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), whiteMat));
  group.add(new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.055, 8, 18), darkMat));
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), coreMat);
  core.position.z = 0.24;
  group.add(core);

  // 4 little diagonal orange thruster pods around the orb
  const finGeo = new THREE.ConeGeometry(0.09, 0.22, 6);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const fin = new THREE.Mesh(finGeo, orangeMat);
    fin.position.set(Math.cos(a) * 0.34, Math.sin(a) * 0.34, 0);
    fin.rotation.z = a - Math.PI / 2;
    group.add(fin);
  }

  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: vfx.textures.orangeGlowTex,
      color: 0xc084fc,
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  halo.scale.setScalar(1.3);
  group.add(halo);

  return group;
}

export async function createPlayerShip(scene, vfx) {
  const loader = new GLTFLoader();
  const gltf = await loader.loadAsync(kachiModelUrl);
  const model = gltf.scene;

  model.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
      child.frustumCulled = false;
      if (child.material) {
        child.material.roughness = 0.48;
        child.material.metalness = 0.14;
      }
    }
  });

  // Orient Kachi (+Z front in GLB) to face RIGHT (+X) in our 2.5D side-scroller!
  const SHIP_SCALE = 2.65;
  model.rotation.y = Math.PI / 2;
  model.scale.setScalar(SHIP_SCALE);

  const root = new THREE.Group();
  const shipPivot = new THREE.Group();
  shipPivot.add(model);
  root.add(shipPivot);

  // Rear Jet Afterburner Flame aligned directly with the jet exhaust nozzle
  const thrusterGroup = new THREE.Group();
  thrusterGroup.position.set(-1.18, -0.66, 0);

  const outerFlameGeo = new THREE.ConeGeometry(0.24, 1.35, 10);
  outerFlameGeo.rotateZ(Math.PI / 2); // Tip points -X (backward)
  outerFlameGeo.translate(-0.62, 0, 0);
  const outerFlameMat = new THREE.MeshBasicMaterial({
    color: 0xf97316,
    transparent: true,
    opacity: 0.88
  });
  const outerFlame = new THREE.Mesh(outerFlameGeo, outerFlameMat);
  thrusterGroup.add(outerFlame);

  const innerFlameGeo = new THREE.ConeGeometry(0.13, 0.88, 8);
  innerFlameGeo.rotateZ(Math.PI / 2);
  innerFlameGeo.translate(-0.38, 0, 0);
  const innerFlameMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
  const innerFlame = new THREE.Mesh(innerFlameGeo, innerFlameMat);
  thrusterGroup.add(innerFlame);

  const engineGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: vfx.textures.orangeGlowTex,
      color: 0xfb923c,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  engineGlow.scale.set(2.0, 1.5, 1);
  engineGlow.position.set(-0.22, 0, 0.15);
  thrusterGroup.add(engineGlow);

  const engineLight = new THREE.PointLight(0xfb923c, 2.2, 6.5);
  engineLight.position.set(-0.5, 0, 0.6);
  thrusterGroup.add(engineLight);

  shipPivot.add(thrusterGroup);

  // Energy Shield Bubble (visible when SSD shield or Overdrive/Cryo invuln is active)
  const shieldMesh = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.55, 2),
    new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.22,
      wireframe: true
    })
  );
  shieldMesh.position.set(0, -0.1, 0);
  shieldMesh.visible = false;
  root.add(shieldMesh);

  // Overdrive golden aura halo
  const overdriveHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: vfx.textures.orangeGlowTex,
      color: 0xfde047,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  overdriveHalo.scale.setScalar(4.2);
  overdriveHalo.visible = false;
  root.add(overdriveHalo);

  scene.add(root);

  // Up to 2 Orbiting RAM Wingman Drones
  const drones = [createWingmanDroneMesh(vfx), createWingmanDroneMesh(vfx)];
  drones.forEach((d) => {
    d.visible = false;
    scene.add(d);
  });

  const muzzleOffset = new THREE.Vector3(1.36, -0.68, 0);
  const worldMuzzle = new THREE.Vector3();
  const worldExhaust = new THREE.Vector3();

  let vx = 0;
  let vy = 0;
  let puffTimer = 0;
  let invulnTimer = 0;
  let shieldPips = 0;
  let droneCount = 0;
  let overdriveTimer = 0;
  let speedBoostLevel = 0;

  return {
    root,
    pos: root.position,
    radius: 0.82,

    reset(startX = -7.8) {
      root.position.set(startX, 0, 0);
      shipPivot.rotation.set(0, 0, 0);
      root.visible = true;
      vx = 0;
      vy = 0;
      invulnTimer = 1.0;
      shieldPips = 0;
      droneCount = 0;
      overdriveTimer = 0;
      speedBoostLevel = 0;
      drones.forEach((d) => {
        d.visible = false;
      });
      shieldMesh.visible = false;
      overdriveHalo.visible = false;
    },

    getMuzzlePosition() {
      worldMuzzle.copy(muzzleOffset).add(root.position);
      return worldMuzzle;
    },

    getDronePositions() {
      const list = [];
      for (let i = 0; i < droneCount; i++) {
        list.push(drones[i].position.clone());
      }
      return list;
    },

    setShieldPips(n) {
      shieldPips = Math.max(0, Math.min(3, n));
    },
    getShieldPips() {
      return shieldPips;
    },
    setDroneCount(n) {
      droneCount = Math.max(0, Math.min(2, n));
      drones.forEach((d, idx) => {
        d.visible = idx < droneCount;
      });
    },
    getDroneCount() {
      return droneCount;
    },
    setSpeedBoost(lv) {
      speedBoostLevel = Math.max(0, Math.min(4, lv));
    },
    triggerOverdrive(seconds = 10) {
      overdriveTimer = Math.max(overdriveTimer, seconds);
    },
    isOverdrive() {
      return overdriveTimer > 0;
    },
    getOverdriveRemaining() {
      return overdriveTimer;
    },
    setInvulnerable(seconds) {
      invulnTimer = seconds <= 0 ? 0 : Math.max(invulnTimer, seconds);
    },
    isInvulnerable() {
      return invulnTimer > 0 || overdriveTimer > 0;
    },

    update(dt, elapsed, input, bounds, isPlaying) {
      if (invulnTimer > 0) invulnTimer = Math.max(0, invulnTimer - dt);
      if (overdriveTimer > 0) overdriveTimer = Math.max(0, overdriveTimer - dt);

      if (isPlaying) {
        const moveSpeed = 12.2 + speedBoostLevel * 1.15 + (overdriveTimer > 0 ? 1.8 : 0);

        if (input.pointerActive && input.pointerWorld) {
          // Smooth responsive pointer/touch tracking with slight finger offset
          const tx = THREE.MathUtils.clamp(input.pointerWorld.x, bounds.left + 1.4, bounds.right - 2.0);
          const ty = THREE.MathUtils.clamp(input.pointerWorld.y, -CORRIDOR_HALF_H + 1.05, CORRIDOR_HALF_H - 1.1);
          const dx = tx - root.position.x;
          const dy = ty - root.position.y;
          vx = dx * 12;
          vy = dy * 12;
          root.position.x += dx * Math.min(1, 14 * dt);
          root.position.y += dy * Math.min(1, 14 * dt);
        } else {
          let ix = (input.right ? 1 : 0) - (input.left ? 1 : 0);
          let iy = (input.up ? 1 : 0) - (input.down ? 1 : 0);
          const len = Math.hypot(ix, iy);
          if (len > 1) {
            ix /= len;
            iy /= len;
          }
          const targetVx = ix * moveSpeed;
          const targetVy = iy * moveSpeed;
          const accel = 1 - Math.exp(-16 * dt);
          vx = THREE.MathUtils.lerp(vx, targetVx, accel);
          vy = THREE.MathUtils.lerp(vy, targetVy, accel);
          root.position.x += vx * dt;
          root.position.y += vy * dt;
        }

        // Clamp safely inside the 3D trench corridor
        root.position.x = THREE.MathUtils.clamp(root.position.x, bounds.left + 1.4, bounds.right - 2.0);
        root.position.y = THREE.MathUtils.clamp(root.position.y, -CORRIDOR_HALF_H + 1.1, CORRIDOR_HALF_H - 1.15);

        // Juicy 3D pitch + banking roll as Kachi climbs/dives!
        const targetPitch = THREE.MathUtils.clamp(vy * 0.032, -0.34, 0.34);
        const targetRoll = THREE.MathUtils.clamp(-vy * 0.048, -0.52, 0.52);
        shipPivot.rotation.z = THREE.MathUtils.lerp(shipPivot.rotation.z, targetPitch, 1 - Math.exp(-11 * dt));
        shipPivot.rotation.x = THREE.MathUtils.lerp(shipPivot.rotation.x, targetRoll, 1 - Math.exp(-11 * dt));
      } else {
        // Gentle menu showcase hover!
        root.position.x = THREE.MathUtils.lerp(root.position.x, bounds.left * 0.42, 1 - Math.exp(-4 * dt));
        root.position.y = Math.sin(elapsed * 2.2) * 0.65;
        shipPivot.rotation.z = Math.cos(elapsed * 2.2) * 0.09;
        shipPivot.rotation.x = Math.sin(elapsed * 1.4) * 0.16;
      }

      // Thruster flame flicker & exhaust puffs
      const thrustBoost = isPlaying && vx > 1.5 ? 1.38 : 1.0;
      const flicker = (0.85 + Math.sin(elapsed * 55) * 0.16 + Math.random() * 0.14) * thrustBoost;
      outerFlame.scale.set(flicker, 0.9 + Math.random() * 0.2, 0.9 + Math.random() * 0.2);
      innerFlame.scale.set(flicker * 0.95, 1, 1);
      engineLight.intensity = 1.9 + flicker * 0.7;

      puffTimer -= dt;
      if (puffTimer <= 0) {
        puffTimer = 0.035;
        worldExhaust.set(-1.35, -0.66, 0).add(root.position);
        vfx.spawnThrusterPuff(worldExhaust);
      }

      // Shield & Overdrive visual aura
      const showShield = shieldPips > 0 || invulnTimer > 0.25;
      shieldMesh.visible = showShield;
      if (showShield) {
        shieldMesh.rotation.y += 1.8 * dt;
        shieldMesh.rotation.x += 0.9 * dt;
        shieldMesh.material.color.setHex(overdriveTimer > 0 ? 0xfde047 : shieldPips > 0 ? 0x34d399 : 0x60a5fa);
        shieldMesh.material.opacity = 0.18 + Math.sin(elapsed * 8) * 0.06;
      }

      overdriveHalo.visible = overdriveTimer > 0;
      if (overdriveTimer > 0) {
        overdriveHalo.material.opacity = 0.36 + Math.sin(elapsed * 14) * 0.12;
      }

      // Blink cleanly during post-hit invulnerability
      if (invulnTimer > 0 && overdriveTimer <= 0) {
        shipPivot.visible = Math.floor(elapsed * 22) % 2 === 0;
      } else {
        shipPivot.visible = true;
      }

      // Update Orbiting RAM Wingman Drones (hovering neatly near front-below & front-above!)
      for (let i = 0; i < droneCount; i++) {
        const d = drones[i];
        const side = i === 0 ? -1 : 1;
        const targetX = root.position.x + 1.15 + Math.cos(elapsed * 3.2 + i * Math.PI) * 0.28;
        const targetY = root.position.y + side * 1.48 + Math.sin(elapsed * 4.0 + i * Math.PI) * 0.22;
        d.position.x = THREE.MathUtils.lerp(d.position.x, targetX, 1 - Math.exp(-10 * dt));
        d.position.y = THREE.MathUtils.lerp(d.position.y, targetY, 1 - Math.exp(-10 * dt));
        d.position.z = Math.sin(elapsed * 3.2 + i * Math.PI) * 0.25;
        d.rotation.y += 2.6 * dt;
        d.rotation.z += 1.4 * dt;
      }
    }
  };
}
