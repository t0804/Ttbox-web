<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import { apiFetch, getApiBase } from '../utils/api'

const MAX_FILE_BYTES = 500 * 1024 * 1024
const apiBase = getApiBase()

const file = ref<File | null>(null)
const videoUrl = ref('')
const videoRef = ref<HTMLVideoElement>()
const duration = ref(0)
const stillTime = ref(0)
const clipDuration = ref(3)
const busy = ref(false)
const message = ref('')
const error = ref('')

function onFileChange(event: Event) {
  const selected = (event.target as HTMLInputElement).files?.[0]
  message.value = ''
  error.value = ''
  if (!selected) return
  if (!selected.type.startsWith('video/')) {
    error.value = '❌ 请选择视频文件'
    return
  }
  if (selected.size > MAX_FILE_BYTES) {
    error.value = '❌ 文件超过 500 MB'
    return
  }
  if (videoUrl.value) URL.revokeObjectURL(videoUrl.value)
  file.value = selected
  videoUrl.value = URL.createObjectURL(selected)
  duration.value = 0
  stillTime.value = 0
}

function onMetadata() {
  const video = videoRef.value
  if (!video) return
  duration.value = Number.isFinite(video.duration) ? video.duration : 0
  stillTime.value = duration.value / 2
  clipDuration.value = Math.min(3, Math.max(0.5, duration.value))
}

function seekPreview() {
  const video = videoRef.value
  if (video) video.currentTime = stillTime.value
}

async function convert() {
  if (!file.value || busy.value) return
  busy.value = true
  message.value = ''
  error.value = ''
  let lastStatus = 0
  try {
    const form = new FormData()
    form.append('file', file.value)
    form.append('time', String(stillTime.value))
    form.append('duration', String(clipDuration.value))
    form.append('max_width', '1920')

    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 5 * 60 * 1000)
    let response: Response
    try {
      response = await apiFetch('/api/live-photo', {
        method: 'POST',
        body: form,
        signal: controller.signal
      })
      lastStatus = response.status
    } finally {
      clearTimeout(timer)
    }

    if (!response.ok) {
      const detail = await response
        .json()
        .then((data) => data?.detail as string | undefined)
        .catch(() => undefined)
      throw new Error(detail || `后端返回 ${response.status}`)
    }

    const blob = await response.blob()
    const disposition = response.headers.get('content-disposition') || ''
    const matched = /filename="?([^";]+)"?/.exec(disposition)
    downloadBlob(blob, matched?.[1] || 'IMG_live.livp')
    message.value = '✅ 已生成，.livp 开始下载'
  } catch (e) {
    const err = e as Error
    error.value =
      lastStatus === 401
        ? '❌ API Key 无效或缺失，请到「设置」页填写后端密钥'
        : err.name === 'AbortError'
          ? '❌ 转换超时（超过 5 分钟）'
          : `❌ ${err.message}。请确认本地后端已启动：uvicorn app.main:app --port 8000`
  } finally {
    busy.value = false
  }
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
}

function formatTime(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds))
  const mm = String(Math.floor(total / 60)).padStart(2, '0')
  const ss = String(total % 60).padStart(2, '0')
  return `${mm}:${ss}`
}

function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

onBeforeUnmount(() => {
  if (videoUrl.value) URL.revokeObjectURL(videoUrl.value)
})
</script>

<template>
  <div class="plugin-page">
    <h2>视频转 Live 图</h2>
    <p class="intro">把视频片段转成 iPhone 实况照片，导出 JPG + MOV 配对文件。</p>

    <div class="actions">
      <label class="btn btn-primary">
        选择视频
        <input type="file" accept="video/*" hidden @change="onFileChange" />
      </label>
      <span v-if="file" class="meta">{{ file.name }} · {{ formatSize(file.size) }}</span>
    </div>

    <template v-if="videoUrl">
      <div class="preview">
        <video ref="videoRef" :src="videoUrl" controls preload="metadata" @loadedmetadata="onMetadata"></video>
      </div>

      <div class="controls" v-if="duration">
        <div class="row">
          <label>静帧位置</label>
          <input
            v-model.number="stillTime"
            type="range"
            min="0"
            :max="duration"
            step="0.05"
            class="range"
            @input="seekPreview"
          />
          <span class="mono">{{ formatTime(stillTime) }}</span>
        </div>
        <div class="row">
          <label>片段时长</label>
          <input v-model.number="clipDuration" type="number" min="0.5" max="15" step="0.5" class="num" />
          <span class="meta">秒（实况照片建议 3 秒）</span>
        </div>
      </div>
    </template>

    <div class="actions" v-if="duration">
      <button class="btn btn-primary" :disabled="!file || busy" @click="convert">
        {{ busy ? '转换中…' : '生成 Live 图' }}
      </button>
      <span v-if="message" class="status">{{ message }}</span>
      <span v-if="error" class="status error">{{ error }}</span>
    </div>

    <div class="tips">
      <div>1. 生成的是单个 <code>.livp</code> 文件，里面封装了 HEIC 静帧 + MOV 视频</div>
      <div>2. AirDrop 到 iPhone；或在「文件」App 里分享到「照片」，相册会自动配对</div>
      <div>3. 若系统不识别 .livp，把它改名成 <code>.zip</code> 解压，两个文件一起导入相册</div>
      <div>4. 需要本地后端 <code>{{ apiBase }}</code>：<code>uvicorn app.main:app --port 8000</code></div>
    </div>
  </div>
</template>

<style scoped>
.plugin-page h2 { margin-bottom: 8px; font-size: 20px; }
.intro { margin-bottom: 16px; font-size: 13px; color: var(--text-secondary); }
.actions { display: flex; align-items: center; gap: 10px; margin-bottom: 14px; flex-wrap: wrap; }
.btn { display: inline-flex; align-items: center; padding: 8px 16px; border: 1px solid var(--border); border-radius: var(--radius); background: var(--surface); font-size: 13px; cursor: pointer; transition: all 0.15s; }
.btn:hover { border-color: var(--primary); color: var(--primary); }
.btn:disabled { opacity: 0.5; cursor: not-allowed; }
.btn-primary { background: var(--primary); color: white; border-color: var(--primary); }
.btn-primary:hover { background: var(--primary-hover); color: white; }
.meta { font-size: 12px; color: var(--text-secondary); }
.mono { font-family: 'Cascadia Code', 'Fira Code', monospace; font-size: 13px; min-width: 48px; text-align: right; }
.preview { background: #0f172a; border-radius: var(--radius); padding: 8px; margin-bottom: 14px; display: flex; justify-content: center; }
.preview video { max-width: 100%; max-height: 320px; border-radius: 6px; }
.controls { display: flex; flex-direction: column; gap: 10px; margin-bottom: 14px; }
.row { display: flex; align-items: center; gap: 12px; font-size: 13px; }
.row label { width: 64px; color: var(--text-secondary); flex-shrink: 0; }
.range { flex: 1; max-width: 420px; }
.num { width: 90px; padding: 6px 10px; border: 1px solid var(--border); border-radius: var(--radius); font-size: 13px; background: var(--surface); outline: none; }
.num:focus { border-color: var(--primary); }
.status { font-size: 13px; color: var(--text-secondary); }
.status.error { color: #dc2626; }
.tips { margin-top: 18px; padding: 14px 16px; background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); font-size: 12px; line-height: 1.9; color: var(--text-secondary); }
.tips code { padding: 1px 5px; background: var(--bg); border-radius: 4px; font-family: 'Cascadia Code', 'Fira Code', monospace; }
</style>
