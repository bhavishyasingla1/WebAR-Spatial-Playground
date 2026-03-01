// ================================================================
//  EarthProject.js — Realistic Earth with clouds and shadows
// ================================================================

import * as THREE from 'three';
import { BaseProject } from '../ProjectManager.js';

const EARTH_MAP      = 'https://threejs.org/examples/textures/planets/earth_atmos_2048.jpg';
const EARTH_BUMP     = 'https://threejs.org/examples/textures/planets/earth_normal_2048.jpg';
const EARTH_SPECULAR = 'https://threejs.org/examples/textures/planets/earth_specular_2048.jpg';
const EARTH_CLOUDS   = 'https://threejs.org/examples/textures/planets/earth_clouds_1024.png';

export class EarthProject extends BaseProject {
  constructor(scene, camera) {
    super(scene, camera);
    this._earth = null;
    this._clouds = null;
    this._grabBrightness = 0;
    this._hasSetIdleSpin = false;
  }

  async init() {
    const loader = new THREE.TextureLoader();

    const [map, bump, spec, clouds] = await Promise.all([
      loader.loadAsync(EARTH_MAP),
      loader.loadAsync(EARTH_BUMP),
      loader.loadAsync(EARTH_SPECULAR),
      loader.loadAsync(EARTH_CLOUDS),
    ]);

    // ---- Earth sphere — realistic PBR ----
    const geo = new THREE.SphereGeometry(1, 128, 128);
    const mat = new THREE.MeshStandardMaterial({
      map,
      normalMap: bump,
      normalScale: new THREE.Vector2(1.0, 1.0),
      metalnessMap: spec,
      metalness: 0.05,
      roughness: 0.55,
      emissive: new THREE.Color(0x0a1830),
      emissiveIntensity: 0.15,
    });
    this._earth = new THREE.Mesh(geo, mat);
    this._earth.castShadow = true;
    this._earth.receiveShadow = true;
    this.group.add(this._earth);

    // ---- Cloud layer (slightly larger transparent sphere) ----
    const cloudGeo = new THREE.SphereGeometry(1.015, 128, 128);
    const cloudMat = new THREE.MeshStandardMaterial({
      alphaMap: clouds,
      transparent: true,
      opacity: 0.45,
      color: 0xffffff,
      roughness: 1.0,
      metalness: 0.0,
      depthWrite: false,
    });
    this._clouds = new THREE.Mesh(cloudGeo, cloudMat);
    this.group.add(this._clouds);

    // ---- Shadow-casting key light (Sun) ----
    const sun = new THREE.DirectionalLight(0xfffae6, 4.0);
    sun.position.set(5, 3, 5);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 1024;
    sun.shadow.mapSize.height = 1024;
    sun.shadow.camera.near = 0.5;
    sun.shadow.camera.far = 20;
    sun.shadow.camera.left = -3;
    sun.shadow.camera.right = 3;
    sun.shadow.camera.top = 3;
    sun.shadow.camera.bottom = -3;
    sun.shadow.bias = -0.001;
    this.group.add(sun);
    this.group.add(sun.target);

    // Fill light (subtle blue for space feel)
    const fill = new THREE.DirectionalLight(0x4466aa, 0.6);
    fill.position.set(-4, -1, 3);
    this.group.add(fill);

    // Ambient (very low for realism)
    const amb = new THREE.AmbientLight(0x334466, 0.4);
    this.group.add(amb);

    // Rim light (subtle back-edge)
    const rim = new THREE.DirectionalLight(0x6688cc, 0.5);
    rim.position.set(0, 2, -5);
    this.group.add(rim);

    this.group.position.set(0, 0, -3);
    this._spinVel.y = 0.3;
  }

  onGrab(frame, dt) {
    this._grabBrightness = Math.min(1.0, this._grabBrightness + dt * 6);
    this._applyVisuals();
    this._hasSetIdleSpin = false;
  }

  onOpen(frame, dt) {
    this._grabBrightness = Math.max(0.0, this._grabBrightness - dt * 4);
    this._applyVisuals();
    this._hasSetIdleSpin = false;
  }

  onTwoHand(frame, dt) {
    this._grabBrightness = Math.max(0.0, this._grabBrightness - dt * 4);
    this._applyVisuals();
  }

  onIdle(dt) {
    const speed = Math.abs(this._spinVel.y);
    if (speed < 0.05 && !this._hasSetIdleSpin) {
      this._spinVel.y = 0.3;
      this._hasSetIdleSpin = true;
    }
    this._grabBrightness = Math.max(0.0, this._grabBrightness - dt * 4);
    this._applyVisuals();
  }

  _applyVisuals() {
    if (this._earth) {
      const b = this._grabBrightness;
      this._earth.material.emissiveIntensity = 0.15 + b * 0.5;
      this._earth.material.emissive.setRGB(
        0.04 + b * 0.12,
        0.1 + b * 0.15,
        0.2 + b * 0.25
      );
    }
    // Slowly rotate clouds independently for realism
    if (this._clouds) {
      this._clouds.rotation.y += 0.0003;
    }
  }
}
