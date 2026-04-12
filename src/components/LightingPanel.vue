<template>
  <div class="lighting-panel">
    <div class="panel-header">
      <h3>💡 光影环境</h3>
      <button class="collapse-btn" @click="isCollapsed = !isCollapsed">
        {{ isCollapsed ? '▶' : '▼' }}
      </button>
    </div>

    <div class="panel-content" v-show="!isCollapsed">
      <div class="section">
        <h4>🔦 主光源类型</h4>
        <div class="light-type-buttons">
          <button 
            v-for="type in lightTypes" 
            :key="type.value"
            class="type-btn"
            :class="{ active: currentLightType === type.value }"
            @click="changeLightType(type.value)"
          >
            <span class="type-icon">{{ type.icon }}</span>
            <span class="type-label">{{ type.label }}</span>
          </button>
        </div>
      </div>

      <div class="section">
        <h4>☀️ 光源强度</h4>
        <div class="slider-control">
          <div class="slider-header">
            <span class="slider-label">亮度</span>
            <span class="slider-value">{{ lightIntensity.toFixed(1) }}</span>
          </div>
          <input 
            type="range" 
            min="0" 
            max="5" 
            step="0.1" 
            :value="lightIntensity"
            @input="updateIntensity($event)"
            class="custom-slider intensity-slider"
          />
        </div>
      </div>

      <div class="section">
        <h4>🎨 光源颜色</h4>
        <div class="color-picker-wrapper">
          <input 
            type="color" 
            :value="lightColor"
            @input="updateLightColor($event)"
            class="color-picker"
          />
          <div class="color-presets">
            <button 
              v-for="preset in colorPresets" 
              :key="preset.value"
              class="preset-btn"
              :style="{ background: preset.value }"
              :title="preset.label"
              @click="selectColorPreset(preset.value)"
            ></button>
          </div>
        </div>
        <div class="color-info">
          <span class="current-color" :style="{ background: lightColor }"></span>
          <span class="color-label">{{ currentColorLabel }}</span>
        </div>
      </div>

      <div class="section">
        <h4>🖼️ 背景模式</h4>
        <div class="bg-mode-buttons">
          <button 
            v-for="mode in bgModes" 
            :key="mode.value"
            class="mode-btn"
            :class="{ active: currentBgMode === mode.value }"
            @click="changeBgMode(mode.value)"
          >
            <span class="mode-preview" :style="getBgPreviewStyle(mode.value)"></span>
            <span class="mode-label">{{ mode.label }}</span>
          </button>
        </div>
      </div>

      <div class="section" v-if="currentBgMode === 'solid'">
        <h4>🎨 背景颜色</h4>
        <div class="color-picker-wrapper">
          <input 
            type="color" 
            :value="bgSolidColor"
            @input="updateBgSolidColor($event)"
            class="color-picker"
          />
        </div>
      </div>

      <div class="section" v-if="currentBgMode === 'gradient'">
        <h4>🌈 渐变预设</h4>
        <div class="gradient-presets">
          <button 
            v-for="preset in gradientPresets" 
            :key="preset.name"
            class="gradient-btn"
            :class="{ active: currentGradient === preset.name }"
            @click="selectGradient(preset.name)"
          >
            <span class="gradient-preview" :style="getGradientStyle(preset)"></span>
            <span class="gradient-name">{{ preset.label }}</span>
          </button>
        </div>
      </div>

      <div class="section">
        <h4>✨ 环境光</h4>
        <div class="slider-control">
          <div class="slider-header">
            <span class="slider-label">环境光强度</span>
            <span class="slider-value">{{ ambientIntensity.toFixed(1) }}</span>
          </div>
          <input 
            type="range" 
            min="0" 
            max="2" 
            step="0.1" 
            :value="ambientIntensity"
            @input="updateAmbientIntensity($event)"
            class="custom-slider ambient-slider"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';

const props = defineProps<{
  lightType: string;
  lightIntensity: number;
  lightColor: string;
  bgMode: string;
  bgSolidColor: string;
  currentGradient: string;
  ambientIntensity: number;
}>();

const emit = defineEmits<{
  updateLightType: [type: string];
  updateLightIntensity: [intensity: number];
  updateLightColor: [color: string];
  updateBgMode: [mode: string];
  updateBgSolidColor: [color: string];
  updateGradient: [name: string];
  updateAmbientIntensity: [intensity: number];
}>();

const isCollapsed = ref(false);

