<template>
  <div class="control-panel">
    <div class="panel-header">
      <h2>🎨 3D几何艺术展示</h2>
      <p class="subtitle">交互式立体几何图形操控工具</p>
    </div>

    <div class="panel-section">
      <h3>💡 主光源控制</h3>
      <div class="light-type-buttons">
        <button 
          v-for="type in lightTypes" 
          :key="type.value"
          class="light-type-btn"
          :class="{ active: lightType === type.value }"
          @click="changeLightType(type.value)"
        >
          <span class="btn-icon">{{ type.icon }}</span>
          <span class="btn-text">{{ type.label }}</span>
        </button>
      </div>
      
      <div class="slider-control" style="margin-top: 16px;">
        <div class="slider-header">
          <span class="slider-label">光源强度</span>
          <span class="slider-value">{{ lightIntensity.toFixed(1) }}</span>
        </div>
        <input 
          type="range" 
          min="0" 
          max="5" 
          step="0.1" 
          :value="lightIntensity"
          @input="updateLightIntensity($event)"
          class="intensity-slider"
        />
        <div class="slider-marks">
          <span>0</span>
          <span>2.5</span>
          <span>5</span>
        </div>
      </div>

      <div class="color-control">
        <span class="color-label">光源色温</span>
        <div class="color-picker-wrapper">
          <input 
            type="color" 
            :value="lightColor"
            @input="updateLightColor($event)"
            class="color-picker"
          />
          <span class="color-hex">{{ lightColor }}</span>
        </div>
      </div>

      <div class="color-presets">
        <div 
          v-for="preset in lightColorPresets" 
          :key="preset.color"
          class="color-preset"
          :style="{ backgroundColor: preset.color }"
          :title="preset.name"
          @click="updateLightColorDirect(preset.color)"
        ></div>
      </div>
    </div>

    <div class="panel-section">
      <h3>🌅 背景模式</h3>
      <div class="background-mode-buttons">
        <button 
          v-for="mode in backgroundModes" 
          :key="mode.value"
          class="bg-mode-btn"
          :class="{ active: backgroundMode === mode.value }"
          @click="changeBackgroundMode(mode.value)"
        >
          <span class="btn-icon">{{ mode.icon }}</span>
          <span class="btn-text">{{ mode.label }}</span>
        </button>
      </div>

      <div v-if="backgroundMode === 'solid'" class="solid-color-control">
        <span class="color-label">背景颜色</span>
        <div class="color-picker-wrapper">
          <input 
            type="color" 
            :value="solidColor"
            @input="updateSolidColor($event)"
            class="color-picker"
          />
          <span class="color-hex">{{ solidColor }}</span>
        </div>
      </div>

      <div v-if="backgroundMode === 'gradient'" class="gradient-presets">
        <div 
          v-for="(preset, index) in gradientPresets" 
          :key="preset.name"
          class="gradient-preset-item"
          :class="{ active: selectedGradient === index }"
          @click="changeGradient(index)"
        >
          <div class="gradient-preview" :style="getGradientStyle(preset.colors)"></div>
          <span class="gradient-name">{{ preset.name }}</span>
        </div>
      </div>
    </div>

    <div class="panel-section">
      <h3>📦 几何体控制</h3>
      <div class="geometry-toggles">
        <div 
          v-for="(geo, key) in geometries" 
          :key="key"
          class="toggle-item"
          :class="{ active: geo.visible }"
          @click="toggleGeometry(key)"
        >
          <span class="icon">{{ getGeometryIcon(key) }}</span>
          <span class="label">{{ getGeometryName(key) }}</span>
          <div class="toggle-switch" :class="{ on: geo.visible }">
            <div class="switch-thumb"></div>
          </div>
        </div>
      </div>
    </div>

    <div class="panel-section">
      <h3>⚡ 动画控制</h3>
      <div class="slider-control">
        <div class="slider-header">
          <span class="slider-label">旋转速度</span>
          <span class="slider-value">{{ animationSpeed.toFixed(1) }}x</span>
        </div>
        <input 
          type="range" 
          min="0" 
          max="3" 
          step="0.1" 
          :value="animationSpeed"
          @input="updateSpeed($event)"
          class="speed-slider"
        />
        <div class="slider-marks">
          <span>0</span>
          <span>1.5</span>
          <span>3</span>
        </div>
      </div>
    </div>

    <div class="panel-section">
      <h3>🔄 布局模式</h3>
      <div class="layout-buttons">
        <button 
          v-for="mode in layoutModes" 
          :key="mode.value"
          class="layout-btn"
          :class="{ active: layoutMode === mode.value }"
          @click="changeLayout(mode.value)"
        >
          <span class="btn-icon">{{ mode.icon }}</span>
          <span class="btn-text">{{ mode.label }}</span>
        </button>
      </div>
    </div>

    <div class="panel-section">
      <h3>💾 导出功能</h3>
      <div class="export-buttons">
        <button class="export-btn json" @click="exportJSON">
          <span class="btn-icon">📋</span>
          <span>导出配置 (JSON)</span>
        </button>
        <button class="export-btn png" @click="exportPNG">
          <span class="btn-icon">🖼️</span>
          <span>导出截图 (PNG)</span>
        </button>
      </div>
    </div>

    <div class="panel-section tips">
      <h3>💡 使用提示</h3>
      <ul>
        <li>🖱️ 左键拖动：旋转视角</li>
        <li>🔍 滚轮滚动：缩放视图</li>
        <li>👆 点击几何体：选中高亮</li>
        <li>🔄 右键拖动：平移画面</li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  geometries: {
    cube: { visible: boolean };
    sphere: { visible: boolean };
    torusKnot: { visible: boolean };
  };
  animationSpeed: number;
  layoutMode: string;
  lightType: string;
  lightIntensity: number;
  lightColor: string;
  backgroundMode: string;
  solidColor: string;
  gradientPresets: { name: string; colors: string[] }[];
  selectedGradient: number;
}>();

