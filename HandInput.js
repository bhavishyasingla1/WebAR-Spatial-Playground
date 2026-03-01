// ================================================================
//  HandInput.js
//
//  Tracks up to 2 hands via MediaPipe HandLandmarker.
//  Heavy smoothing, pinch debouncing, rotation smoothing, and
//  velocity dead-zones to handle real-world human error.
// ================================================================

import {
  HandLandmarker,
  FilesetResolver,
} from '@mediapipe/tasks-vision';

// ----------------------------------------------------------------
//  ★ TUNING
// ----------------------------------------------------------------

/** Pinch ON threshold — fingers must be VERY close to count as pinch */
const PINCH_ON  = 0.045;
/** Pinch OFF threshold — very wide gap so open hand never triggers pinch */
const PINCH_OFF = 0.14;
/** Consecutive frames pinch must hold to confirm ON (high = forgiving) */
const PINCH_DEBOUNCE_ON  = 5;
/** Consecutive frames release must hold to confirm OFF */
const PINCH_DEBOUNCE_OFF = 2;

/** Position smoothing — higher = heavier smoothing (0.7 = very stable) */
const POS_SMOOTH = 0.70;
/** Rotation smoothing — higher = more stable rotation reading */
const ROT_SMOOTH = 0.65;
/** Velocity EMA smoothing */
const VEL_SMOOTH = 0.70;
/** Velocity dead zone — speeds below this are treated as 0 */
const VEL_DEAD_ZONE = 0.01;

/** Two-hand distance smoothing */
const DIST_SMOOTH = 0.60;

// ---- MediaPipe landmark indices ----
const INDEX_TIP  = 8;
const THUMB_TIP  = 4;
const WRIST      = 0;
const MIDDLE_MCP = 9;
const INDEX_MCP  = 5;
const PINKY_MCP  = 17;

// ----------------------------------------------------------------
//  Helpers
// ----------------------------------------------------------------
function v3Len(v) { return Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z) || 1e-9; }
function v3Norm(v) { const l = v3Len(v); return { x: v.x / l, y: v.y / l, z: v.z / l }; }
function lerp1(a, b, t) { return a + (b - a) * t; }

// ----------------------------------------------------------------
//  Per-hand persistent state
// ----------------------------------------------------------------
class HandState {
  constructor() {
    this.pos = { x: 0.5, y: 0.5, z: 0 };      // smoothed position
    this.rawPrev = { x: 0.5, y: 0.5, z: 0 };   // previous RAW position (for velocity)
    this.rot = { x: 0, y: 0, z: 0 };
    this.vel = { x: 0, y: 0, z: 0 };            // velocity from RAW deltas
    this.pinch = false;
    this.pinchRaw = false;
    this.pinchCounter = 0;
    this.initialised = false;
  }
}

// ----------------------------------------------------------------
//  HandInput
// ----------------------------------------------------------------
export class HandInput {
  constructor(videoElement) {
    this.video = videoElement;
    this.landmarker = null;
    this._ready = false;
    this._states = [new HandState(), new HandState()];
    this._lastTime = 0;
    this._smoothTwoHandDist = -1;
  }

  async init() {
    const fileset = await FilesetResolver.forVisionTasks(
      'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm'
    );
    this.landmarker = await HandLandmarker.createFromOptions(fileset, {
      baseOptions: {
        modelAssetPath:
          'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/latest/hand_landmarker.task',
        delegate: 'GPU',
      },
      runningMode: 'VIDEO',
      numHands: 2,
      minHandDetectionConfidence: 0.65,
      minHandPresenceConfidence: 0.65,
      minTrackingConfidence: 0.65,
    });
    this._ready = true;
  }

  detect(timestamp) {
    const dt = this._lastTime ? (timestamp - this._lastTime) / 1000 : 0.016;
    this._lastTime = timestamp;

    const empty = this._emptyFrame();
    if (!this._ready || !this.video.videoWidth) return empty;

    const results = this.landmarker.detectForVideo(this.video, timestamp);
    if (!results.landmarks || results.landmarks.length === 0) {
      // Reset hand states when hands disappear so we don't carry stale data
      this._states[0].initialised = false;
      this._states[1].initialised = false;
      return empty;
    }

    const hands = [];
    const count = Math.min(results.landmarks.length, 2);

    for (let i = 0; i < count; i++) {
      hands.push(this._processHand(results.landmarks[i], i, dt));
    }

    // ---- Two-hand distance (smoothed) ----
    let twoHandDist = -1;
    let bothPinching = false;
    if (hands.length === 2) {
      const a = hands[0].position;
      const b = hands[1].position;
      const rawDist = Math.sqrt(
        (a.x - b.x) ** 2 + (a.y - b.y) ** 2 + ((a.z - b.z) || 0) ** 2
      );
      // Smooth the two-hand distance
      if (this._smoothTwoHandDist < 0) {
        this._smoothTwoHandDist = rawDist;
      } else {
        this._smoothTwoHandDist = lerp1(rawDist, this._smoothTwoHandDist, DIST_SMOOTH);
      }
      twoHandDist = this._smoothTwoHandDist;
      bothPinching = hands[0].isPinching && hands[1].isPinching;
    } else {
      this._smoothTwoHandDist = -1;
    }

    return {
      handCount: hands.length,
      hands,
      primary: hands[0],
      twoHandDistance: twoHandDist,
      bothPinching,
    };
  }

