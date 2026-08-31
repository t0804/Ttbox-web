<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { plugins } from '../plugins'

const route = useRoute()
const plugin = computed(() => plugins.find(p => p.id === route.params.id))
</script>

<template>
  <div class="plugin-view" v-if="plugin">
    <component :is="plugin.component" />
  </div>
  <div v-else class="not-found">
    <p>插件未找到</p>
  </div>
</template>

<style scoped>
.plugin-view {
  padding: 0;
}
.not-found {
  text-align: center;
  padding: 80px;
  color: var(--text-secondary);
}
</style>
