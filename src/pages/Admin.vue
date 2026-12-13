<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import {
  adminLogin,
  adminLogout,
  ApiError,
  apiFetch,
  apiJson,
  describeApiError
} from '../utils/api'
import { ensureRole, setSessionRole } from '../utils/session'

interface Snippet {
  id: number
  title: string
  language: string
  code: string
  description: string
  tags: string[]
  favorite: boolean
  created_at: string
  updated_at: string
}

interface SnippetList {
  items: Snippet[]
  total: number
}

const LANGUAGES = [
  { value: 'python', label: 'Python' },
  { value: 'javascript', label: 'JavaScript (js)' },
  { value: 'typescript', label: 'TypeScript (ts)' },
  { value: 'vue', label: 'Vue' },
  { value: 'sql', label: 'SQL' },
  { value: 'shell', label: 'Shell' },
  { value: 'json', label: 'JSON' },
  { value: 'css', label: 'CSS' },
  { value: 'html', label: 'HTML' },
  { value: 'java', label: 'Java' },
  { value: 'go', label: 'Go' },
  { value: 'rust', label: 'Rust' },
  { value: 'csharp', label: 'C#' },
  { value: 'cpp', label: 'C++' },
  { value: 'yaml', label: 'YAML' },
  { value: 'markdown', label: 'Markdown' },
  { value: 'text', label: '纯文本' }
]

const checking = ref(true)
const role = ref<'owner' | 'guest'>('guest')
const configured = ref(true)
const password = ref('')
const loggingIn = ref(false)
const loginError = ref('')

const snippets = ref<Snippet[]>([])
const selectedId = ref<number | null>(null)
const loading = ref(false)
const saving = ref(false)
const notice = ref('')
const error = ref('')

const form = reactive({
  title: '',
  language: 'python',
  tags: '',
  code: '',
  description: '',
  favorite: false
})

async function checkRole() {
  const current = await ensureRole()
  role.value = current === 'owner' ? 'owner' : 'guest'
  checking.value = false
  try {
    const info = await apiJson<{ configured: boolean }>('/api/auth/me')
    configured.value = info.configured
  } catch {
    // 后端不可达时保持默认，登录页会提示
  }
  if (role.value === 'owner') await loadList()
}

async function login() {
  if (!password.value) {
    loginError.value = '请输入密码'
    return
  }
  loggingIn.value = true
  loginError.value = ''
  try {
    await adminLogin(password.value)
    password.value = ''
    role.value = 'owner'
    configured.value = true
    setSessionRole('owner')
    await loadList()
  } catch (e) {
    loginError.value = e instanceof ApiError ? e.message : describeApiError(e)
  } finally {
    loggingIn.value = false
  }
}

function logout() {
  adminLogout()
  role.value = 'guest'
  setSessionRole('guest')
  snippets.value = []
  selectedId.value = null
  resetForm()
}

async function loadList() {
  loading.value = true
  error.value = ''
  try {
    const data = await apiJson<SnippetList>('/api/snippets?limit=200')
    snippets.value = data.items
    if (!data.items.length) {
      selectedId.value = null
    } else if (!selectedId.value || !data.items.some((item) => item.id === selectedId.value)) {
      select(data.items[0])
    }
  } catch (e) {
    error.value = describeApiError(e)
  } finally {
    loading.value = false
  }
}

function select(snippet: Snippet) {
  selectedId.value = snippet.id
  form.title = snippet.title
  form.language = snippet.language
  form.tags = snippet.tags.join(', ')
  form.code = snippet.code
  form.description = snippet.description
  form.favorite = snippet.favorite
  notice.value = ''
  error.value = ''
}

function resetForm() {
  selectedId.value = null
  form.title = ''
  form.language = 'python'
  form.tags = ''
  form.code = ''
  form.description = ''
  form.favorite = false
  notice.value = ''
  error.value = ''
}

