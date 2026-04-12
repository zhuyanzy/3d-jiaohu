<template>
  <div class="scene-wrapper">
    <div ref="containerRef" class="three-container"></div>
    
    <!-- 光影控制面板 -->
    <LightingPanel
      v-model:mainLightType="lightingState.mainLightType"
      v-model:mainLightIntensity="lightingState.mainLightIntensity"
      v-model:mainLightColor="lightingState.mainLightColor"
      v-model:lightPosition="lightingState.lightPosition"
      v-model:bgMode="lightingState.bgMode"
      v-model:solidColor="lightingState.solidColor"
      v-model:currentGradient="lightingState.currentGradient"
      v-model:ambientIntensity="lightingState.ambientIntensity"
    />
    
    <!-- 几何控制面板 -->
    <ControlPanel
      :geometries="geometries"
      :animation-speed="animationSpeed"
      :layout-mode="layoutMode"
      @toggle-geometry="toggleGeometry"
      @update-speed="updateSpeed"
      @change-layout="changeLayout"
      @export-json="exportJSON"
      @export-png="exportPNG"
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

// 光源相关
let mainLight: THREE.DirectionalLight | THREE.PointLight | THREE.SpotLight | null = null;
let ambientLight: THREE.AmbientLight;
let lightHelper: THREE.Object3D | null = null;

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

// 光影状态
const lightingState = reactive({
  mainLightType: 'directional',
  mainLightIntensity: 2,
  mainLightColor: '#ffffff',
  lightPosition: { x: 5, y: 10, z: 5 },
  bgMode: 'gradient',
  solidColor: '#2a2a3e',
  currentGradient: 'aurora',
  ambientIntensity: 0.4
});

// 渐变预设配置
const gradientConfigs: Record<string, string[]> = {
  sunset: ['#ff6b35', '#f7931e', '#4a148c'],
  deepsea: ['#006064', '#00838f', '#1a1a2e'],
  aurora: ['#1a1a2e', '#16213e', '#0f3460'],
  dawn: ['#ff9a9e', '#fecfef', '#a18cd1'],
  midnight: ['#0f0c29', '#302b63', '#24243e'],
  forest: ['#134e5e', '#71b280', '#134e5e']
};

// 创建渐变背景纹理
const createGradientTexture = (colors: string[]) => {
  const canvas = document.createElement('canvas');
  canvas.width = 2;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const gradient = ctx.createLinearGradient(0, 0, 0, 512);
  
  if (colors.length === 3) {
    gradient.addColorStop(0, colors[0]);
    gradient.addColorStop(0.5, colors[1]);
    gradient.addColorStop(1, colors[2]);
  } else {
    colors.forEach((color, index) => {
      gradient.addColorStop(index / (colors.length - 1), color);
    });
  }
  
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 2, 512);
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
};

// 更新背景
const updateBackground = () => {
  if (!scene) return;
  
  if (lightingState.bgMode === 'solid') {
    scene.background = new THREE.Color(lightingState.solidColor);
  } else {
    const colors = gradientConfigs[lightingState.currentGradient] || gradientConfigs.aurora;
    scene.background = createGradientTexture(colors);
  }
};

// 移除光源辅助器
const removeLightHelper = () => {
  if (lightHelper && scene) {
    scene.remove(lightHelper);
    lightHelper = null;
  }
};

// 创建主光源
const createMainLight = () => {
  if (!scene) return;
  
  // 移除旧光源
  if (mainLight) {
    scene.remove(mainLight);
    mainLight.dispose();
    mainLight = null;
  }
  removeLightHelper();
  
  const color = new THREE.Color(lightingState.mainLightColor);
  const intensity = lightingState.mainLightIntensity;
  const { x, y, z } = lightingState.lightPosition;
  
  switch (lightingState.mainLightType) {
    case 'directional':
      mainLight = new THREE.DirectionalLight(color, intensity);
      mainLight.position.set(x, y, z);
      mainLight.castShadow = true;
      mainLight.shadow.mapSize.width = 2048;
      mainLight.shadow.mapSize.height = 2048;
      mainLight.shadow.camera.near = 0.5;
      mainLight.shadow.camera.far = 50;
      mainLight.shadow.camera.left = -20;
      mainLight.shadow.camera.right = 20;
      mainLight.shadow.camera.top = 20;
      mainLight.shadow.camera.bottom = -20;
      
      // 添加辅助器
      lightHelper = new THREE.DirectionalLightHelper(mainLight, 2);
      break;
      
    case 'point':
      mainLight = new THREE.PointLight(color, intensity, 100);
      mainLight.position.set(x, y, z);
      mainLight.castShadow = true;
      mainLight.shadow.mapSize.width = 2048;
      mainLight.shadow.mapSize.height = 2048;
      
      // 添加辅助器
      lightHelper = new THREE.PointLightHelper(mainLight, 0.5);
      break;
      
    case 'spot':
      mainLight = new THREE.SpotLight(color, intensity);
      mainLight.position.set(x, y, z);
      mainLight.target.position.set(0, 0, 0);
      mainLight.angle = Math.PI / 6;
      mainLight.penumbra = 0.3;
      mainLight.decay = 2;
      mainLight.distance = 100;
      mainLight.castShadow = true;
      mainLight.shadow.mapSize.width = 2048;
      mainLight.shadow.mapSize.height = 2048;
      
      scene.add(mainLight.target);
      
      // 添加辅助器
      lightHelper = new THREE.SpotLightHelper(mainLight);
      break;
  }
  
  if (mainLight) {
    scene.add(mainLight);
  }
  if (lightHelper) {
    scene.add(lightHelper);
  }
};

