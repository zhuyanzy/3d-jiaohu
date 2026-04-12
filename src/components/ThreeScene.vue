<template>
  <div class="scene-wrapper">
    <div ref="containerRef" class="three-container"></div>
    <ControlPanel
      :geometries="geometries"
      :animation-speed="animationSpeed"
      :layout-mode="layoutMode"
      :show-lighting-panel="showLightingPanel"
      @toggle-geometry="toggleGeometry"
      @update-speed="updateSpeed"
      @change-layout="changeLayout"
      @export-json="exportJSON"
      @export-png="exportPNG"
      @toggle-lighting-panel="toggleLightingPanel"
    />
    <LightingPanel
      v-if="showLightingPanel"
      :light-type="lightSettings.type"
      :light-intensity="lightSettings.intensity"
      :light-color="lightSettings.color"
      :bg-mode="bgSettings.mode"
      :bg-solid-color="bgSettings.solidColor"
      :current-gradient="bgSettings.gradient"
      :ambient-intensity="lightSettings.ambientIntensity"
      @update-light-type="updateLightType"
      @update-light-intensity="updateLightIntensity"
      @update-light-color="updateLightColor"
      @update-bg-mode="updateBgMode"
      @update-bg-solid-color="updateBgSolidColor"
      @update-gradient="updateGradient"
      @update-ambient-intensity="updateAmbientIntensity"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, reactive, watch } from 'vue';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import ControlPanel from './ControlPanel.vue';
import LightingPanel from './LightingPanel.vue';

const containerRef = ref<HTMLDivElement | null>(null);
let scene: THREE.Scene;
let camera: THREE.PerspectiveCamera;
let renderer: THREE.WebGLRenderer;
let controls: OrbitControls;
let animationId: number;
let composer: EffectComposer;
let raycaster: THREE.Raycaster;
let mouse: THREE.Vector2;

const geometries = reactive({
  cube: { visible: true, object: null as THREE.Mesh | null },
  sphere: { visible: true, object: null as THREE.Mesh | null },
  torusKnot: { visible: true, object: null as THREE.Mesh | null }
});

const animationSpeed = ref(1);
const layoutMode = ref('symmetric');
const showLightingPanel = ref(false);

const lightSettings = reactive({
  type: 'directional',
  intensity: 2,
  color: '#ffffff',
  ambientIntensity: 0.4
});

const bgSettings = reactive({
  mode: 'gradient',
  solidColor: '#1a1a2e',
  gradient: 'twilight'
});

const gradientPresets: Record<string, string[]> = {
  twilight: ['#1a1a2e', '#16213e', '#e94560', '#ff6b6b'],
  deepSea: ['#0c0c1e', '#1a1a3e', '#0077b6', '#00b4d8'],
  aurora: ['#0f0f23', '#1a1a3e', '#00d4aa', '#7b68ee'],
  sunset: ['#1a0a1e', '#2d1b30', '#ff6b35', '#f7931e'],
  midnight: ['#0a0a15', '#1a1a2e', '#2d2d5a', '#4a4a8a'],
  forest: ['#0a1510', '#1a2f1a', '#2d5a2d', '#4a8a4a']
};

let particleSystem: THREE.Points;
let starField: THREE.Points;
let groundMirror: THREE.Mesh;
let group: THREE.Group;
let selectedObject: THREE.Mesh | null = null;

let mainLight: THREE.DirectionalLight | THREE.PointLight | THREE.SpotLight | null = null;
let ambientLight: THREE.AmbientLight | null = null;
let lightHelper: THREE.Object3D | null = null;
let warmLight: THREE.PointLight;
let coolLight: THREE.PointLight;
let warmHelper: THREE.PointLightHelper;
let coolHelper: THREE.PointLightHelper;

