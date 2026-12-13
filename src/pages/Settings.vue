<script setup lang="ts">
import { ref } from 'vue'
import { getApiBase, getApiKey, setApiBase, setApiKey } from '../utils/api'

const base = ref(getApiBase())
const key = ref(getApiKey())
const status = ref('')
const testing = ref(false)

function save() {
  setApiBase(base.value)
  setApiKey(key.value)
  base.value = getApiBase()
  status.value = '✅ 已保存到本机'
}

async function testConnection() {
  testing.value = true
  status.value = ''
  try {
    const url = `${base.value.trim().replace(/\/+$/, '')}/api/health`
    const headers: HeadersInit = key.value.trim() ? { 'X-API-Key': key.value.trim() } : {}
    const response = await fetch(url, { headers })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const data = await response.json()
    status.value = `✅ 连接成功：${data.service || '后端'} v${data.version || '?'}`
  } catch (e) {
    status.value = `❌ 连接失败：${(e as Error).message}`
  } finally {
    testing.value = false
  }
}
</script>

<template>
  <div class="settings">
    <h1 class="page-title">设置</h1>

    <section class="card">
      <h2>后端服务</h2>
      <p class="hint">
        代码库、视频转 Live 图都通过这个地址访问后端。部署到公网时把地址换成
        <code>https://你的域名</code>，并务必使用 HTTPS。
      </p>

      <label class="field">
        <span class="label">API 地址</span>
        <input v-model="base" type="text" class="input" placeholder="http://127.0.0.1:8000" spellcheck="false" />
      </label>

      <label class="field">
        <span class="label">API Key</span>
        <input v-model="key" type="password" class="input" placeholder="可选，脚本调用时用" spellcheck="false" />
      </label>

      <div class="actions">
        <button class="btn btn-primary" @click="save">保存</button>
        <button class="btn" :disabled="testing" @click="testConnection">
          {{ testing ? '测试中…' : '测试连接' }}
        </button>
        <span v-if="status" class="status">{{ status }}</span>
      </div>

      <p class="hint small">
        日常管理请使用 <router-link to="/admin">/admin</router-link> 管理员登录；API Key 只在脚本直接调用时使用。
      </p>
    </section>

    <section class="card">
      <h2>管理后台</h2>
      <p class="hint">
        管理员入口：<router-link to="/admin"><code>/admin</code></router-link>，使用后端配置的管理员密码登录。
        新增、修改、删除代码片段都需要先登录。
      </p>
    </section>

    <section class="card">
      <h2>主题</h2>
      <p class="hint">目前只有浅色主题，暗色主题在计划中。</p>
    </section>
  </div>
</template>

<style scoped>
.page-title {
  font-size: 22px;
  font-weight: 700;
  margin-bottom: 20px;
}

.card {
  max-width: 720px;
  padding: 20px;
  margin-bottom: 16px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
}

.card h2 {
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 8px;
}

.hint {
  font-size: 13px;
  line-height: 1.7;
  color: var(--text-secondary);
  margin-bottom: 14px;
}

.hint.small {
  margin: 10px 0 0;
  font-size: 12px;
}

.field {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}

.label {
  width: 72px;
  flex-shrink: 0;
  font-size: 13px;
  color: var(--text-secondary);
}

.input {
  flex: 1;
  max-width: 480px;
  padding: 9px 12px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  font-size: 13px;
  outline: none;
  background: var(--surface);
}

.input:focus {
  border-color: var(--primary);
}

.actions {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 16px;
  flex-wrap: wrap;
}

.btn {
  padding: 8px 16px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  font-size: 13px;
  cursor: pointer;
  transition: all 0.15s;
}

.btn:hover {
  border-color: var(--primary);
  color: var(--primary);
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-primary {
  background: var(--primary);
  color: white;
  border-color: var(--primary);
}

.btn-primary:hover {
  background: var(--primary-hover);
  color: white;
}

.status {
  font-size: 13px;
  color: var(--text-secondary);
}

code {
  padding: 1px 5px;
  background: var(--bg);
  border-radius: 4px;
  font-family: 'Cascadia Code', 'Fira Code', monospace;
}
</style>