const emit = defineEmits<{
  toggleGeometry: [type: string];
  updateSpeed: [speed: number];
  changeLayout: [mode: string];
  exportJSON: [];
  exportPNG: [];
  changeLightType: [type: 'directional' | 'point' | 'spot'];
  updateLightIntensity: [intensity: number];
  updateLightColor: [color: string];
  changeBackgroundMode: [mode: 'solid' | 'gradient'];
  updateSolidColor: [color: string];
  changeGradient: [index: number];
}>();

const lightTypes = [
  { value: 'directional', label: '平行光', icon: '☀️' },
  { value: 'point', label: '点光源', icon: '💡' },
  { value: 'spot', label: '聚光灯', icon: '🔦' }
];

const backgroundModes = [
  { value: 'solid', label: '纯色', icon: '🎨' },
  { value: 'gradient', label: '渐变', icon: '🌄' }
];

const lightColorPresets = [
  { name: '暖黄光', color: '#ffd700' },
  { name: '冷白光', color: '#ffffff' },
  { name: '橙黄光', color: '#ff8c00' },
  { name: '冷蓝光', color: '#4fc3f7' },
  { name: '粉紫光', color: '#e040fb' },
  { name: '青绿色', color: '#00bcd4' }
];

const layoutModes = computed(() => [
  { value: 'symmetric', label: '中心对称', icon: '⭕' },
  { value: 'linear', label: '线性排列', icon: '➡️' },
  { value: 'random', label: '随机散落', icon: '🎲' }
]);

const getGradientStyle = (colors: string[]) => {
  return {
    background: `linear-gradient(to bottom, ${colors.join(', ')})`
  };
};

const getGeometryIcon = (key: string) => {
  const icons: Record<string, string> = {
    cube: '🟧',
    sphere: '🔵',
    torusKnot: '🟣'
  };
  return icons[key] || '📦';
};

const getGeometryName = (key: string) => {
  const names: Record<string, string> = {
    cube: '立方体',
    sphere: '球体',
    torusKnot: '环面结'
  };
  return names[key] || key;
};

