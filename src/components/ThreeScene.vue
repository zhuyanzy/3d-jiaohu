<template>
  <div class="scene-wrapper">
    <div ref="containerRef" class="three-container"></div>
    <ControlPanel
      :geometries="geometries"
      :animation-speed="animationSpeed"
      :layout-mode="layoutMode"
      :light-type="lightType"
      :light-intensity="lightIntensity"
      :light-color="lightColor"
      :background-mode="backgroundMode"
      :solid-color="solidColor"
      :gradient-presets="gradientPresets"
      :selected-gradient="selectedGradient"
      @toggle-geometry="toggleGeometry"
      @update-speed="updateSpeed"
      @change-layout="changeLayout"
      @export-json="exportJSON"
      @export-png="exportPNG"
      @change-light-type="changeLightType"
      @update-light-intensity="updateLightIntensity"
      @update-light-color="updateLightColor"
      @change-background-mode="changeBackgroundMode"
      @update-solid-color="updateSolidColor"
      @change-gradient="changeGradient"
    />
  </div>
</template>

<script setup lang="ts">import { ref, onMounted, onUnmounted, reactive } from 'vue';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import ControlPanel from './ControlPanel.vue';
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
let particleSystem: THREE.Points;
let starField: THREE.Points;
let groundMirror: THREE.Mesh;
let group: THREE.Group;
let selectedObject: THREE.Mesh | null = null;
let ambientLight: THREE.AmbientLight;
let mainLight: THREE.DirectionalLight | THREE.PointLight | THREE.SpotLight;
let lightHelper: THREE.Object3D;
const lightType = ref<'directional' | 'point' | 'spot'>('directional');
const lightIntensity = ref(2);
const lightColor = ref('#ffd700');
const backgroundMode = ref<'solid' | 'gradient'>('gradient');
const solidColor = ref('#1a1a2e');
const gradientPresets = [
 { name: '深海', colors: ['#0a1628', '#1f4068', '#16213e'] },
 { name: '黄昏', colors: ['#ff9a56', '#ff6b35', '#2d1b4e'] },
 { name: '极光', colors: ['#0f0c29', '#302b63', '#24243e'] },
 { name: '晨曦', colors: ['#ffecd2', '#fcb69f', '#42275a'] },
 { name: '星空', colors: ['#0b0014', '#1a0033', '#2d004d'] }
];
const selectedGradient = ref(0);
const createGradientTexture = (colors: string[]) => {
 const canvas = document.createElement('canvas');
 canvas.width = 2;
 canvas.height = 512;
 const ctx = canvas.getContext('2d')!;
 const gradient = ctx.createLinearGradient(0, 0, 0, 512);
 colors.forEach((color, index) => {
 gradient.addColorStop(index / (colors.length - 1), color);
 });
 ctx.fillStyle = gradient;
 ctx.fillRect(0, 0, 2, 512);
 const texture = new THREE.CanvasTexture(canvas);
 texture.needsUpdate = true;
 return texture;
};
const updateBackground = () => {
 if (backgroundMode.value === 'solid') {
 scene.background = new THREE.Color(solidColor.value);
 }
 else {
 scene.background = createGradientTexture(gradientPresets[selectedGradient.value].colors);
 }
};
const createMainLight = () => {
 if (mainLight) {
 scene.remove(mainLight);
 }
 if (lightHelper) {
 scene.remove(lightHelper);
 }
 const color = new THREE.Color(lightColor.value);
 switch (lightType.value) {
 case 'directional':
 mainLight = new THREE.DirectionalLight(color, lightIntensity.value);
 mainLight.position.set(8, 8, 8);
 mainLight.castShadow = true;
 mainLight.shadow.mapSize.width = 2048;
 mainLight.shadow.mapSize.height = 2048;
 mainLight.shadow.camera.near = 0.5;
 mainLight.shadow.camera.far = 50;
 mainLight.shadow.camera.left = -20;
 mainLight.shadow.camera.right = 20;
 mainLight.shadow.camera.top = 20;
 mainLight.shadow.camera.bottom = -20;
 lightHelper = new THREE.DirectionalLightHelper(mainLight as THREE.DirectionalLight, 1);
 break;
 case 'point':
 mainLight = new THREE.PointLight(color, lightIntensity.value, 50);
 mainLight.position.set(5, 5, 5);
 mainLight.castShadow = true;
 mainLight.shadow.mapSize.width = 2048;
 mainLight.shadow.mapSize.height = 2048;
 lightHelper = new THREE.PointLightHelper(mainLight as THREE.PointLight, 0.5);
 break;
 case 'spot':
 mainLight = new THREE.SpotLight(color, lightIntensity.value, 50, Math.PI / 6, 0.5);
 mainLight.position.set(5, 8, 5);
 mainLight.target.position.set(0, 0, 0);
 mainLight.castShadow = true;
 mainLight.shadow.mapSize.width = 2048;
 mainLight.shadow.mapSize.height = 2048;
 lightHelper = new THREE.SpotLightHelper(mainLight as THREE.SpotLight);
 break;
 }
 scene.add(mainLight);
 scene.add(lightHelper);
};
const changeLightType = (type: 'directional' | 'point' | 'spot') => {
 lightType.value = type;
 createMainLight();
};
const updateLightIntensity = (intensity: number) => {
 lightIntensity.value = intensity;
 if (mainLight) {
 mainLight.intensity = intensity;
 }
};
const updateLightColor = (color: string) => {
 lightColor.value = color;
 if (mainLight) {
 mainLight.color.set(color);
 }
};
const changeBackgroundMode = (mode: 'solid' | 'gradient') => {
 backgroundMode.value = mode;
 updateBackground();
};
const updateSolidColor = (color: string) => {
 solidColor.value = color;
 if (backgroundMode.value === 'solid') {
 updateBackground();
 }
};
const changeGradient = (index: number) => {
 selectedGradient.value = index;
 if (backgroundMode.value === 'gradient') {
 updateBackground();
 }
};
const initScene = () => {
 if (!containerRef.value)
 return;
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
 ambientLight = new THREE.AmbientLight(0xffffff, 0.3);
 scene.add(ambientLight);
 createMainLight();
 const fillLight = new THREE.PointLight(0x4fc3f7, 1, 50);
 fillLight.position.set(-8, 5, -8);
 scene.add(fillLight);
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
 const bloomPass = new UnrealBloomPass(new THREE.Vector2(containerRef.value.clientWidth, containerRef.value.clientHeight), 0.5, 0.4, 0.85);
 composer.addPass(bloomPass);
 raycaster = new THREE.Raycaster();
 mouse = new THREE.Vector2();
 renderer.domElement.addEventListener('click', onMouseClick);
 const handleResize = () => {
 if (!containerRef.value)
 return;
 camera.aspect = containerRef.value.clientWidth / containerRef.value.clientHeight;
 camera.updateProjectionMatrix();
 renderer.setSize(containerRef.value.clientWidth, containerRef.value.clientHeight);
 composer.setSize(containerRef.value.clientWidth, containerRef.value.clientHeight);
 };
 window.addEventListener('resize', handleResize);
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
 if (!cube || !sphere || !torusKnot)
 return;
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
 if (!containerRef.value)
 return;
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
 }
 else {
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
const exportJSON = () => {
 const config = {
 layout: layoutMode.value,
 animationSpeed: animationSpeed.value,
 geometries: {
 cube: { visible: geometries.cube.visible, position: geometries.cube.object?.position },
 sphere: { visible: geometries.sphere.visible, position: geometries.sphere.object?.position },
 torusKnot: { visible: geometries.torusKnot.visible, position: geometries.torusKnot.object?.position }
 },
 lighting: {
 type: lightType.value,
 intensity: lightIntensity.value,
 color: lightColor.value
 },
 background: {
 mode: backgroundMode.value,
 solidColor: solidColor.value,
 gradient: selectedGradient.value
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
 if (lightHelper && lightType.value === 'spot') {
 (lightHelper as THREE.SpotLightHelper).update();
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