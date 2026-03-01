// ================================================================
//  BasketballProject.js — Realistic basketball with procedural texture
// ================================================================

import * as THREE from 'three';
import { BaseProject } from '../ProjectManager.js';

// ---- Generate a realistic basketball texture on a canvas ----
function createBasketballTexture(size = 1024) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Base orange leather color
  ctx.fillStyle = '#c8540a';
  ctx.fillRect(0, 0, size, size);

  // Pebble grain noise
  for (let i = 0; i < 80000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = Math.random() * 2 + 0.5;
    const shade = Math.random() * 40 - 20;
    const base = 180 + shade;
    ctx.fillStyle = `rgb(${base}, ${Math.floor(base * 0.45)}, ${Math.floor(base * 0.1)})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Seam lines (black channels)
  ctx.strokeStyle = '#1a1a1a';
  ctx.lineWidth = size * 0.008;
  ctx.lineCap = 'round';

  // Horizontal equator
  ctx.beginPath();
  ctx.moveTo(0, size / 2);
  ctx.lineTo(size, size / 2);
  ctx.stroke();

  // Vertical center
  ctx.beginPath();
  ctx.moveTo(size / 2, 0);
  ctx.lineTo(size / 2, size);
  ctx.stroke();

  // Left curved seam
  ctx.beginPath();
  ctx.moveTo(size * 0.25, 0);
  ctx.quadraticCurveTo(size * 0.15, size * 0.5, size * 0.25, size);
  ctx.stroke();

  // Right curved seam
  ctx.beginPath();
  ctx.moveTo(size * 0.75, 0);
  ctx.quadraticCurveTo(size * 0.85, size * 0.5, size * 0.75, size);
  ctx.stroke();

  return canvas;
}

// ---- Bump map for pebble grain ----
function createBasketballBump(size = 1024) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  // Pebble bumps
  for (let i = 0; i < 60000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = Math.random() * 2.5 + 0.8;
    const bright = Math.floor(128 + Math.random() * 60 - 30);
    ctx.fillStyle = `rgb(${bright}, ${bright}, ${bright})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Seam grooves (dark = recessed)
  ctx.strokeStyle = '#333333';
  ctx.lineWidth = size * 0.012;

  ctx.beginPath();
  ctx.moveTo(0, size / 2);
  ctx.lineTo(size, size / 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(size / 2, 0);
  ctx.lineTo(size / 2, size);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(size * 0.25, 0);
  ctx.quadraticCurveTo(size * 0.15, size * 0.5, size * 0.25, size);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(size * 0.75, 0);
  ctx.quadraticCurveTo(size * 0.85, size * 0.5, size * 0.75, size);
  ctx.stroke();

  return canvas;
}

export class BasketballProject extends BaseProject {
  constructor(scene, camera) {
    super(scene, camera);
    this._ball = null;
  }

  async init() {
    // ---- Procedural textures ----
    const colorCanvas = createBasketballTexture();
    const bumpCanvas = createBasketballBump();

    const colorTex = new THREE.CanvasTexture(colorCanvas);
    colorTex.colorSpace = THREE.SRGBColorSpace;
    const bumpTex = new THREE.CanvasTexture(bumpCanvas);

    // ---- High-poly sphere ----
    const geo = new THREE.SphereGeometry(1, 128, 128);
    const mat = new THREE.MeshStandardMaterial({
      map: colorTex,
      bumpMap: bumpTex,
      bumpScale: 0.03,
      roughness: 0.85,
      metalness: 0.0,
      envMapIntensity: 0.3,
    });

    this._ball = new THREE.Mesh(geo, mat);
    this._ball.castShadow = true;
    this._ball.receiveShadow = true;
    this.group.add(this._ball);

    // ---- Shadow-casting key light ----
    const key = new THREE.DirectionalLight(0xfffaf0, 3.5);
    key.position.set(4, 5, 4);
    key.castShadow = true;
    key.shadow.mapSize.width = 1024;
    key.shadow.mapSize.height = 1024;
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 20;
    key.shadow.bias = -0.001;
    this.group.add(key);
    this.group.add(key.target);

    // Fill
    const fill = new THREE.DirectionalLight(0xffeedd, 1.0);
    fill.position.set(-3, 1, 3);
    this.group.add(fill);

    // Ambient
    const amb = new THREE.AmbientLight(0xffffff, 0.5);
    this.group.add(amb);

    // Rim
    const rim = new THREE.DirectionalLight(0xffcc88, 0.6);
    rim.position.set(0, -2, -4);
    this.group.add(rim);

    this.group.position.set(0, 0, -3);
    this._spinVel.y = 0.2;
  }

  onIdle(dt) {
    if (Math.abs(this._spinVel.y) < 0.05) {
      this._spinVel.y = 0.2;
    }
  }
}