async function save() {
  if (!form.title.trim()) {
    error.value = '标题不能为空'
    return
  }
  saving.value = true
  notice.value = ''
  error.value = ''
  const payload = {
    title: form.title.trim(),
    language: form.language,
    tags: form.tags
      .split(/[,，]/)
      .map((tag) => tag.trim())
      .filter(Boolean),
    code: form.code,
    description: form.description,
    favorite: form.favorite
  }
  try {
    const saved =
      selectedId.value === null
        ? await apiJson<Snippet>('/api/snippets', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          })
        : await apiJson<Snippet>(`/api/snippets/${selectedId.value}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          })
    await loadList()
    const current = snippets.value.find((item) => item.id === saved.id)
    if (current) select(current)
    notice.value = '✅ 已保存'
  } catch (e) {
    error.value = describeApiError(e)
  } finally {
    saving.value = false
  }
}

async function remove() {
  if (selectedId.value === null) return
  if (!window.confirm(`确定删除「${form.title}」？删除后不可恢复。`)) return
  try {
    const response = await apiFetch(`/api/snippets/${selectedId.value}`, { method: 'DELETE' })
    if (!response.ok) {
      const detail = await response
        .json()
        .then((data) => data?.detail as string | undefined)
        .catch(() => undefined)
      throw new Error(detail || `删除失败（HTTP ${response.status}）`)
    }
    resetForm()
    await loadList()
    notice.value = '✅ 已删除'
  } catch (e) {
    error.value = describeApiError(e)
  }
}

async function exportAll() {
  try {
    const response = await apiFetch('/api/snippets/export')
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const blob = await response.blob()
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'ttbox-snippets.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 10000)
  } catch (e) {
    error.value = describeApiError(e)
  }
}

function formatDate(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

onMounted(checkRole)
</script>

<template>
  <div class="admin-page">
    <header class="admin-head">
      <div class="brand"><span class="brand-icon">🧰</span> Ttbox 管理后台</div>
      <div class="head-actions">
        <router-link class="link" to="/">返回站点</router-link>
        <button v-if="role === 'owner'" class="btn" @click="logout">退出登录</button>
      </div>
    </header>

    <div v-if="checking" class="center">检查登录状态…</div>

    <main v-else-if="role === 'guest'" class="login-wrap">
      <form class="login-card" @submit.prevent="login">
        <h1>管理员登录</h1>
        <p class="hint">第一次使用请在 backend 目录运行 <code>python scripts/set_password.py</code> 设置密码</p>
        <input v-model="password" class="input" type="password" placeholder="管理员密码" autocomplete="current-password" />
        <button class="btn btn-primary" type="submit" :disabled="loggingIn">
          {{ loggingIn ? '登录中…' : '登录' }}
        </button>
        <p v-if="loginError" class="error">{{ loginError }}</p>
      </form>
    </main>

    <main v-else class="manager">
      <div v-if="!configured" class="setup-banner">
        ⚠️ 后端还没有设置管理员密码，写接口当前处于开放状态。请在 backend 目录运行
        <code>python scripts/set_password.py</code>，然后重启服务。
      </div>
      <div class="toolbar">
        <span class="stats">共 {{ snippets.length }} 条片段</span>
        <div class="toolbar-actions">
          <button class="btn" @click="exportAll">导出 JSON</button>
          <button class="btn btn-primary" @click="resetForm">＋ 新建片段</button>
        </div>
      </div>

      <div class="admin-body">
        <aside class="list">
          <div v-if="loading" class="empty">加载中…</div>
          <div v-else-if="!snippets.length" class="empty">还没有片段，点右上角新建</div>
          <ul v-else>
            <li
              v-for="item in snippets"
              :key="item.id"
              class="item"
              :class="{ active: item.id === selectedId }"
              @click="select(item)"
            >
              <span class="item-title">{{ item.title }}</span>
              <span class="item-meta">{{ item.language }} · {{ formatDate(item.updated_at) }}</span>
            </li>
          </ul>
        </aside>

        <section class="editor">
          <div class="row title-row">
            <input v-model="form.title" class="input title-input" type="text" placeholder="片段标题" />
            <label class="checkbox"><input v-model="form.favorite" type="checkbox" /> 收藏</label>
          </div>

          <div class="row">
            <label class="field">
              <span class="label">语言</span>
              <select v-model="form.language" class="input language">
                <option v-for="option in LANGUAGES" :key="option.value" :value="option.value">
                  {{ option.label }}
                </option>
              </select>
            </label>
            <label class="field grow">
              <span class="label">标签</span>
              <input v-model="form.tags" class="input" type="text" placeholder="逗号分隔，如：算法, 排序" />
            </label>
          </div>

          <textarea v-model="form.code" class="code-input" placeholder="代码内容" spellcheck="false"></textarea>
          <input v-model="form.description" class="input" type="text" placeholder="备注（可选）" />

          <div class="row actions-row">
            <button class="btn btn-primary" :disabled="saving" @click="save">
              {{ saving ? '保存中…' : '保存' }}
            </button>
            <button class="btn danger" :disabled="selectedId === null" @click="remove">删除</button>
            <span v-if="notice" class="status">{{ notice }}</span>
            <span v-if="error" class="status error">{{ error }}</span>
          </div>
        </section>
      </div>
    </main>
  </div>
</template>

<style scoped>
.admin-page {
  height: 100vh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  padding: 16px 20px 18px;
  background: var(--bg);
  -webkit-app-region: no-drag;
}

.admin-head {
  max-width: 1200px;
  width: 100%;
  margin: 0 auto 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-shrink: 0;
}

.brand {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 700;
}

.brand-icon {
  font-size: 20px;
}

.head-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.link {
  font-size: 13px;
  color: var(--text-secondary);
}

.link:hover {
  color: var(--primary);
}

.center {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 60vh;
  color: var(--text-secondary);
  font-size: 13px;
}

.login-wrap {
  flex: 1;
  min-height: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.login-card {
  width: min(380px, 100%);
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 28px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 12px;
  box-shadow: var(--shadow);
}

.login-card h1 {
  font-size: 18px;
}

.hint {
  font-size: 12px;
  color: var(--text-secondary);
}

.login-card .btn {
  justify-content: center;
}

.error {
  font-size: 12px;
  color: #dc2626;
}

.manager {
  flex: 1;
  min-height: 0;
  max-width: 1200px;
  width: 100%;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.setup-banner {
  padding: 10px 14px;
  border: 1px solid #fde68a;
  background: #fffbeb;
  border-radius: var(--radius);
  font-size: 12px;
  line-height: 1.6;
  color: #92400e;
}

.setup-banner code {
  padding: 1px 5px;
  background: rgba(146, 64, 14, 0.08);
  border-radius: 4px;
  font-family: 'Cascadia Code', 'Fira Code', monospace;
}

.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.stats {
  font-size: 12px;
  color: var(--text-secondary);
}

.toolbar-actions {
  display: flex;
  gap: 8px;
}

.admin-body {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 280px minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  gap: 12px;
}

.list {
  min-height: 0;
  overflow-y: auto;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 8px;
}

.list ul {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.item {
  padding: 8px 10px;
  border-radius: 8px;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.item:hover {
  background: var(--bg);
}

.item.active {
  background: rgba(37, 99, 235, 0.1);
}

.item-title {
  font-size: 13px;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.item-meta {
  font-size: 11px;
  color: var(--text-secondary);
}

.empty {
  padding: 20px 8px;
  text-align: center;
  font-size: 12px;
  color: var(--text-secondary);
}

.editor {
  min-height: 0;
  min-width: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 16px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
}

.row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.title-row {
  align-items: center;
}

.title-input {
  flex: 1;
  font-size: 15px;
  font-weight: 600;
}

.checkbox {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  color: var(--text-secondary);
  cursor: pointer;
  white-space: nowrap;
}

.field {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--text-secondary);
}

.field > span {
  white-space: nowrap;
}

.field.grow {
  flex: 1;
}

.input {
  width: 100%;
  padding: 8px 10px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  font-size: 13px;
  outline: none;
  background: var(--surface);
}

.input:focus,
.code-input:focus {
  border-color: var(--primary);
}

.language {
  width: 170px;
}

.code-input {
  flex: 1;
  min-height: 0;
  padding: 12px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  font-family: 'Cascadia Code', 'Fira Code', monospace;
  font-size: 13px;
  line-height: 1.55;
  resize: none;
  outline: none;
  background: var(--surface);
  tab-size: 4;
}

.actions-row {
  flex-wrap: wrap;
}

.status {
  font-size: 13px;
  color: var(--text-secondary);
}

.status.error {
  color: #dc2626;
}

.btn {
  padding: 8px 14px;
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

.btn.danger {
  color: #dc2626;
  border-color: rgba(220, 38, 38, 0.4);
}

.btn.danger:hover {
  background: #fef2f2;
}

@media (max-width: 900px) {
  .admin-page {
    height: auto;
    min-height: 100vh;
    overflow: auto;
  }

  .admin-body {
    grid-template-columns: 1fr;
    height: auto;
  }

  .list {
    max-height: 240px;
  }

  .code-input {
    min-height: 240px;
  }
}
</style>
