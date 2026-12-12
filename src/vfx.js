import * as THREE from 'three';

function makeCanvasTexture(size, drawFn) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createGlowTexture(inner = '#fffbeb', mid = '#fb923c', outer = 'rgba(249,115,22,0)') {
  return makeCanvasTexture(128, (ctx, s) => {
    const g = ctx.createRadialGradient(s / 2, s / 2, 2, s / 2, s / 2, s / 2);
    g.addColorStop(0, inner);
    g.addColorStop(0.28, mid);
    g.addColorStop(0.65, outer);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  });
}

export function createStarburstTexture() {
  return makeCanvasTexture(128, (ctx, s) => {
    const cx = s / 2;
    const cy = s / 2;

    // Soft orange outer halo (matching reference screenshot!)
    const halo = ctx.createRadialGradient(cx, cy, 4, cx, cy, s / 2);
    halo.addColorStop(0, 'rgba(255, 250, 200, 1)');
    halo.addColorStop(0.32, 'rgba(251, 146, 60, 0.92)');
    halo.addColorStop(0.68, 'rgba(234, 88, 12, 0.35)');
    halo.addColorStop(1, 'rgba(234, 88, 12, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, s, s);

    // Crisp 5-point bright yellow star core
    ctx.save();
    ctx.translate(cx, cy);
    ctx.beginPath();
    const spikes = 5;
    const outerR = s * 0.32;
    const innerR = s * 0.13;
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i * Math.PI) / spikes - Math.PI / 2;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fillStyle = '#fef9c3';
    ctx.fill();
    ctx.restore();
  });
}

export function createRingTexture(color = '#38bdf8') {
  return makeCanvasTexture(128, (ctx, s) => {
    const cx = s / 2;
    ctx.strokeStyle = color;
    ctx.lineWidth = 10;
    ctx.shadowColor = color;
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(cx, cx, s * 0.36, 0, Math.PI * 2);
    ctx.stroke();
  });
}

