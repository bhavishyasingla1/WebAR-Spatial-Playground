// ================================================================
//  ProjectManager.js
//
//  Interaction model (3 gestures):
//    1. PINCH (one hand)  → Grab & drag the object.
//    2. OPEN HAND         → Position FROZEN. Only slap (fast swipe)
//                           imparts spin/rotation. Object is STABLE.
//    3. TWO-HAND PINCH    → Scale: hands apart = enlarge,
//                           together = shrink. Position FROZEN.
//
//  ★ HOW TO ADD A NEW PROJECT:
//    1. Create  projects/YourProject.js  extending BaseProject.
//    2. In main.js:
//         import { YourProject } from './projects/YourProject.js';
//         projectManager.register('Your Project', YourProject);
// ================================================================

import * as THREE from 'three';

// ----------------------------------------------------------------
//  ★ TUNING
// ----------------------------------------------------------------

/** Grab lerp — how fast object follows hand during pinch (0→slow, 1→instant) */
export const GRAB_LERP = 0.30;

/** World-coord mapping scale (normalised → world units) */
const WORLD_SCALE_X = 8.0;
const WORLD_SCALE_Y = 6.0;

/** Minimum hand speed (normalised/s) to trigger a slap spin — very low = very forgiving */
export const SLAP_SPEED_THRESHOLD = 0.08;

/** How much velocity → angular momentum (rad/s per speed unit) — very high = dramatic */
export const SLAP_SPIN_GAIN = 50.0;

/** Spin friction — vel *= SPIN_KEEP each frame. Higher = spin lasts longer. */
export const SPIN_KEEP = 0.99;

/** Minimum spin speed — below this we zero it out (avoids endless micro-drift) */
const SPIN_MIN = 0.01;

/** Scale lerp smoothness (0→slow, 1→instant) */
export const SCALE_LERP = 0.10;

/** Position display smoothing (lower = snappier, but we want stable so 0.15) */
const POS_DISPLAY_LERP = 0.15;

// ----------------------------------------------------------------
//  BaseProject
//
//  ★★★ ROTATION RULES FOR ALL PROJECTS ★★★
//  1. Rotation is LOCKED to Y-axis only (North-South pole vertical spin)
//  2. NO rotation during grab or two-hand scale - object stays stable
//  3. Rotation ONLY from open-hand swipe gestures
//  4. Horizontal hand movement (velocity.x) → Y-axis spin
//  5. All projects must maintain this constraint for consistency
// ----------------------------------------------------------------
export class BaseProject {
  constructor(scene, camera) {
    this.scene  = scene;
    this.camera = camera;

    this.group = new THREE.Group();
    this.scene.add(this.group);

    // ---- State ----
    this.state = 'idle';   // 'idle' | 'grab' | 'open' | 'twohand'
    this._prevState = 'idle';
    this._grabConfirmFrames = 0;   // must see pinch for N frames before entering grab

    // Position — the "anchor" where the object lives
    this._anchorPos    = new THREE.Vector3(0, 0, -3);
    this._displayPos   = new THREE.Vector3(0, 0, -3);

    // Rotation / spin momentum
    this._spinVel      = new THREE.Vector3(0, 0, 0);   // angular velocity (rad/s)
    this._displayRot   = new THREE.Euler(0, 0, 0);

    // Scale
    this._currentScale     = 1.0;
    this._targetScale      = 1.0;
    this._baseTwoHandDist  = -1;
    this._scaleAtStart     = 1.0;   // scale when two-hand gesture began

    this.group.position.copy(this._anchorPos);
  }

  // ---- Override in subclass ----
  async init() { throw new Error('override init()'); }
  onGrab(frame, dt) {}
  onOpen(frame, dt) {}
  onTwoHand(frame, dt) {}
  onIdle(dt) {}

  dispose() {
    this.group.traverse((child) => {
      if (child.isMesh) {
        child.geometry?.dispose();
        if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
        else child.material?.dispose();
      }
    });
    this.scene.remove(this.group);
  }

  // ---- How many frames of confirmed pinch before we allow grab ----
  static GRAB_CONFIRM_FRAMES = 3;

