<script setup lang="ts">
import { ref, nextTick } from 'vue'
import { generateQR } from '../plugins/qr-generator'

const input = ref('')
const status = ref('')
const canvasRef = ref<HTMLCanvasElement>()

function onGenerate() {
  if (!input.value.trim()) { status.value = '❌ 请输入内容'; return }
  const canvas = generateQR(input.value, 300)
  status.value = '✅ 生成成功'
  nextTick(() => {
    const el = canvasRef.value
    if (el) {
      el.width = canvas.width
      el.height = canvas.height
      el.getContext('2d')!.drawImage(canvas, 0, 0)
    }
  })
}

function onSave() {
  const el = canvasRef.value
  if (!el) return
  const a = document.createElement('a')
  a.download = 'qrcode.png'
  a.href = el.toDataURL('image/png')
  a.click()
}
</script>

<template>
  <div class="plugin-page">
    <h2>二维码生成</h2>
    <div class="editor-area">
      <textarea v-model="input" placeholder="输入文本或 URL..." class="editor" spellcheck="false"></textarea>
    </div>
    <div class="actions">
      <button @click="onGenerate" class="btn btn-primary">生成</button>
      <button @click="onSave" class="btn" :disabled="!status">保存为 PNG</button>
      <span v-if="status" class="status">{{ status }}</span>
    </div>
    <div class="qr-preview" v-if="status">
      <canvas ref="canvasRef"></canvas>
    </div>
  </div>
</template>

<style scoped>
.plugin-page h2 { margin-bottom: 16px; font-size: 20px; }
.editor-area { margin-bottom: 12px; }
.editor { width: 100%; min-height: 100px; padding: 12px; border: 1px solid var(--border); border-radius: var(--radius); font-family: 'Cascadia Code', 'Fira Code', monospace; font-size: 13px; line-height: 1.5; resize: vertical; outline: none; background: var(--surface); }
.editor:focus { border-color: var(--primary); }
.actions { display: flex; align-items: center; gap: 8px; margin-bottom: 12px; }
.btn { padding: 8px 16px; border: 1px solid var(--border); border-radius: var(--radius); background: var(--surface); font-size: 13px; cursor: pointer; transition: all 0.15s; }
.btn:hover { border-color: var(--primary); color: var(--primary); }
.btn:disabled { opacity: 0.5; cursor: not-allowed; }
.btn-primary { background: var(--primary); color: white; border-color: var(--primary); }
.btn-primary:hover { background: var(--primary-hover); color: white; }
.qr-preview { display: flex; justify-content: center; padding: 20px; background: white; border: 1px solid var(--border); border-radius: var(--radius); }
.qr-preview canvas { max-width: 300px; image-rendering: pixelated; }
.status { margin-left: 8px; font-size: 13px; color: var(--text-secondary); }
</style>
