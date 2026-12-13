import * as THREE from 'three';

// 7 Collectible 3D Computer Component Power-Ups!
export const COMPONENT_DEFS = {
  gpu: {
    id: 'gpu',
    short: 'GPU',
    name: 'RTX GPU',
    effect: 'SPREAD SHOT UP!',
    color: 0xfb923c,
    cssColor: '#fb923c',
    weight: 28
  },
  cpu: {
    id: 'cpu',
    short: 'CPU',
    name: 'OVERCLOCK CPU',
    effect: 'FIRE RATE UP!',
    color: 0x38bdf8,
    cssColor: '#38bdf8',
    weight: 24
  },
  ram: {
    id: 'ram',
    short: 'RAM',
    name: 'DDR5 RGB RAM',
    effect: 'WINGMAN DRONE!',
    color: 0xc084fc,
    cssColor: '#c084fc',
    weight: 20
  },
  ssd: {
    id: 'ssd',
    short: 'SSD',
    name: 'NVMe SSD',
    effect: 'SHIELD + SPEED!',
    color: 0x34d399,
    cssColor: '#34d399',
    weight: 14
  },
  psu: {
    id: 'psu',
    short: 'PSU',
    name: '1000W PSU',
    effect: '+1 EMP NOVA!',
    color: 0xfacc15,
    cssColor: '#facc15',
    weight: 12
  },
  cooler: {
    id: 'cooler',
    short: 'AIO',
    name: 'AIO COOLER',
    effect: '+1 HULL REPAIR!',
    color: 0x60a5fa,
    cssColor: '#60a5fa',
    weight: 10
  },
  mobo: {
    id: 'mobo',
    short: 'MOBO',
    name: 'ATX MOTHERBOARD',
    effect: 'FULL RIG OVERDRIVE!',
    color: 0xfde047,
    cssColor: '#fde047',
    weight: 5
  }
};

const COMPONENT_LIST = Object.values(COMPONENT_DEFS);

export function pickRandomComponentType(playerStats = null) {
  const pool = COMPONENT_LIST.map((c) => {
    let w = c.weight;
    if (playerStats) {
      if (c.id === 'cooler' && playerStats.hp < playerStats.maxHp) w *= 1.35;
      if (c.id === 'gpu' && playerStats.weaponLevel < 4) w *= 1.25;
      if (c.id === 'ram' && playerStats.droneCount < 2) w *= 1.2;
      if (c.id === 'ssd' && playerStats.shield <= 0) w *= 1.25;
    }
    return { id: c.id, w };
  });
  const total = pool.reduce((s, p) => s + p.w, 0);
  let r = Math.random() * total;
  for (const item of pool) {
    r -= item.w;
    if (r <= 0) return item.id;
  }
  return 'gpu';
}

