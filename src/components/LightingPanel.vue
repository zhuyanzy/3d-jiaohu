<template>
  <div class="lighting-panel">
    <div class="panel-header">
      <h2>💡 光影环境</h2>
      <p class="subtitle">调整光源与背景氛围</p>
    </div>

    <!-- 主光源控制 -->
    <div class="panel-section">
      <h3>☀️ 主光源设置</h3>
      
      <!-- 光源类型切换 -->
      <div class="control-group">
        <label class="control-label">光源类型</label>
        <div class="light-type-buttons">
          <button 
            v-for="type in lightTypes" 
            :key="type.value"
            class="type-btn"
            :class="{ active: mainLightType === type.value }"
            @click="changeLightType(type.value)"
          >
            <span class="btn-icon">{{ type.icon }}</span>
            <span class="btn-text">{{ type.label }}</span>
          </button>
        </div>
      </div>

      <!-- 光源强度 -->
      <div class="control-group">
        <div class="slider-header">
          <label class="control-label">光源强度</label>
          <span class="value-display">{{ mainLightIntensity.toFixed(1) }}</span>
        </div>
        <input 
          type="range" 
          min="0" 
          max="5" 
          step="0.1"
          :value="mainLightIntensity"
          @input="updateIntensity($event)"
          class="control-slider"
        />
        <div class="slider-marks">
          <span>0</span>
          <span>2.5</span>
          <span>5</span>
        </div>
      </div>

      <!-- 光源颜色 -->
      <div class="control-group">
        <label class="control-label">光源色温</label>
        <div class="color-presets">
          <button 
            v-for="color in colorPresets" 
            :key="color.value"
            class="color-preset-btn"
            :class="{ active: mainLightColor === color.value }"
            :style="{ background: color.gradient }"
            @click="changeLightColor(color.value)"
            :title="color.label"
          >
            <span v-if="mainLightColor === color.value" class="check-mark">✓</span>
          </button>
        </div>
        <div class="color-picker-wrapper">
          <input 
            type="color" 
            :value="mainLightColor"
            @input="updateColor($event)"
            class="color-picker"
          />
          <span class="color-value">{{ mainLightColor }}</span>
        </div>
      </div>

      <!-- 光源位置 -->
      <div class="control-group">
        <label class="control-label">光源位置</label>
        <div class="position-sliders">
          <div class="axis-slider">
            <span class="axis-label">X</span>
            <input 
              type="range" 
              min="-20" 
              max="20" 
              step="1"
              :value="lightPosition.x"
              @input="updatePosition('x', $event)"
              class="control-slider small"
            />
            <span class="axis-value">{{ lightPosition.x }}</span>
          </div>
          <div class="axis-slider">
            <span class="axis-label">Y</span>
            <input 
              type="range" 
              min="0" 
              max="30" 
              step="1"
              :value="lightPosition.y"
              @input="updatePosition('y', $event)"
              class="control-slider small"
            />
            <span class="axis-value">{{ lightPosition.y }}</span>
          </div>
          <div class="axis-slider">
            <span class="axis-label">Z</span>
            <input 
              type="range" 
              min="-20" 
              max="20" 
              step="1"
              :value="lightPosition.z"
              @input="updatePosition('z', $event)"
              class="control-slider small"
            />
            <span class="axis-value">{{ lightPosition.z }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 背景模式切换 -->
    <div class="panel-section">
      <h3>🌌 背景环境</h3>
      
      <!-- 背景模式 -->
      <div class="control-group">
        <label class="control-label">背景模式</label>
        <div class="bg-mode-buttons">
          <button 
            class="mode-btn"
            :class="{ active: bgMode === 'solid' }"
            @click="changeBgMode('solid')"
          >
            <span class="btn-icon">🎨</span>
            <span class="btn-text">纯色</span>
          </button>
          <button 
            class="mode-btn"
            :class="{ active: bgMode === 'gradient' }"
            @click="changeBgMode('gradient')"
          >
            <span class="btn-icon">🌅</span>
            <span class="btn-text">渐变</span>
          </button>
        </div>
      </div>

      <!-- 纯色背景颜色选择 -->
      <div v-if="bgMode === 'solid'" class="control-group">
        <label class="control-label">背景颜色</label>
        <div class="color-picker-wrapper">
          <input 
            type="color" 
            :value="solidColor"
            @input="updateSolidColor($event)"
            class="color-picker"
          />
          <span class="color-value">{{ solidColor }}</span>
        </div>
      </div>

      <!-- 渐变背景预设 -->
      <div v-if="bgMode === 'gradient'" class="control-group">
        <label class="control-label">渐变预设</label>
        <div class="gradient-presets">
          <button 
            v-for="preset in gradientPresets" 
            :key="preset.name"
            class="gradient-preset-btn"
            :class="{ active: currentGradient === preset.name }"
            :style="{ background: preset.preview }"
            @click="applyGradient(preset.name)"
          >
            <span class="preset-name">{{ preset.label }}</span>
            <span v-if="currentGradient === preset.name" class="check-mark">✓</span>
          </button>
        </div>
      </div>
    </div>

    <!-- 环境光控制 -->
    <div class="panel-section">
      <h3>✨ 环境光</h3>
      <div class="control-group">
        <div class="slider-header">
          <label class="control-label">环境光强度</label>
          <span class="value-display">{{ ambientIntensity.toFixed(1) }}</span>
        </div>
        <input 
          type="range" 
          min="0" 
          max="1" 
          step="0.05"
          :value="ambientIntensity"
          @input="updateAmbientIntensity($event)"
          class="control-slider"
        />
        <div class="slider-marks">
          <span>暗</span>
          <span>中</span>
          <span>亮</span>
        </div>
      </div>
    </div>

    <!-- 快速预设 -->
    <div class="panel-section">
      <h3>⚡ 快速预设</h3>
      <div class="quick-presets">
        <button 
          v-for="preset in quickPresets" 
          :key="preset.name"
          class="quick-preset-btn"
          @click="applyQuickPreset(preset)"
        >
          <span class="preset-icon">{{ preset.icon }}</span>
          <span class="preset-label">{{ preset.label }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue';

const props = defineProps<{
  mainLightType: string;
  mainLightIntensity: number;
  mainLightColor: string;
  lightPosition: { x: number; y: number; z: number };
  bgMode: string;
  solidColor: string;
  currentGradient: string;
  ambientIntensity: number;
}>();

const emit = defineEmits<{
  'update:mainLightType': [type: string];
  'update:mainLightIntensity': [intensity: number];
  'update:mainLightColor': [color: string];
  'update:lightPosition': [position: { x: number; y: number; z: number }];
  'update:bgMode': [mode: string];
  'update:solidColor': [color: string];
  'update:currentGradient': [gradient: string];
  'update:ambientIntensity': [intensity: number];
}>();

// 光源类型选项
const lightTypes = [
  { value: 'directional', label: '平行光', icon: '☀️' },
  { value: 'point', label: '点光源', icon: '💡' },
  { value: 'spot', label: '聚光灯', icon: '🔦' }
];

// 色温预设
const colorPresets = [
  { value: '#ffffff', label: '纯白', gradient: 'linear-gradient(135deg, #ffffff, #e0e0e0)' },
  { value: '#ffebcd', label: '暖白', gradient: 'linear-gradient(135deg, #ffebcd, #ffe4b5)' },
  { value: '#ffd700', label: '暖黄', gradient: 'linear-gradient(135deg, #ffd700, #ffb347)' },
  { value: '#ff6b35', label: '暖橙', gradient: 'linear-gradient(135deg, #ff6b35, #ff8c42)' },
  { value: '#e0f7fa', label: '冷白', gradient: 'linear-gradient(135deg, #e0f7fa, #b2ebf2)' },
  { value: '#4fc3f7', label: '冷蓝', gradient: 'linear-gradient(135deg, #4fc3f7, #29b6f6)' },
  { value: '#b39ddb', label: '紫罗兰', gradient: 'linear-gradient(135deg, #b39ddb, #9575cd)' },
  { value: '#ff69b4', label: '粉红', gradient: 'linear-gradient(135deg, #ff69b4, #ff1493)' }
];

// 渐变背景预设
const gradientPresets = [
  {
    name: 'sunset',
    label: '黄昏',
    preview: 'linear-gradient(180deg, #ff6b35 0%, #f7931e 50%, #4a148c 100%)',
    colors: ['#ff6b35', '#f7931e', '#4a148c']
  },
  {
    name: 'deepsea',
    label: '深海',
    preview: 'linear-gradient(180deg, #006064 0%, #00838f 50%, #1a1a2e 100%)',
    colors: ['#006064', '#00838f', '#1a1a2e']
  },
  {
    name: 'aurora',
    label: '极光',
    preview: 'linear-gradient(180deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)',
    colors: ['#1a1a2e', '#16213e', '#0f3460']
  },
  {
    name: 'dawn',
    label: '黎明',
    preview: 'linear-gradient(180deg, #ff9a9e 0%, #fecfef 50%, #a18cd1 100%)',
    colors: ['#ff9a9e', '#fecfef', '#a18cd1']
  },
  {
    name: 'midnight',
    label: '午夜',
    preview: 'linear-gradient(180deg, #0f0c29 0%, #302b63 50%, #24243e 100%)',
    colors: ['#0f0c29', '#302b63', '#24243e']
  },
  {
    name: 'forest',
    label: '森林',
    preview: 'linear-gradient(180deg, #134e5e 0%, #71b280 50%, #134e5e 100%)',
    colors: ['#134e5e', '#71b280', '#134e5e']
  }
];

// 快速预设
const quickPresets = [
  { 
    name: 'studio', 
    label: '摄影棚', 
    icon: '📷',
    config: {
      mainLightType: 'directional',
      mainLightIntensity: 2,
      mainLightColor: '#ffffff',
      lightPosition: { x: 5, y: 10, z: 5 },
      bgMode: 'solid',
      solidColor: '#2a2a3e',
      ambientIntensity: 0.6
    }
  },
  { 
    name: 'dramatic', 
    label: '戏剧性', 
    icon: '🎭',
    config: {
      mainLightType: 'spot',
      mainLightIntensity: 3,
      mainLightColor: '#ff6b35',
      lightPosition: { x: 8, y: 12, z: 0 },
      bgMode: 'gradient',
      currentGradient: 'sunset',
      ambientIntensity: 0.2
    }
  },
  { 
    name: 'mystical', 
    label: '神秘', 
    icon: '🔮',
    config: {
      mainLightType: 'point',
      mainLightIntensity: 1.5,
      mainLightColor: '#b39ddb',
      lightPosition: { x: 0, y: 8, z: 0 },
      bgMode: 'gradient',
      currentGradient: 'midnight',
      ambientIntensity: 0.3
    }
  },
  { 
    name: 'natural', 
    label: '自然光', 
    icon: '🌿',
    config: {
      mainLightType: 'directional',
      mainLightIntensity: 1.8,
      mainLightColor: '#fff8dc',
      lightPosition: { x: 10, y: 15, z: 5 },
      bgMode: 'gradient',
      currentGradient: 'dawn',
      ambientIntensity: 0.5
    }
  }
];

// 事件处理函数
const changeLightType = (type: string) => {
  emit('update:mainLightType', type);
};

const updateIntensity = (event: Event) => {
  const value = parseFloat((event.target as HTMLInputElement).value);
  emit('update:mainLightIntensity', value);
};

const changeLightColor = (color: string) => {
  emit('update:mainLightColor', color);
};

const updateColor = (event: Event) => {
  const value = (event.target as HTMLInputElement).value;
  emit('update:mainLightColor', value);
};

const updatePosition = (axis: 'x' | 'y' | 'z', event: Event) => {
  const value = parseInt((event.target as HTMLInputElement).value);
  const newPosition = { ...props.lightPosition, [axis]: value };
  emit('update:lightPosition', newPosition);
};

const changeBgMode = (mode: string) => {
  emit('update:bgMode', mode);
};

const updateSolidColor = (event: Event) => {
  const value = (event.target as HTMLInputElement).value;
  emit('update:solidColor', value);
};

const applyGradient = (gradientName: string) => {
  emit('update:currentGradient', gradientName);
};

const updateAmbientIntensity = (event: Event) => {
  const value = parseFloat((event.target as HTMLInputElement).value);
  emit('update:ambientIntensity', value);
};

const applyQuickPreset = (preset: typeof quickPresets[0]) => {
  emit('update:mainLightType', preset.config.mainLightType);
  emit('update:mainLightIntensity', preset.config.mainLightIntensity);
  emit('update:mainLightColor', preset.config.mainLightColor);
  emit('update:lightPosition', preset.config.lightPosition);
  emit('update:bgMode', preset.config.bgMode);
  if (preset.config.solidColor) {
    emit('update:solidColor', preset.config.solidColor);
  }
  if (preset.config.currentGradient) {
    emit('update:currentGradient', preset.config.currentGradient);
  }
  emit('update:ambientIntensity', preset.config.ambientIntensity);
};
</script>

<style scoped>
.lighting-panel {
  position: absolute;
  top: 20px;
  left: 20px;
  width: 320px;
  background: rgba(15, 23, 42, 0.95);
  backdrop-filter: blur(10px);
  border-radius: 16px;
  padding: 24px;
  color: white;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(255, 255, 255, 0.1);
  max-height: calc(100vh - 40px);
  overflow-y: auto;
  z-index: 100;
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
  text-align: center;
  margin-bottom: 24px;
  padding-bottom: 16px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.panel-header h2 {
  margin: 0 0 8px 0;
  font-size: 20px;
  font-weight: 600;
  background: linear-gradient(135deg, #ffd700, #ff6b35);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.subtitle {
  margin: 0;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.6);
}

.panel-section {
  margin-bottom: 24px;
}

.panel-section h3 {
  margin: 0 0 16px 0;
  font-size: 14px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.9);
  display: flex;
  align-items: center;
  gap: 8px;
}

.control-group {
  margin-bottom: 20px;
}

.control-group:last-child {
  margin-bottom: 0;
}

.control-label {
  display: block;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.7);
  margin-bottom: 10px;
}

.slider-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.value-display {
  font-size: 13px;
  font-weight: 600;
  color: #ffd700;
  background: rgba(255, 215, 0, 0.1);
  padding: 2px 8px;
  border-radius: 4px;
}

/* 光源类型按钮 */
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
  background: linear-gradient(135deg, rgba(255, 215, 0, 0.2), rgba(255, 107, 53, 0.2));
  border-color: rgba(255, 215, 0, 0.5);
  box-shadow: 0 0 20px rgba(255, 215, 0, 0.2);
}

