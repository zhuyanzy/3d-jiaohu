import { ref, reactive, markRaw, watch } from 'vue';
import * as THREE from 'three';

export interface GeometryItem {
  visible: boolean;
  object: THREE.Mesh | null;
}

export interface GeometriesState {
  cube: GeometryItem;
  sphere: GeometryItem;
  torusKnot: GeometryItem;
}

export type LayoutMode = 'symmetric' | 'linear' | 'random';

export function useGeometry(
  scene: any,
  camera: any,
  getRendererDomElement: () => HTMLCanvasElement | undefined
) {
  const geometries = reactive<GeometriesState>({
    cube: { visible: true, object: null },
    sphere: { visible: true, object: null },
    torusKnot: { visible: true, object: null }
  });

  const animationSpeed = ref(1);
  const layoutMode = ref<LayoutMode>('symmetric');
  const group = ref<THREE.Group | null>(null);
  const selectedObject = ref<THREE.Mesh | null>(null);
  const raycaster = markRaw(new THREE.Raycaster());
  const mouse = markRaw(new THREE.Vector2());

  const createGeometries = () => {
    if (!scene.value) return;

    const newGroup = new THREE.Group();
    group.value = markRaw(newGroup);
    scene.value.add(newGroup);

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
    geometries.cube.object = markRaw(cube);
    newGroup.add(cube);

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
    geometries.sphere.object = markRaw(sphere);
    newGroup.add(sphere);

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
    geometries.torusKnot.object = markRaw(torusKnot);
    newGroup.add(torusKnot);

    applyLayout(layoutMode.value);
    setupClickInteraction();
  };

  const applyLayout = (mode: LayoutMode) => {
    const { cube, sphere, torusKnot } = geometries;
    if (!cube.object || !sphere.object || !torusKnot.object) return;

    cube.object.rotation.set(0, 0, 0);
    sphere.object.rotation.set(0, 0, 0);
    torusKnot.object.rotation.set(0, 0, 0);

    switch (mode) {
      case 'symmetric':
        cube.object.position.set(-3, 0, 0);
        sphere.object.position.set(0, 0, 0);
        torusKnot.object.position.set(3, 0, 0);
        break;
      case 'linear':
        cube.object.position.set(-4, 0, 0);
        sphere.object.position.set(0, 0, 0);
        torusKnot.object.position.set(4, 0, 0);
        break;
      case 'random':
        cube.object.position.set(
          (Math.random() - 0.5) * 6,
          (Math.random() - 0.5) * 4,
          (Math.random() - 0.5) * 6
        );
        sphere.object.position.set(
          (Math.random() - 0.5) * 6,
          (Math.random() - 0.5) * 4,
          (Math.random() - 0.5) * 6
        );
        torusKnot.object.position.set(
          (Math.random() - 0.5) * 6,
          (Math.random() - 0.5) * 4,
          (Math.random() - 0.5) * 6
        );
        break;
    }
  };

  const setupClickInteraction = () => {
    const domElement = getRendererDomElement();
    if (!domElement) return;

    const onMouseClick = (event: MouseEvent) => {
      const rect = domElement.getBoundingClientRect();
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

      if (!camera.value) return;
      raycaster.setFromCamera(mouse, camera.value);

      const meshes = [
        geometries.cube.object,
        geometries.sphere.object,
        geometries.torusKnot.object
      ].filter(Boolean) as THREE.Mesh[];

      const intersects = raycaster.intersectObjects(meshes);

      if (selectedObject.value) {
        (selectedObject.value.material as THREE.MeshStandardMaterial).emissive.setHex(0x000000);
      }

      if (intersects.length > 0) {
        selectedObject.value = intersects[0].object as THREE.Mesh;
        (selectedObject.value.material as THREE.MeshStandardMaterial).emissive.setHex(0x333333);
      } else {
        selectedObject.value = null;
      }
    };

    domElement.addEventListener('click', onMouseClick);
  };

  const toggleGeometry = (type: keyof GeometriesState) => {
    const geo = geometries[type];
    if (geo.object) {
      geo.visible = !geo.visible;
      geo.object.visible = geo.visible;
    }
  };

  const updateSpeed = (speed: number) => {
    animationSpeed.value = speed;
  };

  const changeLayout = (mode: LayoutMode) => {
    layoutMode.value = mode;
    applyLayout(mode);
  };

  const updateAnimations = () => {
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

    if (group.value) {
      group.value.rotation.y += 0.002 * speed;
    }
  };

  watch(layoutMode, (newMode) => {
    applyLayout(newMode);
  });

  return {
    geometries,
    animationSpeed,
    layoutMode,
    group,
    selectedObject,
    createGeometries,
    applyLayout,
    toggleGeometry,
    updateSpeed,
    changeLayout,
    updateAnimations
  };
}
