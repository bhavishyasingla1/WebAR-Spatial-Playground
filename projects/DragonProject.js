// ================================================================
//  DragonProject.js — Detailed dragon with realistic materials
// ================================================================

import * as THREE from 'three';
import { BaseProject } from '../ProjectManager.js';

// ---- Procedural scale texture ----
function createScaleTexture(size = 1024) {
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const ctx = c.getContext('2d');

  // Base dark red
  ctx.fillStyle = '#5a1010';
  ctx.fillRect(0, 0, size, size);

  // Overlapping scale pattern
  const scaleW = size / 20;
  const scaleH = size / 25;
  for (let row = 0; row < 30; row++) {
    const offset = (row % 2) * scaleW * 0.5;
    for (let col = -1; col < 22; col++) {
      const cx = col * scaleW + offset;
      const cy = row * scaleH * 0.8;
      const shade = 70 + Math.random() * 50;
      ctx.fillStyle = `rgb(${shade + 30}, ${Math.floor(shade * 0.2)}, ${Math.floor(shade * 0.15)})`;
      ctx.beginPath();
      ctx.ellipse(cx, cy, scaleW * 0.45, scaleH * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#2a0505';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
  return c;
}

function createScaleBump(size = 1024) {
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#666666';
  ctx.fillRect(0, 0, size, size);
  const scaleW = size / 20;
  const scaleH = size / 25;
  for (let row = 0; row < 30; row++) {
    const offset = (row % 2) * scaleW * 0.5;
    for (let col = -1; col < 22; col++) {
      const cx = col * scaleW + offset;
      const cy = row * scaleH * 0.8;
      const b = 140 + Math.random() * 40;
      ctx.fillStyle = `rgb(${b}, ${b}, ${b})`;
      ctx.beginPath();
      ctx.ellipse(cx, cy, scaleW * 0.4, scaleH * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return c;
}

function makeShadowMesh(mesh) {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export class DragonProject extends BaseProject {
  constructor(scene, camera) {
    super(scene, camera);
  }

  async init() {
    const dragon = new THREE.Group();
    this.group.add(dragon);

    // ---- Procedural textures ----
    const scaleTex = new THREE.CanvasTexture(createScaleTexture());
    scaleTex.colorSpace = THREE.SRGBColorSpace;
    scaleTex.wrapS = scaleTex.wrapT = THREE.RepeatWrapping;
    const scaleBump = new THREE.CanvasTexture(createScaleBump());
    scaleBump.wrapS = scaleBump.wrapT = THREE.RepeatWrapping;

    // ---- Materials ----
    const bodyMat = new THREE.MeshStandardMaterial({
      map: scaleTex,
      bumpMap: scaleBump,
      bumpScale: 0.04,
      roughness: 0.55,
      metalness: 0.25,
    });
    const bellyMat = new THREE.MeshStandardMaterial({
      color: 0xcc8844,
      roughness: 0.7,
      metalness: 0.1,
    });
    const wingMat = new THREE.MeshStandardMaterial({
      color: 0x6b1515,
      roughness: 0.65,
      metalness: 0.15,
      side: THREE.DoubleSide,
    });
    const hornMat = new THREE.MeshStandardMaterial({
      color: 0x222222,
      roughness: 0.3,
      metalness: 0.6,
    });
    const eyeMat = new THREE.MeshStandardMaterial({
      color: 0xff8800,
      emissive: 0xff6600,
      emissiveIntensity: 0.8,
      roughness: 0.2,
      metalness: 0.5,
    });

    // ---- Body (elongated) ----
    const bodyGeo = new THREE.SphereGeometry(0.5, 48, 48);
    bodyGeo.scale(1.0, 0.75, 1.6);
    dragon.add(makeShadowMesh(new THREE.Mesh(bodyGeo, bodyMat)));

    // ---- Belly plate ----
    const bellyGeo = new THREE.SphereGeometry(0.38, 32, 32);
    bellyGeo.scale(0.7, 0.6, 1.3);
    const belly = new THREE.Mesh(bellyGeo, bellyMat);
    belly.position.set(0, -0.15, 0.05);
    dragon.add(makeShadowMesh(belly));

    // ---- Neck ----
    const neckGeo = new THREE.CylinderGeometry(0.18, 0.28, 0.5, 24);
    neckGeo.rotateX(-0.5);
    const neck = new THREE.Mesh(neckGeo, bodyMat);
    neck.position.set(0, 0.2, 0.75);
    dragon.add(makeShadowMesh(neck));

    // ---- Head ----
    const headGeo = new THREE.SphereGeometry(0.28, 48, 48);
    headGeo.scale(0.9, 0.85, 1.1);
    const head = new THREE.Mesh(headGeo, bodyMat);
    head.position.set(0, 0.35, 0.98);
    dragon.add(makeShadowMesh(head));

    // ---- Snout ----
    const snoutGeo = new THREE.ConeGeometry(0.13, 0.35, 24);
    snoutGeo.rotateX(Math.PI / 2);
    const snout = new THREE.Mesh(snoutGeo, bodyMat);
    snout.position.set(0, 0.28, 1.25);
    dragon.add(makeShadowMesh(snout));

    // ---- Nostrils ----
    const nostrilGeo = new THREE.SphereGeometry(0.03, 12, 12);
    const nostrilMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 });
    [-0.05, 0.05].forEach(x => {
      const n = new THREE.Mesh(nostrilGeo, nostrilMat);
      n.position.set(x, 0.3, 1.40);
      dragon.add(n);
    });

    // ---- Eyes (glowing) ----
    const eyeGeo = new THREE.SphereGeometry(0.055, 16, 16);
    [-0.12, 0.12].forEach(x => {
      const eye = new THREE.Mesh(eyeGeo, eyeMat);
      eye.position.set(x, 0.42, 1.08);
      dragon.add(eye);
      // Pupil
      const pupilGeo = new THREE.SphereGeometry(0.03, 12, 12);
      const pupilMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
      const pupil = new THREE.Mesh(pupilGeo, pupilMat);
      pupil.position.set(x, 0.42, 1.12);
      dragon.add(pupil);
    });

    // ---- Horns ----
    const hornGeo = new THREE.ConeGeometry(0.04, 0.3, 12);
    [[-0.1, 0.55, 0.9, -0.4, -0.2], [0.1, 0.55, 0.9, -0.4, 0.2]].forEach(([x, y, z, rx, rz]) => {
      const horn = new THREE.Mesh(hornGeo, hornMat);
      horn.position.set(x, y, z);
      horn.rotation.set(rx, 0, rz);
      dragon.add(makeShadowMesh(horn));
    });

    // ---- Spine spikes ----
    const spikeGeo = new THREE.ConeGeometry(0.05, 0.2, 8);
    for (let i = 0; i < 8; i++) {
      const t = i / 7;
      const spike = new THREE.Mesh(spikeGeo, hornMat);
      const sz = 0.7 - t * 1.7;
      const sy = 0.38 + Math.sin(t * Math.PI) * 0.1;
      const scale = 1.0 - t * 0.4;
      spike.position.set(0, sy, sz);
      spike.scale.setScalar(scale);
      dragon.add(makeShadowMesh(spike));
    }

    // ---- Wings (larger, membrane-like) ----
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0);
    wingShape.bezierCurveTo(0.3, 0.1, 0.7, 0.4, 1.5, 0.9);
    wingShape.bezierCurveTo(1.3, 1.3, 0.9, 1.4, 0.7, 1.3);
    wingShape.bezierCurveTo(0.5, 1.1, 0.3, 0.9, 0.15, 0.6);
    wingShape.lineTo(0, 0);

    const wingGeo = new THREE.ShapeGeometry(wingShape, 24);
    [{ x: -0.35, rz: -0.2, sx: 1 }, { x: 0.35, rz: 0.2, sx: -1 }].forEach(cfg => {
      const wing = new THREE.Mesh(wingGeo, wingMat);
      wing.position.set(cfg.x, 0.15, 0.1);
      wing.rotation.set(0, Math.PI / 2 * cfg.sx, cfg.rz);
      wing.scale.set(cfg.sx, 1, 1);
      dragon.add(makeShadowMesh(wing));

      // Wing bones
      for (let i = 0; i < 3; i++) {
        const boneGeo = new THREE.CylinderGeometry(0.015, 0.01, 0.8 + i * 0.2, 8);
        const bone = new THREE.Mesh(boneGeo, hornMat);
        bone.position.set(cfg.x * (1 + i * 0.3), 0.3 + i * 0.15, 0.1 + i * 0.1);
        bone.rotation.z = cfg.rz - cfg.sx * i * 0.15;
        dragon.add(makeShadowMesh(bone));
      }
    });

    // ---- Tail (segmented) ----
    for (let i = 0; i < 6; i++) {
      const t = i / 5;
      const radius = 0.15 * (1 - t * 0.7);
      const segGeo = new THREE.SphereGeometry(radius, 16, 16);
      segGeo.scale(1, 0.8, 1.3);
      const seg = new THREE.Mesh(segGeo, bodyMat);
      seg.position.set(0, -0.05 - t * 0.15, -0.8 - t * 0.35);
      dragon.add(makeShadowMesh(seg));
    }
    // Tail tip
    const tipGeo = new THREE.ConeGeometry(0.06, 0.2, 8);
    tipGeo.rotateX(-Math.PI / 2);
    const tip = new THREE.Mesh(tipGeo, hornMat);
    tip.position.set(0, -0.25, -2.6);
    dragon.add(makeShadowMesh(tip));

    // ---- Legs ----
    const legGeo = new THREE.CylinderGeometry(0.08, 0.06, 0.4, 16);
    const clawGeo = new THREE.ConeGeometry(0.035, 0.12, 8);
    [[-0.25, -0.4, 0.3], [0.25, -0.4, 0.3], [-0.2, -0.4, -0.3], [0.2, -0.4, -0.3]].forEach(([x, y, z]) => {
      const leg = new THREE.Mesh(legGeo, bodyMat);
      leg.position.set(x, y, z);
      dragon.add(makeShadowMesh(leg));
      // Claws
      for (let c = -1; c <= 1; c++) {
        const claw = new THREE.Mesh(clawGeo, hornMat);
        claw.position.set(x + c * 0.04, y - 0.22, z + 0.06);
        claw.rotation.x = 0.3;
        dragon.add(makeShadowMesh(claw));
      }
    });

    // ---- Lights ----
    const key = new THREE.DirectionalLight(0xffeecc, 4.0);
    key.position.set(5, 5, 5);
    key.castShadow = true;
    key.shadow.mapSize.width = 1024;
    key.shadow.mapSize.height = 1024;
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 20;
    key.shadow.bias = -0.001;
    this.group.add(key);
    this.group.add(key.target);

    const fill = new THREE.DirectionalLight(0xff6633, 1.0);
    fill.position.set(-4, 1, -3);
    this.group.add(fill);

    const amb = new THREE.AmbientLight(0x553322, 0.6);
    this.group.add(amb);

    const rim = new THREE.DirectionalLight(0xff4400, 0.8);
    rim.position.set(0, -2, -5);
    this.group.add(rim);

    dragon.scale.setScalar(0.7);
    this.group.position.set(0, 0, -3);
    this._spinVel.y = 0.15;
  }

  onIdle(dt) {
    if (Math.abs(this._spinVel.y) < 0.05) {
      this._spinVel.y = 0.15;
    }
  }
}
