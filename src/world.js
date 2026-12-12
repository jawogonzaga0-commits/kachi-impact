import * as THREE from 'three';

export const CORRIDOR_HALF_H = 5.35; // Playable Y bounds: [-5.35, +5.35]
export const WALL_SURFACE_Y = 6.35;  // Inner face of 3D ceiling/floor ledges

const STAGE_PALETTES = [
  {
    name: 'CIRCUIT TRENCH',
    bg: 0x1d1330,
    fog: 0x221638,
    wall: 0x2f2544,
    rib: 0x453564,
    backWall: 0x3b2a58,
    accent: 0xf97316,
    accent2: 0x38bdf8
  },
  {
    name: 'THERMAL CORE',
    bg: 0x261224,
    fog: 0x2c1528,
    wall: 0x3d2236,
    rib: 0x5c304e,
    backWall: 0x46233e,
    accent: 0xfb7185,
    accent2: 0xfbbf24
  },
  {
    name: 'QUANTUM VAULT',
    bg: 0x0e1d30,
    fog: 0x12263d,
    wall: 0x1e3552,
    rib: 0x2b4e74,
    backWall: 0x1c3450,
    accent: 0x2dd4bf,
    accent2: 0x818cf8
  }
];

function makeCircuitWallTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#31234a';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle recessed metallic panels
  ctx.strokeStyle = 'rgba(20, 12, 35, 0.72)';
  ctx.lineWidth = 6;
  for (let x = 0; x < 512; x += 128) {
    ctx.strokeRect(x + 4, 4, 120, 504);
  }
  ctx.strokeStyle = 'rgba(130, 108, 178, 0.16)';
  ctx.lineWidth = 2;
  for (let y = 64; y < 512; y += 128) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  // Faint motherboard/PCB trace lines in background
  ctx.strokeStyle = 'rgba(167, 139, 250, 0.18)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 16; i++) {
    const y = 32 + i * 30;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(140 + (i * 53) % 180, y);
    ctx.lineTo(165 + (i * 53) % 180, y + 18);
    ctx.lineTo(512, y + 18);
    ctx.stroke();

    ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.beginPath();
    ctx.arc(140 + (i * 53) % 180, y, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createTrenchWorld(scene) {
  const palette = STAGE_PALETTES[0];
  scene.background = new THREE.Color(palette.bg);
  scene.fog = new THREE.FogExp2(palette.fog, 0.024);

  const wallMat = new THREE.MeshStandardMaterial({
    color: palette.wall,
    roughness: 0.58,
    metalness: 0.45
  });
  const ribMat = new THREE.MeshStandardMaterial({
    color: palette.rib,
    roughness: 0.48,
    metalness: 0.55
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x1b1429,
    roughness: 0.42,
    metalness: 0.65
  });
  const glowMat = new THREE.MeshBasicMaterial({ color: palette.accent });
  const glowMat2 = new THREE.MeshBasicMaterial({ color: palette.accent2 });

  const backTex = makeCircuitWallTexture();
  const backMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: backTex,
    roughness: 0.72,
    metalness: 0.25
  });

  // Far recessed corridor backdrop wall (matches deep purple industrial wall in reference)
  const backPlane = new THREE.Mesh(new THREE.PlaneGeometry(92, 24), backMat);
  backPlane.position.set(0, 0, -7.2);
  scene.add(backPlane);

  // Scrolling foreground/midground 3D trench ceiling & floor tiles
  const SEG_W = 4.0;
  const SEG_COUNT = 14;
  const SPAN = SEG_W * SEG_COUNT;
  const halfSpan = SPAN / 2;

  const topSegments = [];
  const bottomSegments = [];
  const backPillars = [];

  const mainSlabGeo = new THREE.BoxGeometry(SEG_W - 0.08, 3.6, 5.4);
  const ridgeGeo = new THREE.BoxGeometry(1.15, 0.48, 5.65);
  const bevelLipGeo = new THREE.BoxGeometry(SEG_W, 0.34, 0.55);
  const ventGeo = new THREE.BoxGeometry(1.6, 0.14, 0.22);
  const pillarGeo = new THREE.BoxGeometry(0.95, 16.5, 1.35);
  const pillarLightGeo = new THREE.BoxGeometry(0.14, 6.2, 0.16);

  function buildTrenchSegment(isTop, idx) {
    const group = new THREE.Group();
    const dir = isTop ? 1 : -1;

    // Thick armored ceiling/floor bunker block
    const slab = new THREE.Mesh(mainSlabGeo, wallMat);
    slab.position.set(0, dir * (WALL_SURFACE_Y + 1.8), -0.4);
    slab.receiveShadow = true;
    group.add(slab);

    // Corrugated industrial armor ribs (matches reference chunky ledges!)
    for (const rx of [-1.2, 0.2, 1.4]) {
      const ridge = new THREE.Mesh(ridgeGeo, ribMat);
      ridge.position.set(rx, dir * (WALL_SURFACE_Y + 0.18), -0.2);
      group.add(ridge);
    }

    // Front dark trim rail
    const lip = new THREE.Mesh(bevelLipGeo, trimMat);
    lip.position.set(0, dir * (WALL_SURFACE_Y + 0.14), 2.38);
    group.add(lip);

    // Occasional glowing thermal/power conduit strip
    if (idx % 3 === 0) {
      const vent = new THREE.Mesh(ventGeo, idx % 6 === 0 ? glowMat : glowMat2);
      vent.position.set(0, dir * (WALL_SURFACE_Y + 0.08), 2.66);
      group.add(vent);
    }

    return group;
  }

  for (let i = 0; i < SEG_COUNT; i++) {
    const x = -halfSpan + i * SEG_W;

    const topSeg = buildTrenchSegment(true, i);
    topSeg.position.x = x;
    scene.add(topSeg);
    topSegments.push(topSeg);

    const botSeg = buildTrenchSegment(false, i);
    botSeg.position.x = x;
    scene.add(botSeg);
    bottomSegments.push(botSeg);

    // Deep background vertical bulkhead pillars (parallax layer!)
    if (i % 2 === 0) {
      const pGroup = new THREE.Group();
      const pillar = new THREE.Mesh(pillarGeo, ribMat);
      pGroup.add(pillar);
      const strip = new THREE.Mesh(pillarLightGeo, i % 4 === 0 ? glowMat2 : glowMat);
      strip.position.set(0.42, 0, 0.68);
      pGroup.add(strip);
      pGroup.position.set(x, 0, -5.8);
      scene.add(pGroup);
      backPillars.push(pGroup);
    }
  }

  // Subtle floating dust/data-spark parallax particles
  const dustCount = 70;
  const dustPositions = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPositions[i * 3] = (Math.random() - 0.5) * 38;
    dustPositions[i * 3 + 1] = (Math.random() - 0.5) * (CORRIDOR_HALF_H * 2.1);
    dustPositions[i * 3 + 2] = -4.5 + Math.random() * 5.2;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  const dustMat = new THREE.PointsMaterial({
    color: 0xe2d9ff,
    size: 0.14,
    transparent: true,
    opacity: 0.55
  });
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  scene.add(dustPoints);

  let currentStageIndex = 0;

  return {
    getStagePalette(stageNum) {
      return STAGE_PALETTES[(stageNum - 1) % STAGE_PALETTES.length];
    },

    setStage(stageNum) {
      const idx = (stageNum - 1) % STAGE_PALETTES.length;
      currentStageIndex = idx;
      const p = STAGE_PALETTES[idx];
      scene.background.setHex(p.bg);
      scene.fog.color.setHex(p.fog);
      wallMat.color.setHex(p.wall);
      ribMat.color.setHex(p.rib);
      glowMat.color.setHex(p.accent);
      glowMat2.color.setHex(p.accent2);
    },

    update(dt, scrollSpeed = 8.5) {
      const dx = scrollSpeed * dt;

      for (const seg of topSegments) {
        seg.position.x -= dx;
        if (seg.position.x < -halfSpan) seg.position.x += SPAN;
      }
      for (const seg of bottomSegments) {
        seg.position.x -= dx;
        if (seg.position.x < -halfSpan) seg.position.x += SPAN;
      }

      const bgDx = dx * 0.48;
      for (const p of backPillars) {
        p.position.x -= bgDx;
        if (p.position.x < -halfSpan) p.position.x += SPAN;
      }
      backTex.offset.x += dt * (scrollSpeed * 0.022);

      const posAttr = dustGeo.getAttribute('position');
      for (let i = 0; i < dustCount; i++) {
        let px = posAttr.getX(i) - dx * (0.35 + (i % 5) * 0.14);
        if (px < -19) px = 19;
        posAttr.setX(i, px);
      }
      posAttr.needsUpdate = true;
    },

    getStageIndex() {
      return currentStageIndex;
    }
  };
}
