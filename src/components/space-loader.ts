import * as THREE from 'three';
import { GLTFLoader } from 'three-stdlib';
import { fetchNavigation } from '../lib/api';

const startButton = () => document.getElementById('start-music');
const noMusicButton = () => document.getElementById('start-no-music');

function createOverlay(){
  const overlay = document.createElement('div');
  overlay.id = 'preload-overlay';
  Object.assign(overlay.style, {
    position: 'fixed', inset: '0', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: '9999', background: '#02020a', color: '#fff', padding: '24px', textAlign: 'center'
  });
  const text = document.createElement('div');
  text.id = 'preload-text';
  Object.assign(text.style, {
    maxWidth: '720px', fontSize: '18px', lineHeight: '1.75', whiteSpace: 'pre-wrap'
  });
  overlay.appendChild(text);
  document.body.appendChild(overlay);
  return text;
}

function createHintPanel(){
  const hint = document.createElement('div');
  Object.assign(hint.style, {
    position: 'fixed', bottom: '18px', left: '18px', padding: '12px 14px', borderRadius: '12px', background: 'rgba(0,0,0,0.45)', color: '#e8e8ff', fontSize: '13px', lineHeight: '1.5', zIndex: '7', border: '1px solid rgba(255,255,255,0.08)', maxWidth: '260px'
  });
  hint.innerHTML = '<strong>Controles:</strong> W/S adelante/atrás, A/D girar, Q/E subir/bajar.';
  document.body.appendChild(hint);
}

function typeSequence(target, lines, speed = 30){
  return new Promise(async (resolve) => {
    for (const line of lines) {
      target.textContent = '';
      for (const ch of line) {
        target.textContent += ch;
        await new Promise(r => setTimeout(r, speed));
      }
      await new Promise(r => setTimeout(r, 750));
    }
    resolve(true);
  });
}

async function loadSpaceshipModel(path){
  return new Promise((resolve) => {
    const loader = new GLTFLoader();
    let finished = false;
    const done = (value) => {
      if (finished) return;
      finished = true;
      resolve(value);
    };
    loader.load(path, (gltf) => done(gltf.scene), undefined, () => done(null));
    setTimeout(() => done(null), 4500);
  });
}

let sceneInitialized = false;
let currentAudio = null;
const movement = { forward: false, backward: false, left: false, right: false, up: false, down: false };

function playAudioGlobal(){
  if (currentAudio) return;
  try {
    currentAudio = new Audio('/assets/audio/space-ambient.mp3');
    currentAudio.loop = true;
    currentAudio.volume = 0.5;
    currentAudio.play().catch(() => {});
  } catch (e) {
    console.warn('audio play failed', e);
  }
}

function createPlanet(name, radius, color, position){
  const planet = new THREE.Group();
  const geom = new THREE.SphereGeometry(radius, 32, 32);
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.2, emissive: color * 0.12 });
  const sphere = new THREE.Mesh(geom, mat);
  sphere.position.copy(position);
  planet.add(sphere);

  const ringGeom = new THREE.RingGeometry(radius * 1.2, radius * 1.5, 64);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.12 });
  const ring = new THREE.Mesh(ringGeom, ringMat);
  ring.position.copy(position);
  ring.rotation.x = -Math.PI / 2;
  planet.add(ring);

  planet.userData = { name, radius, label: null };
  return planet;
}

function createPlanetLabel(name, container){
  const label = document.createElement('div');
  label.className = 'planet-label';
  label.textContent = name;
  Object.assign(label.style, {
    position: 'absolute',
    transform: 'translate(-50%, -50%)',
    padding: '6px 10px',
    borderRadius: '999px',
    background: 'rgba(8, 14, 28, 0.82)',
    color: '#f4f7ff',
    fontSize: '12px',
    pointerEvents: 'none',
    whiteSpace: 'nowrap',
    border: '1px solid rgba(255,255,255,0.1)',
    backdropFilter: 'blur(3px)'
  });
  container.appendChild(label);
  return label;
}

function createPlanets(nav){
  const planets = [];
  const galaxy = nav.galaxies?.[0];
  if (!galaxy) {
    for (let i = 0; i < 4; i++) {
      const angle = i * Math.PI * 0.5;
      planets.push(createPlanet(`Planeta ${i + 1}`, 0.7 + i * 0.08, [0x4f7eff, 0xff9455, 0x9b5cff, 0x5ff2d8][i], new THREE.Vector3(Math.cos(angle) * 6, 0.4, Math.sin(angle) * -6)));
    }
    return planets;
  }

  galaxy.planets?.forEach((planetData, index) => {
    const angle = index * (Math.PI * 2 / Math.max(galaxy.planets.length, 1));
    const distance = 5.5 + index * 1.4;
    const position = new THREE.Vector3(Math.cos(angle) * distance, 0.35 + index * 0.15, Math.sin(angle) * -distance);
    planets.push(createPlanet(planetData.name, 0.6 + index * 0.12, [0x4f7eff, 0xff9455, 0x9b5cff, 0x5ff2d8][index % 4], position));
  });
  return planets;
}

