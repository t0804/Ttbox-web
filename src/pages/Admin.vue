<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import {
  adminLogin,
  adminLogout,
  ApiError,
  apiFetch,
  apiJson,
  describeApiError,
  getApiBase,
  getDefaultApiBase,
  normalizeApiBase,
  setApiBase,
  testApiConnection
} from '../utils/api'
import { ensureRole, setSessionRole } from '../utils/session'
import { plugins } from '../plugins'
import { hiddenToolIds, loadToolVisibility, saveHiddenToolIds } from '../utils/tools'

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

type AdminTab = 'snippets' | 'tools' | 'backend'
const activeTab = ref<AdminTab>('snippets')
const toolVisible = reactive<Record<string, boolean>>({})
const toolsLoading = ref(false)
const toolsSaving = ref(false)
const toolsLoaded = ref(false)
const toolsNotice = ref('')
const toolsError = ref('')

const defaultApiBase = getDefaultApiBase()
const apiBase = ref(getApiBase())
const apiTesting = ref(false)
const apiNotice = ref('')
const apiError = ref('')

const visibleToolCount = computed(
  () => plugins.filter((plugin) => toolVisible[plugin.id]).length
)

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
  activeTab.value = 'snippets'
  toolsLoaded.value = false
  toolsNotice.value = ''
  toolsError.value = ''
  apiNotice.value = ''
  apiError.value = ''
  for (const plugin of plugins) toolVisible[plugin.id] = true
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

function switchTab(tab: AdminTab) {
  activeTab.value = tab
  if (tab === 'tools' && !toolsLoaded.value && !toolsLoading.value) void loadTools()
  if (tab === 'backend') {
    apiBase.value = getApiBase()
    apiNotice.value = ''
    apiError.value = ''
  }
}

async function loadTools() {
  toolsLoading.value = true
  toolsError.value = ''
  toolsNotice.value = ''
  try {
    await loadToolVisibility(true)
    for (const plugin of plugins) {
      toolVisible[plugin.id] = !hiddenToolIds.value.has(plugin.id)
    }
    toolsLoaded.value = true
  } catch (e) {
    toolsError.value = describeApiError(e)
    toolsLoaded.value = false
  } finally {
    toolsLoading.value = false
  }
}

function setAllTools(visible: boolean) {
  for (const plugin of plugins) toolVisible[plugin.id] = visible
  toolsNotice.value = ''
  toolsError.value = ''
}

async function saveTools() {
  toolsSaving.value = true
  toolsNotice.value = ''
  toolsError.value = ''
  try {
    const knownIds = new Set(plugins.map((plugin) => plugin.id))
    // 保留快照里属于其他版本插件的隐藏项，避免覆盖丢失
    const extraHidden = [...hiddenToolIds.value].filter((id) => !knownIds.has(id))
    const hidden = plugins
      .filter((plugin) => !toolVisible[plugin.id])
      .map((plugin) => plugin.id)
    await saveHiddenToolIds([...extraHidden, ...hidden])
    toolsNotice.value = '✅ 可见性已保存'
  } catch (e) {
    toolsError.value = describeApiError(e)
  } finally {
    toolsSaving.value = false
  }
}

function saveApiBaseSetting() {
  const previous = getApiBase()
  setApiBase(apiBase.value)
  apiBase.value = getApiBase()
  apiError.value = ''
  apiNotice.value =
    apiBase.value !== previous
      ? '✅ 已保存到本机；切换后端后如当前登录失效，请退出后重新登录'
      : '✅ 已保存到本机'
}

function resetApiBaseSetting() {
  setApiBase('')
  apiBase.value = getApiBase()
  apiError.value = ''
  apiNotice.value = '✅ 已恢复默认地址'
}

