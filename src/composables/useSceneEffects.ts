import { ref, markRaw } from 'vue';
import * as THREE from 'three';

export function useSceneEffects(scene: any) {
  const particleSystem = ref<THREE.Points | null>(null);
  const starField = ref<THREE.Points | null>(null);
  const groundMirror = ref<THREE.Mesh | null>(null);

  const createParticleRing = () => {
    if (!scene.value) return;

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

    const particles = new THREE.Points(geometry, material);
    particleSystem.value = markRaw(particles);
    scene.value.add(particles);
  };

  const createStarField = () => {
    if (!scene.value) return;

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

    const stars = new THREE.Points(geometry, material);
    starField.value = markRaw(stars);
    scene.value.add(stars);
  };

  const createGroundReflection = () => {
    if (!scene.value) return;

    const geometry = new THREE.PlaneGeometry(50, 50);
    const material = new THREE.MeshStandardMaterial({
      color: 0x111122,
      metalness: 0.9,
      roughness: 0.1,
      transparent: true,
      opacity: 0.5
    });

    const ground = new THREE.Mesh(geometry, material);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -3;
    ground.receiveShadow = true;
    groundMirror.value = markRaw(ground);
    scene.value.add(ground);

    const gridHelper = new THREE.GridHelper(30, 30, 0x444466, 0x222244);
    gridHelper.position.y = -2.99;
    scene.value.add(gridHelper);
  };

  const createAllEffects = () => {
    createParticleRing();
    createStarField();
    createGroundReflection();
  };

  const updateEffects = (animationSpeed: number) => {
    if (particleSystem.value) {
      particleSystem.value.rotation.y += 0.001 * animationSpeed;
      particleSystem.value.rotation.x += 0.0005 * animationSpeed;
    }
    if (starField.value) {
      starField.value.rotation.y += 0.0001 * animationSpeed;
    }
  };

  return {
    particleSystem,
    starField,
    groundMirror,
    createParticleRing,
    createStarField,
    createGroundReflection,
    createAllEffects,
    updateEffects
  };
}
