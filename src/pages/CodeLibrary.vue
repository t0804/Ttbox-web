<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { apiJson, describeApiError } from '../utils/api'
import { highlightCode, normalizeLanguage } from '../utils/highlight'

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

interface Meta {
  total: number
  favorites: number
  languages: { name: string; count: number }[]
  tags: { name: string; count: number }[]
}

interface LanguageGroup {
  language: string
  items: Snippet[]
}

const EXTENSIONS: Record<string, string> = {
  python: '.py',
  javascript: '.js',
  typescript: '.ts',
  vue: '.vue',
  sql: '.sql',
  shell: '.sh',
  json: '.json',
  css: '.css',
  html: '.html',
  java: '.java',
  go: '.go',
  rust: '.rs',
  csharp: '.cs',
  cpp: '.cpp',
  yaml: '.yml',
  markdown: '.md',
  text: '.txt'
}

const ICONS: Record<string, string> = {
  python: '🐍',
  javascript: '🟨',
  typescript: '🟦',
  vue: '💚',
  sql: '🗄️',
  shell: '🖥️',
  json: '{}',
  css: '🎨',
  html: '🌐',
  java: '☕',
  go: '🐹',
  rust: '🦀',
  csharp: '🎯',
  cpp: '⚙️',
  yaml: '📋',
  markdown: '📝',
  text: '📄'
}

const snippets = ref<Snippet[]>([])
const total = ref(0)
const meta = ref<Meta>({ total: 0, favorites: 0, languages: [], tags: [] })
const query = ref('')
const favoriteOnly = ref(false)
const languageFilter = ref('')
const activeTag = ref('')
const selectedId = ref<number | null>(null)
const loading = ref(false)
const error = ref('')
const notice = ref('')

const collapsed = reactive<Record<string, boolean>>({})

const groups = computed<LanguageGroup[]>(() => {
  const map = new Map<string, Snippet[]>()
  for (const snippet of snippets.value) {
    const language = normalizeLanguage(snippet.language)
    if (!map.has(language)) map.set(language, [])
    map.get(language)!.push(snippet)
  }
  return [...map.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([language, items]) => ({
      language,
      items: [...items].sort(
        (a, b) => Number(b.favorite) - Number(a.favorite) || b.updated_at.localeCompare(a.updated_at)
      )
    }))
})

const selected = computed(() => snippets.value.find((snippet) => snippet.id === selectedId.value) || null)

const highlighted = computed(() =>
  selected.value ? highlightCode(selected.value.code, selected.value.language) : ''
)

const lineCount = computed(() => (selected.value ? Math.max(1, selected.value.code.split('\n').length) : 0))

let searchTimer: ReturnType<typeof setTimeout> | undefined

function scheduleSearch() {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => void loadList(), 300)
}

async function loadMeta() {
  try {
    meta.value = await apiJson<Meta>('/api/snippets/meta')
  } catch {
    // 元数据失败不阻塞主流程
  }
}

async function loadList() {
  loading.value = true
  error.value = ''
  try {
    const params = new URLSearchParams()
    if (query.value.trim()) params.set('q', query.value.trim())
    if (languageFilter.value) params.set('language', languageFilter.value)
    if (activeTag.value) params.set('tag', activeTag.value)
    if (favoriteOnly.value) params.set('favorite', 'true')
    params.set('limit', '200')

    const data = await apiJson<SnippetList>(`/api/snippets?${params.toString()}`)
    snippets.value = data.items
    total.value = data.total

    if (!data.items.length) {
      selectedId.value = null
    } else if (!selectedId.value || !data.items.some((item) => item.id === selectedId.value)) {
      selectedId.value = data.items[0].id
    }
  } catch (e) {
    error.value = describeApiError(e)
  } finally {
    loading.value = false
  }
}

function select(snippet: Snippet) {
  selectedId.value = snippet.id
  error.value = ''
  notice.value = ''
}

function toggleFolder(language: string) {
  collapsed[language] = !collapsed[language]
}