// 更新光源
const updateMainLight = () => {
  if (!mainLight) {
    createMainLight();
    return;
  }
  
  mainLight.color.set(lightingState.mainLightColor);
  mainLight.intensity = lightingState.mainLightIntensity;
  mainLight.position.set(
    lightingState.lightPosition.x,
    lightingState.lightPosition.y,
    lightingState.lightPosition.z
  );
  
  if (lightHelper) {
    lightHelper.update();
  }
};

// 更新环境光
const updateAmbientLight = () => {
  if (ambientLight) {
    ambientLight.intensity = lightingState.ambientIntensity;
  }
};

// 监听光影状态变化
watch(() => lightingState.mainLightType, createMainLight);
watch(() => lightingState.mainLightIntensity, updateMainLight);
watch(() => lightingState.mainLightColor, updateMainLight);
watch(() => lightingState.lightPosition, updateMainLight, { deep: true });
watch(() => lightingState.bgMode, updateBackground);
watch(() => lightingState.solidColor, updateBackground);
watch(() => lightingState.currentGradient, updateBackground);
watch(() => lightingState.ambientIntensity, updateAmbientLight);

const initScene = () => {
  if (!containerRef.value) return;
  
  // 创建场景
  scene = new THREE.Scene();
  
  // 设置初始背景
  updateBackground();
  
  // 创建相机
  camera = new THREE.PerspectiveCamera(60, containerRef.value.clientWidth / containerRef.value.clientHeight, 0.1, 1000);
  camera.position.set(0, 3, 10);
  
  // 创建渲染器
  renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(containerRef.value.clientWidth, containerRef.value.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  containerRef.value.appendChild(renderer.domElement);
  
  // 添加轨道控制器
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;
  controls.minDistance = 5;
  controls.maxDistance = 30;
  controls.maxPolarAngle = Math.PI / 2 + 0.3;
  
  // 环境光
  ambientLight = new THREE.AmbientLight(0xffffff, lightingState.ambientIntensity);
  scene.add(ambientLight);
  
  // 创建主光源
  createMainLight();
  
  // 创建组
  group = new THREE.Group();
  scene.add(group);
  
  // 创建立方体 - 橙色金属质感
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
  
  // 创建球体 - 蓝色光泽质感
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
  
  // 创建环面结 - 紫色渐变质感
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
  
  // 应用初始布局
  applyLayout('symmetric');
  
  // 创建粒子环绕效果
  createParticleRing();
  
  // 创建星空背景
  createStarField();
  
  // 创建地面反射
  createGroundReflection();
  
  // 后期处理 - 光晕效果
  composer = new EffectComposer(renderer);
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(containerRef.value.clientWidth, containerRef.value.clientHeight), 0.5, 0.4, 0.85);
  composer.addPass(bloomPass);
  
  // 射线检测用于点击选择
  raycaster = new THREE.Raycaster();
  mouse = new THREE.Vector2();
  
  // 添加点击事件
  renderer.domElement.addEventListener('click', onMouseClick);
  
  // 窗口大小调整
  const handleResize = () => {
    if (!containerRef.value) return;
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
    
    // 彩色粒子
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
  
  // 添加网格线
  const gridHelper = new THREE.GridHelper(30, 30, 0x444466, 0x222244);
  gridHelper.position.y = -2.99;
  scene.add(gridHelper);
};

const applyLayout = (mode: string) => {
  const cube = geometries.cube.object;
  const sphere = geometries.sphere.object;
  const torusKnot = geometries.torusKnot.object;
  
  if (!cube || !sphere || !torusKnot) return;
  
  // 重置旋转
  cube.rotation.set(0, 0, 0);
  sphere.rotation.set(0, 0, 0);
  torusKnot.rotation.set(0, 0, 0);
  
  switch (mode) {
    case 'symmetric':
      // 中心对称布局
      cube.position.set(-3, 0, 0);
      sphere.position.set(0, 0, 0);
      torusKnot.position.set(3, 0, 0);
      break;
    case 'linear':
      // 线性排列
      cube.position.set(-4, 0, 0);
      sphere.position.set(0, 0, 0);
      torusKnot.position.set(4, 0, 0);
      break;
    case 'random':
      // 随机散落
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
  
  // 清除之前的选中效果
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

const exportJSON = () => {
  const config = {
    layout: layoutMode.value,
    animationSpeed: animationSpeed.value,
    lighting: { ...lightingState },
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
  
  // 几何体自转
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
  
  // 粒子环绕动画
  if (particleSystem) {
    particleSystem.rotation.y += 0.001 * speed;
    particleSystem.rotation.x += 0.0005 * speed;
  }
  
  // 星空缓慢飘动
  if (starField) {
    starField.rotation.y += 0.0001 * speed;
  }
  
  // 整体公转
  group.rotation.y += 0.002 * speed;
  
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
