// ================================================================
//  PenguinProject.js — Realistic Emperor Penguin with shadows
// ================================================================

import * as THREE from 'three';
import { BaseProject } from '../ProjectManager.js';

// ---- Procedural feather texture (subtle dark streaks) ----
function createFeatherTexture(baseColor, size = 512) {
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const ctx = c.getContext('2d');

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, size, size);

  // Subtle feather grain lines
  for (let i = 0; i < 3000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const len = 3 + Math.random() * 8;
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 0.4;
    ctx.strokeStyle = `rgba(0,0,0,${0.03 + Math.random() * 0.06})`;
    ctx.lineWidth = 0.5 + Math.random();
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
    ctx.stroke();
  }
  return c;
}

function s(mesh) {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export class PenguinProject extends BaseProject {
  constructor(scene, camera) {
    super(scene, camera);
  }

  async init() {
    const penguin = new THREE.Group();
    this.group.add(penguin);

    // ---- Procedural textures ----
    const blackTex = new THREE.CanvasTexture(createFeatherTexture('#141414'));
    blackTex.colorSpace = THREE.SRGBColorSpace;
    const whiteTex = new THREE.CanvasTexture(createFeatherTexture('#f0ede8'));
    whiteTex.colorSpace = THREE.SRGBColorSpace;

    // ---- Materials ----
    const blackMat = new THREE.MeshStandardMaterial({
      map: blackTex,
      roughness: 0.75,
      metalness: 0.05,
    });
    const whiteMat = new THREE.MeshStandardMaterial({
      map: whiteTex,
      roughness: 0.65,
      metalness: 0.02,
    });
    const yellowMat = new THREE.MeshStandardMaterial({
      color: 0xffcc22,
      roughness: 0.6,
      metalness: 0.05,
    });
    const orangeMat = new THREE.MeshStandardMaterial({
      color: 0xdd6600,
      roughness: 0.6,
      metalness: 0.05,
    });
    const eyeWhiteMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.3,
      metalness: 0.0,
    });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
    const beakMat = new THREE.MeshStandardMaterial({
      color: 0x1a1a1a,
      roughness: 0.4,
      metalness: 0.1,
    });

    // ---- Body (egg-shaped, high poly) ----
    const bodyGeo = new THREE.SphereGeometry(0.5, 64, 64);
    bodyGeo.scale(0.85, 1.25, 0.75);
    const body = new THREE.Mesh(bodyGeo, blackMat);
    body.position.y = 0.15;
    penguin.add(s(body));

    // ---- Belly (white front) ----
    const bellyGeo = new THREE.SphereGeometry(0.42, 48, 48);
    bellyGeo.scale(0.75, 1.15, 0.55);
    const belly = new THREE.Mesh(bellyGeo, whiteMat);
    belly.position.set(0, 0.15, 0.38);
    penguin.add(s(belly));

    // ---- Head ----
    const headGeo = new THREE.SphereGeometry(0.32, 64, 64);
    const head = new THREE.Mesh(headGeo, blackMat);
    head.position.y = 0.88;
    penguin.add(s(head));

    // ---- White face patches (emperor penguin style) ----
    const facePatchGeo = new THREE.SphereGeometry(0.22, 32, 32);
    facePatchGeo.scale(0.5, 0.7, 0.3);
    [-0.12, 0.12].forEach(x => {
      const patch = new THREE.Mesh(facePatchGeo, whiteMat);
      patch.position.set(x, 0.88, 0.28);
      penguin.add(s(patch));
    });

    // ---- Yellow-orange ear patches (emperor penguin) ----
    const earGeo = new THREE.SphereGeometry(0.12, 24, 24);
    earGeo.scale(0.8, 1.0, 0.5);
    [-0.2, 0.2].forEach(x => {
      const ear = new THREE.Mesh(earGeo, yellowMat);
      ear.position.set(x, 0.78, 0.18);
      penguin.add(s(ear));
    });

    // Yellow chest gradient (emperor penguin distinctive)
    const chestGeo = new THREE.SphereGeometry(0.25, 32, 32);
    chestGeo.scale(0.7, 0.5, 0.4);
    const chest = new THREE.Mesh(chestGeo, yellowMat);
    chest.position.set(0, 0.55, 0.4);
    penguin.add(s(chest));

    // ---- Eyes ----
    const eyeWGeo = new THREE.SphereGeometry(0.055, 24, 24);
    const pupilGeo = new THREE.SphereGeometry(0.035, 16, 16);
    const glintGeo = new THREE.SphereGeometry(0.012, 8, 8);
    const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    [-0.1, 0.1].forEach(x => {
      const eyeW = new THREE.Mesh(eyeWGeo, eyeWhiteMat);
      eyeW.position.set(x, 0.95, 0.3);
      penguin.add(eyeW);
      const pupil = new THREE.Mesh(pupilGeo, pupilMat);
      pupil.position.set(x, 0.95, 0.34);
      penguin.add(pupil);
      const glint = new THREE.Mesh(glintGeo, glintMat);
      glint.position.set(x + 0.015, 0.96, 0.36);
      penguin.add(glint);
    });

    // ---- Beak (dark, slightly curved) ----
    const upperBeakGeo = new THREE.ConeGeometry(0.06, 0.22, 16);
    upperBeakGeo.rotateX(Math.PI * 0.55);
    const upperBeak = new THREE.Mesh(upperBeakGeo, beakMat);
    upperBeak.position.set(0, 0.86, 0.38);
    penguin.add(s(upperBeak));

    // Orange stripe on beak
    const beakStripeGeo = new THREE.CylinderGeometry(0.025, 0.015, 0.15, 12);
    beakStripeGeo.rotateX(Math.PI * 0.55);
    const beakStripe = new THREE.Mesh(beakStripeGeo, orangeMat);
    beakStripe.position.set(0, 0.84, 0.42);
    penguin.add(s(beakStripe));

    // ---- Flippers ----
    const flipGeo = new THREE.SphereGeometry(0.14, 32, 32);
    flipGeo.scale(0.35, 1.3, 0.55);
    [{ x: -0.42, rz: -0.35 }, { x: 0.42, rz: 0.35 }].forEach(cfg => {
      const flip = new THREE.Mesh(flipGeo, blackMat);
      flip.position.set(cfg.x, 0.2, 0);
      flip.rotation.z = cfg.rz;
      penguin.add(s(flip));
      // Flipper tip (slightly lighter)
      const tipGeo = new THREE.SphereGeometry(0.08, 16, 16);
      tipGeo.scale(0.35, 0.5, 0.5);
      const tipMat = new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 0.7 });
      const tipM = new THREE.Mesh(tipGeo, tipMat);
      tipM.position.set(cfg.x * 1.15, -0.02, 0);
      penguin.add(s(tipM));
    });

    // ---- Feet (realistic webbed) ----
    const footGeo = new THREE.SphereGeometry(0.1, 24, 24);
    footGeo.scale(1.6, 0.3, 1.4);
    [-0.16, 0.16].forEach(x => {
      const foot = new THREE.Mesh(footGeo, orangeMat);
      foot.position.set(x, -0.6, 0.12);
      penguin.add(s(foot));
      // Toes (3 per foot)
      for (let t = -1; t <= 1; t++) {
        const toeGeo = new THREE.SphereGeometry(0.035, 12, 12);
        toeGeo.scale(1, 0.5, 1.8);
        const toe = new THREE.Mesh(toeGeo, orangeMat);
        toe.position.set(x + t * 0.06, -0.62, 0.25);
        penguin.add(s(toe));
      }
    });

    // ---- Tail (small) ----
    const tailGeo = new THREE.ConeGeometry(0.08, 0.18, 12);
    tailGeo.rotateX(-0.4);
    const tail = new THREE.Mesh(tailGeo, blackMat);
    tail.position.set(0, -0.35, -0.35);
    penguin.add(s(tail));

    // ---- Shadow-casting lights ----
    const key = new THREE.DirectionalLight(0xffffff, 3.5);
    key.position.set(4, 5, 5);
    key.castShadow = true;
    key.shadow.mapSize.width = 1024;
    key.shadow.mapSize.height = 1024;
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 20;
    key.shadow.bias = -0.001;
    this.group.add(key);
    this.group.add(key.target);

    const fill = new THREE.DirectionalLight(0xaaccff, 1.0);
    fill.position.set(-3, 1, -3);
    this.group.add(fill);

    const amb = new THREE.AmbientLight(0xddeeff, 0.6);
    this.group.add(amb);

    const rim = new THREE.DirectionalLight(0xccddff, 0.5);
    rim.position.set(0, -2, -4);
    this.group.add(rim);

    penguin.scale.setScalar(0.85);
    this.group.position.set(0, 0, -3);
    this._spinVel.y = 0.18;
  }

  onIdle(dt) {
    if (Math.abs(this._spinVel.y) < 0.05) {
      this._spinVel.y = 0.18;
    }
  }
}