  // ---- Internal tick — called by ProjectManager ----
  _tick(frame, dt) {
    const hand = frame.primary;

    // ===============================================================
    //  GESTURE 3: TWO-HAND PINCH → SCALE (position fully frozen)
    // ===============================================================
    if (frame.handCount >= 2 && frame.bothPinching) {
      const entering = this.state !== 'twohand';
      this._prevState = this.state;
      this.state = 'twohand';
      this._grabConfirmFrames = 0;

      if (entering || this._baseTwoHandDist < 0) {
        this._baseTwoHandDist = frame.twoHandDistance;
        this._scaleAtStart = this._currentScale;
      }

      const ratio = frame.twoHandDistance / (this._baseTwoHandDist || 0.001);
      this._targetScale = Math.max(0.15, Math.min(5.0, this._scaleAtStart * ratio));
      this._currentScale += (this._targetScale - this._currentScale) * SCALE_LERP;
      this.group.scale.setScalar(this._currentScale);

      // Kill ALL spin during two-hand scale - object stays completely stable
      this._spinVel.set(0, 0, 0);
      this._applySpin(dt);
      this._freezePosition();
      this.onTwoHand(frame, dt);
      return;
    }

    if (this.state === 'twohand') {
      this._baseTwoHandDist = -1;
    }

    // ===============================================================
    //  No hand → IDLE
    // ===============================================================
    if (!hand.detected) {
      this._prevState = this.state;
      this.state = 'idle';
      this._grabConfirmFrames = 0;
      this._applySpin(dt);
      this._freezePosition();
      this.onIdle(dt);
      return;
    }

    // ---- Map normalised → world (mirrored X for webcam) ----
    const wx = -(hand.position.x - 0.5) * WORLD_SCALE_X;
    const wy = -(hand.position.y - 0.5) * WORLD_SCALE_Y;
    const wz = -3 + (hand.position.z || 0) * 4;

    // ===============================================================
    //  GESTURE 1: PINCH → GRAB & DRAG
    //  Must see pinch for GRAB_CONFIRM_FRAMES consecutive frames
    //  before we actually enter grab. This prevents false triggers
    //  from open-hand noise.
    // ===============================================================
    if (hand.isPinching && frame.handCount < 2) {
      this._grabConfirmFrames++;

      // If we're already in grab state, keep dragging
      if (this.state === 'grab') {
        const target = new THREE.Vector3(wx, wy, wz);
        BaseProject.lerpV3(this._anchorPos, target, GRAB_LERP);
        this._spinVel.set(0, 0, 0);
        this._lerpPosition();
        this.onGrab(frame, dt);
        return;
      }

      // Not yet in grab — wait for confirmation
      if (this._grabConfirmFrames >= BaseProject.GRAB_CONFIRM_FRAMES) {
        this._prevState = this.state;
        this.state = 'grab';
        const target = new THREE.Vector3(wx, wy, wz);
        BaseProject.lerpV3(this._anchorPos, target, GRAB_LERP);
        this._spinVel.set(0, 0, 0);
        this._lerpPosition();
        this.onGrab(frame, dt);
        return;
      }

      // Still confirming — treat as open hand (don't move!)
      // Fall through to open hand below
    } else {
      // Not pinching — reset grab confirm counter
      this._grabConfirmFrames = 0;
    }

    // ===============================================================
    //  GESTURE 2: OPEN HAND → POSITION COMPLETELY FROZEN + SLAP SPIN
    // ===============================================================
    this._prevState = this.state;
    this.state = 'open';

    // ---- Slap detection: fast swipe → Y-axis spin ONLY (pole-to-pole) ----
    if (hand.speed > SLAP_SPEED_THRESHOLD) {
      // Only horizontal hand movement (velocity.x) creates Y-axis rotation
      this._spinVel.y += -hand.velocity.x * SLAP_SPIN_GAIN * dt;
    }

    this._applySpin(dt);
    this._freezePosition();
    this.onOpen(frame, dt);
  }

  // ---- Apply angular momentum with friction ----
  // IMPORTANT: Rotation is constrained to Y-axis only (North-South pole).
  // Objects spin vertically like a globe, not tumbling.
  _applySpin(dt) {
    // Always zero X and Z - only Y-axis rotation allowed
    this._spinVel.x = 0;
    this._spinVel.z = 0;

    // Friction on Y-axis spin
    const keepFactor = Math.pow(SPIN_KEEP, dt * 60);
    this._spinVel.y *= keepFactor;

    // Kill micro-drift
    if (Math.abs(this._spinVel.y) < SPIN_MIN) this._spinVel.y = 0;

    // Integrate Y-axis rotation only
    this._displayRot.y += this._spinVel.y * dt;

    // Apply rotation - only Y changes
    this.group.rotation.set(
      0,                  // X locked
      this._displayRot.y, // Y spins
      0                   // Z locked
    );
  }

  // ---- Freeze position: snap display directly to anchor (NO lerp drift) ----
  _freezePosition() {
    this._displayPos.copy(this._anchorPos);
    this.group.position.copy(this._anchorPos);
  }

  // ---- Lerp position: smooth movement toward anchor (used during grab only) ----
  _lerpPosition() {
    BaseProject.lerpV3(this._displayPos, this._anchorPos, POS_DISPLAY_LERP);
    this.group.position.copy(this._displayPos);
  }

  // ---- Utility ----
  static lerpV3(current, target, alpha) {
    current.x += (target.x - current.x) * alpha;
    current.y += (target.y - current.y) * alpha;
    current.z += (target.z - current.z) * alpha;
    return current;
  }
}

// ----------------------------------------------------------------
//  ProjectManager — Registry & lifecycle
// ----------------------------------------------------------------
export class ProjectManager {
  constructor(scene, camera, selectElement) {
    this.scene    = scene;
    this.camera   = camera;
    this.selectEl = selectElement;
    this.registry = new Map();
    this.activeProject = null;
    this.activeKey     = null;

    this.selectEl.addEventListener('change', (e) => {
      this.switchTo(e.target.value);
    });
  }

  register(name, ProjectClass) {
    this.registry.set(name, { Class: ProjectClass, instance: null });
    const opt = document.createElement('option');
    opt.value = name;
    opt.textContent = name;
    this.selectEl.appendChild(opt);
  }

  async switchTo(name) {
    const entry = this.registry.get(name);
    if (!entry) return;

    if (this.activeProject) {
      this.activeProject.dispose();
      const prev = this.registry.get(this.activeKey);
      if (prev) prev.instance = null;
    }

    const instance = new entry.Class(this.scene, this.camera);
    await instance.init();
    entry.instance = instance;
    this.activeProject = instance;
    this.activeKey = name;
    this.selectEl.value = name;
  }

  update(frame, dt) {
    if (this.activeProject) {
      this.activeProject._tick(frame, dt);
    }
  }

  get state() {
    return this.activeProject?.state ?? 'idle';
  }
}
