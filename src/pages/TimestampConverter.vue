<script setup lang="ts">
import { ref, onUnmounted } from 'vue'

const timestamp = ref('')
const datetime = ref('')
const status = ref('')
const isLive = ref(true)
let timer: ReturnType<typeof setInterval> | null = null

const timezones = [
  'UTC-12', 'UTC-11', 'UTC-10', 'UTC-9', 'UTC-8', 'UTC-7', 'UTC-6', 'UTC-5',
  'UTC-4', 'UTC-3', 'UTC-2', 'UTC-1', 'UTC+0', 'UTC+1', 'UTC+2', 'UTC+3',
  'UTC+4', 'UTC+5', 'UTC+6', 'UTC+7', 'UTC+8', 'UTC+9', 'UTC+10', 'UTC+11',
  'UTC+12', 'UTC+13', 'UTC+14'
]
const tz = ref('UTC+8')

function getOffsetMs(): number {
  const match = tz.value.match(/UTC([+-]\d+)/)
  return match ? parseInt(match[1]) * 3600000 : 0
}

function nowToTs(): number {
  return Math.floor(Date.now() / 1000)
}

function tsToDate(ts: number): Date {
  return new Date(ts * 1000 + getOffsetMs())
}

function formatDT(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`
}

function updateFromTs() {
  const ts = parseInt(timestamp.value)
  if (isNaN(ts)) { status.value = '❌ 无效时间戳'; return }
  const d = tsToDate(ts)
  datetime.value = formatDT(d)
  status.value = ''
}

function updateFromDt() {
  const d = new Date(datetime.value.replace(' ', 'T') + 'Z')
  if (isNaN(d.getTime())) { status.value = '❌ 无效日期'; return }
  const ts = Math.floor((d.getTime() - getOffsetMs()) / 1000)
  timestamp.value = String(ts)
  status.value = ''
}

function tick() {
  if (!isLive.value) return
  timestamp.value = String(nowToTs())
  updateFromTs()
}

function startLive() {
  stopLive()
  tick()
  timer = setInterval(tick, 1000)
}

function stopLive() {
  if (timer) { clearInterval(timer); timer = null }
}

function toggleLive() {
  isLive.value = !isLive.value
  if (isLive.value) startLive()
  else stopLive()
}

startLive()

onUnmounted(stopLive)
</script>

<template>
  <div class="plugin-page">
    <h2>时间戳转换</h2>
    <div class="fields">
      <div class="field">
        <label>Unix 时间戳 (秒)</label>
        <input v-model="timestamp" @input="updateFromTs" placeholder="1700000000" class="field-input" />
      </div>
      <div class="field">
        <label>日期时间</label>
        <input v-model="datetime" @input="updateFromDt" placeholder="2025-01-01 00:00:00" class="field-input" />
      </div>
      <div class="field">
        <label>时区</label>
        <select v-model="tz" class="field-input" @change="updateFromTs">
          <option v-for="t in timezones" :key="t" :value="t">{{ t }}</option>
        </select>
      </div>
    </div>
    <div class="actions">
      <button @click="toggleLive" class="btn" :class="{ 'btn-active': isLive }">
        {{ isLive ? '⏸ 暂停实时' : '▶ 开启实时' }}
      </button>
      <span v-if="status" class="status">{{ status }}</span>
    </div>
    <div class="info" v-if="timestamp">
      <div class="info-row"><span>星期</span><span>{{ ['日','一','二','三','四','五','六'][tsToDate(parseInt(timestamp)||0).getUTCDay()] }}</span></div>
      <div class="info-row"><span>毫秒时间戳</span><span>{{ (parseInt(timestamp)||0) * 1000 }}</span></div>
    </div>
  </div>
</template>

<style scoped>
.plugin-page h2 { margin-bottom: 16px; font-size: 20px; }
.fields { display: grid; grid-template-columns: 1fr 1fr 140px; gap: 12px; margin-bottom: 12px; }
.field label { display: block; font-size: 12px; color: var(--text-secondary); margin-bottom: 4px; }
.field-input { width: 100%; padding: 10px 12px; border: 1px solid var(--border); border-radius: var(--radius); font-family: 'Cascadia Code', 'Fira Code', monospace; font-size: 13px; outline: none; background: var(--surface); }
.field-input:focus { border-color: var(--primary); }
.actions { display: flex; align-items: center; gap: 8px; margin-bottom: 12px; }
.btn { padding: 8px 16px; border: 1px solid var(--border); border-radius: var(--radius); background: var(--surface); font-size: 13px; cursor: pointer; transition: all 0.15s; }
.btn:hover { border-color: var(--primary); color: var(--primary); }
.btn-active { background: var(--primary); color: white; border-color: var(--primary); }
.info { background: #F1F5F9; border-radius: var(--radius); padding: 12px; }
.info-row { display: flex; justify-content: space-between; padding: 4px 0; font-size: 13px; }
.info-row span:first-child { color: var(--text-secondary); }
.status { margin-left: 8px; font-size: 13px; color: var(--text-secondary); }
</style>