const lightTypes = [
  { value: 'directional', label: '平行光', icon: '☀️' },
  { value: 'point', label: '点光源', icon: '💡' },
  { value: 'spot', label: '聚光灯', icon: '🔦' }
];

const bgModes = [
  { value: 'gradient', label: '渐变' },
  { value: 'solid', label: '纯色' }
];

const colorPresets = [
  { value: '#ffffff', label: '白光' },
  { value: '#fff4e6', label: '暖白' },
  { value: '#ffd93d', label: '暖黄' },
  { value: '#ff9f43', label: '橙色' },
  { value: '#74b9ff', label: '冷蓝' },
  { value: '#a29bfe', label: '淡紫' },
  { value: '#55efc4', label: '青绿' },
  { value: '#fd79a8', label: '粉红' }
];

const gradientPresets = [
  { 
    name: 'twilight', 
    label: '黄昏',
    colors: ['#1a1a2e', '#16213e', '#e94560', '#ff6b6b']
  },
  { 
    name: 'deepSea', 
    label: '深海',
    colors: ['#0c0c1e', '#1a1a3e', '#0077b6', '#00b4d8']
  },
  { 
    name: 'aurora', 
    label: '极光',
    colors: ['#0f0f23', '#1a1a3e', '#00d4aa', '#7b68ee']
  },
  { 
    name: 'sunset', 
    label: '日落',
    colors: ['#1a0a1e', '#2d1b30', '#ff6b35', '#f7931e']
  },
  { 
    name: 'midnight', 
    label: '午夜',
    colors: ['#0a0a15', '#1a1a2e', '#2d2d5a', '#4a4a8a']
  },
  { 
    name: 'forest', 
    label: '森林',
    colors: ['#0a1510', '#1a2f1a', '#2d5a2d', '#4a8a4a']
  }
];

const currentLightType = computed(() => props.lightType);
const lightIntensity = computed(() => props.lightIntensity);
const lightColor = computed(() => props.lightColor);
const currentBgMode = computed(() => props.bgMode);
const bgSolidColor = computed(() => props.bgSolidColor);
const currentGradient = computed(() => props.currentGradient);
const ambientIntensity = computed(() => props.ambientIntensity);

const currentColorLabel = computed(() => {
  const preset = colorPresets.find(p => p.value.toLowerCase() === props.lightColor.toLowerCase());
  return preset ? preset.label : '自定义';
});

const changeLightType = (type: string) => {
  emit('updateLightType', type);
};

const updateIntensity = (event: Event) => {
  const value = parseFloat((event.target as HTMLInputElement).value);
  emit('updateLightIntensity', value);
};

const updateLightColor = (event: Event) => {
  const value = (event.target as HTMLInputElement).value;
  emit('updateLightColor', value);
};

const selectColorPreset = (color: string) => {
  emit('updateLightColor', color);
};

const changeBgMode = (mode: string) => {
  emit('updateBgMode', mode);
};

const updateBgSolidColor = (event: Event) => {
  const value = (event.target as HTMLInputElement).value;
  emit('updateBgSolidColor', value);
};

const selectGradient = (name: string) => {
  emit('updateGradient', name);
};

const updateAmbientIntensity = (event: Event) => {
  const value = parseFloat((event.target as HTMLInputElement).value);
  emit('updateAmbientIntensity', value);
};

const getBgPreviewStyle = (mode: string) => {
  if (mode === 'solid') {
    return { background: props.bgSolidColor };
  }
  const preset = gradientPresets.find(p => p.name === props.currentGradient);
  if (preset) {
    return { background: `linear-gradient(to bottom, ${preset.colors.join(', ')})` };
  }
  return { background: 'linear-gradient(to bottom, #1a1a2e, #0f3460)' };
};

const getGradientStyle = (preset: typeof gradientPresets[0]) => {
  return { background: `linear-gradient(to bottom, ${preset.colors.join(', ')})` };
};
</script>

<style scoped>
.lighting-panel {
  position: absolute;
  top: 20px;
  left: 20px;
  width: 320px;
  max-height: calc(100vh - 40px);
  overflow-y: auto;
  background: rgba(15, 23, 42, 0.95);
  backdrop-filter: blur(10px);
  border-radius: 12px;
  padding: 16px;
  color: white;
  border: 1px solid rgba(255, 255, 255, 0.1);
  z-index: 100;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
}

.lighting-panel::-webkit-scrollbar {
  width: 6px;
}

.lighting-panel::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.05);
  border-radius: 3px;
}

