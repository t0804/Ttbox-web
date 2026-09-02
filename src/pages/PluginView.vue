<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { plugins } from '../plugins'

const route = useRoute()
const router = useRouter()
const plugin = computed(() => plugins.find(p => p.id === route.params.id))

const goBack = () => {
  router.push({ name: 'toolbox' })
}
</script>

<template>
  <div class="plugin-view" v-if="plugin">
    <div class="plugin-header">
      <button class="back-btn" @click="goBack">← 返回工具箱</button>
      <span class="plugin-title">{{ plugin.icon }} {{ plugin.name }}</span>
    </div>
    <div class="plugin-content">
      <component :is="plugin.component" />
    </div>
  </div>
  <div v-else class="not-found">
    <p>插件未找到</p>
    <button class="back-btn" @click="goBack">← 返回工具箱</button>
  </div>
</template>

<style scoped>
.plugin-view {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.plugin-header {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 20px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--border);
}

.back-btn {
  padding: 6px 14px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  color: var(--text-secondary);
  font-size: 13px;
  cursor: pointer;
  transition: all 0.15s;
  white-space: nowrap;
}

.back-btn:hover {
  color: var(--primary);
  border-color: var(--primary);
}

.plugin-title {
  font-size: 18px;
  font-weight: 600;
}

.plugin-content {
  flex: 1;
}

.not-found {
  text-align: center;
  padding: 80px;
  color: var(--text-secondary);
}

.not-found .back-btn {
  margin-top: 16px;
}
</style>