  _processHand(lm, idx, dt) {
    const st = this._states[idx];

    // ---- Raw palm centre ----
    const wrist  = lm[WRIST];
    const midMcp = lm[MIDDLE_MCP];
    const rawX = (wrist.x + midMcp.x) / 2;
    const rawY = (wrist.y + midMcp.y) / 2;
    const rawZ = ((wrist.z || 0) + (midMcp.z || 0)) / 2;

    // ---- First frame: snap to position, don't lerp from 0.5/0.5 ----
    if (!st.initialised) {
      st.pos.x = rawX;
      st.pos.y = rawY;
      st.pos.z = rawZ;
      st.rawPrev.x = rawX;
      st.rawPrev.y = rawY;
      st.rawPrev.z = rawZ;
      st.vel = { x: 0, y: 0, z: 0 };
      st.initialised = true;
    }

    // ---- Velocity from RAW position (NO smoothing for max responsiveness) ----
    if (dt > 0) {
      st.vel.x = (rawX - st.rawPrev.x) / dt;
      st.vel.y = (rawY - st.rawPrev.y) / dt;
      st.vel.z = (rawZ - st.rawPrev.z) / dt;
    }
    st.rawPrev.x = rawX;
    st.rawPrev.y = rawY;
    st.rawPrev.z = rawZ;

    // ---- Heavy position smoothing (EMA) — for stable display only ----
    const sx = lerp1(rawX, st.pos.x, POS_SMOOTH);
    const sy = lerp1(rawY, st.pos.y, POS_SMOOTH);
    const sz = lerp1(rawZ, st.pos.z, POS_SMOOTH);

    st.pos.x = sx;
    st.pos.y = sy;
    st.pos.z = sz;

    // ---- Velocity magnitude (no dead zone - raw values) ----
    const speed = Math.sqrt(st.vel.x ** 2 + st.vel.y ** 2 + st.vel.z ** 2);
    const velOut = { x: st.vel.x, y: st.vel.y, z: st.vel.z };

    // ---- Pinch with hysteresis + frame debouncing ----
    const idxTip = lm[INDEX_TIP];
    const thbTip = lm[THUMB_TIP];
    const dx = idxTip.x - thbTip.x;
    const dy = idxTip.y - thbTip.y;
    const dz = (idxTip.z || 0) - (thbTip.z || 0);
    const pinchDist = Math.sqrt(dx * dx + dy * dy + dz * dz);

    // Raw pinch state (with hysteresis thresholds)
    const rawPinch = st.pinchRaw
      ? pinchDist < PINCH_OFF     // stay pinched until clearly released
      : pinchDist < PINCH_ON;     // only start pinch when clearly touching
    st.pinchRaw = rawPinch;

    // Debounce: must hold new state for N consecutive frames
    if (rawPinch !== st.pinch) {
      st.pinchCounter++;
      const threshold = rawPinch ? PINCH_DEBOUNCE_ON : PINCH_DEBOUNCE_OFF;
      if (st.pinchCounter >= threshold) {
        st.pinch = rawPinch;
        st.pinchCounter = 0;
      }
    } else {
      st.pinchCounter = 0;
    }

    // ---- Rotation (heavily smoothed) ----
    const rawRot = this._estimateRotation(lm);
    st.rot.x = lerp1(rawRot.x, st.rot.x, ROT_SMOOTH);
    st.rot.y = lerp1(rawRot.y, st.rot.y, ROT_SMOOTH);
    st.rot.z = lerp1(rawRot.z, st.rot.z, ROT_SMOOTH);

    return {
      detected: true,
      isPinching: st.pinch,
      pinchDistance: pinchDist,
      position: { x: sx, y: sy, z: sz },
      velocity: velOut,
      speed,
      rotation: { x: st.rot.x, y: st.rot.y, z: st.rot.z },
    };
  }

  _estimateRotation(lm) {
    const w  = lm[WRIST];
    const mm = lm[MIDDLE_MCP];
    const im = lm[INDEX_MCP];
    const pm = lm[PINKY_MCP];

    const uy = { x: mm.x - w.x, y: mm.y - w.y, z: (mm.z || 0) - (w.z || 0) };
    const ux = { x: pm.x - im.x, y: pm.y - im.y, z: (pm.z || 0) - (im.z || 0) };

    const ny = v3Norm(uy);
    const nx = v3Norm(ux);

    return {
      x: Math.atan2(ny.z, ny.y),
      y: Math.atan2(nx.z, nx.x),
      z: Math.atan2(ny.x, ny.y),
    };
  }

  _emptyFrame() {
    return {
      handCount: 0,
      hands: [],
      primary: {
        detected: false, isPinching: false, pinchDistance: 1,
        position: { x: 0.5, y: 0.5, z: 0 },
        velocity: { x: 0, y: 0, z: 0 }, speed: 0,
        rotation: { x: 0, y: 0, z: 0 },
      },
      twoHandDistance: -1,
      bothPinching: false,
    };
  }
}
