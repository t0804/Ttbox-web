<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { plugins } from '../plugins'
import { hiddenToolIds, loadToolVisibility } from '../utils/tools'

const route = useRoute()
const router = useRouter()
const plugin = computed(() => plugins.find(p => p.id === route.params.id))
const available = computed(() => !!plugin.value && !hiddenToolIds.value.has(plugin.value.id))
const loading = ref(true)

const goBack = () => {
  router.push({ name: 'toolbox' })
}

onMounted(async () => {
  try {
    await loadToolVisibility()
  } catch {
    // 后端不可达时按全部可见处理
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div class="not-found" v-if="loading">
    <p>加载中…</p>
  </div>
  <div class="plugin-view" v-else-if="plugin && available">
    <div class="plugin-header">
      <button class="back-btn" @click="goBack">← 返回工具箱</button>
      <span class="plugin-title">{{ plugin.icon }} {{ plugin.name }}</span>
    </div>
    <div class="plugin-content">
      <component :is="plugin.component" />
    </div>
  </div>
  <div v-else class="not-found">
    <p>{{ plugin ? '该工具已被隐藏，可在管理后台重新开启' : '插件未找到' }}</p>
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
