<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { plugins } from '../plugins'

const router = useRouter()
const searchText = ref('')

const filteredPlugins = () => {
  if (!searchText.value) return plugins
  const q = searchText.value.toLowerCase()
  return plugins.filter(p =>
    p.name.toLowerCase().includes(q) ||
    p.description.toLowerCase().includes(q)
  )
}

const goToPlugin = (id: string) => {
  router.push({ name: 'plugin', params: { id } })
}

const goHome = () => {
  searchText.value = ''
  router.push({ name: 'home' })
}
</script>

<template>
  <div class="layout">
    <nav class="sidebar">
      <div class="logo" @click="goHome">
        <span class="logo-icon">🧰</span>
        <span class="logo-text">Ttbox</span>
      </div>
    </nav>

    <main class="content">
      <div class="search-bar">
        <input
          v-model="searchText"
          type="text"
          placeholder="搜索插件..."
          class="search-input"
        />
      </div>

      <div class="plugin-grid">
        <div
          v-for="plugin in filteredPlugins()"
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

      <router-view v-slot="{ Component }">
        <transition name="fade" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </main>
  </div>
</template>

<style scoped>
.layout {
  display: flex;
  height: 100vh;
}

.sidebar {
  width: 60px;
  background: var(--surface);
  border-right: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.logo {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  cursor: pointer;
}

.logo-icon { font-size: 24px; }
.logo-text { font-size: 10px; font-weight: 600; color: var(--text-secondary); }

.content {
  flex: 1;
  overflow-y: auto;
  padding: 24px;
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

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.15s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
