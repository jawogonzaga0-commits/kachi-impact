import * as THREE from 'three';
import logoUrl from './assets/pcworth-logo.png';

const LOGO_ASPECT = 1275 / 337;
// The laptop emblem occupies the left part of the logo image
const EMBLEM_U = 362 / 1275;
const EMBLEM_ASPECT = 362 / 337;

let textures = null;
function getTextures() {
  if (!textures) {
    const load = () => {
      const tex = new THREE.TextureLoader().load(logoUrl);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      return tex;
    };
    textures = { full: load(), emblem: load() };
    textures.emblem.repeat.set(EMBLEM_U, 1);
  }
  return textures;
}

/** Flat logo plane. `brightness` dims it so background signs sit behind the action. */
function createLogoPlane(kind, height, brightness = 1) {
  const width = height * (kind === 'full' ? LOGO_ASPECT : EMBLEM_ASPECT);
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({
      map: getTextures()[kind],
      color: new THREE.Color().setScalar(brightness),
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      fog: false
    })
  );
  return { mesh, width };
}

/** Navy wall sign with a red frame for the trench backdrop. */
export function createWallSign(kind, height) {
  const sign = new THREE.Group();
  const { mesh, width } = createLogoPlane(kind, height, 0.6);
  const flat = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false, fog: false });
  const frame = new THREE.Mesh(new THREE.BoxGeometry(width + 0.9, height + 0.7, 0.2), flat(0x7d1015));
  const panel = new THREE.Mesh(new THREE.BoxGeometry(width + 0.7, height + 0.5, 0.2), flat(0x0a2437));
  panel.position.z = 0.06;
  mesh.position.z = 0.2;
  sign.add(frame, panel, mesh);
  return sign;
}

/** Emblem on a navy plate, for mounting on the supply carrier's hull. */
export function createEmblemDecal(height) {
  const decal = new THREE.Group();
  const { mesh, width } = createLogoPlane('emblem', height);
  const plate = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.08, height + 0.06, 0.04),
    new THREE.MeshBasicMaterial({ color: 0x0d3049, toneMapped: false })
  );
  mesh.position.z = 0.04;
  decal.add(plate, mesh);
  return decal;
}
