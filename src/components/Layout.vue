<script setup lang="ts">
import { computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { sessionRole } from '../utils/session'

const router = useRouter()
const route = useRoute()

const allNavItems = [
  { id: 'toolbox', label: '工具箱', icon: '🧰', route: '/toolbox' },
  { id: 'code-library', label: '代码库', icon: '📚', route: '/code-library' },
  { id: 'others', label: '其他', icon: '📦', route: '/others' },
  { id: 'settings', label: '设置', icon: '⚙️', route: '/settings' }
]

// 游客只看到代码库；管理员看到完整导航
const navItems = computed(() =>
  sessionRole.value === 'owner' ? allNavItems : allNavItems.filter((item) => item.id === 'code-library')
)

const activeNav = computed(() => {
  const path = route.path
  if (path.startsWith('/code-library')) return 'code-library'
  if (path.startsWith('/toolbox')) return 'toolbox'
  if (path.startsWith('/others')) return 'others'
  if (path.startsWith('/settings')) return 'settings'
  return 'toolbox'
})

const navigate = (routePath: string) => {
  router.push(routePath)
}
</script>

<template>
  <div class="layout">
    <nav class="sidebar">
      <div class="logo">
        <span class="logo-icon">🧰</span>
        <span class="logo-text">Ttbox</span>
      </div>

      <div class="nav-list">
        <div
          v-for="item in navItems"
          :key="item.id"
          class="nav-item"
          :class="{ active: activeNav === item.id }"
          @click="navigate(item.route)"
        >
          <span class="nav-icon">{{ item.icon }}</span>
          <span class="nav-label">{{ item.label }}</span>
        </div>
      </div>
    </nav>

    <main class="content">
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
  width: 180px;
  background: var(--surface);
  border-right: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  padding: 16px 0;
}

.logo {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 20px 24px;
}

.logo-icon { font-size: 24px; }
.logo-text { font-size: 16px; font-weight: 700; color: var(--text); }

.nav-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 20px;
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
  color: var(--text-secondary);
  font-size: 14px;
  border-left: 3px solid transparent;
}

.nav-item:hover {
  background: var(--bg);
  color: var(--text);
}

.nav-item.active {
  background: var(--bg);
  color: var(--primary);
  border-left-color: var(--primary);
  font-weight: 600;
}

.nav-icon { font-size: 18px; }
.nav-label { white-space: nowrap; }

.content {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  overflow-y: auto;
  padding: 24px;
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
