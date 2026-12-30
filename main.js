import * as THREE from 'three';
import './style.css';

const app = document.querySelector('#app');
const intro = document.querySelector('#intro');
const playButton = document.querySelector('#play');
const crosshair = document.querySelector('#crosshair');
const status = document.querySelector('#status');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bb8c3);
scene.fog = new THREE.Fog(0x9bb8c3, 55, 190);

const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.1, 500);
camera.position.set(0, 2.1, 8);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
app.prepend(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xd9edff, 0x554331, 2.0));
const sun = new THREE.DirectionalLight(0xffe0a8, 3.1);
sun.position.set(-35, 55, 20);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -75; sun.shadow.camera.right = 75;
sun.shadow.camera.top = 75; sun.shadow.camera.bottom = -75;
scene.add(sun);

const groundMat = new THREE.MeshStandardMaterial({ color: 0x9a8c72, roughness: 1 });
const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), groundMat);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const roadMat = new THREE.MeshStandardMaterial({ color: 0x34383a, roughness: 1 });
function road(x, z, w, d) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), roadMat);
  mesh.position.set(x, 0.03, z); mesh.receiveShadow = true; scene.add(mesh);
}
road(0, 0, 15, 180);
road(0, -24, 180, 12);
road(0, 32, 180, 12);

const buildingMats = [0xc68c5b, 0xb9a58a, 0x9e765b, 0xd0b78e, 0x777c75].map(
  c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95 })
);
const roofMat = new THREE.MeshStandardMaterial({ color: 0x4a4b47, roughness: 1 });
const windowMat = new THREE.MeshStandardMaterial({ color: 0x334c55, metalness: 0.15, roughness: 0.35 });

function building(x, z, w, h, d, seed) {
  const group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), buildingMats[seed % buildingMats.length]);
  body.position.y = h / 2; body.castShadow = true; body.receiveShadow = true; group.add(body);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(w + .15, .25, d + .15), roofMat);
  roof.position.y = h + .12; roof.castShadow = true; group.add(roof);
  const cols = Math.max(2, Math.floor(w / 1.8));
  const rows = Math.max(1, Math.floor(h / 2.2));
  for (let ix = 0; ix < cols; ix++) for (let iy = 0; iy < rows; iy++) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(.55, .75, .035), windowMat);
    win.position.set(-w/2 + (ix + .5) * w/cols, 1.2 + iy * 2.0, d/2 + .02);
    group.add(win);
    const win2 = win.clone(); win2.position.z = -d/2 - .02; group.add(win2);
  }
  group.position.set(x, 0, z); scene.add(group);
}

let seed = 1;
for (let z = -72; z <= 72; z += 16) {
  for (const side of [-1, 1]) {
    const x = side * (14 + (seed % 3) * 3);
    const w = 8 + (seed % 4) * 2;
    const h = 7 + (seed % 5) * 2.4;
    building(x, z + (seed % 2) * 3, w, h, 9 + (seed % 3) * 2, seed++);
  }
}

const treeMat = new THREE.MeshStandardMaterial({ color: 0x356342, roughness: 1 });
const trunkMat = new THREE.MeshStandardMaterial({ color: 0x65442c });
function tree(x, z, scale = 1) {
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.18*scale,.28*scale,2.2*scale,7), trunkMat);
  trunk.position.set(x, 1.1*scale, z); trunk.castShadow = true; scene.add(trunk);
  const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.35*scale, 1), treeMat);
  crown.position.set(x, 3*scale, z); crown.castShadow = true; scene.add(crown);
}
for (let z = -65; z <= 65; z += 13) { tree(-10, z, .8); tree(10, z + 4, .7); }

const player = { position: new THREE.Vector3(0, 1.7, 8), yaw: 0, pitch: 0 };
const keys = new Set();
let active = false;
const clock = new THREE.Clock();

function lockPointer() { renderer.domElement.requestPointerLock?.(); }
playButton.addEventListener('click', () => {
  intro.style.display = 'none';
  crosshair.style.display = 'block';
  active = true;
  lockPointer();
});
document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement !== renderer.domElement && active) {
    status.textContent = 'CLIQUE POUR REPRENDRE · ÉCHAP POUR LIBÉRER';
  } else if (active) status.textContent = 'KINSHASA · EXPLORATION LIBRE';
});
renderer.domElement.addEventListener('click', () => { if (active && document.pointerLockElement !== renderer.domElement) lockPointer(); });
document.addEventListener('keydown', e => keys.add(e.code));
document.addEventListener('keyup', e => keys.delete(e.code));
document.addEventListener('mousemove', e => {
  if (!active || document.pointerLockElement !== renderer.domElement) return;
  player.yaw -= e.movementX * 0.0022;
  player.pitch -= e.movementY * 0.002;
  player.pitch = THREE.MathUtils.clamp(player.pitch, -1.25, 1.25);
});

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.04);
  if (active && document.pointerLockElement === renderer.domElement) {
    const forward = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
    const right = new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
    const move = new THREE.Vector3();
    if (keys.has('KeyW') || keys.has('KeyZ') || keys.has('ArrowUp')) move.add(forward);
    if (keys.has('KeyS') || keys.has('ArrowDown')) move.sub(forward);
    if (keys.has('KeyD') || keys.has('KeyA') && keys.has('ShiftLeft')) move.add(right);
    if (keys.has('KeyA') || keys.has('KeyQ') || keys.has('ArrowLeft')) move.sub(right);
    if (keys.has('ArrowRight')) move.add(right);
    if (move.lengthSq() > 0) {
      move.normalize().multiplyScalar((keys.has('ShiftLeft') ? 11 : 6) * dt);
      player.position.add(move);
    }
    player.position.x = THREE.MathUtils.clamp(player.position.x, -85, 85);
    player.position.z = THREE.MathUtils.clamp(player.position.z, -85, 85);
  }
  camera.position.copy(player.position);
  camera.rotation.order = 'YXZ';
  camera.rotation.y = player.yaw;
  camera.rotation.x = player.pitch;
  renderer.render(scene, camera);
}
animate();

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
});
status.textContent = 'MONDE 3D INITIALISÉ';