.type-btn .btn-icon {
  font-size: 20px;
}

.type-btn .btn-text {
  font-size: 11px;
  font-weight: 500;
}

/* 滑块样式 */
.control-slider {
  width: 100%;
  height: 6px;
  -webkit-appearance: none;
  appearance: none;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 3px;
  outline: none;
  cursor: pointer;
}

.control-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 20px;
  height: 20px;
  background: linear-gradient(135deg, #ffd700, #ff6b35);
  border-radius: 50%;
  cursor: pointer;
  box-shadow: 0 2px 8px rgba(255, 215, 0, 0.4);
  transition: transform 0.2s ease;
}

.control-slider::-webkit-slider-thumb:hover {
  transform: scale(1.1);
}

.control-slider.small {
  flex: 1;
  margin: 0 10px;
}

.slider-marks {
  display: flex;
  justify-content: space-between;
  margin-top: 6px;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.4);
}

/* 颜色预设 */
.color-presets {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
  margin-bottom: 12px;
}

.color-preset-btn {
  width: 100%;
  aspect-ratio: 1;
  border: 2px solid transparent;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  justify-content: center;
}

.color-preset-btn:hover {
  transform: scale(1.1);
  border-color: rgba(255, 255, 255, 0.5);
}

.color-preset-btn.active {
  border-color: white;
  box-shadow: 0 0 10px rgba(255, 255, 255, 0.3);
}