export function createVfxSystem(scene) {
  const orangeGlowTex = createGlowTexture('#ffffff', '#fb923c', 'rgba(234,88,12,0.18)');
  const cyanGlowTex = createGlowTexture('#ffffff', '#38bdf8', 'rgba(14,165,233,0.16)');
  const starTex = createStarburstTexture();
  const shockRingTex = createRingTexture('#fde047');

  const shardGeo = new THREE.OctahedronGeometry(0.16, 0);
  const particles = [];

  function spawnSprite({ tex, pos, scale = 1.2, endScale = 2.4, life = 0.28, vx = 0, vy = 0, vz = 0, rotSpeed = 0, color = 0xffffff }) {
    const mat = new THREE.SpriteMaterial({
      map: tex,
      color,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const sprite = new THREE.Sprite(mat);
    sprite.position.copy(pos);
    sprite.scale.setScalar(scale);
    scene.add(sprite);

    particles.push({
      mesh: sprite,
      mat,
      isSprite: true,
      age: 0,
      life,
      startScale: scale,
      endScale,
      vx,
      vy,
      vz,
      rotSpeed
    });
  }

  function spawnShard({ pos, color = 0xfbbf24, speed = 7, life = 0.48, scale = 0.8 }) {
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 1
    });
    const mesh = new THREE.Mesh(shardGeo, mat);
    mesh.position.copy(pos);
    mesh.scale.setScalar(scale);
    const angle = Math.random() * Math.PI * 2;
    const spd = speed * (0.45 + Math.random() * 0.85);
    scene.add(mesh);

    particles.push({
      mesh,
      mat,
      isSprite: false,
      age: 0,
      life: life * (0.7 + Math.random() * 0.5),
      startScale: scale,
      endScale: 0.05,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd,
      vz: (Math.random() - 0.5) * spd * 0.5,
      rotSpeed: (Math.random() - 0.5) * 14
    });
  }

  return {
    textures: {
      orangeGlowTex,
      cyanGlowTex,
      starTex
    },

    // Reference-accurate bright starburst spark on hit!
    spawnHitSpark(pos, isCyan = false) {
      spawnSprite({
        tex: isCyan ? cyanGlowTex : starTex,
        pos: new THREE.Vector3(pos.x, pos.y, pos.z + 0.35),
        scale: 1.05,
        endScale: 1.95,
        life: 0.19,
        vx: -1.8 + (Math.random() - 0.5) * 1.5,
        vy: (Math.random() - 0.5) * 1.5,
        rotSpeed: 6
      });
      for (let i = 0; i < 3; i++) {
        spawnShard({
          pos,
          color: isCyan ? 0x7dd3fc : 0xfde047,
          speed: 5.5,
          life: 0.24,
          scale: 0.55
        });
      }
    },

    // Bright orange-gold radial muzzle burst in front of the fighter
    spawnMuzzleFlash(pos, big = false) {
      spawnSprite({
        tex: orangeGlowTex,
        pos: new THREE.Vector3(pos.x + 0.2, pos.y, pos.z + 0.25),
        scale: big ? 2.1 : 1.35,
        endScale: big ? 2.8 : 1.75,
        life: 0.085,
        vx: 1.2
      });
    },

    // Juicy multi-layered explosion with starbursts + flying metal shards
    spawnExplosion(pos, size = 1.0) {
      // White-hot flash core
      spawnSprite({
        tex: orangeGlowTex,
        pos: new THREE.Vector3(pos.x, pos.y, pos.z + 0.45),
        scale: 1.6 * size,
        endScale: 4.4 * size,
        life: 0.28
      });
      // Starburst cluster (matching reference screenshot!)
      const starCount = Math.max(3, Math.round(4 * size));
      for (let i = 0; i < starCount; i++) {
        const a = (i / starCount) * Math.PI * 2 + Math.random() * 0.5;
        const r = (0.35 + Math.random() * 0.55) * size;
        spawnSprite({
          tex: starTex,
          pos: new THREE.Vector3(pos.x + Math.cos(a) * r, pos.y + Math.sin(a) * r, pos.z + 0.5),
          scale: 0.85 * size,
          endScale: 1.85 * size,
          life: 0.34 + Math.random() * 0.14,
          vx: Math.cos(a) * 3.4 * size - 1.2,
          vy: Math.sin(a) * 3.4 * size
        });
      }
      // Expanding shock ring
      spawnSprite({
        tex: shockRingTex,
        pos: new THREE.Vector3(pos.x, pos.y, pos.z + 0.3),
        scale: 0.6 * size,
        endScale: 4.8 * size,
        life: 0.32
      });
      // Metallic/plasma shards
      const shardCount = Math.round(9 * size);
      for (let i = 0; i < shardCount; i++) {
        spawnShard({
          pos,
          color: i % 3 === 0 ? 0xfef08a : i % 3 === 1 ? 0xf97316 : 0xef4444,
          speed: 8.5 * size,
          life: 0.46,
          scale: (0.65 + Math.random() * 0.55) * Math.min(size, 1.6)
        });
      }
    },

    // Screen-wide Overclock EMP Shockwave
    spawnEmpWave(pos) {
      spawnSprite({
        tex: shockRingTex,
        pos: new THREE.Vector3(pos.x, pos.y, 1.0),
        scale: 1.5,
        endScale: 34,
        life: 0.55,
        color: 0x38bdf8
      });
      spawnSprite({
        tex: cyanGlowTex,
        pos: new THREE.Vector3(pos.x, pos.y, 1.1),
        scale: 3.5,
        endScale: 24,
        life: 0.45
      });
    },

    // Thruster flame exhaust puff
    spawnThrusterPuff(pos) {
      spawnSprite({
        tex: orangeGlowTex,
        pos,
        scale: 0.55,
        endScale: 0.12,
        life: 0.16,
        vx: -8.5 - Math.random() * 3,
        vy: (Math.random() - 0.5) * 0.7
      });
    },

    // Power-up pickup burst
    spawnPickupBurst(pos, hexColor) {
      spawnSprite({
        tex: shockRingTex,
        pos: new THREE.Vector3(pos.x, pos.y, 0.5),
        scale: 0.8,
        endScale: 3.8,
        life: 0.34,
        color: hexColor
      });
      for (let i = 0; i < 8; i++) {
        spawnShard({ pos, color: hexColor, speed: 6.5, life: 0.38, scale: 0.65 });
      }
    },

    update(dt) {
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.age += dt;
        if (p.age >= p.life) {
          scene.remove(p.mesh);
          p.mat.dispose();
          particles.splice(i, 1);
          continue;
        }
        const t = p.age / p.life;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        const s = THREE.MathUtils.lerp(p.startScale, p.endScale, t);
        p.mesh.scale.setScalar(s);
        if (p.isSprite) {
          p.mat.opacity = 1 - t * t;
          if (p.rotSpeed) p.mat.rotation += p.rotSpeed * dt;
        } else {
          p.mesh.rotation.x += p.rotSpeed * dt;
          p.mesh.rotation.y += p.rotSpeed * 0.8 * dt;
          p.mat.opacity = 1 - t;
        }
      }
    },

    clear() {
      for (const p of particles) {
        scene.remove(p.mesh);
        p.mat.dispose();
      }
      particles.length = 0;
    }
  };
}