const initScene = () => {
  if (!containerRef.value) return;

  scene = new THREE.Scene();
  updateBackground();

  camera = new THREE.PerspectiveCamera(60, containerRef.value.clientWidth / containerRef.value.clientHeight, 0.1, 1000);
  camera.position.set(0, 3, 10);

  renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(containerRef.value.clientWidth, containerRef.value.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  containerRef.value.appendChild(renderer.domElement);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;
  controls.minDistance = 5;
  controls.maxDistance = 30;
  controls.maxPolarAngle = Math.PI / 2 + 0.3;

  ambientLight = new THREE.AmbientLight(0xffffff, lightSettings.ambientIntensity);
  scene.add(ambientLight);

  createMainLight();

  warmLight = new THREE.PointLight(0xff6b35, 1.5, 50);
  warmLight.position.set(8, 8, 8);
  warmLight.castShadow = true;
  warmLight.shadow.mapSize.width = 2048;
  warmLight.shadow.mapSize.height = 2048;
  scene.add(warmLight);

  coolLight = new THREE.PointLight(0x4fc3f7, 1.5, 50);
  coolLight.position.set(-8, 5, -8);
  coolLight.castShadow = true;
  scene.add(coolLight);

  warmHelper = new THREE.PointLightHelper(warmLight, 0.3);
  coolHelper = new THREE.PointLightHelper(coolLight, 0.3);
  scene.add(warmHelper);
  scene.add(coolHelper);

  group = new THREE.Group();
  scene.add(group);

  const cubeGeometry = new THREE.BoxGeometry(1.8, 1.8, 1.8);
  const cubeMaterial = new THREE.MeshStandardMaterial({
    color: 0xff8c00,
    metalness: 0.9,
    roughness: 0.15,
    envMapIntensity: 1.5
  });
  const cube = new THREE.Mesh(cubeGeometry, cubeMaterial);
  cube.castShadow = true;
  cube.receiveShadow = true;
  cube.name = 'cube';
  geometries.cube.object = cube;
  group.add(cube);

  const sphereGeometry = new THREE.SphereGeometry(1.2, 64, 64);
  const sphereMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x2196f3,
    metalness: 0.1,
    roughness: 0.1,
    clearcoat: 1,
    clearcoatRoughness: 0.1,
    envMapIntensity: 1.5
  });
  const sphere = new THREE.Mesh(sphereGeometry, sphereMaterial);
  sphere.castShadow = true;
  sphere.receiveShadow = true;
  sphere.name = 'sphere';
  geometries.sphere.object = sphere;
  group.add(sphere);

  const torusKnotGeometry = new THREE.TorusKnotGeometry(0.9, 0.3, 128, 32);
  const torusKnotMaterial = new THREE.MeshStandardMaterial({
    color: 0x9c27b0,
    metalness: 0.8,
    roughness: 0.2,
    envMapIntensity: 1.5
  });
  const torusKnot = new THREE.Mesh(torusKnotGeometry, torusKnotMaterial);
  torusKnot.castShadow = true;
  torusKnot.receiveShadow = true;
  torusKnot.name = 'torusKnot';
  geometries.torusKnot.object = torusKnot;
  group.add(torusKnot);

  applyLayout('symmetric');
  createParticleRing();
  createStarField();
  createGroundReflection();

  composer = new EffectComposer(renderer);
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(containerRef.value.clientWidth, containerRef.value.clientHeight),
    0.5, 0.4, 0.85
  );
  composer.addPass(bloomPass);

  raycaster = new THREE.Raycaster();
  mouse = new THREE.Vector2();

  renderer.domElement.addEventListener('click', onMouseClick);

  const handleResize = () => {
    if (!containerRef.value) return;
    camera.aspect = containerRef.value.clientWidth / containerRef.value.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(containerRef.value.clientWidth, containerRef.value.clientHeight);
    composer.setSize(containerRef.value.clientWidth, containerRef.value.clientHeight);
  };
  window.addEventListener('resize', handleResize);
};

const createMainLight = () => {
  if (mainLight) {
    scene.remove(mainLight);
    if (lightHelper) {
      scene.remove(lightHelper);
      lightHelper = null;
    }
  }

  const color = new THREE.Color(lightSettings.color);

  switch (lightSettings.type) {
    case 'directional':
      mainLight = new THREE.DirectionalLight(color, lightSettings.intensity);
      mainLight.position.set(5, 10, 7);
      mainLight.castShadow = true;
      mainLight.shadow.mapSize.width = 2048;
      mainLight.shadow.mapSize.height = 2048;
      mainLight.shadow.camera.near = 0.5;
      mainLight.shadow.camera.far = 50;
      mainLight.shadow.camera.left = -15;
      mainLight.shadow.camera.right = 15;
      mainLight.shadow.camera.top = 15;
      mainLight.shadow.camera.bottom = -15;
      break;
    case 'point':
      mainLight = new THREE.PointLight(color, lightSettings.intensity, 100);
      mainLight.position.set(0, 8, 0);
      mainLight.castShadow = true;
      mainLight.shadow.mapSize.width = 2048;
      mainLight.shadow.mapSize.height = 2048;
      lightHelper = new THREE.PointLightHelper(mainLight as THREE.PointLight, 0.5);
      scene.add(lightHelper);
      break;
    case 'spot':
      mainLight = new THREE.SpotLight(color, lightSettings.intensity);
      mainLight.position.set(0, 12, 5);
      mainLight.angle = Math.PI / 6;
      mainLight.penumbra = 0.3;
      mainLight.decay = 2;
      mainLight.distance = 100;
      mainLight.castShadow = true;
      mainLight.shadow.mapSize.width = 2048;
      mainLight.shadow.mapSize.height = 2048;
      lightHelper = new THREE.SpotLightHelper(mainLight as THREE.SpotLight);
      scene.add(lightHelper);
      break;
  }

  scene.add(mainLight);
};

