// ================================================================
//  main.js — Scene Manager
//
//  Orchestrates: Three.js scene, webcam background plane,
//  HandInput tracking, UI updates, and the ProjectManager.
//
//  ★ TO ADD A NEW PROJECT:
//    1. Create  projects/YourProject.js  (extend BaseProject).
//    2. Import it below and register:
//         import { YourProject } from './projects/YourProject.js';
//         projectManager.register('Your Project', YourProject);
//    The dropdown updates automatically.
// ================================================================

import * as THREE from 'three';
import { HandInput } from './HandInput.js';
import { ProjectManager } from './ProjectManager.js';
import { EarthProject } from './projects/EarthProject.js';
import { BasketballProject } from './projects/BasketballProject.js';
import { DragonProject } from './projects/DragonProject.js';
import { PenguinProject } from './projects/PenguinProject.js';
// ---------------------------------------------------------------
//  ★ FUTURE IMPORTS — add new project imports here:
//  import { CubeProject } from './projects/CubeProject.js';
// ---------------------------------------------------------------

// ----------------------------------------------------------------
//  Constants
// ----------------------------------------------------------------
const VIDEO_W = 1280;
const VIDEO_H = 720;

// ----------------------------------------------------------------
//  DOM refs
// ----------------------------------------------------------------
const canvas    = document.getElementById('ar-canvas');
const videoEl   = document.getElementById('webcam');
const selectEl  = document.getElementById('project-select');
const overlay   = document.getElementById('loading-overlay');
const handRing  = document.getElementById('hand-ring');
const handLabel = document.getElementById('hand-label');
const statFps   = document.getElementById('stat-fps');
const statState = document.getElementById('stat-state');

// ----------------------------------------------------------------
//  Three.js Scene
// ----------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene  = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(
  50,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);
camera.position.set(0, 0, 5);

// ---- Webcam background plane ----
let videoPlane = null;

function createVideoPlane() {
  const tex = new THREE.VideoTexture(videoEl);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.colorSpace = THREE.SRGBColorSpace;

  const dist = 15;   // Z distance behind the 3D objects
  const vFov = THREE.MathUtils.degToRad(camera.fov);
  const h = 2 * Math.tan(vFov / 2) * dist;
  const w = h * camera.aspect;

  const geo = new THREE.PlaneGeometry(w, h);
  const mat = new THREE.MeshBasicMaterial({ map: tex, depthWrite: false });
  videoPlane = new THREE.Mesh(geo, mat);
  videoPlane.position.z = -dist;
  videoPlane.scale.x = -1;            // mirror so it feels natural
  scene.add(videoPlane);
}

// ---- Resize handler ----
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);

  if (videoPlane) {
    const dist = 15;
    const vFov = THREE.MathUtils.degToRad(camera.fov);
    const h = 2 * Math.tan(vFov / 2) * dist;
    const w = h * camera.aspect;
    videoPlane.geometry.dispose();
    videoPlane.geometry = new THREE.PlaneGeometry(w, h);
  }
});

// ----------------------------------------------------------------
//  ProjectManager — register projects
// ----------------------------------------------------------------
const projectManager = new ProjectManager(scene, camera, selectEl);

// ====== REGISTER PROJECTS HERE ======
projectManager.register('Earth', EarthProject);
projectManager.register('Basketball', BasketballProject);
projectManager.register('Dragon', DragonProject);
projectManager.register('Penguin', PenguinProject);
// projectManager.register('Cube', CubeProject);   // ← future
// =====================================

// ----------------------------------------------------------------
//  HandInput
// ----------------------------------------------------------------
const handInput = new HandInput(videoEl);

// ----------------------------------------------------------------
//  Webcam startup
// ----------------------------------------------------------------
async function startWebcam() {
  const stream = await navigator.mediaDevices.getUserMedia({
    video: { width: VIDEO_W, height: VIDEO_H, facingMode: 'user' },
    audio: false,
  });
  videoEl.srcObject = stream;
  await videoEl.play();
  createVideoPlane();
}

// ----------------------------------------------------------------
//  UI helpers
// ----------------------------------------------------------------
function updateIndicator(frame) {
  handRing.classList.remove('detected', 'pinch');
  handLabel.classList.remove('detected', 'pinch');

  if (frame.handCount === 0) {
    handLabel.textContent = 'NO HAND';
    return;
  }

  if (frame.bothPinching && frame.handCount >= 2) {
    handRing.classList.add('pinch');
    handLabel.classList.add('pinch');
    handLabel.textContent = 'SCALE';
  } else if (frame.primary.isPinching) {
    handRing.classList.add('pinch');
    handLabel.classList.add('pinch');
    handLabel.textContent = 'GRAB';
  } else {
    handRing.classList.add('detected');
    handLabel.classList.add('detected');
    handLabel.textContent = frame.handCount >= 2 ? '2 HANDS' : 'OPEN';
  }
}

function hideOverlay() {
  overlay.classList.add('hidden');
  setTimeout(() => overlay.remove(), 700);
}

// ----------------------------------------------------------------
//  Animation loop
// ----------------------------------------------------------------
let lastTime   = performance.now();
let frameCount = 0;
let fpsAccum   = 0;

function animate(time) {
  requestAnimationFrame(animate);

  const dt = (time - lastTime) / 1000;
  lastTime = time;

  // FPS
  frameCount++;
  fpsAccum += dt;
  if (fpsAccum >= 0.5) {
    statFps.textContent = `${Math.round(frameCount / fpsAccum)} fps`;
    frameCount = 0;
    fpsAccum = 0;
  }

  // Hand tracking
  const frame = handInput.detect(time);

  // UI
  updateIndicator(frame);
  const state = projectManager.state;
  statState.textContent = state.toUpperCase();

  // Forward to active project
  projectManager.update(frame, dt);

  // Render
  renderer.render(scene, camera);
}

// ----------------------------------------------------------------
//  Bootstrap
// ----------------------------------------------------------------
(async function boot() {
  try {
    await startWebcam();
    await handInput.init();

    // Activate first project
    const first = projectManager.registry.keys().next().value;
    if (first) await projectManager.switchTo(first);

    hideOverlay();
    requestAnimationFrame(animate);
  } catch (err) {
    console.error('[WebAR Playground] Init failed:', err);
    const p = overlay.querySelector('p');
    if (p) p.textContent = 'Failed — check camera permissions & console.';
  }
})();