const toggleGeometry = (type: string) => {
  emit('toggleGeometry', type);
};

const updateSpeed = (event: Event) => {
  const value = parseFloat((event.target as HTMLInputElement).value);
  emit('updateSpeed', value);
};

const changeLayout = (mode: string) => {
  emit('changeLayout', mode);
};

const changeLightType = (type: 'directional' | 'point' | 'spot') => {
  emit('changeLightType', type);
};

const updateLightIntensity = (event: Event) => {
  const value = parseFloat((event.target as HTMLInputElement).value);
  emit('updateLightIntensity', value);
};

const updateLightColor = (event: Event) => {
  const value = (event.target as HTMLInputElement).value;
  emit('updateLightColor', value);
};

const updateLightColorDirect = (color: string) => {
  emit('updateLightColor', color);
};

const changeBackgroundMode = (mode: 'solid' | 'gradient') => {
  emit('changeBackgroundMode', mode);
};

const updateSolidColor = (event: Event) => {
  const value = (event.target as HTMLInputElement).value;
  emit('updateSolidColor', value);
};

const changeGradient = (index: number) => {
  emit('changeGradient', index);
};

const exportJSON = () => {
  emit('exportJSON');
};

const exportPNG = () => {
  emit('exportPNG');
};
</script>

<style scoped>
.control-panel {
  position: absolute;
  top: 20px;
  right: 20px;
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

.control-panel::-webkit-scrollbar {
  width: 6px;
}

.control-panel::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.05);
  border-radius: 3px;
}

.control-panel::-webkit-scrollbar-thumb {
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
  background: linear-gradient(135deg, #ff6b35, #4fc3f7);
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
  margin: 0 0 12px 0;
  font-size: 14px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.9);
  display: flex;
  align-items: center;
  gap: 8px;
}

.light-type-buttons,
.background-mode-buttons {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  margin-bottom: 8px;
}

.light-type-btn,
.bg-mode-btn {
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

.light-type-btn:hover,
.bg-mode-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  transform: translateY(-2px);
}

.light-type-btn.active,
.bg-mode-btn.active {
  background: linear-gradient(135deg, rgba(255, 107, 53, 0.3), rgba(79, 195, 247, 0.3));
  border-color: rgba(255, 215, 0, 0.5);
  box-shadow: 0 0 15px rgba(255, 215, 0, 0.2);
}

.light-type-btn .btn-icon,
.bg-mode-btn .btn-icon {
  font-size: 20px;
}

.light-type-btn .btn-text,
.bg-mode-btn .btn-text {
  font-size: 11px;
  font-weight: 500;
}

.slider-control {
  background: rgba(255, 255, 255, 0.05);
  padding: 16px;
  border-radius: 10px;
}

.slider-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.slider-label {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.8);
}

.slider-value {
  font-size: 14px;
  font-weight: 600;
  color: #ffd700;
  background: rgba(255, 215, 0, 0.1);
  padding: 2px 8px;
  border-radius: 4px;
}

.speed-slider,
.intensity-slider {
  width: 100%;
  height: 6px;
  -webkit-appearance: none;
  appearance: none;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 3px;
  outline: none;
  cursor: pointer;
}

.speed-slider::-webkit-slider-thumb,
.intensity-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 20px;
  height: 20px;
  background: linear-gradient(135deg, #ffd700, #ff8c00);
  border-radius: 50%;
  cursor: pointer;
  box-shadow: 0 2px 8px rgba(255, 215, 0, 0.4);
  transition: transform 0.2s ease;
}

.speed-slider::-webkit-slider-thumb:hover,
.intensity-slider::-webkit-slider-thumb:hover {
  transform: scale(1.1);
}

.slider-marks {
  display: flex;
  justify-content: space-between;
  margin-top: 8px;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.4);
}

.color-control,
.solid-color-control {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: rgba(255, 255, 255, 0.05);
  padding: 12px 16px;
  border-radius: 10px;
  margin-top: 12px;
}

.color-label {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.8);
}

.color-picker-wrapper {
  display: flex;
  align-items: center;
  gap: 10px;
}