function updateLabels(planets, camera){
  const overlay = document.getElementById('planet-labels');
  if (!overlay) return;
  planets.forEach((planet) => {
    if (!planet.userData.label) return;
    const vector = planet.position.clone().project(camera);
    const x = (vector.x * 0.5 + 0.5) * window.innerWidth;
    const y = ( -vector.y * 0.5 + 0.5) * window.innerHeight;
    planet.userData.label.style.transform = `translate(${x}px, ${y}px)`;
  });
}

function createLabelsContainer(){
  const container = document.createElement('div');
  container.id = 'planet-labels';
  Object.assign(container.style, { position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: '6' });
  document.body.appendChild(container);
  return container;
}

function makeShipPlaceholder(){
  const placeholder = new THREE.Group();
  const body = new THREE.CylinderGeometry(0.18, 0.32, 1.4, 12);
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x151627, emissive: 0x330000, metalness: 0.9, roughness: 0.12 });
  const bodyMesh = new THREE.Mesh(body, bodyMat);
  bodyMesh.rotation.x = Math.PI / 2;
  placeholder.add(bodyMesh);

  const finGeom = new THREE.BoxGeometry(0.05, 0.55, 0.22);
  const finMat = new THREE.MeshStandardMaterial({ color: 0x3d0e23, emissive: 0x30001a });
  const leftFin = new THREE.Mesh(finGeom, finMat);
  leftFin.position.set(-0.26, 0, 0);
  leftFin.rotation.z = 0.26;
  const rightFin = leftFin.clone();
  rightFin.position.x = 0.26;
  rightFin.rotation.z = -0.26;
  placeholder.add(leftFin, rightFin);

  const tipGeom = new THREE.ConeGeometry(0.17, 0.28, 10);
  const tipMat = new THREE.MeshStandardMaterial({ color: 0xff4b4b, emissive: 0xff4b4b });
  const tipMesh = new THREE.Mesh(tipGeom, tipMat);
  tipMesh.position.set(0, 0.7, 0);
  tipMesh.rotation.x = Math.PI;
  placeholder.add(tipMesh);

  return placeholder;
}

