<script setup lang="ts">
import { ref, computed } from 'vue'

const hex = ref('#2563EB')
const r = ref(37)
const g = ref(99)
const b = ref(235)

const rgbStr = computed(() => `rgb(${r.value}, ${g.value}, ${b.value})`)
const hslStr = computed(() => {
  const rr = r.value / 255, gg = g.value / 255, bb = b.value / 255
  const max = Math.max(rr, gg, bb), min = Math.min(rr, gg, bb)
  const l = (max + min) / 2
  if (max === min) return `hsl(0, 0%, ${(l * 100).toFixed(0)}%)`
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let h = 0
  if (max === rr) h = ((gg - bb) / d + (gg < bb ? 6 : 0)) / 6
  else if (max === gg) h = ((bb - rr) / d + 2) / 6
  else h = ((rr - gg) / d + 4) / 6
  return `hsl(${(h * 360).toFixed(0)}, ${(s * 100).toFixed(0)}%, ${(l * 100).toFixed(0)}%)`
})

function updateFromRgb() {
  hex.value = '#' + [r.value, g.value, b.value].map(v => v.toString(16).padStart(2, '0')).join('')
}

function updateFromHex() {
  const m = hex.value.replace('#', '').match(/^([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i)
  if (m) { r.value = parseInt(m[1], 16); g.value = parseInt(m[2], 16); b.value = parseInt(m[3], 16) }
}

function onPickScreen() {
  if (!(window as any).EyeDropper) { alert('当前浏览器不支持屏幕取色'); return }
  const ed = new (window as any).EyeDropper()
  ed.open().then((result: any) => {
    hex.value = result.sRGBHex
    updateFromHex()
  }).catch(() => {})
}

function copy(text: string) {
  navigator.clipboard.writeText(text)
}

function reset() { hex.value = '#2563EB'; r.value = 37; g.value = 99; b.value = 235 }
</script>

<template>
  <div class="plugin-page">
    <h2>颜色选择器</h2>
    <div class="color-area">
      <div class="swatch" :style="{ background: hex }" @click="onPickScreen"></div>
      <div class="fields">
        <div class="field-row">
          <label>HEX</label>
          <input v-model="hex" @input="updateFromHex" class="field-input mono" />
          <button class="copy-btn" @click="copy(hex)">复制</button>
        </div>
        <div class="field-row">
          <label>RGB</label>
          <input :value="rgbStr" readonly class="field-input mono" />
          <button class="copy-btn" @click="copy(rgbStr)">复制</button>
        </div>
        <div class="field-row">
          <label>HSL</label>
          <input :value="hslStr" readonly class="field-input mono" />
          <button class="copy-btn" @click="copy(hslStr)">复制</button>
        </div>
        <div class="sliders">
          <div class="slider-row"><span class="slider-label" style="color:#EF4444">R</span><input type="range" v-model.number="r" min="0" max="255" @input="updateFromRgb" /></div>
          <div class="slider-row"><span class="slider-label" style="color:#22C55E">G</span><input type="range" v-model.number="g" min="0" max="255" @input="updateFromRgb" /></div>
          <div class="slider-row"><span class="slider-label" style="color:#3B82F6">B</span><input type="range" v-model.number="b" min="0" max="255" @input="updateFromRgb" /></div>
        </div>
      </div>
    </div>
    <div class="actions">
      <button @click="onPickScreen" class="btn">屏幕取色</button>
      <button @click="reset" class="btn">重置</button>
    </div>
  </div>
</template>

<style scoped>
.plugin-page h2 { margin-bottom: 16px; font-size: 20px; }
.color-area { display: flex; gap: 20px; margin-bottom: 12px; }
.swatch { width: 120px; height: 120px; border-radius: var(--radius); border: 1px solid var(--border); cursor: crosshair; flex-shrink: 0; transition: background 0.15s; }
.fields { flex: 1; display: flex; flex-direction: column; gap: 8px; }
.field-row { display: flex; align-items: center; gap: 8px; }
.field-row label { width: 32px; font-size: 12px; color: var(--text-secondary); flex-shrink: 0; }
.field-input { flex: 1; padding: 6px 10px; border: 1px solid var(--border); border-radius: 6px; font-size: 13px; outline: none; background: var(--surface); }
.field-input:focus { border-color: var(--primary); }
.mono { font-family: 'Cascadia Code', 'Fira Code', monospace; }
.copy-btn { padding: 4px 10px; border: 1px solid var(--border); border-radius: 6px; background: var(--surface); font-size: 12px; cursor: pointer; }
.copy-btn:hover { border-color: var(--primary); color: var(--primary); }
.sliders { display: flex; flex-direction: column; gap: 4px; margin-top: 4px; }
.slider-row { display: flex; align-items: center; gap: 8px; }
.slider-label { width: 16px; font-size: 12px; font-weight: 600; text-align: center; }
.slider-row input[type=range] { flex: 1; accent-color: var(--primary); }
.actions { display: flex; gap: 8px; }
.btn { padding: 8px 16px; border: 1px solid var(--border); border-radius: var(--radius); background: var(--surface); font-size: 13px; cursor: pointer; transition: all 0.15s; }
.btn:hover { border-color: var(--primary); color: var(--primary); }
</style>