function selectTag(tag: string) {
  activeTag.value = activeTag.value === tag ? '' : tag
}

async function copyCode() {
  if (!selected.value) return
  try {
    await navigator.clipboard.writeText(selected.value.code)
    notice.value = '✅ 代码已复制'
    setTimeout(() => {
      if (notice.value === '✅ 代码已复制') notice.value = ''
    }, 2000)
  } catch {
    error.value = '复制失败，请手动选择代码复制'
  }
}

function fileName(snippet: Snippet): string {
  const title = (snippet.title || 'snippet').replace(/[\\/:*?"<>|]/g, '_').trim() || 'snippet'
  return `${title}${EXTENSIONS[normalizeLanguage(snippet.language)] || '.txt'}`
}

function iconFor(language: string): string {
  return ICONS[normalizeLanguage(language)] || '📄'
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

watch(query, scheduleSearch)
watch([favoriteOnly, languageFilter, activeTag], () => void loadList())

onMounted(() => {
  void loadList()
  void loadMeta()
})
</script>

<template>
  <div class="code-ide">
    <header class="page-head">
      <div>
        <h1 class="page-title">代码库</h1>
        <p class="subtitle">像 IDE 一样浏览公开的代码片段</p>
      </div>
      <div class="head-actions">
        <span class="stats">共 {{ meta.total }} 条 · 收藏 {{ meta.favorites }}</span>
      </div>
    </header>

    <div class="ide-body">
      <aside class="explorer">
        <div class="search-row">
          <input v-model="query" class="search" type="text" placeholder="搜索文件、代码、标签..." />
        </div>

        <div class="filters">
          <select v-model="languageFilter" class="select">
            <option value="">全部语言</option>
            <option v-for="lang in meta.languages" :key="lang.name" :value="lang.name">
              {{ lang.name }}（{{ lang.count }}）
            </option>
          </select>
          <label class="checkbox"><input v-model="favoriteOnly" type="checkbox" /> 仅收藏</label>
        </div>

        <div v-if="meta.tags.length" class="tag-filter">
          <div class="tag-filter-title">标签</div>
          <div class="tag-chips">
            <button
              v-for="tag in meta.tags"
              :key="tag.name"
              class="tag-chip"
              :class="{ active: activeTag === tag.name }"
              @click="selectTag(tag.name)"
            >
              {{ tag.name }}<span class="tag-count">{{ tag.count }}</span>
            </button>
          </div>
        </div>

        <div v-if="activeTag" class="active-tag">
          正在筛选：<strong>{{ activeTag }}</strong>
          <button class="clear-tag" @click="activeTag = ''">清除</button>
        </div>

        <div v-if="loading" class="empty">加载中…</div>
        <div v-else-if="!groups.length" class="empty">没有匹配的片段</div>
        <nav v-else class="tree">
          <div v-for="group in groups" :key="group.language" class="folder">
            <button class="folder-head" @click="toggleFolder(group.language)">
              <span class="chevron">{{ collapsed[group.language] ? '▸' : '▾' }}</span>
              <span class="folder-name">{{ group.language }}</span>
              <span class="count">{{ group.items.length }}</span>
            </button>
            <ul v-show="!collapsed[group.language]" class="files">
              <li
                v-for="item in group.items"
                :key="item.id"
                class="file"
                :class="{ active: item.id === selectedId }"
                :title="fileName(item)"
                @click="select(item)"
              >
                <span class="file-icon">{{ iconFor(group.language) }}</span>
                <span class="file-name">{{ fileName(item) }}</span>
                <span v-if="item.favorite" class="star">★</span>
              </li>
            </ul>
          </div>
        </nav>
        <div class="list-footer" v-if="total > snippets.length">显示 {{ snippets.length }} / {{ total }} 条</div>
      </aside>

      <section v-if="selected" class="viewer">
        <header class="viewer-head">
          <div class="file-title">
            <span class="file-icon">{{ iconFor(selected.language) }}</span>
            <span class="filename">{{ fileName(selected) }}</span>
            <span class="lang-badge">{{ normalizeLanguage(selected.language) }}</span>
            <span v-if="selected.favorite" class="star">★</span>
          </div>
          <div class="viewer-actions">
            <span class="meta">更新于 {{ formatDate(selected.updated_at) }}</span>
            <button class="btn" @click="copyCode">复制</button>
          </div>
        </header>

        <div v-if="selected.tags.length" class="tag-row">
          <button
            v-for="tag in selected.tags"
            :key="tag"
            class="tag"
            :class="{ active: activeTag === tag }"
            @click="selectTag(tag)"
          >
            {{ tag }}
          </button>
        </div>

        <div class="code-scroll">
          <div class="gutter">
            <div v-for="line in lineCount" :key="line">{{ line }}</div>
          </div>
          <pre class="code"><code v-html="highlighted"></code></pre>
        </div>

        <footer v-if="selected.description" class="viewer-foot">{{ selected.description }}</footer>
        <div class="viewer-status">
          <span v-if="notice" class="status">{{ notice }}</span>
          <span v-if="error" class="status error">{{ error }}</span>
        </div>
      </section>

      <section v-else class="viewer empty-view">
        <div class="empty-icon">📂</div>
        <p>从左侧选择一个文件</p>
      </section>
    </div>
  </div>
</template>

<style scoped>
.code-ide {
  display: flex;
  flex-direction: column;
  gap: 16px;
  flex: 1;
  min-height: 0;
}

.page-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}

.page-title {
  font-size: 22px;
  font-weight: 700;
}

.subtitle {
  margin-top: 4px;
  font-size: 12px;
  color: var(--text-secondary);
}

.head-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.stats {
  font-size: 12px;
  color: var(--text-secondary);
}

.ide-body {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 280px minmax(0, 1fr);
  gap: 12px;
}

/* 左侧文件树 */
.explorer {
  display: flex;
  flex-direction: column;
  min-height: 0;
  gap: 8px;
  padding: 10px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
}

.search {
  width: 100%;
  padding: 7px 10px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  font-size: 13px;
  outline: none;
  background: var(--surface);
}

.search:focus {
  border-color: var(--primary);
}

.filters {
  display: flex;
  align-items: center;
  gap: 8px;
}

.select {
  flex: 1;
  padding: 6px 8px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  font-size: 12px;
  background: var(--surface);
  outline: none;
}

.select:focus {
  border-color: var(--primary);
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

.tag-filter {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.tag-filter-title {
  font-size: 11px;
  color: var(--text-secondary);
}

.tag-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  max-height: 104px;
  overflow-y: auto;
}

.tag-chip {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 1px 7px;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: var(--surface);
  color: var(--text-secondary);
  font-size: 11px;
  cursor: pointer;
}

.tag-chip:hover {
  border-color: var(--primary);
  color: var(--primary);
}

.tag-chip.active {
  border-color: var(--primary);
  color: var(--primary);
  background: rgba(37, 99, 235, 0.08);
}

.tag-count {
  margin-left: 3px;
  opacity: 0.55;
}

.active-tag {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: var(--text-secondary);
}

.clear-tag {
  border: none;
  background: none;
  padding: 0;
  color: var(--primary);
  font-size: 11px;
  cursor: pointer;
}

.tree {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  font-size: 13px;
}

.folder + .folder {
  margin-top: 2px;
}

.folder-head {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px 6px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--text);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  text-align: left;
}

.folder-head:hover {
  background: var(--bg);
}

.chevron {
  width: 12px;
  color: var(--text-secondary);
  font-size: 10px;
}

.folder-name {
  text-transform: lowercase;
}

.count {
  margin-left: auto;
  font-size: 11px;
  font-weight: 400;
  color: var(--text-secondary);
}

.files {
  list-style: none;
  margin: 0;
  padding: 0 0 4px;
}

.file {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 5px 8px 5px 22px;
  border-radius: 6px;
  cursor: pointer;
  color: var(--text);
  white-space: nowrap;
  overflow: hidden;
}

.file:hover {
  background: var(--bg);
}

.file.active {
  background: rgba(37, 99, 235, 0.1);
  color: var(--primary);
}

.file-icon {
  font-size: 12px;
  width: 16px;
  flex-shrink: 0;
  text-align: center;
}

.file-name {
  overflow: hidden;
  text-overflow: ellipsis;
}

.star {
  margin-left: auto;
  color: #f59e0b;
  font-size: 11px;
}

.empty {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px 8px;
  font-size: 12px;
  color: var(--text-secondary);
}

.list-footer {
  font-size: 11px;
  color: var(--text-secondary);
  text-align: center;
}

/* 右侧只读代码视图 */
.viewer {
  display: flex;
  flex-direction: column;
  min-height: 0;
  min-width: 0;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  overflow: hidden;
}

.viewer-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 14px;
  border-bottom: 1px solid var(--border);
  flex-wrap: wrap;
}

.file-title {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.filename {
  font-size: 14px;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.lang-badge {
  padding: 1px 7px;
  border-radius: 999px;
  background: rgba(37, 99, 235, 0.1);
  color: var(--primary);
  font-size: 11px;
}

.viewer-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.meta {
  font-size: 11px;
  color: var(--text-secondary);
}

.tag-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 8px 14px 0;
}

.tag {
  font-size: 11px;
  color: var(--text-secondary);
  background: var(--bg);
  border: 1px solid var(--border);
  padding: 0 7px;
  border-radius: 999px;
}

button.tag {
  cursor: pointer;
  font-family: inherit;
}

.tag:hover {
  border-color: var(--primary);
  color: var(--primary);
}

.tag.active {
  border-color: var(--primary);
  color: var(--primary);
  background: rgba(37, 99, 235, 0.08);
}

.code-scroll {
  flex: 1;
  min-height: 0;
  display: flex;
  overflow: auto;
  margin-top: 8px;
  background: #1e1e1e;
}

.gutter {
  position: sticky;
  left: 0;
  z-index: 1;
  padding: 12px 10px;
  background: #1e1e1e;
  color: #6b7280;
  font-family: 'Cascadia Code', 'Fira Code', monospace;
  font-size: 13px;
  line-height: 1.6;
  text-align: right;
  user-select: none;
  flex-shrink: 0;
}

.code {
  margin: 0;
  padding: 12px 16px;
  color: #d4d4d4;
  font-family: 'Cascadia Code', 'Fira Code', monospace;
  font-size: 13px;
  line-height: 1.6;
  white-space: pre;
  tab-size: 4;
}

.code :deep(.tok-comment) {
  color: #6a9955;
  font-style: italic;
}

.code :deep(.tok-string) {
  color: #ce9178;
}

.code :deep(.tok-number) {
  color: #b5cea8;
}

.code :deep(.tok-keyword) {
  color: #569cd6;
}

.code :deep(.tok-function) {
  color: #dcdcaa;
}

.code :deep(.tok-punctuation) {
  color: #d4d4d4;
}

.viewer-foot {
  padding: 8px 14px;
  border-top: 1px solid var(--border);
  font-size: 12px;
  color: var(--text-secondary);
  background: var(--surface);
}

.viewer-status {
  display: flex;
  gap: 10px;
  padding: 0 14px 8px;
}

.status {
  font-size: 12px;
  color: var(--text-secondary);
}

.status.error {
  color: #dc2626;
}

.empty-view {
  align-items: center;
  justify-content: center;
  gap: 10px;
  color: var(--text-secondary);
  font-size: 13px;
}

.empty-icon {
  font-size: 32px;
}

.btn {
  padding: 7px 14px;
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

@media (max-width: 900px) {
  .ide-body {
    grid-template-columns: 1fr;
  }

  .tree {
    max-height: 220px;
  }
}
</style>