async function initScene(nav, music){
  if (sceneInitialized) {
    if (music) playAudioGlobal();
    return;
  }
  sceneInitialized = true;

  const container = document.getElementById('canvas-wrap');
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x02030a);

  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 250);
  camera.position.set(0, 1.9, 6.2);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(window.devicePixelRatio || 1);
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.display = 'block';
  container.appendChild(renderer.domElement);

  const ambient = new THREE.AmbientLight(0x9999aa, 0.75);
  scene.add(ambient);
  const directional = new THREE.DirectionalLight(0xffffff, 1.2);
  directional.position.set(4, 6, 3);
  scene.add(directional);

  const starField = new THREE.Points(
    new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(800 * 3).map(() => (Math.random() - 0.5) * 60), 3)),
    new THREE.PointsMaterial({ color: 0xffffff, size: 0.12, transparent: true, opacity: 0.75 })
  );
  scene.add(starField);

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(7, 96),
    new THREE.MeshBasicMaterial({ color: 0x07111f, transparent: true, opacity: 0.18, side: THREE.DoubleSide })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -1.1;
  scene.add(floor);

  const shipGroup = new THREE.Group();
  shipGroup.add(makeShipPlaceholder());
  scene.add(shipGroup);

  const spaceship = await loadSpaceshipModel('/assets/models/spaceship.glb');
  if (spaceship) {
    // scale spaceship relative to scene objects (planets)
    try {
      const bbox = new THREE.Box3().setFromObject(spaceship);
      const size = new THREE.Vector3();
      bbox.getSize(size);
      const maxDim = Math.max(size.x, size.y, size.z) || 1;
      const desiredMax = 0.9; // aim for roughly this size in world units
      const scaleFactor = desiredMax / maxDim;
      spaceship.scale.setScalar(scaleFactor);
    } catch (e) {
      spaceship.scale.setScalar(0.45);
    }
    // Center the model geometry so the ship's pivot is at the visual center
    try {
      const bbox2 = new THREE.Box3().setFromObject(spaceship);
      const center = new THREE.Vector3();
      bbox2.getCenter(center);
      spaceship.position.sub(center);
      spaceship.position.y = 0;
    } catch (e) {
      // ignore bounding box errors
    }
    // Reset model rotation so shipGroup rotation controls the facing direction
    spaceship.rotation.set(0, 0, 0);
    shipGroup.clear();
    shipGroup.add(spaceship);
  }

  const planets = createPlanets(nav);
  const labelContainer = createLabelsContainer();
  planets.forEach((planet) => {
    planet.userData.label = createPlanetLabel(planet.userData.name, labelContainer);
    scene.add(planet);
  });
  createHintPanel();

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  window.addEventListener('keydown', (event) => {
    if (event.key === 'w' || event.key === 'W') movement.forward = true;
    if (event.key === 's' || event.key === 'S') movement.backward = true;
    if (event.key === 'a' || event.key === 'A') movement.left = true;
    if (event.key === 'd' || event.key === 'D') movement.right = true;
    if (event.key === 'q' || event.key === 'Q') movement.up = true;
    if (event.key === 'e' || event.key === 'E') movement.down = true;
  });

  window.addEventListener('keyup', (event) => {
    if (event.key === 'w' || event.key === 'W') movement.forward = false;
    if (event.key === 's' || event.key === 'S') movement.backward = false;
    if (event.key === 'a' || event.key === 'A') movement.left = false;
    if (event.key === 'd' || event.key === 'D') movement.right = false;
    if (event.key === 'q' || event.key === 'Q') movement.up = false;
    if (event.key === 'e' || event.key === 'E') movement.down = false;
  });

  // pointer drag to rotate camera
  function onPointerDown(e){
    isDragging = true;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    document.body.style.cursor = 'grabbing';
    e.preventDefault();
  }
  function onPointerMove(e){
    if (!isDragging) return;
    const dx = e.clientX - lastPointerX;
    const dy = e.clientY - lastPointerY;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    cameraYaw -= dx * 0.0035;
    cameraPitch -= dy * 0.0035;
    cameraPitch = Math.max(-1.25, Math.min(1.25, cameraPitch));
  }
  function onPointerUp(){
    isDragging = false;
    document.body.style.cursor = '';
  }
  window.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  // wheel to zoom
  window.addEventListener('wheel', (ev) => {
    cameraDistance += ev.deltaY * 0.01;
    cameraDistance = Math.max(2.0, Math.min(20, cameraDistance));
  }, { passive: true });

  const clock = new THREE.Clock();
  let cameraYaw = 0;
  let cameraPitch = 0;
  let cameraDistance = 6.2;
  const cameraHeightBase = 1.8;
  const cameraOffset = new THREE.Vector3(0, cameraHeightBase, cameraDistance);
  let isDragging = false;
  let lastPointerX = 0;
  let lastPointerY = 0;

  function animate(){
    const delta = clock.getDelta();
    const turnRate = 1.45;
    const speed = 6.5;

    if (movement.left) shipGroup.rotation.y += turnRate * delta;
    if (movement.right) shipGroup.rotation.y -= turnRate * delta;

    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(shipGroup.quaternion);
    if (movement.forward) shipGroup.position.addScaledVector(forward, speed * delta);
    if (movement.backward) shipGroup.position.addScaledVector(forward, -speed * delta);
    if (movement.up) shipGroup.position.y += speed * delta * 0.4;
    if (movement.down) shipGroup.position.y -= speed * delta * 0.4;

    const camTarget = shipGroup.position.clone();
    // compute offset from yaw/pitch and distance
    const offset = new THREE.Vector3(0, cameraHeightBase, cameraDistance);
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(cameraPitch, cameraYaw, 0, 'YXZ'));
    offset.applyQuaternion(q);
    const desiredCamera = shipGroup.position.clone().add(offset.applyQuaternion(shipGroup.quaternion));
    camera.position.lerp(desiredCamera, 0.16);
    camera.lookAt(camTarget);

    planets.forEach((planet) => { planet.rotation.y += delta * 0.1; });
    updateLabels(planets, camera);

    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  }
  animate();

  let energy = 0;
  setInterval(() => {
    energy = Math.min(100, energy + Math.floor(Math.random() * 3));
    const el = document.getElementById('energy');
    if (el) el.textContent = String(energy);
  }, 1500);

  if (music) playAudioGlobal();
}

async function main(){
  const overlayText = createOverlay();

  const messages = [
    'De niños todos quisimos ser astronautas…',
    'Pero no todos logramos serlo. Sin embargo, la fascinación por el espacio me ha acompañado a lo largo del tiempo…',
    'Y quiero compartirla contigo.',
    '¿Por qué escoger el desarrollo de software?\nGénesis 1:1-3\nLo escogí para traer orden al caos.',
    'Mi nombre es Miguel Centellas, soy un desarrollador de software orientado a resultados.\nMe gusta traer orden donde antes había caos.\nBienvenido a mi universo.'
  ];

  const url = new URL(window.location.href);
  const lang = url.searchParams.get('lang') ?? 'es';
  const navPromise = fetchNavigation(lang);
  const typingPromise = typeSequence(overlayText, messages, 28);

  const nav = await navPromise;
  await Promise.all([typingPromise, Promise.resolve(nav)]);

  const overlay = document.getElementById('preload-overlay');
  if (overlay) {
    overlay.style.transition = 'opacity 0.85s ease, backdrop-filter 0.85s ease';
    overlay.style.opacity = '0';
    overlay.style.backdropFilter = 'blur(6px)';
    setTimeout(() => overlay.remove(), 950);
  }

  initScene(nav, false);

  const start = startButton();
  const noMusic = noMusicButton();
  if (start) {
    start.addEventListener('click', () => {
      const w = document.getElementById('welcome'); if (w) w.remove();
      initScene(nav, true);
      playAudioGlobal();
    });
  }
  if (noMusic) {
    noMusic.addEventListener('click', () => {
      const w = document.getElementById('welcome'); if (w) w.remove();
      initScene(nav, false);
    });
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', main);
} else {
  main();
}
