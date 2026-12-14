<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { plugins } from '../plugins'
import { hiddenToolIds, loadToolVisibility } from '../utils/tools'

const router = useRouter()
const searchText = ref('')
const loading = ref(true)
const loadFailed = ref(false)

const visiblePlugins = computed(() => plugins.filter((p) => !hiddenToolIds.value.has(p.id)))

const filteredPlugins = computed(() => {
  if (!searchText.value) return visiblePlugins.value
  const q = searchText.value.toLowerCase()
  return visiblePlugins.value.filter(p =>
    p.name.toLowerCase().includes(q) ||
    p.description.toLowerCase().includes(q)
  )
})

const goToPlugin = (id: string) => {
  router.push({ name: 'plugin', params: { id } })
}

onMounted(async () => {
  try {
    await loadToolVisibility()
  } catch {
    // 后端不可达时按全部可见展示，避免整个工具箱无法使用
    loadFailed.value = true
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div class="toolbox">
    <h1 class="page-title">工具箱</h1>

    <div class="search-bar">
      <input
        v-model="searchText"
        type="text"
        placeholder="搜索插件..."
        class="search-input"
      />
    </div>

    <div v-if="loadFailed" class="hint">
      无法读取工具可见性配置，已显示全部工具。
    </div>

    <div v-if="loading" class="empty">加载中…</div>
    <div v-else-if="!filteredPlugins.length" class="empty">
      {{ searchText ? '没有匹配的工具' : '暂无可见工具，可在管理后台开启。' }}
    </div>
    <div v-else class="plugin-grid">
      <div
        v-for="plugin in filteredPlugins"
        :key="plugin.id"
        class="plugin-card"
        @click="goToPlugin(plugin.id)"
      >
        <span class="plugin-icon">{{ plugin.icon }}</span>
        <div class="plugin-info">
          <div class="plugin-name">{{ plugin.name }}</div>
          <div class="plugin-desc">{{ plugin.description }}</div>
          <div class="plugin-version">v{{ plugin.version }}</div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.page-title {
  font-size: 22px;
  font-weight: 700;
  margin-bottom: 20px;
}

.search-bar {
  margin-bottom: 20px;
}

.search-input {
  width: 100%;
  max-width: 400px;
  padding: 10px 16px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  font-size: 14px;
  outline: none;
  transition: border-color 0.2s;
}

.search-input:focus {
  border-color: var(--primary);
}

.hint {
  margin-bottom: 12px;
  font-size: 12px;
  color: var(--text-secondary);
}

.empty {
  padding: 40px 0;
  text-align: center;
  font-size: 13px;
  color: var(--text-secondary);
}

.plugin-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 16px;
}

.plugin-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  cursor: pointer;
  transition: box-shadow 0.2s, border-color 0.2s;
}

.plugin-card:hover {
  box-shadow: var(--shadow-hover);
  border-color: var(--primary);
}

.plugin-icon { font-size: 32px; }

.plugin-info { flex: 1; }

.plugin-name {
  font-weight: 600;
  font-size: 15px;
}

.plugin-desc {
  font-size: 12px;
  color: var(--text-secondary);
  margin-top: 2px;
}

.plugin-version {
  font-size: 11px;
  color: var(--text-secondary);
  margin-top: 4px;
}
</style>