.lighting-panel::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.2);
  border-radius: 3px;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.panel-header h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  background: linear-gradient(135deg, #ffd93d, #ff6b35);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.collapse-btn {
  background: rgba(255, 255, 255, 0.1);
  border: none;
  color: white;
  width: 28px;
  height: 28px;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.3s ease;
  font-size: 12px;
}

.collapse-btn:hover {
  background: rgba(255, 255, 255, 0.2);
}

.section {
  margin-bottom: 20px;
}

.section:last-child {
  margin-bottom: 0;
}

.section h4 {
  margin: 0 0 12px 0;
  font-size: 13px;
  font-weight: 500;
  color: rgba(255, 255, 255, 0.8);
}

.light-type-buttons {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}

.type-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 12px 8px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 10px;
  color: white;
  cursor: pointer;
  transition: all 0.3s ease;
}

.type-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  transform: translateY(-2px);
}

.type-btn.active {
  background: linear-gradient(135deg, rgba(255, 217, 61, 0.2), rgba(255, 107, 53, 0.2));
  border-color: rgba(255, 217, 61, 0.5);
  box-shadow: 0 0 20px rgba(255, 217, 61, 0.2);
}

.type-icon {
  font-size: 22px;
}

.type-label {
  font-size: 11px;
  font-weight: 500;
}

.slider-control {
  background: rgba(255, 255, 255, 0.05);
  padding: 14px;
  border-radius: 10px;
}

.slider-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.slider-label {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.7);
}

.slider-value {
  font-size: 13px;
  font-weight: 600;
  color: #ffd93d;
  background: rgba(255, 217, 61, 0.1);
  padding: 2px 8px;
  border-radius: 4px;
}

.custom-slider {
  width: 100%;
  height: 6px;
  -webkit-appearance: none;
  appearance: none;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 3px;
  outline: none;
  cursor: pointer;
}

.custom-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  cursor: pointer;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
  transition: transform 0.2s ease;
}

.intensity-slider::-webkit-slider-thumb {
  background: linear-gradient(135deg, #ffd93d, #ff6b35);
}

.ambient-slider::-webkit-slider-thumb {
  background: linear-gradient(135deg, #74b9ff, #a29bfe);
}

.custom-slider::-webkit-slider-thumb:hover {
  transform: scale(1.15);
}

.color-picker-wrapper {
  display: flex;
  align-items: center;
  gap: 12px;
}

.color-picker {
  width: 50px;
  height: 40px;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  background: none;
  padding: 0;
}

.color-picker::-webkit-color-swatch-wrapper {
  padding: 0;
}

.color-picker::-webkit-color-swatch {
  border: 2px solid rgba(255, 255, 255, 0.2);
  border-radius: 8px;
}

.color-presets {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  flex: 1;
}

.preset-btn {
  width: 28px;
  height: 28px;
  border: 2px solid rgba(255, 255, 255, 0.2);
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.preset-btn:hover {
  transform: scale(1.15);
  border-color: rgba(255, 255, 255, 0.5);
}

.color-info {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 10px;
  padding: 10px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 8px;
}

.current-color {
  width: 24px;
  height: 24px;
  border-radius: 6px;
  border: 2px solid rgba(255, 255, 255, 0.3);
}

.color-label {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.7);
}

.bg-mode-buttons {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
}

.mode-btn {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 10px;
  color: white;
  cursor: pointer;
  transition: all 0.3s ease;
}

.mode-btn:hover {
  background: rgba(255, 255, 255, 0.1);
}

.mode-btn.active {
  background: linear-gradient(135deg, rgba(116, 185, 255, 0.2), rgba(162, 155, 254, 0.2));
  border-color: rgba(116, 185, 255, 0.5);
}

.mode-preview {
  width: 32px;
  height: 32px;
  border-radius: 6px;
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.mode-label {
  font-size: 12px;
  font-weight: 500;
}

.gradient-presets {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}

.gradient-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 10px 8px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 10px;
  color: white;
  cursor: pointer;
  transition: all 0.3s ease;
}

.gradient-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  transform: translateY(-2px);
}

.gradient-btn.active {
  border-color: rgba(116, 185, 255, 0.5);
  box-shadow: 0 0 15px rgba(116, 185, 255, 0.2);
}

.gradient-preview {
  width: 100%;
  height: 24px;
  border-radius: 4px;
}

.gradient-name {
  font-size: 10px;
  font-weight: 500;
  color: rgba(255, 255, 255, 0.8);
}
</style>