const updateBackground = () => {
  if (!scene) return;

  const canvas = document.createElement('canvas');
  canvas.width = 2;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  if (bgSettings.mode === 'solid') {
    ctx.fillStyle = bgSettings.solidColor;
    ctx.fillRect(0, 0, 2, 512);
  } else {
    const colors = gradientPresets[bgSettings.gradient] || gradientPresets.twilight;
    const gradient = ctx.createLinearGradient(0, 0, 0, 512);
    colors.forEach((color, index) => {
      gradient.addColorStop(index / (colors.length - 1), color);
    });
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 2, 512);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  scene.background = texture;
};

const createParticleRing = () => {
  const particleCount = 200;
  const positions = new Float32Array(particleCount * 3);
  const colors = new Float32Array(particleCount * 3);

  for (let i = 0; i < particleCount; i++) {
    const angle = (i / particleCount) * Math.PI * 2;
    const radius = 4 + Math.random() * 2;
    const height = (Math.random() - 0.5) * 3;
    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 1] = height;
    positions[i * 3 + 2] = Math.sin(angle) * radius;

    const color = new THREE.Color();
    color.setHSL(Math.random(), 0.8, 0.6);
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const material = new THREE.PointsMaterial({
    size: 0.08,
    vertexColors: true,
    transparent: true,
    opacity: 0.8,
    blending: THREE.AdditiveBlending
  });

  particleSystem = new THREE.Points(geometry, material);
  scene.add(particleSystem);
};

const createStarField = () => {
  const starCount = 1000;
  const positions = new Float32Array(starCount * 3);

  for (let i = 0; i < starCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 200;
    positions[i * 3 + 1] = Math.random() * 100;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 200;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const material = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 0.15,
    transparent: true,
    opacity: 0.6
  });

  starField = new THREE.Points(geometry, material);
  scene.add(starField);
};

const createGroundReflection = () => {
  const geometry = new THREE.PlaneGeometry(50, 50);
  const material = new THREE.MeshStandardMaterial({
    color: 0x111122,
    metalness: 0.9,
    roughness: 0.1,
    transparent: true,
    opacity: 0.5
  });

  groundMirror = new THREE.Mesh(geometry, material);
  groundMirror.rotation.x = -Math.PI / 2;
  groundMirror.position.y = -3;
  groundMirror.receiveShadow = true;
  scene.add(groundMirror);

  const gridHelper = new THREE.GridHelper(30, 30, 0x444466, 0x222244);
  gridHelper.position.y = -2.99;
  scene.add(gridHelper);
};