.check-mark {
  color: white;
  font-size: 14px;
  font-weight: bold;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
}

.color-picker-wrapper {
  display: flex;
  align-items: center;
  gap: 12px;
  background: rgba(255, 255, 255, 0.05);
  padding: 10px 12px;
  border-radius: 8px;
}

.color-picker {
  width: 40px;
  height: 40px;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  background: transparent;
}

.color-picker::-webkit-color-swatch-wrapper {
  padding: 0;
}

.color-picker::-webkit-color-swatch {
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-radius: 6px;
}

.color-value {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.7);
  font-family: monospace;
}

/* 位置滑块 */
.position-sliders {
  background: rgba(255, 255, 255, 0.05);
  padding: 16px;
  border-radius: 10px;
}

.axis-slider {
  display: flex;
  align-items: center;
  margin-bottom: 12px;
}

.axis-slider:last-child {
  margin-bottom: 0;
}

.axis-label {
  width: 20px;
  font-size: 12px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.8);
}

.axis-value {
  width: 30px;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.6);
  text-align: right;
}

/* 背景模式按钮 */
.bg-mode-buttons {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
}

.mode-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 14px;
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
  background: linear-gradient(135deg, rgba(79, 195, 247, 0.2), rgba(156, 39, 176, 0.2));
  border-color: rgba(79, 195, 247, 0.5);
}

.mode-btn .btn-icon {
  font-size: 24px;
}

.mode-btn .btn-text {
  font-size: 13px;
  font-weight: 500;
}

/* 渐变预设 */
.gradient-presets {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
}

.gradient-preset-btn {
  position: relative;
  height: 60px;
  border: 2px solid transparent;
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.gradient-preset-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.3);
}

.gradient-preset-btn.active {
  border-color: white;
  box-shadow: 0 0 20px rgba(255, 255, 255, 0.3);
}

.preset-name {
  font-size: 12px;
  font-weight: 600;
  color: white;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.5);
  z-index: 1;
}

.gradient-preset-btn .check-mark {
  position: absolute;
  top: 4px;
  right: 4px;
  font-size: 12px;
  background: rgba(255, 255, 255, 0.9);
  color: #333;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 快速预设 */
.quick-presets {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
}

.quick-preset-btn {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 10px;
  color: white;
  cursor: pointer;
  transition: all 0.3s ease;
}

.quick-preset-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  transform: translateX(4px);
  border-color: rgba(255, 215, 0, 0.3);
}

.preset-icon {
  font-size: 20px;
}

.preset-label {
  font-size: 13px;
  font-weight: 500;
}
</style>