function buildComponentMesh(type) {
  const def = COMPONENT_DEFS[type] || COMPONENT_DEFS.gpu;
  const root = new THREE.Group();

  const pcbDark = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.55 });
  const pcbGreen = new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.5, metalness: 0.35 });
  const metalSilver = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.85 });
  const metalDark = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.78 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0x78350f,
    emissiveIntensity: 0.35,
    roughness: 0.25,
    metalness: 0.9
  });
  const accentMat = new THREE.MeshBasicMaterial({ color: def.color });

  const itemGroup = new THREE.Group();

  if (type === 'gpu') {
    // Dual-fan Graphics Card shroud + RGB strip + PCIe gold pins
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.56, 0.24), metalDark);
    itemGroup.add(body);

    const rgbBar = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.07, 0.27), accentMat);
    rgbBar.position.set(0, 0.24, 0);
    itemGroup.add(rgbBar);

    const fanGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.06, 14);
    fanGeo.rotateX(Math.PI / 2);
    for (const fx of [-0.28, 0.28]) {
      const fanRing = new THREE.Mesh(fanGeo, metalSilver);
      fanRing.position.set(fx, -0.02, 0.12);
      itemGroup.add(fanRing);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.08, 10).rotateX(Math.PI / 2), accentMat);
      hub.position.set(fx, -0.02, 0.13);
      itemGroup.add(hub);
    }

    const pcie = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.09, 0.06), goldMat);
    pcie.position.set(-0.1, -0.32, 0);
    itemGroup.add(pcie);
  } else if (type === 'cpu') {
    // Processor chip: square teal PCB + chamfered silver IHS + gold pin perimeter
    const substrate = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.84, 0.12), pcbGreen);
    itemGroup.add(substrate);

    const ihs = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.16), metalSilver);
    ihs.position.z = 0.05;
    itemGroup.add(ihs);

    const dieGlow = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.18), accentMat);
    dieGlow.position.z = 0.055;
    itemGroup.add(dieGlow);

    const pinBorder = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.05), goldMat);
    pinBorder.position.z = -0.06;
    itemGroup.add(pinBorder);
  } else if (type === 'ram') {
    // Sleek DDR5 RGB Stick
    const stick = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.36, 0.14), pcbDark);
    itemGroup.add(stick);

    const rgbDiffuser = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.1, 0.16), accentMat);
    rgbDiffuser.position.y = 0.2;
    itemGroup.add(rgbDiffuser);

    const pins = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.07, 0.06), goldMat);
    pins.position.y = -0.21;
    itemGroup.add(pins);

    for (const fx of [-0.36, 0, 0.36]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 0.17), metalSilver);
      fin.position.set(fx, -0.02, 0);
      itemGroup.add(fin);
    }
  } else if (type === 'ssd') {
    // NVMe M.2 Drive
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.34, 0.09), pcbDark);
    itemGroup.add(board);

    const controller = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.13), accentMat);
    controller.position.set(-0.24, 0, 0.02);
    itemGroup.add(controller);

    const nand1 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.12), metalDark);
    nand1.position.set(0.14, 0, 0.02);
    itemGroup.add(nand1);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.05, 0.11), accentMat);
    stripe.position.set(0, 0.13, 0.02);
    itemGroup.add(stripe);

    const notch = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.3, 0.09), goldMat);
    notch.position.set(-0.6, 0, 0);
    itemGroup.add(notch);
  } else if (type === 'psu') {
    // Modular Power Supply cube with intake fan & high-voltage stripe
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.68, 0.64), metalDark);
    itemGroup.add(box);

    const grille = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.04, 10, 18), accentMat);
    grille.position.z = 0.33;
    itemGroup.add(grille);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.08, 12).rotateX(Math.PI / 2), metalSilver);
    hub.position.z = 0.33;
    itemGroup.add(hub);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.1, 0.68), accentMat);
    stripe.position.y = -0.22;
    itemGroup.add(stripe);
  } else if (type === 'cooler') {
    // AIO Liquid Cooler Infinity-Mirror Pump Block
    const block = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.32, 20).rotateX(Math.PI / 2), metalDark);
    itemGroup.add(block);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.055, 10, 22), accentMat);
    ring.position.z = 0.16;
    itemGroup.add(ring);

    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 16).rotateX(Math.PI / 2), accentMat);
    core.position.z = 0.16;
    itemGroup.add(core);

    const tube1 = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.05, 8, 16, Math.PI * 0.9), metalSilver);
    tube1.position.set(0.34, 0.2, -0.05);
    itemGroup.add(tube1);
  } else {
    // Rare ATX Motherboard!
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.0, 0.1), pcbDark);
    itemGroup.add(board);

    const socket = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.14), goldMat);
    socket.position.set(-0.08, 0.2, 0.04);
    itemGroup.add(socket);

    const vrm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.46, 0.16), metalSilver);
    vrm.position.set(-0.32, 0.18, 0.05);
    itemGroup.add(vrm);

    for (const sy of [-0.14, -0.32]) {
      const slot = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.07, 0.14), accentMat);
      slot.position.set(-0.04, sy, 0.04);
      itemGroup.add(slot);
    }

    const ramSlots = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.44, 0.14), accentMat);
    ramSlots.position.set(0.26, 0.2, 0.04);
    itemGroup.add(ramSlots);
  }

  root.add(itemGroup);

  // Outer glowing holographic containment ring
  const haloRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.88, 0.045, 10, 28),
    new THREE.MeshBasicMaterial({
      color: def.color,
      transparent: true,
      opacity: 0.85
    })
  );
  root.add(haloRing);

  return { root, itemGroup, haloRing, def };
}

export function createPowerupManager(scene, vfx) {
  const items = [];

  return {
    items,

    spawn(x, y, type = null, playerStats = null) {
      const chosen = type || pickRandomComponentType(playerStats);
      const { root, itemGroup, haloRing, def } = buildComponentMesh(chosen);

      // Soft additive neon glow behind the component
      const glowSprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: vfx.textures.orangeGlowTex,
          color: def.color,
          transparent: true,
          opacity: 0.52,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      glowSprite.scale.setScalar(2.4);
      root.add(glowSprite);

      root.position.set(x, y, 0);
      scene.add(root);

      items.push({
        type: chosen,
        def,
        mesh: root,
        itemGroup,
        haloRing,
        baseY: y,
        age: 0,
        vx: -3.2,
        radius: 0.92
      });
    },

    update(dt, playerPos, playerRadius, leftBound, onCollect) {
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        it.age += dt;

        // Gentle magnetic pull when player flies close
        const dx = playerPos.x - it.mesh.position.x;
        const dy = playerPos.y - it.mesh.position.y;
        const dist = Math.hypot(dx, dy);

        if (dist < 3.6) {
          const pull = (1 - dist / 3.6) * 11.5;
          it.mesh.position.x += (dx / Math.max(0.01, dist)) * pull * dt;
          it.mesh.position.y += (dy / Math.max(0.01, dist)) * pull * dt;
          it.baseY = it.mesh.position.y;
        } else {
          it.mesh.position.x += it.vx * dt;
          it.mesh.position.y = it.baseY + Math.sin(it.age * 3.8) * 0.34;
        }

        it.itemGroup.rotation.y += 2.2 * dt;
        it.itemGroup.rotation.x = Math.sin(it.age * 2.5) * 0.25;
        it.haloRing.rotation.z -= 1.8 * dt;
        const pulse = 1 + Math.sin(it.age * 6) * 0.08;
        it.haloRing.scale.setScalar(pulse);

        if (dist < it.radius + playerRadius) {
          vfx.spawnPickupBurst(it.mesh.position, it.def.color);
          onCollect(it);
          scene.remove(it.mesh);
          items.splice(i, 1);
          continue;
        }

        if (it.mesh.position.x < leftBound - 2.5) {
          scene.remove(it.mesh);
          items.splice(i, 1);
        }
      }
    },

    clear() {
      for (const it of items) {
        scene.remove(it.mesh);
      }
      items.length = 0;
    }
  };
}