const applyLayout = (mode: string) => {
  const cube = geometries.cube.object;
  const sphere = geometries.sphere.object;
  const torusKnot = geometries.torusKnot.object;

  if (!cube || !sphere || !torusKnot) return;

  cube.rotation.set(0, 0, 0);
  sphere.rotation.set(0, 0, 0);
  torusKnot.rotation.set(0, 0, 0);

  switch (mode) {
    case 'symmetric':
      cube.position.set(-3, 0, 0);
      sphere.position.set(0, 0, 0);
      torusKnot.position.set(3, 0, 0);
      break;
    case 'linear':
      cube.position.set(-4, 0, 0);
      sphere.position.set(0, 0, 0);
      torusKnot.position.set(4, 0, 0);
      break;
    case 'random':
      cube.position.set((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 6);
      sphere.position.set((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 6);
      torusKnot.position.set((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 6);
      break;
  }
};

const onMouseClick = (event: MouseEvent) => {
  if (!containerRef.value) return;

  const rect = containerRef.value.getBoundingClientRect();
  mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(mouse, camera);

  const meshes = [geometries.cube.object, geometries.sphere.object, geometries.torusKnot.object].filter(Boolean) as THREE.Mesh[];
  const intersects = raycaster.intersectObjects(meshes);

  if (selectedObject) {
    (selectedObject.material as THREE.MeshStandardMaterial).emissive.setHex(0x000000);
  }

  if (intersects.length > 0) {
    selectedObject = intersects[0].object as THREE.Mesh;
    (selectedObject.material as THREE.MeshStandardMaterial).emissive.setHex(0x333333);
  } else {
    selectedObject = null;
  }
};

const toggleGeometry = (type: string) => {
  const geo = geometries[type as keyof typeof geometries];
  if (geo.object) {
    geo.visible = !geo.visible;
    geo.object.visible = geo.visible;
  }
};

const updateSpeed = (speed: number) => {
  animationSpeed.value = speed;
};

const changeLayout = (mode: string) => {
  layoutMode.value = mode;
  applyLayout(mode);
};

const toggleLightingPanel = () => {
  showLightingPanel.value = !showLightingPanel.value;
};

const updateLightType = (type: string) => {
  lightSettings.type = type;
  createMainLight();
};

const updateLightIntensity = (intensity: number) => {
  lightSettings.intensity = intensity;
  if (mainLight) {
    mainLight.intensity = intensity;
  }
};

const updateLightColor = (color: string) => {
  lightSettings.color = color;
  if (mainLight) {
    mainLight.color = new THREE.Color(color);
  }
};

const updateBgMode = (mode: string) => {
  bgSettings.mode = mode;
  updateBackground();
};

const updateBgSolidColor = (color: string) => {
  bgSettings.solidColor = color;
  updateBackground();
};

const updateGradient = (name: string) => {
  bgSettings.gradient = name;
  updateBackground();
};

const updateAmbientIntensity = (intensity: number) => {
  lightSettings.ambientIntensity = intensity;
  if (ambientLight) {
    ambientLight.intensity = intensity;
  }
};

const exportJSON = () => {
  const config = {
    layout: layoutMode.value,
    animationSpeed: animationSpeed.value,
    lightSettings: { ...lightSettings },
    backgroundSettings: { ...bgSettings },
    geometries: {
      cube: { visible: geometries.cube.visible, position: geometries.cube.object?.position },
      sphere: { visible: geometries.sphere.visible, position: geometries.sphere.object?.position },
      torusKnot: { visible: geometries.torusKnot.visible, position: geometries.torusKnot.object?.position }
    }
  };

  const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'scene-config.json';
  a.click();
  URL.revokeObjectURL(url);
};

const exportPNG = () => {
  renderer.render(scene, camera);
  const dataURL = renderer.domElement.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = dataURL;
  a.download = 'scene-screenshot.png';
  a.click();
};

const animateScene = () => {
  animationId = requestAnimationFrame(animateScene);

  const speed = animationSpeed.value;

  if (geometries.cube.object && geometries.cube.visible) {
    geometries.cube.object.rotation.x += 0.005 * speed;
    geometries.cube.object.rotation.y += 0.01 * speed;
  }
  if (geometries.sphere.object && geometries.sphere.visible) {
    geometries.sphere.object.rotation.y += 0.008 * speed;
  }
  if (geometries.torusKnot.object && geometries.torusKnot.visible) {
    geometries.torusKnot.object.rotation.x += 0.003 * speed;
    geometries.torusKnot.object.rotation.y += 0.012 * speed;
  }

  if (particleSystem) {
    particleSystem.rotation.y += 0.001 * speed;
    particleSystem.rotation.x += 0.0005 * speed;
  }

  if (starField) {
    starField.rotation.y += 0.0001 * speed;
  }

  group.rotation.y += 0.002 * speed;

  if (lightHelper && mainLight) {
    if (mainLight instanceof THREE.SpotLight) {
      (lightHelper as THREE.SpotLightHelper).update();
    }
  }

  controls.update();
  composer.render();
};

onMounted(() => {
  initScene();
  animateScene();
});

onUnmounted(() => {
  cancelAnimationFrame(animationId);
  if (renderer) {
    renderer.dispose();
    renderer.domElement.removeEventListener('click', onMouseClick);
  }
});
</script>

<style scoped>
.scene-wrapper {
  position: relative;
  width: 100%;
  height: 100vh;
  overflow: hidden;
}

.three-container {
  width: 100%;
  height: 100%;
}
</style>
