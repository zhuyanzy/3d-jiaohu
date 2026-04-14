import { ref, onUnmounted, markRaw } from 'vue';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

export function useThree(containerRef: { value: HTMLDivElement | null }) {
  const scene = ref<THREE.Scene | null>(null);
  const camera = ref<THREE.PerspectiveCamera | null>(null);
  const renderer = ref<THREE.WebGLRenderer | null>(null);
  const controls = ref<OrbitControls | null>(null);
  const composer = ref<EffectComposer | null>(null);
  
  const animationId = ref<number | null>(null);
  const isAnimating = ref(false);
  const animationCallbacks = markRaw<Array<(delta: number) => void>>([]);

  const initScene = () => {
    if (!containerRef.value) return;

    const newScene = new THREE.Scene();
    const canvas = document.createElement('canvas');
    canvas.width = 2;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;
    const gradient = ctx.createLinearGradient(0, 0, 0, 512);
    gradient.addColorStop(0, '#1a1a2e');
    gradient.addColorStop(0.5, '#16213e');
    gradient.addColorStop(1, '#0f3460');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 2, 512);
    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    newScene.background = texture;
    scene.value = newScene;

    const width = containerRef.value.clientWidth;
    const height = containerRef.value.clientHeight;
    
    const newCamera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000);
    newCamera.position.set(0, 3, 10);
    camera.value = markRaw(newCamera);

    const newRenderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    newRenderer.setSize(width, height);
    newRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    newRenderer.shadowMap.enabled = true;
    newRenderer.shadowMap.type = THREE.PCFSoftShadowMap;
    newRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    newRenderer.toneMappingExposure = 1.2;
    containerRef.value.appendChild(newRenderer.domElement);
    renderer.value = markRaw(newRenderer);

    const newControls = new OrbitControls(newCamera, newRenderer.domElement);
    newControls.enableDamping = true;
    newControls.dampingFactor = 0.05;
    newControls.minDistance = 5;
    newControls.maxDistance = 30;
    newControls.maxPolarAngle = Math.PI / 2 + 0.3;
    controls.value = markRaw(newControls);

    const newComposer = new EffectComposer(newRenderer);
    const renderPass = new RenderPass(newScene, newCamera);
    newComposer.addPass(renderPass);
    const bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.5, 0.4, 0.85);
    newComposer.addPass(bloomPass);
    composer.value = markRaw(newComposer);

    setupLights(newScene);
    setupResizeListener(newCamera, newRenderer, newComposer);
  };

  const setupLights = (targetScene: THREE.Scene) => {
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
    targetScene.add(ambientLight);

    const warmLight = new THREE.PointLight(0xff6b35, 2, 50);
    warmLight.position.set(8, 8, 8);
    warmLight.castShadow = true;
    warmLight.shadow.mapSize.width = 2048;
    warmLight.shadow.mapSize.height = 2048;
    targetScene.add(warmLight);

    const coolLight = new THREE.PointLight(0x4fc3f7, 2, 50);
    coolLight.position.set(-8, 5, -8);
    coolLight.castShadow = true;
    targetScene.add(coolLight);

    targetScene.add(new THREE.PointLightHelper(warmLight, 0.3));
    targetScene.add(new THREE.PointLightHelper(coolLight, 0.3));
  };

  const setupResizeListener = (
    targetCamera: THREE.PerspectiveCamera,
    targetRenderer: THREE.WebGLRenderer,
    targetComposer: EffectComposer
  ) => {
    const handleResize = () => {
      if (!containerRef.value) return;
      const width = containerRef.value.clientWidth;
      const height = containerRef.value.clientHeight;
      targetCamera.aspect = width / height;
      targetCamera.updateProjectionMatrix();
      targetRenderer.setSize(width, height);
      targetComposer.setSize(width, height);
    };
    window.addEventListener('resize', handleResize);
    
    onUnmounted(() => {
      window.removeEventListener('resize', handleResize);
    });
  };

  const startAnimationLoop = () => {
    if (isAnimating.value) return;
    isAnimating.value = true;

    const clock = new THREE.Clock();
    
    const animate = () => {
      animationId.value = requestAnimationFrame(animate);
      const delta = clock.getDelta();

      animationCallbacks.forEach(callback => callback(delta));
      
      controls.value?.update();
      composer.value?.render();
    };
    animate();
  };

  const onAnimationFrame = (callback: (delta: number) => void) => {
    animationCallbacks.push(callback);
  };

  const getRendererDomElement = () => {
    return renderer.value?.domElement;
  };

  const disposeResources = () => {
    if (animationId.value) {
      cancelAnimationFrame(animationId.value);
    }

    if (scene.value) {
      scene.value.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.geometry.dispose();
          if (Array.isArray(child.material)) {
            child.material.forEach(m => m.dispose());
          } else {
            child.material.dispose();
          }
        }
        if (child instanceof THREE.Points) {
          child.geometry.dispose();
          if (Array.isArray(child.material)) {
            child.material.forEach(m => m.dispose());
          } else {
            child.material.dispose();
          }
        }
      });
      
      if (scene.value.background) {
        (scene.value.background as THREE.Texture).dispose();
      }
    }

    renderer.value?.dispose();
  };

  onUnmounted(() => {
    disposeResources();
  });

  return {
    scene,
    camera,
    renderer,
    controls,
    composer,
    initScene,
    startAnimationLoop,
    onAnimationFrame,
    getRendererDomElement,
    disposeResources
  };
}
