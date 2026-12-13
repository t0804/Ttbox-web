<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { generateQR } from '../plugins/qr-generator'
import { MAX_BYTE_CAPACITY } from '../plugins/qr-encode'

const MAX_BYTES = MAX_BYTE_CAPACITY

const input = ref('')
const status = ref('')
const error = ref('')
const hasQr = ref(false)
const canvasRef = ref<HTMLCanvasElement>()

const byteLength = computed(() => new TextEncoder().encode(input.value).length)

async function onGenerate() {
  error.value = ''
  status.value = ''
  if (!input.value.trim()) {
    hasQr.value = false
    error.value = '❌ 请输入内容'
    return
  }
  try {
    const result = generateQR(input.value, 360)
    hasQr.value = true
    status.value = `✅ 已生成（版本 ${result.version}，纠错等级 M）`
    await nextTick()
    const el = canvasRef.value
    if (el) {
      el.width = result.canvas.width
      el.height = result.canvas.height
      el.getContext('2d')?.drawImage(result.canvas, 0, 0)
    }
  } catch (e) {
    hasQr.value = false
    error.value = `❌ ${(e as Error).message}`
  }
}

function onSave() {
  const el = canvasRef.value
  if (!hasQr.value || !el) return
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
      <div class="hint">{{ byteLength }} 字节 / 最多 {{ MAX_BYTES }} 字节</div>
    </div>
    <div class="actions">
      <button @click="onGenerate" class="btn btn-primary">生成</button>
      <button @click="onSave" class="btn" :disabled="!hasQr">保存为 PNG</button>
      <span v-if="status" class="status">{{ status }}</span>
      <span v-if="error" class="status error">{{ error }}</span>
    </div>
    <div class="qr-preview" v-if="hasQr">
      <canvas ref="canvasRef"></canvas>
    </div>
  </div>
</template>

<style scoped>
.plugin-page h2 { margin-bottom: 16px; font-size: 20px; }
.editor-area { margin-bottom: 12px; }
.editor { width: 100%; min-height: 100px; padding: 12px; border: 1px solid var(--border); border-radius: var(--radius); font-family: 'Cascadia Code', 'Fira Code', monospace; font-size: 13px; line-height: 1.5; resize: vertical; outline: none; background: var(--surface); }
.editor:focus { border-color: var(--primary); }
.hint { margin-top: 6px; font-size: 12px; color: var(--text-secondary); }
.actions { display: flex; align-items: center; gap: 8px; margin-bottom: 12px; flex-wrap: wrap; }
.btn { padding: 8px 16px; border: 1px solid var(--border); border-radius: var(--radius); background: var(--surface); font-size: 13px; cursor: pointer; transition: all 0.15s; }
.btn:hover { border-color: var(--primary); color: var(--primary); }
.btn:disabled { opacity: 0.5; cursor: not-allowed; }
.btn-primary { background: var(--primary); color: white; border-color: var(--primary); }
.btn-primary:hover { background: var(--primary-hover); color: white; }
.qr-preview { display: inline-flex; justify-content: center; padding: 16px; background: white; border: 1px solid var(--border); border-radius: var(--radius); }
.qr-preview canvas { width: 300px; height: 300px; image-rendering: pixelated; }
.status { font-size: 13px; color: var(--text-secondary); }
.status.error { color: #DC2626; }
</style>