async function testBackendConnection() {
  apiTesting.value = true
  apiNotice.value = ''
  apiError.value = ''
  const target = normalizeApiBase(apiBase.value) || defaultApiBase
  try {
    const data = await testApiConnection(apiBase.value)
    apiNotice.value = `✅ 连接成功：${data.service || '后端'} v${data.version || '?'}（${target}）`
  } catch (e) {
    apiError.value = `❌ 连接失败：${(e as Error).message}`
  } finally {
    apiTesting.value = false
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
      <div class="tabs">
        <button
          class="tab"
          :class="{ active: activeTab === 'snippets' }"
          @click="switchTab('snippets')"
        >
          代码片段
        </button>
        <button
          class="tab"
          :class="{ active: activeTab === 'tools' }"
          @click="switchTab('tools')"
        >
          工具箱可见性
        </button>
        <button
          class="tab"
          :class="{ active: activeTab === 'backend' }"
          @click="switchTab('backend')"
        >
          后端设置
        </button>
      </div>

      <template v-if="activeTab === 'snippets'">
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
      </template>

      <template v-else-if="activeTab === 'tools'">
        <div class="toolbar">
          <span class="stats">
            显示 {{ visibleToolCount }} / {{ plugins.length }} 个工具（保存后对所有用户生效）
          </span>
          <div class="toolbar-actions">
            <button class="btn" :disabled="toolsLoading" @click="loadTools">刷新</button>
            <button class="btn" :disabled="!toolsLoaded || toolsLoading" @click="setAllTools(true)">
              全部显示
            </button>
            <button class="btn" :disabled="!toolsLoaded || toolsLoading" @click="setAllTools(false)">
              全部隐藏
            </button>
            <button
              class="btn btn-primary"
              :disabled="!toolsLoaded || toolsSaving"
              @click="saveTools"
            >
              {{ toolsSaving ? '保存中…' : '保存' }}
            </button>
          </div>
        </div>

        <section class="tool-panel">
          <div v-if="toolsLoading" class="empty">加载中…</div>
          <div v-else-if="!toolsLoaded" class="empty">
            <p>{{ toolsError || '加载失败' }}</p>
            <button class="btn" @click="loadTools">重试</button>
          </div>
          <template v-else>
            <div
              v-for="plugin in plugins"
              :key="plugin.id"
              class="tool-row"
              :class="{ off: !toolVisible[plugin.id] }"
            >
              <span class="tool-icon">{{ plugin.icon }}</span>
              <div class="tool-info">
                <div class="tool-name">{{ plugin.name }}</div>
                <div class="tool-desc">{{ plugin.description }} · {{ plugin.id }}</div>
              </div>
              <label class="tool-toggle">
                <input v-model="toolVisible[plugin.id]" type="checkbox" />
                <span>{{ toolVisible[plugin.id] ? '可见' : '已隐藏' }}</span>
              </label>
            </div>
          </template>
          <div v-if="toolsLoaded" class="tool-status">
            <span v-if="toolsNotice" class="status">{{ toolsNotice }}</span>
            <span v-if="toolsError" class="status error">{{ toolsError }}</span>
          </div>
        </section>
      </template>

      <template v-else>
        <section class="settings-panel">
          <p class="panel-hint">
            前端通过这个地址访问代码库、工具箱可见性和 Live Photo 后端。留空使用默认地址
            <code>{{ defaultApiBase }}</code>。设置保存在当前浏览器，只影响这台设备的当前站点。
          </p>
          <label class="api-field">
            <span class="field-label">API 地址</span>
            <input
              v-model="apiBase"
              class="input api-input"
              type="text"
              :placeholder="defaultApiBase"
              spellcheck="false"
            />
          </label>
          <div class="row actions-row">
            <button class="btn btn-primary" @click="saveApiBaseSetting">保存</button>
            <button class="btn" :disabled="apiTesting" @click="testBackendConnection">
              {{ apiTesting ? '测试中…' : '测试连接' }}
            </button>
            <button class="btn" @click="resetApiBaseSetting">恢复默认</button>
            <span v-if="apiNotice" class="status">{{ apiNotice }}</span>
            <span v-if="apiError" class="status error">{{ apiError }}</span>
          </div>
          <p class="panel-hint small">
            管理员登录令牌由当前后端签发，切换后端后如果登录失效，请退出后重新登录。
            部署到公网时请使用 HTTPS。
          </p>
        </section>
      </template>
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
  flex-wrap: wrap;
  gap: 12px;
}

.stats {
  font-size: 12px;
  color: var(--text-secondary);
}

.toolbar-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.tabs {
  display: flex;
  gap: 4px;
  border-bottom: 1px solid var(--border);
  flex-shrink: 0;
}

.tab {
  padding: 8px 16px;
  border: none;
  border-bottom: 2px solid transparent;
  margin-bottom: -1px;
  background: transparent;
  color: var(--text-secondary);
  font-size: 13px;
  cursor: pointer;
}

.tab:hover {
  color: var(--text);
}

.tab.active {
  color: var(--primary);
  border-bottom-color: var(--primary);
  font-weight: 600;
}

.tool-panel {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 4px 16px;
  display: flex;
  flex-direction: column;
}

.tool-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 4px;
  border-bottom: 1px solid var(--border);
}

.tool-row.off .tool-icon,
.tool-row.off .tool-info {
  opacity: 0.5;
}

.tool-icon {
  font-size: 24px;
  flex-shrink: 0;
}

.tool-info {
  flex: 1;
  min-width: 0;
}

.tool-name {
  font-size: 13px;
  font-weight: 600;
}

.tool-desc {
  margin-top: 3px;
  font-size: 11px;
  color: var(--text-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tool-toggle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--text-secondary);
  cursor: pointer;
  white-space: nowrap;
}

.tool-status {
  padding: 10px 4px;
  min-height: 20px;
}

.settings-panel {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 20px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
}

.panel-hint {
  font-size: 13px;
  line-height: 1.7;
  color: var(--text-secondary);
}

.panel-hint.small {
  margin-top: 4px;
  font-size: 12px;
}

.panel-hint code {
  padding: 1px 5px;
  background: var(--bg);
  border-radius: 4px;
  font-family: 'Cascadia Code', 'Fira Code', monospace;
}

.api-field {
  display: flex;
  align-items: center;
  gap: 12px;
}

.field-label {
  width: 72px;
  flex-shrink: 0;
  font-size: 13px;
  color: var(--text-secondary);
}

.api-input {
  max-width: 520px;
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

  .settings-panel {
    overflow: visible;
  }
}
</style>