.color-picker {
  width: 40px;
  height: 40px;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  padding: 0;
  overflow: hidden;
}

.color-picker::-webkit-color-swatch-wrapper {
  padding: 0;
}

.color-picker::-webkit-color-swatch {
  border: none;
  border-radius: 8px;
}

.color-hex {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.6);
  font-family: monospace;
}

.color-presets {
  display: flex;
  gap: 8px;
  margin-top: 12px;
  flex-wrap: wrap;
}

.color-preset {
  width: 28px;
  height: 28px;
  border-radius: 6px;
  cursor: pointer;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
  border: 2px solid rgba(255, 255, 255, 0.2);
}

.color-preset:hover {
  transform: scale(1.1);
  box-shadow: 0 0 10px rgba(255, 255, 255, 0.3);
}

.gradient-presets {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
  margin-top: 12px;
}

.gradient-preset-item {
  background: rgba(255, 255, 255, 0.05);
  border-radius: 10px;
  padding: 8px;
  cursor: pointer;
  transition: all 0.3s ease;
  border: 2px solid transparent;
}

.gradient-preset-item:hover {
  transform: translateY(-2px);
  background: rgba(255, 255, 255, 0.1);
}

.gradient-preset-item.active {
  border-color: #4fc3f7;
  box-shadow: 0 0 15px rgba(79, 195, 247, 0.3);
}

.gradient-preview {
  height: 40px;
  border-radius: 6px;
  margin-bottom: 6px;
}

.gradient-name {
  display: block;
  text-align: center;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.8);
}

.geometry-toggles {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.toggle-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.3s ease;
  border: 1px solid transparent;
}

.toggle-item:hover {
  background: rgba(255, 255, 255, 0.1);
  transform: translateX(-2px);
}

.toggle-item.active {
  background: rgba(79, 195, 247, 0.15);
  border-color: rgba(79, 195, 247, 0.4);
}

.toggle-item .icon {
  font-size: 20px;
}

.toggle-item .label {
  flex: 1;
  margin-left: 12px;
  font-size: 14px;
  font-weight: 500;
}

.toggle-switch {
  width: 44px;
  height: 24px;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 12px;
  position: relative;
  transition: background 0.3s ease;
}

.toggle-switch.on {
  background: linear-gradient(135deg, #ff6b35, #f7931e);
}

.switch-thumb {
  width: 18px;
  height: 18px;
  background: white;
  border-radius: 50%;
  position: absolute;
  top: 3px;
  left: 3px;
  transition: transform 0.3s ease;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
}

.toggle-switch.on .switch-thumb {
  transform: translateX(20px);
}

.layout-buttons {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}

.layout-btn {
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

.layout-btn:hover {
  background: rgba(255, 255, 255, 0.1);
  transform: translateY(-2px);
}

.layout-btn.active {
  background: linear-gradient(135deg, rgba(255, 107, 53, 0.2), rgba(79, 195, 247, 0.2));
  border-color: rgba(79, 195, 247, 0.5);
  box-shadow: 0 0 20px rgba(79, 195, 247, 0.2);
}

.layout-btn .btn-icon {
  font-size: 20px;
}

.layout-btn .btn-text {
  font-size: 11px;
  font-weight: 500;
}

.export-buttons {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.export-btn {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 16px;
  border: none;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
  color: white;
}

.export-btn.json {
  background: linear-gradient(135deg, #667eea, #764ba2);
}

.export-btn.png {
  background: linear-gradient(135deg, #f093fb, #f5576c);
}

.export-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.3);
}

.export-btn .btn-icon {
  font-size: 18px;
}

.tips {
  background: rgba(79, 195, 247, 0.05);
  padding: 16px;
  border-radius: 10px;
  border: 1px solid rgba(79, 195, 247, 0.2);
}

.tips ul {
  margin: 0;
  padding-left: 20px;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.7);
  line-height: 2;
}

.tips li {
  margin-bottom: 4px;
}

.tips li:last-child {
  margin-bottom: 0;
}
</style>